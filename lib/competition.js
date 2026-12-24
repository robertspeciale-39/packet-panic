const {randomInt}=require('node:crypto')
const formats=['Classic','Tournament','Head-to-head','King of the Hill','Elimination','Breach the Firewall']
function settings(o){
 return {format:formats.includes(o.format)?o.format:'Classic',games:[2,3,5].includes(o.games)?o.games:3,
 streaks:o.streaks===true,bounty:o.bounty===true,mystery:o.mystery===true,repair:o.repair!==false,
 damage:[50,100,250,500,1000].includes(o.damage)?o.damage:100}
}
function begin(r,restart){
 const o=r.options
 if(!restart){
  r.target=o.bounty?randomInt(r.deck[r.i].answers.length):null
  r.twist=o.mystery?['Double points','Triple bounty','Speed burst','Chain reaction'].filter(t=>t!==r.twist)[randomInt(r.twist?3:4)]:null
  if(r.twist==='Triple bounty'&&!o.bounty)r.target=randomInt(r.deck[r.i].answers.length)
  if(o.format==='Tournament'&&r.i===0){
   r.game=(r.game||0)+1
   for(const p of r.players)p.base=p.score
  }
 }
 if(o.format==='Head-to-head')r.duration=Math.min(15,r.duration)
 if(r.twist==='Speed burst')r.duration=Math.max(8,Math.floor(r.duration/2))
 if(o.format==='King of the Hill')r.hillAt=Date.now()
 for(const p of r.players){p.held=0;p.combo=0}
}
function leader(r){
 const list=r.players.filter(p=>!p.out).sort((a,b)=>b.hits.length-a.hits.length)
 if(list[0]?.hits.length>0&&list[0].hits.length!==list[1]?.hits.length)return list[0]
}
function tick(r){
 if(r.options.format!=='King of the Hill'||r.phase!=='live')return
 const now=Math.min(Date.now(),r.end),king=leader(r)
 if(king)king.held+=Math.max(0,now-r.hillAt)
 r.hillAt=now
}
function combo(r,p){
 if((r.options.streaks||r.twist==='Chain reaction')&&p.chain%3===0)p.combo+=r.twist==='Chain reaction'?150:75
}
function extra(r,g,people){
 return Math.max(...people.map(p=>p.combo||0))+
 (g.hits.includes(r.target)?(r.twist==='Triple bounty'?600:200):0)+
 (r.options.format==='King of the Hill'?10*Math.floor(g.held/1000):0)
}
function health(r){
 if(r.hp===0)return 0
 if(!['live','paused','judge'].includes(r.phase))return r.hp??10000
 const counts=new Map()
 let misses=0
 for(const p of r.players){
  for(const i of p.hits)counts.set(i,(counts.get(i)||0)+1)
  misses+=p.miss.length
 }
 let damage=0
 for(const n of counts.values())damage+=n+(n===1?0.5:0)
 return Math.min(10000,Math.max(0,(r.hp??10000)-r.options.damage*(damage-(r.options.repair?misses/2:0))))
}
function settle(r){
 const f=r.options.format
 if(f==='Breach the Firewall')r.hp=health(r)
 if(f==='Elimination'){
  const active=r.players.filter(p=>!p.out)
  const low=Math.min(...active.map(p=>p.gain))
  if(active.some(p=>p.gain>low))for(const p of active)if(p.gain===low)p.out=r.i+1
 }
}
function done(r){
 const f=r.options.format
 return (f==='Elimination'&&r.players.filter(p=>!p.out).length<=1)||
 (f==='Breach the Firewall'&&r.hp===0)||
 (r.i+1===r.deck.length&&(f!=='Tournament'||r.game>=r.options.games))
}
function snapshot(r,me,show,skip){
 const f=r.options.format,wall=f==='Breach the Firewall'
 return {game:r.game,twist:r.twist,spectator:!!me?.out,combo:me?.combo,chain:me?.chain,
  hill:f==='King of the Hill'&&r.phase==='live'&&r.mode!=='Blackout'?leader(r)?.name:undefined,
  hp:wall?health(r):undefined,done:done(r),hasTarget:r.target!=null,
  bounty:show&&!skip&&r.target!=null?r.deck[r.i].answers[r.target][0]:undefined}
}
module.exports={settings,begin,tick,combo,extra,settle,done,snapshot}
