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
 if(r.review&&r.pending?.length){r.phase='judge';return}
 finish(r)
}
function judge(r,choices){
 check(Array.isArray(choices)&&choices.length===r.pending.length,'Refresh review and try again.')
 const q=r.deck[r.i]
 r.pending.forEach((entry,j)=>{
 const target=choices[j]
 check(Number.isInteger(target)&&target>=-2&&target<q.answers.length)
 if(target===-1)return
 const i=target===-2?q.answers.push([entry.word])-1:target
 for(const p of r.players)if(entry.by.includes(p.id)&&!p.hits.includes(i))p.hits.push(i)
 })
 finish(r)
}
function finish(r){
 if(!['live','judge'].includes(r.phase))return
 r.phase='review';r.pending=[]
 const groups=units(r)
 const counts=r.deck[r.i].answers.map((_,i)=>groups.filter(p=>p.hits.includes(i)).length)
 for(const g of groups){
 const gain=g.hits.reduce((n,i)=>n+(counts[i]===1?150:Math.floor(100/counts[i])),0)
 if(r.teams){r.points[g.tint]+=gain;r.gains[g.tint]=gain}
 else{g.gain=gain;g.score+=gain}
 }
 for(const p of r.players){
 p.badges=[...new Set([...(p.badges||[]),...(p.hits.some(i=>counts[i]===1)?['Solo signal']:[]),...(p.hits.length>=5?['Packet ace']:[]),...(p.hits.length===counts.length?['Clean sweep']:[])])]
 }
 r.counts=counts
}
function view(r,id){
 const host=r.host===id,me=r.players.find(p=>p.id===id),q=r.deck[r.i],show=['review','final'].includes(r.phase)
 check(host||me,'Session expired. Return home.')
 const judging=host&&r.phase==='judge'
 return {host,teams:r.teams,team:squads[me?.team],review:r.review,badges:me?.badges,
 pending:judging?r.pending.map(e=>({word:e.word,n:e.by.length})):undefined,
 bank:judging?q.answers.map(a=>a[0]):undefined,
 phase:r.phase,round:r.i+1,total:r.deck.length,prompt:q?.prompt,seconds:r.seconds,left:Math.max(0,r.end-Date.now()),name:me?.name,found:me?.hits.map(i=>q.answers[i][0]),players:(r.phase==='lobby'?r.players:units(r)).map(p=>({name:p.name,team:squads[p.team],members:p.members?.map(m=>m.name),icon:p.icon||0,tint:p.tint||0,badges:p.badges||[],n:p.hits.length,score:p.score,gain:p.gain})).sort((a,b)=>b.score-a.score),results:show?q.answers.map(([word],i)=>({word,count:r.counts[i],mine:me?.hits.includes(i)})):null}
}
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 try{
 check(req.method==='POST')
 check(url&&token||process.env.PACKET_LOCAL==='yes'&&!process.env.VERCEL,'Connect Upstash Redis in Vercel and redeploy.')
 let {action,code,id,name,deck,seconds,answer}=req.body
 if(action==='create'){
 validate(deck);check([30,45,60,90].includes(seconds))
 id=key()
 for(let n=0;n<5;n++){
 code=String(randomInt(100000,1000000))
 const teams=[2,3,4,5,6].includes(req.body.teams)?req.body.teams:0
 const r={teams,points:Array(teams).fill(0),gains:Array(teams).fill(0),review:req.body.review===true,pending:[],host:id,deck,seconds,phase:'lobby',players:[],i:-1,end:0}
 if(await save('pp:'+code,url?null:undefined,JSON.stringify(r)))return res.json({...view(r,id),id,code})
 }
 throw Error('Retry room creation.')
 }
 check(typeof code==='string'&&/^\d{6}$/.test(code),'Enter a six-digit room code.')
 const k='pp:'+code
 for(let t=0;t<44;t++){
 let raw=await (action==='poll'?pollRead(k):get(k));check(raw,'Room missing or expired.')
 let r=JSON.parse(raw),p=r.players.find(x=>x.id===id),host=r.host===id,dirty=false,message=''
 if(r.phase==='live'&&Date.now()>=r.end){closeRound(r);dirty=true}
 if(action==='join'){
 check(['lobby','review'].includes(r.phase),'Join in the lobby or between rounds.')
 check(typeof name==='string'&&/^[\p{L}\p{N} _-]{1,18}$/u.test(name)&&name.trim(),'Use a short nickname.')
 check(r.players.length<40&&!r.players.some(x=>norm(x.name)===norm(name)),'Name taken or room full.')
 const pick=(n,max)=>Number.isInteger(n)&&n>=0&&n<max?n:0
 id=key();r.players.push({id,team:r.teams?r.players.length%r.teams:undefined,icon:pick(req.body.icon,6),tint:pick(req.body.tint,6),name:name.trim(),score:0,hits:[],gain:0});dirty=true
 }else{
 check(host||p,'Session expired.')
 if(action==='next'&&host&&['lobby','review'].includes(r.phase)&&r.players.length&&req.body.round===r.i+1){
 if(r.i+1===r.deck.length)r.phase='final'
 else{r.pending=[];r.i++;r.phase='live';r.end=Date.now()+r.seconds*1000;for(let x of r.players){x.hits=[];x.gain=0}}
 dirty=true
 }
 if(action==='end'&&host&&req.body.round===r.i+1&&r.phase==='live'){closeRound(r);dirty=true}
 if(action==='judge'&&host&&r.phase==='judge'&&req.body.round===r.i+1){judge(r,req.body.choices);dirty=true}
 if(action==='guess'&&p&&r.phase==='live'&&req.body.round===r.i+1){
 check(typeof answer==='string'&&answer.length<=60)
 let i=r.deck[r.i].answers.findIndex(a=>a.some(s=>norm(s)===norm(answer)))
 if(i<0&&r.review&&norm(answer)){
 let entry=r.pending.find(e=>norm(e.word)===norm(answer))
 if(entry?.by.includes(id))message='Already sent for review.'
 else if((!entry&&r.pending.length>=80)||r.pending.filter(e=>e.by.includes(id)).length>=8)message='Review queue full. Try a bank term.'
 else{
 if(!entry){entry={word:answer.trim(),by:[]};r.pending.push(entry)}
 entry.by.push(id);dirty=true;message='Sent for teacher review.'
 }
 }
 else if(i<0)message='Outside this answer bank. Try again.'
 else if(p.hits.includes(i))message='Already captured.'
 else{p.hits.push(i);dirty=true;message='Packet captured!'}
 }
 }
 if(!dirty||await save(k,raw,JSON.stringify(r)))return res.json({...view(r,id),code,id,message})
 await new Promise(done=>setTimeout(done,8+Math.random()*Math.min(350,65+t*32)))
 }
 throw Error('Busy room. Try again.')
 }catch(e){res.status(400).json({error:e.message})}
}
