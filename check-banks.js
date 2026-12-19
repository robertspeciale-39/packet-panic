const fs=require('node:fs'), assert=require('node:assert/strict')
const html=fs.readFileSync(__dirname+'/public/index.html','utf8')
const {parse,csv,asRows}=new Function(html.slice(html.indexOf('function parse(text)'),html.indexOf('function load(text)'))+html.slice(html.indexOf('function csv(rows'),html.indexOf('function download('))+';return {parse,csv,asRows}')()
process.env.PACKET_LOCAL='yes'
process.env.TEACHER_PIN=String(require('node:crypto').randomInt(10000000,99999999))
delete process.env.UPSTASH_REDIS_REST_URL
delete process.env.KV_REST_API_URL
const game=require('./api/game')
async function call(action,b={}){
 let r
 await game({method:'POST',body:{action,...b}},{status(){return this},setHeader(){},json(v){r=v}})
 assert(!r.error,r.error)
 return r
}
async function verify(){
 const {auth}=await call('login',{pin:process.env.TEACHER_PIN})
 const {catalog}=await call('library',{auth})
 assert.equal(catalog.length,13)
 const family=catalog.find(p=>p.title==='Family Geography')
 assert.deepEqual(parse(fs.readFileSync(__dirname+'/Packet-Panic-Family-Geography.csv','utf8')),family.deck)
 const unique=new Set()
 let total=0,forms=0
 for(const {title,deck,sections} of catalog){
 assert.equal(deck.length,30)
 assert.equal(sections.length,3)
 assert.deepEqual(parse(csv(asRows(deck))),deck)
 const h=await call('create',{auth,deck,seconds:30}), {code}=h
 const p=await call('join',{name:'TestPlayer',code})
 for(const [i,q] of deck.entries()){
 assert(!unique.has(q.prompt),q.prompt)
 unique.add(q.prompt)
 assert(q.answers.length>=20,q.prompt)
 const live=await call('next',{id:h.id,code,round:i,attempt:i})
 assert.equal(live.prompt,q.prompt)
 const b={code,round:i+1,attempt:live.attempt}
 for(const group of q.answers){
 total++
 for(const [j,answer] of group.entries()){
 forms++
 const guess=await call('guess',{...b,id:p.id,answer})
 assert.equal(guess.message,j?'Already captured.':'Packet captured!',q.prompt+' '+answer)
 }
 }
 const end=await call('end',{...b,id:h.id})
 assert.equal(end.players[0].gain,150*q.answers.length)
 }
 const final=await call('next',{id:h.id,code,attempt:30,round:30})
 assert.equal(final.phase,'final')
 console.log(title,deck.length)
 }
 console.log('Verified',unique.size,'rounds',total,'groups',forms,'spellings')
}
verify()