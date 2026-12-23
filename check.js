const assert=require('node:assert/strict')
const {randomInt}=require('node:crypto')
process.env.PACKET_LOCAL='yes'
process.env.TEACHER_PIN=String(randomInt(10000000,99999999))
delete process.env.UPSTASH_REDIS_REST_URL
delete process.env.KV_REST_API_URL
const server=require('./api/game')
async function call(action,b={},reject=false){
 let x
 await server({method:'POST',body:{action,...b}},{setHeader(){},status(){return this},json(v){x=v}})
 if(reject)assert(x.error,action+' should fail')
 else assert(!x.error,action+' '+x.error)
 return x
}
async function main(){
 const deck=[{prompt:'sample',answers:'abcdef'.split('').map(x=>[x])}]
 const base={seconds:30,deck}
 await call('create',base,true);await call('library',{},true)
 await call('login',{pin:'0'},true)
 const {auth}=await call('login',{pin:process.env.TEACHER_PIN})
 {
 const answers=[['Rocky Mountains','Rockies'],['Everest'],['Great Plains'],['Great Basin'],['DNS'],['Port 443']]
 const h=await call('create',{auth,seconds:30,review:true,deck:[{prompt:'Test',answers}]})
 const p=await call('join',{code:h.code,name:'Tester'})
 await call('next',{code:h.code,id:h.id,round:0,attempt:0})
 const guess=answer=>call('guess',{code:p.code,id:p.id,round:1,attempt:1,answer})
 for(const word of [' rocky ','Rockeis','Rockiesx','Rockis','Rockiez']){
 const r=await guess(word)
 assert.equal(r.suggestion,'Rocky Mountains');assert.deepEqual(r.found,[])
 }
 assert.deepEqual((await guess('Rocky Mountains')).found,['Rocky Mountains'])
 for(const word of ['Great','DMS','Port 444','Rocky','Rockies'])assert.equal((await guess(word)).suggestion,undefined)
 assert.equal((await guess('Evrest')).suggestion,'Everest')
 assert.equal((await call('guess',{code:p.code,id:p.id,round:1,attempt:1,answer:'Evrest',original:true})).message,'Sent for teacher review.')
 }
 {
 const match=require('./lib/grading')
 const groups=[['Firewall'],['VPN'],['Switch'],['City'],['Everest'],['Encryption']]
 assert.equal(match(groups,'firewalls','Strict'),undefined)
 assert.equal(match(groups,'Firewal','Strict'),undefined)
 for(const [word,index] of [['firewalls',0],['virtual private network',1],['switches',2],['cities',3]]){
  const found=match(groups,word)
  assert(found.credit);assert.equal(found.index,index)
 }
 assert(!match(groups,'enkription','Standard'))
 assert.equal(match(groups,'enkription','Forgiving').index,5)
 assert(!match([['Port 443'],['DNS']],'Port 444','Forgiving'))
 assert(!match([['USA'],['US']],'United States'))
 assert.equal(match([['USA'],['US']],'US').index,1)
 const h=await call('create',{auth,seconds:30,challenges:true,options:{tolerance:'Strict',penalty:10},deck:[{prompt:'Sample',answers:groups}]})
 const players=await Promise.all(['First','Second'].map(name=>call('join',{code:h.code,name})))
 await call('next',h)
 const [host,a,b]=[h,...players].map(x=>({id:x.id,code:h.code,round:1,attempt:1}))
 const miss=await call('guess',{...a,answer:'Firewal'})
 assert.deepEqual(miss.eligible,['firewal'])
 await call('challenge',{...b,answer:'Firewal'},true)
 assert.deepEqual((await call('challenge',{...a,answer:'Firewal'})).eligible,[])
 await call('challenge',{...a,answer:'Firewal'})
 for(const p of [a,b])await call('guess',{...p,answer:'Switches'})
 const judge=await call('end',host)
 assert.deepEqual(judge.pending,[{word:'firewal',n:1,recommended:0}])
 assert(!(await call('poll',b)).pending)
 await call('judge',{...host,choices:[0]})
 const report=await call('report',host)
 assert.equal(report.settings.options.tolerance,'Strict')
 assert.equal(report.stats.find(x=>x.name==='First').score,140)
 assert.deepEqual(report.log[0].improvements,[{word:'switches',n:2,target:'Switch'}])
 }
 const save=await call('saveBank',{auth,deck,title:'Alpha',subject:'OSi'})
 const bank=save.banks[0]
 await call('deleteBank',{auth,bankId:bank.id,rev:'stale'},true)
 await call('deleteBank',{auth,bankId:bank.id,rev:bank.rev})
 for(const [mode,options,expected] of [
 ['Classic',{},200],['Classic',{rarity:true},387],['Classic',{pool:30,solo:90,penalty:10,split:false},110],
 ['Overclock',{},400],['Sudden Death',{},200],['Zero Day',{},150],['Network Storm',{},210],['Blackout',{},200],['Final Boss',{},600]
 ]){
 const h=await call('create',{auth,...base,options:{mode,...options}})
 const host={code:h.code,id:h.id,round:0,attempt:0}
 const [a,b,c]=await Promise.all(['Byte_test_8721','Patch_test_5493','Spare'].map(name=>call('join',{code:h.code,name})))
 await call('report',a,true)
 await call('lock',{...host,locked:true})
 await call('join',{code:h.code,name:'extra'},true)
 await call('remove',{...host,target:'Spare'});await call('poll',c,true)
 const live=await call('next',host)
 assert.equal(live.seconds,mode==='Sudden Death'?15:30)
 for(const x of [a,b,host]){x.round=1;x.attempt=1}
 assert.equal((await call('pause',a)).phase,'live')
 await call('pause',host)
 assert.equal((await call('guess',{...a,answer:'a'})).found.length,0)
 await call('resume',host)
 for(const answer of ['a','b','no','no'])await call('guess',{...a,answer})
 const student=await call('guess',{...b,answer:'a'})
 if(mode==='Blackout')assert(student.players.every(g=>g.n===null))
 const round=await call('end',host)
 assert.equal(round.players.find(x=>x.name==='Byte_test_8721').gain,expected,mode)
 await call('adjust',{...host,target:'Byte_test_8721',delta:7})
 const final=await call('next',host)
 assert.equal(final.players[0].score,expected+7)
 const report=await call('report',host)
 assert.equal(report.stats[0].incorrect,1)
 }
 for(const power of ['Firewall','Overclock','Zero Day','Redundancy','Packet Sniffer']){
 const h=await call('create',{auth,...base,options:{powers:[power]}})
 const {code}=h
 const a=await call('join',{code,name:'Byte_test_8721'}),b=await call('join',{code,name:'Patch_test_5493'})
 await call('next',h)
 for(const x of [a,b,h]){x.round=x.attempt=1}
 for(const answer of ['a','b'])await call('guess',{...a,answer})
 if(power!=='Redundancy'){
 const result=await call('power',{...a,power})
 if(power==='Packet Sniffer')assert(result.hint)
 await call('power',{...a,power},true)
 }
 for(const answer of ['c','d','e'])await call('guess',{...a,answer})
 await call('guess',{...b,answer:'a'})
 const x=await call('end',h)
 assert.equal(x.players[0].gain,650+({'Firewall':100,'Overclock':450,'Zero Day':150,'Redundancy':50,'Packet Sniffer':0})[power],power)
 }
 const h2=await call('create',{auth,...base})
 const testPlayer=await call('join',{code:h2.code,name:'Test'})
 await call('next',h2)
 h2.round=h2.attempt=1
 const clock=Date.now
 try{
 const paused=await call('pause',h2)
 Date.now=()=>clock()+40000
 const frozen=await call('poll',h2)
 assert.equal(frozen.left,paused.left)
 const back=await call('resume',h2)
 assert(back.left>29000)
 Date.now=()=>clock()+75000
 assert.equal((await call('poll',h2)).phase,'review')
 }finally{Date.now=clock}
 const lib=await call('library',{auth})
 assert.equal(lib.history.length,9)
 assert(!/Byte_test_8721|Patch_test_5493/.test(JSON.stringify(lib)))
 const h=await call('create',{auth,...base,teams:4,review:true})
 const all=await Promise.all(Array.from({length:40},(_,i)=>call('join',{code:h.code,name:'Player'+i})))
 await call('next',h)
 for(const x of [h,...all])x.round=x.attempt=1
 for(const answer of ['a','test'])await Promise.all(all.map(p=>call('guess',{...p,answer})))
 const judge=await call('end',h)
 assert.equal(judge.pending[0].n,40)
 assert(!(await call('poll',all[0])).pending)
 const end=await call('judge',{...h,choices:[-2]})
 assert(end.players.every(x=>x.score===50))
 console.log('PASS: teacher gate, saved banks, scoring, powers, moderation, class privacy, 40-player concurrency')
}
main()