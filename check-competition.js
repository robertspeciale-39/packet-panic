const assert=require('node:assert/strict')
process.env.PACKET_LOCAL='yes'
process.env.TEACHER_PIN='12345678'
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
 const {auth}=await call('login',{pin:process.env.TEACHER_PIN})
 let now=Date.now()
 Date.now=()=>now
 const answers=[...'abcdefgh'].map(x=>[x])
 async function setup(format,options={},rounds=2,n=2,settings={}){
  const deck=Array.from({length:rounds},(_,i)=>({prompt:'Round '+i,answers}))
  const h=await call('create',{auth,deck,seconds:30,options:{format,...options},...settings})
  const roster=[h]
  for(let i=1;i<=n;i++)roster.push(await call('join',{code:h.code,name:'P'+i}))
  return async(action,i=0,data={},reject=false)=>{
   const result=await call(action,{code:h.code,id:roster[i].id,round:h.round,attempt:h.attempt,...data},reject)
   if(!reject){h.round=result.round;h.attempt=result.attempt}
   return result
  }
 }
 let play=await setup('Tournament',{games:2},1)
 assert.equal((await play('next')).game,1)
 await play('guess',1,{answer:'a'})
 assert.equal((await play('end')).done,false)
 await play('join',0,{name:'Late'},true)
 const second=await play('next')
 assert.equal(second.game,2);assert.equal(second.players[0].gameScore,0)
 await play('guess',1,{answer:'b'})
 await play('end')
 const final=await play('next')
 assert.equal(final.phase,'final');assert.equal(final.players[0].score,300)
 assert.equal((await play('report')).log.length,2)
 play=await setup('Head-to-head')
 await play('join',0,{name:'Third'},true)
 assert.equal((await play('next')).seconds,15)
 now+=16000
 assert.equal((await play('guess',1,{answer:'a'})).phase,'review')
 play=await setup('King of the Hill')
 await play('next')
 await play('guess',1,{answer:'a'})
 now+=3000
 await play('pause');now+=15000;await play('resume')
 await play('guess',2,{answer:'a'})
 now+=4000
 assert.equal((await play('end')).players[0].gain,80)
 play=await setup('Elimination',{},3,3)
 await play('next');await play('guess',1,{answer:'a'});await play('guess',2,{answer:'b'})
 assert.equal((await play('end')).players[2].out,1)
 await play('next')
 const spectator=await play('guess',3,{answer:'c'})
 assert(spectator.spectator);assert.deepEqual(spectator.found,[])
 await play('guess',2,{answer:'a'})
 assert((await play('end')).done)
 assert.equal((await play('next')).players[0].name,'P2')
 play=await setup('Breach the Firewall',{damage:1000},3,2,{review:true})
 await play('next')
 assert.equal((await play('guess',1,{answer:'a'})).hp,8500)
 assert.equal((await play('guess',2,{answer:'a'})).hp,8000)
 assert.equal((await play('guess',2,{answer:'wrong'})).hp,8500)
 assert.equal((await play('end')).phase,'judge')
 assert.equal((await play('judge',0,{choices:[1]})).hp,6500)
 await play('next');await play('guess',1,{answer:'a'})
 assert.equal((await play('restart')).hp,6500)
 for(const answer of 'abcde')await play('guess',1,{answer})
 const provisional=await play('poll',1)
 assert.equal(provisional.hp,0);assert(!provisional.victory)
 const win=await play('end')
 assert.equal(win.hp,0);assert(win.victory.elapsed<0)
 now+=2000
 const student=await play('poll',1)
 assert.equal(student.victory.at,win.victory.at)
 assert.equal(student.victory.elapsed,win.victory.elapsed+2000)
 const results=await play('next')
 assert.equal(results.phase,'final');assert.equal(results.victory.at,win.victory.at)
 play=await setup('Classic',{streaks:true,bounty:true})
 const live=await play('next')
 assert(!live.bounty&&live.hasTarget)
 for(const answer of 'abcdefgh')await play('guess',1,{answer})
 const review=await play('end')
 assert(review.bounty);assert.equal(review.players[0].gain,1550)
 play=await setup('Classic',{mystery:true})
 const first=await play('next')
 assert(first.twist);assert.equal((await play('restart')).twist,first.twist)
 await play('skip');assert.notEqual((await play('next')).twist,first.twist)
 console.log('PASS: tournament, duel, timed hill, elimination, firewall, streaks, bounties, mystery')
}
main()
