const arena=require('../lib/competition')
const {randomBytes,randomInt}=require('node:crypto')
const db=new Map(),url=process.env.UPSTASH_REDIS_REST_URL||process.env.KV_REST_API_URL,token=process.env.UPSTASH_REDIS_REST_TOKEN||process.env.KV_REST_API_TOKEN
const key=()=>randomBytes(20).toString('hex'), norm=s=>s.toLowerCase().trim().replace(/\s+/g,' ')
function check(ok,msg='Invalid request'){if(!ok)throw Error(msg)}
async function redis(...args){
 const res=await fetch(url,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(args)})
 const data=await res.json()
 if(!res.ok||data.error) throw Error('Check Redis settings or quota.')
 return data.result
}
const get=k=>url?redis('GET',k):db.get(k)
// Share near-simultaneous reads only inside a warm server instance.
// Each request still checks its own session and renders its own view.
const polls=new Map()
function pollRead(k){
 const hit=polls.get(k)
 if(hit&&hit.until>Date.now())return hit.value
 if(polls.size>=64)polls.delete(polls.keys().next().value)
 const value=get(k)
 polls.set(k,{value,until:Date.now()+350})
 return value
}
async function save(k,old,next){
 polls.delete(k)
 if(url)try{return await redis('EVAL',"local v=redis.call('GET',KEYS[1]) or '' if v~=ARGV[1] then return 0 end redis.call('SET',KEYS[1],ARGV[2],'EX',10800) return 1",1,k,old||'',next)}finally{polls.delete(k)}
 if(db.get(k)!==old)return false
 db.set(k,next);return true
}
function validate(deck){
 check(Array.isArray(deck)&&deck.length&&deck.length<=40,'Use 1–40 prompts.')
 for(const q of deck){
 check(typeof q.prompt==='string'&&q.prompt.trim()&&q.prompt.length<=220&&Array.isArray(q.answers)&&q.answers.length>=2&&q.answers.length<=100,'Each prompt needs 2–100 answers.')
 let seen=new Set()
 for(const a of q.answers){
 check(Array.isArray(a)&&a.length&&a.length<=12)
 for(const s of a){check(typeof s==='string'&&s.length<=60&&norm(s)&&!seen.has(norm(s)),'Empty or repeated answer in '+q.prompt);seen.add(norm(s))}
 }
 }
}
const squads=['Mint','Violet','Rose','Gold','Ice','Lime']
function units(r){
 if(!r.teams)return r.players
 return squads.slice(0,r.teams).map((name,i)=>{
 const members=r.players.filter(p=>p.team===i)
 return {name,icon:i,tint:i,hits:[...new Set(members.flatMap(p=>p.hits))],members,score:r.points[i],gain:r.gains[i]}
 }).filter(g=>g.members.length)
}
function closeRound(r){
 if(r.phase!=='live')return
 if((r.review||r.challenges)&&r.pending?.length){r.phase='judge';return}
 finish(r)
}
function judge(r,choices){
 check(Array.isArray(choices)&&choices.length===r.pending.length,'Refresh review and try again.')
 const q=r.deck[r.i];r.changes=[]
 r.pending.forEach((entry,j)=>{
 const target=choices[j]
 check(Number.isInteger(target)&&target>=-2&&target<q.answers.length)
 if(target===-1)return
 if(target===-2)check(q.answers.length<100&&!/[|/\r\n]/.test(entry.word),'New terms cannot include / or | and each prompt supports 100 answers.')
 const i=target===-2?q.answers.push([entry.word])-1:target
 r.changes.push({prompt:q.prompt,word:entry.word,target:target===-2?null:q.answers[i][0]})
 for(const p of r.players)if(entry.by.includes(p.id)){
 p.miss=p.miss.filter(x=>x!==norm(entry.word));if(!p.hits.includes(i))p.hits.push(i)
 }
 })
 finish(r)
}
const {createHmac,timingSafeEqual}=require('node:crypto')
const pin=process.env.TEACHER_PIN||''
const sign=s=>createHmac('sha256',token||'local').update(pin+'|'+s).digest('hex')
function valid(a,b){return typeof a==='string'&&a.length===b.length&&timingSafeEqual(Buffer.from(sign(a)),Buffer.from(sign(b)))}
const attempts=new Map()
async function login(req){
 check(/^\d{8,32}$/.test(pin),'Set TEACHER_PIN to 8–32 digits in Vercel Production and redeploy.')
 const bucket=Math.floor(Date.now()/300000)
 const ip=String(req.headers?.['x-vercel-forwarded-for']||req.headers?.['x-forwarded-for']||'local').split(',')[0]
 const k='pp:auth:'+sign(ip+bucket)
 let n
 if(url)n=await redis('EVAL',"local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('EXPIRE',KEYS[1],310) end; return n",1,k)
 else{n=(attempts.get(k)||0)+1;attempts.set(k,n)}
 check(n<=12,'Too many attempts. Wait five minutes.')
 check(valid(req.body.pin,pin),'Incorrect teacher PIN.')
 const exp=Date.now()+8*3600000
 return {auth:exp+'.'+sign('teacher:'+exp)}
}
function teacher(auth){
 const [exp,mac]=String(auth||'').split('.')
 check(/^\d{8,32}$/.test(pin)&&Number(exp)>Date.now()&&valid(mac,sign('teacher:'+exp)),'Sign in with your teacher PIN.')
}
async function updateStore(name,edit){
 const k='pp:school:'+name
 for(let i=0;i<8;i++){
 const raw=await get(k),v=JSON.parse(raw||'[]')
 if(!edit)return v
 const result=edit(v),next=JSON.stringify(result)
 check(Buffer.byteLength(next)<1800000,'Library full. Download and remove an old bank.')
 if(!url){if(db.get(k)!==raw)continue;db.set(k,next);return result}
 if(await redis('EVAL',"if (redis.call('GET',KEYS[1]) or '')~=ARGV[1] then return 0 end; redis.call('SET',KEYS[1],ARGV[2]); return 1",1,k,raw||'',next))return result
 }
 throw Error('Library busy. Please retry.')
}
function cleanDeck(deck){
 validate(deck)
 return deck.map(q=>({prompt:q.prompt.trim(),answers:q.answers.map(a=>a.map(x=>x.trim()))}))
}
async function library(b){
 teacher(b.auth)
 if(b.action==='library')return {catalog:[...require('../curriculum.json'),require('../family-geography.json')],banks:await updateStore('banks'),history:await updateStore('history')}
 if(b.action==='eraseHistory'){await updateStore('history',()=>[]);return {history:[]}}
 const banks=await updateStore('banks',list=>{
 const prev=list.find(x=>x.id===b.bankId)
 if(b.bankId)check(prev&&prev.rev===b.rev,'Bank changed. Reload the dashboard.')
 if(b.action==='deleteBank'){check(prev,'Select a bank.');return list.filter(x=>x!==prev)}
 check(typeof b.title==='string'&&b.title.trim()&&b.title.length<=72,'Enter a bank title.')
 check(typeof b.subject==='string'&&b.subject.length<=48,'Use a short subject.')
 check(!list.some(x=>x!==prev&&norm(x.title)===norm(b.title)&&norm(x.subject)===norm(b.subject)),'Choose another name or edit the existing bank.')
 const deck=cleanDeck(b.deck)
 check(new Set(deck.map(q=>norm(q.prompt))).size===deck.length,
 'Remove duplicate prompts before saving.')
 check(!deck.some(q=>q.answers.flat().some(a=>/[|/\r\n]/.test(a))),'Remove separators from individual answer spellings.')
 return [{title:b.title.trim(),subject:b.subject.trim(),deck,id:prev?.id||key(),rev:key()},...list.filter(x=>x!==prev)]
 })
 return {banks}
}
async function archive(r){
 const summary={id:r.match,date:Date.now(),size:r.players.length,teams:r.teams,rounds:r.log.map(x=>({
 prompt:x.prompt,mode:x.mode,participants:x.entries.filter(p=>p.correct+p.incorrect>0).length,total:x.entries.length,
 correct:x.entries.reduce((a,p)=>a+p.correct,0),incorrect:x.entries.reduce((a,p)=>a+p.incorrect,0),
 missed:x.missed.length,skipped:x.skipped
 }))}
 await updateStore('history',list=>[summary,...list.filter(x=>x.id!==r.match)].slice(0,50))
}
async function learn(r){
 if(!r.changes.length||!r.remember)return
 await updateStore('banks',list=>{
 const bank=list.find(x=>x.id===r.source)
 check(bank,'Bank was deleted. Download the updated deck instead.')
 for(const item of r.changes){
 const q=bank.deck.find(x=>x.prompt===item.prompt)
 check(q,'Prompt changed. Download the updated deck instead.')
 if(q.answers.flat().some(x=>norm(x)===norm(item.word)))continue
 check(!/[|/\r\n]/.test(item.word),'Approved term contains a separator. Edit the bank manually.')
 if(!item.target)q.answers.push([item.word])
 else{
 const group=q.answers.find(a=>a[0]===item.target)
 check(group,'Answer changed. Update the bank manually.')
 group.push(item.word)
 }
 }
 validate(bank.deck);bank.rev=key()
 return list
 })
}
const powers=['Firewall','Overclock','Packet Sniffer','Redundancy','Zero Day']
const modes=['Classic','Overclock','Sudden Death','Zero Day','Network Storm','Blackout','Final Boss']
function settings(o={}){
 const int=(v,a,b,d)=>Number.isInteger(v)&&v>=a&&v<=b?v:d
 return {...arena.settings(o),tolerance:['Strict','Forgiving'].includes(o.tolerance)?o.tolerance:'Standard',solo:int(o.solo,1,1000,150),pool:int(o.pool,0,1000,100),penalty:int(o.penalty,0,100,0),
 rarity:o.rarity===true,split:o.split!==false,powers:powers.filter(x=>o.powers?.includes(x)),
 mode:[...modes,'Random'].includes(o.mode)?o.mode:'Classic',boss:o.boss===true}
}
function rank(n){return !n?'Missed':n===1?'Legendary':n<=3?'Epic':n<=5?'Rare':n<=9?'Uncommon':'Common'}
function start(r,restart=false){
 const o=r.options
 if(!restart){
 r.i++
 r.mode=(o.boss||o.mode==='Final Boss')&&r.i===r.deck.length-1?'Final Boss':
 o.mode==='Random'?modes[randomInt(1,6)]:o.mode==='Final Boss'?'Classic':o.mode
 }
 r.attempt=(r.attempt||0)+1
 r.duration=r.mode==='Sudden Death'?15:r.seconds
 arena.begin(r,restart)
 r.phase='live';r.end=Date.now()+r.duration*1000;r.pending=[];r.freeze=0;r.gains.fill(0)
 for(const p of r.players)Object.assign(p,{hits:[],gain:0,miss:[],boost:[],chain:0,bonus:0,used:'',hint:'',until:0})
}
function power(r,p,x){
 check(p.hits.length>=2&&!p.used&&r.options.powers.includes(x)&&x!=='Redundancy','Power unavailable.')
 if(x==='Packet Sniffer'){
 const words=r.deck[r.i].answers.filter((_,i)=>!p.hits.includes(i))
 check(words.length,'All answers found.')
 const w=words[randomInt(words.length)][0]
 p.hint=w.slice(0,1)+'… ('+w.length+' characters)'
 }
 if(x==='Overclock')p.until=Date.now()+5000
 p.used=x
}
function hit(r,p,i){
 p.hits.push(i)
 if(p.until>Date.now())p.boost.push(i)
 if(++p.chain===5&&r.options.powers.includes('Redundancy'))p.bonus=50
 arena.combo(r,p)
}
function finish(r){
 if(!['live','judge'].includes(r.phase))return
 const groups=units(r),q=r.deck[r.i],o=r.options
 const counts=q.answers.map((_,i)=>groups.filter(p=>p.hits.includes(i)).length)
 const multiplier=r.mode==='Final Boss'?3:r.mode==='Overclock'?2:1
 for(const g of groups){
 const people=g.members||[g]
 let shield=people.some(p=>p.used==='Firewall'),zero=people.some(p=>p.used==='Zero Day')
 const boost=new Set(people.flatMap(p=>p.boost))
 let gain=0
 // Sort rarest first for consistent team scoring, independent of join order.
 const hits=[...g.hits].sort((a,b)=>counts[a]-counts[b]||a-b)
 hits.forEach((i,index)=>{
 const n=counts[i]
 let pts=n===1?o.solo:Math.floor(o.pool/(o.split?n:1))
 if(r.mode==='Zero Day'&&n>1)return
 if(shield&&n>1){pts=Math.max(pts,o.solo);shield=false}
 if(o.rarity)pts=Math.floor(pts*({Legendary:2,Epic:1.75,Rare:1.5,Uncommon:1.25,Common:1})[rank(n)])
 if(r.mode==='Network Storm')pts+=index*10
 if(zero&&n===1){pts*=2;zero=false}
 if(boost.has(i))pts*=2
 gain+=pts
 })
 gain=(gain*multiplier+arena.extra(r,g,people))*(r.twist==='Double points'?2:1)+Math.max(...people.map(p=>p.bonus))-people.reduce((s,p)=>s+p.miss.length*o.penalty,0)
 if(r.teams){r.points[g.tint]+=gain;r.gains[g.tint]=gain}
 else{g.gain=gain;g.score+=gain}
 }
 for(const p of r.players){
 p.badges=[...new Set([...(p.badges||[]),...(p.hits.some(i=>counts[i]===1)?['Solo signal']:[]),...(p.hits.length>=5?['Packet ace']:[]),...(p.hits.length===counts.length?['Clean sweep']:[])])]
 }
 arena.settle(r)
 if(r.hp===0)r.victoryAt=Date.now()+1400
 r.phase='review';r.pending=[]
 r.counts=counts
 const wrong=new Map()
 for(const p of r.players)for(const word of p.miss)wrong.set(word,(wrong.get(word)||0)+1)
 r.log.push({round:r.i+1,prompt:q.prompt,mode:roundLabel(r),
 missed:q.answers.filter((_,i)=>!counts[i]).map(a=>a[0]),
 improvements:[...wrong].filter(([,n])=>n>=2).sort((a,b)=>b[1]-a[1]).slice(0,30).map(([word,n])=>({word,n,target:q.answers[recommend(q,word)]?.[0]})),
 wrong:[...wrong].sort((a,b)=>b[1]-a[1]).slice(0,15),
 entries:r.players.filter(p=>!p.out||p.out===r.i+1).map(p=>({name:p.name,team:squads[p.team]||'',correct:p.hits.length,unique:p.hits.filter(i=>counts[i]===1).length,incorrect:p.miss.length,points:r.teams?null:p.gain}))})
}
function roundLabel(r){
 const o=r.options
 return [o.format==='Tournament'?'Game '+r.game:o.format!=='Classic'?o.format:null,r.mode,r.twist,r.hp!=null?r.hp+' HP':null].filter(Boolean).join(' · ')
}
function controls(r,b,p,host){
 const a=b.action,live=r.phase==='live',paused=r.phase==='paused'
 if(a==='poll')return false
 if(a==='join')return false
 if(b.round!==r.i+1||b.attempt!==r.attempt)return false
 if(a==='power'&&live&&p&&!p.out){power(r,p,b.power);return true}
 if(!host)return false
 if(a==='lock'){r.locked=!!b.locked;return true}
 if(a==='remove'&&['lobby','paused','review'].includes(r.phase)){
 check(r.phase==='lobby'||r.players.length>1,'Keep at least one player.')
 check(r.phase==='lobby'||r.options.format!=='Head-to-head','Both duelists must stay until the match ends.')
 check(r.phase==='lobby'||r.players.some(x=>x.name!==b.target&&!x.out),'Keep an active player.')
 r.players=r.players.filter(x=>x.name!==b.target)
 const active=new Set(r.players.map(x=>x.id))
 r.pending=r.pending.map(e=>({...e,by:e.by.filter(x=>active.has(x))})).filter(e=>e.by.length)
 return true
 }
 if(a==='adjust'&&['lobby','paused','review'].includes(r.phase)){
 const g=units(r).find(x=>x.name===b.target)
 check(g&&Number.isInteger(b.delta)&&Math.abs(b.delta)<=100000,'Choose a competitor and a whole-number change.')
 if(r.teams)r.points[g.tint]+=b.delta
 else g.score+=b.delta
 return true
 }
 if(a==='pause'&&live){r.freeze=Date.now();r.phase='paused';return true}
 if(a==='resume'&&paused){
 const elapsed=Date.now()-r.freeze
 r.end+=elapsed;for(const x of r.players)if(x.until)x.until+=elapsed
 r.hillAt=Date.now();r.phase='live';r.freeze=0;return true
 }
 if(a==='restart'&&(live||paused||r.phase==='judge')){start(r,true);return true}
 if(a==='skip'&&(live||paused||r.phase==='judge')){
 r.log.push({round:r.i+1,prompt:r.deck[r.i].prompt,mode:roundLabel(r),skipped:true,missed:[],entries:[],wrong:[]})
 r.phase='review';r.pending=[];r.counts=[];r.gains.fill(0);r.freeze=0
 for(const x of r.players){x.hits=[];x.gain=0}
 return true
 }
 if(a==='next'&&['lobby','review'].includes(r.phase)&&r.players.length){
 if(r.phase==='lobby'&&['Head-to-head','Elimination'].includes(r.options.format))check(r.players.length>=2,'At least two players are required.')
 if(r.phase==='review'&&arena.done(r))r.phase='final'
 else {
  if(r.i+1===r.deck.length)r.i=-1
  start(r)
 }
 return true
 }
 if(a==='end'&&live){closeRound(r);return true}
 if(a==='judge'&&r.phase==='judge'){judge(r,b.choices);return true}
 return false
}
function report(r){
 const all=new Map()
 for(const log of r.log)for(const row of log.entries){
 const x=all.get(row.name)||{name:row.name,team:row.team,correct:0,incorrect:0,unique:0,rounds:0}
 for(const k of ['correct','incorrect','unique'])x[k]+=row[k]
 x.rounds++;all.set(row.name,x)
 }
 return {settings:{options:r.options,source:r.source,remember:r.remember,review:r.review,challenges:r.challenges,teams:r.teams,seconds:r.seconds},log:r.log,stats:[...all.values()].map(x=>({...x,score:r.teams?null:r.players.find(p=>p.name===x.name)?.score??null})),
 standings:units(r).map(g=>({name:g.name,score:g.score})),deck:r.deck}
}
function view(r,id){
 const host=r.host===id,me=r.players.find(p=>p.id===id),q=r.deck[r.i],show=['review','final'].includes(r.phase)
 check(host||me,'Session expired. Return home.')
 const judging=host&&r.phase==='judge',hidden=r.mode==='Blackout'&&!host&&!show
 const skip=show&&!!r.log.at(-1)?.skipped
 return {...arena.snapshot(r,me,show,skip),victory:r.victoryAt?{at:r.victoryAt,elapsed:Date.now()-r.victoryAt}:undefined,host,teams:r.teams,team:squads[me?.team],review:r.review,challenges:r.challenges,badges:me?.badges,
 options:r.options,locked:r.locked,mode:r.mode,attempt:r.attempt,skip,hidden,
 notice:host?r.notice:undefined,roster:host?r.players.map(x=>x.name):undefined,
 used:me?.used,hint:me?.hint,boostLeft:Math.max(0,(me?.until||0)-(r.freeze||Date.now())),bonus:me?.bonus,
 eligible:me&&r.challenges&&r.phase==='live'?me.miss.filter(w=>!r.pending.some(e=>norm(e.word)===w&&e.by.includes(id))):undefined,
 pending:judging?r.pending.map(e=>({word:e.word,n:e.by.length,recommended:recommend(q,e.word)})):undefined,
 bank:judging?q.answers.map(a=>a[0]):undefined,
 phase:r.phase,round:r.i+1,total:r.deck.length,prompt:q?.prompt,seconds:r.duration||r.seconds,left:Math.max(0,r.end-(r.freeze||Date.now())),name:me?.name,found:me?.hits.map(i=>q.answers[i][0]),
 players:(r.phase==='lobby'?r.players:units(r)).map(g=>({name:g.name,team:squads[g.team],members:g.members?.map(m=>m.name),icon:g.icon||0,tint:g.tint||0,badges:g.badges||[],n:hidden?null:g.hits.length,score:g.score,gain:g.gain,out:g.out,gameScore:r.game?g.score-g.base:undefined,held:r.options.format==='King of the Hill'&&!hidden?Math.floor((g.held||0)/1000):undefined})).sort((a,b)=>Number(!!a.out)-Number(!!b.out)||b.score-a.score),
 results:show&&!skip?q.answers.map(([word],i)=>({word,count:r.counts[i],rank:rank(r.counts[i]),mine:me?.hits.includes(i)})):[]}
}
async function create(b,res){
 teacher(b.auth)
 const deck=cleanDeck(b.deck),seconds=b.seconds
 check(Number.isInteger(seconds)&&seconds>=10&&seconds<=300,'Use 10–300 seconds.')
 const id=key(),teams=[2,3,4,5,6].includes(b.teams)?b.teams:0
 for(let n=0;n<5;n++){
 const code=String(randomInt(100000,1000000))
 const r={version:3,match:key(),options:settings(b.options),teams,points:Array(teams).fill(0),gains:Array(teams).fill(0),
 source:typeof b.source==='string'?b.source:'',remember:!!b.source&&b.remember===true,changes:[],log:[],locked:false,attempt:0,
 challenges:b.challenges===true&&b.review!==true,review:b.review===true,pending:[],host:id,deck,seconds,phase:'lobby',players:[],i:-1,end:0}
 check(!teams||r.options.format==='Classic','Choose Individual for competition formats.')
 if(await save('pp:'+code,url?null:undefined,JSON.stringify(r)))return res.json({...view(r,id),id,code})
 }
 throw Error('Retry room creation.')
}
const match=require('../lib/grading')
function recommend(q,word){
 const result=match(q.answers,word,'Forgiving')
 return result?.index
}
function submit(r,p,answer,original){
 check(typeof answer==='string'&&answer.length<=60&&norm(answer),'Enter a term.')
 const groups=r.deck[r.i].answers
 const result=match(groups,answer,r.options.tolerance)
 const i=result?.index
 if(result?.credit){
 if(p.hits.includes(i))return 'Already captured.'
 hit(r,p,i);return 'Packet captured!'
 }
 if(p.miss.includes(norm(answer)))return 'Already submitted.'
 if(p.miss.length>=100)return 'Submission limit reached.'
 if(original!==true&&result&&!p.hits.includes(i)){
  const suggestion=groups[i][0]
  if(suggestion)return {suggestion}
 }
 p.miss.push(norm(answer));p.chain=0
 if(!r.review)return 'Outside this answer bank. Try again.'
 return queueReview(r,p,answer)
}
function queueReview(r,p,answer){
 let entry=r.pending.find(e=>norm(e.word)===norm(answer))
 if(entry?.by.includes(p.id))return 'Already sent for review.'
 if((!entry&&r.pending.length>=80)||r.pending.filter(e=>e.by.includes(p.id)).length>=8)return 'Review queue full. Try a bank term.'
 if(!entry){entry={word:answer.trim(),by:[]};r.pending.push(entry)}
 entry.by.push(p.id);return 'Sent for teacher review.'
}
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 try{
 check(req.method==='POST')
 check(url&&token||process.env.PACKET_LOCAL==='yes'&&!process.env.VERCEL,'Connect Upstash Redis in Vercel and redeploy.')
 const b=req.body,{action,code,name}=b
 let id=b.id
 if(action==='ready')return res.json({configured:/^\d{8,32}$/.test(pin)})
 if(action==='login')return res.json(await login(req))
 if(['library','saveBank','deleteBank','eraseHistory'].includes(action))return res.json(await library(b))
 if(action==='create')return await create(b,res)
 check(typeof code==='string'&&/^\d{6}$/.test(code),'Enter a six-digit room code.')
 const k='pp:'+code
 for(let t=0;t<44;t++){
 const raw=await (action==='poll'?pollRead(k):get(k));check(raw,'Room missing or expired.')
 const r=JSON.parse(raw),p=r.players.find(x=>x.id===id),host=r.host===id
 check(r.version===3,'Room missing or expired.')
 arena.tick(r)
 let dirty=false,message='',suggestion
 if(action==='join'){
 check(!r.locked,'Lobby locked by the host.')
 check(['lobby','review'].includes(r.phase),'Join in the lobby or between rounds.')
 check(typeof name==='string'&&/^[\p{L}\p{N} _-]{1,18}$/u.test(name)&&name.trim(),'Use a short nickname.')
 check(r.phase==='lobby'||!['Elimination','Head-to-head','Tournament'].includes(r.options.format),'This competition has already started.')
 check(r.options.format!=='Head-to-head'||r.players.length<2,'Both duel slots are taken.')
 check(r.players.length<40&&!r.players.some(x=>norm(x.name)===norm(name))&&!r.log.some(l=>l.entries.some(e=>norm(e.name)===norm(name))),'Name taken or room full.')
 const pick=n=>Number.isInteger(n)&&n>=0&&n<6?n:0
 const sizes=r.points.map((_,i)=>r.players.filter(x=>x.team===i).length)
 id=key();r.players.push({id,team:r.teams?sizes.indexOf(Math.min(...sizes)):undefined,icon:pick(b.icon),tint:pick(b.tint),name:name.trim(),score:0,hits:[],gain:0});dirty=true
 }else{
 check(host||p,'Session expired.')
 if(action==='report'){check(host);return res.json(report(r))}
 if(r.phase==='live'&&Date.now()>=r.end){closeRound(r);dirty=true}
 else if(action==='challenge'&&p&&!p.out&&r.challenges&&r.phase==='live'&&b.round===r.i+1&&b.attempt===r.attempt){
 check(typeof b.answer==='string'&&p.miss.includes(norm(b.answer)),'Challenge only your own rejected guesses.')
 message=queueReview(r,p,norm(b.answer));dirty=message==='Sent for teacher review.'
 }
 else if(action==='guess'&&p&&!p.out&&r.phase==='live'&&b.round===r.i+1&&b.attempt===r.attempt){
 const result=submit(r,p,b.answer,b.original)
 if(result.suggestion){suggestion=result.suggestion;message='Did you mean '+suggestion+'?'}
 else {message=result;dirty=!message.startsWith('Already')&&!message.startsWith('Submission limit')}
 }else dirty=controls(r,b,p,host)
 }
 if(!dirty||await save(k,raw,JSON.stringify(r))){
 if(dirty&&r.phase==='final')try{await archive(r)}catch{r.notice='Summary could not be saved. Export your session report.'}
 if(dirty&&host&&action==='judge'&&r.phase==='review')try{await learn(r)}catch(e){r.notice=e.message}
 return res.json({...view(r,id),code,id,message,suggestion})
 }
 await new Promise(done=>setTimeout(done,8+Math.random()*Math.min(350,65+t*32)))
 }
 throw Error('Busy room. Try again.')
 }catch(e){res.status(400).json({error:e.message})}
}