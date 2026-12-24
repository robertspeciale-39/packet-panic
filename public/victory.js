// Matrix Takeover. All animation times are relative to the shared breach event.
const takeover=(()=>{
 const dialog=document.createElement('dialog')
 dialog.id='takeover'
 dialog.setAttribute('aria-label','Firewall victory animation')
 dialog.innerHTML=`<canvas aria-label="Green code forms a smiling skull, then a checkmark. System compromised. Access granted."></canvas>
 <div class="takeControls">
 <button data-do="full">⛶ Fullscreen</button><button data-do="sound">Sound off</button>
 <button data-do="again">↻ Replay</button><button data-do="close">Skip ›</button>
 </div><div class="takeStatus" role="status"></div>`
 document.body.append(dialog)
 const screen=dialog.querySelector('canvas'),c=screen.getContext('2d')
 const button=k=>dialog.querySelector('[data-do="'+k+'"]')
 const status=dialog.querySelector('.takeStatus')
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const skull=[
 '         ##########         ',
 '      ################      ',
 '     ##################     ',
 '   ######################   ',
 '  ########################  ',
 '  ########################  ',
 ' ########################## ',
 ' ########################## ',
 ' ########################## ',
 ' ########################## ',
 ' ########################## ',
 ' ###      ########      ### ',
 ' ###       ######       ### ',
 ' ###        ####        ### ',
 ' ###        ####        ### ',
 ' ###        ####        ### ',
 ' ####      ######      #### ',
 '  ####    ###  ###    ####  ',
 '  ##########    ##########  ',
 '   #########    #########   ',
 '     ##################     ',
 '      ################      ',
 '      ################      ',
 '      ################      ',
 '       ##############       ',
 '        ############        ',
 '          ########          ']
 let seed=127
 function random(){seed=(seed*16807)%2147483647;return seed/2147483647}
 const cells=[]
 skull.forEach((row,y)=>[...row].forEach((bit,x)=>{
  if(bit!=='#')return
  const u=random(),v=random(),s=u<.34?u/.34:(u-.34)/.66
  const tx=u<.34?-9+s*6:-3+s*13,ty=u<.34?1+s*6:7-s*13
  cells.push({x:x-13.5,y:y-13,delay:random()*.45,from:random()*640,top:-random()*300,
   tx:Math.round(tx+(v-.5)*3),ty:Math.round(ty+(random()-.5)*3),tone:random()})
 }))
 const drops=Array.from({length:96},()=>({height:random()*560,speed:80+random()*200,len:8+Math.floor(random()*19)}))
 const glyphs='01ABCDEF+<>#%$'
 const clamp=n=>Math.max(0,Math.min(1,n))
 const ease=n=>{n=clamp(n);return n*n*(3-2*n)}
 function box(x,y,w,h,color){
  c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h)
 }
 function label(str,y,size,color,font='"Jersey 10",monospace'){
  c.font=size+'px '+font;c.textAlign='center';c.fillStyle=color;c.fillText(str,320,y,602)
 }
 function draw(t){
  const quiet=reduced.matches
  const ratio=Math.min(3,Math.max(1,Math.ceil(screen.clientWidth/640)))
  if(screen.width!==640*ratio){screen.width=640*ratio;screen.height=360*ratio}
  c.setTransform(ratio,0,0,ratio,0,0)
  box(0,0,640,360,'#010604')
  if(t<0)return
  if(t<.8){
   if(quiet||t%0.38<.25){c.shadowBlur=20;c.shadowColor='#00ff82';box(316,176,8,8,'#a4ffd0');c.shadowBlur=0}
   return
  }
  const clock=quiet?3.5:t
  c.font='bold 8px monospace';c.textAlign='center'
  const dim=1-.8*ease((t-2)/1.3)
  drops.forEach((d,i)=>{
   const pos=Math.floor(((d.height+(clock-.8)*d.speed)%600)/9)
   for(let n=0;n<d.len;n++){
    const y=(pos-n)*9
    if(y<0||y>360)continue
    c.globalAlpha=dim*(1-n/d.len)*clamp((t-.8)*3)
    c.fillStyle=n?'#13fb76':'#dbffed'
    c.fillText(glyphs[(i*23+n*5+Math.floor(clock*9)+pos)%glyphs.length],i*7,y)
   }
  })
  c.globalAlpha=1
  const morph=quiet?Number(t>=5):ease((t-4.65)/.72)
  const glitch=!quiet&&t>3.75&&t<4.55
  const size=9-3*morph
  const cy=174-66*ease((t-5.3)/.65)
  for(const cell of cells){
   const {x,y,from,top,delay,tone,tx,ty}=cell
   const a=quiet?Number(t>=2):ease((t-1.45-delay)/1.25)
   if(!a)continue
   const row=y+13
   const smile=t>=3.92&&morph<.35
   if(morph<.35&&((smile&&row===23-Math.floor(Math.abs(x)/3)&&Math.abs(x)<8)||
    (!smile&&row===23&&Math.abs(x)<5)||(row===24&&Math.abs(x)<6&&Math.floor(x)%3===0)))continue
   const shift=glitch&&Math.sin(row*2+Math.floor(t*18))>.66?Math.cos(row+t*28)*20:0
   const px=from*(1-a)+a*(320+size*(x*(1-morph)+tx*morph)+shift)
   const py=top*(1-a)+a*(cy+size*(y*(1-morph)+ty*morph))
   c.globalAlpha=a
   if(shift)box(px-9,py,8,7,'#00ebff')
   const bright=tone>.91||(!quiet&&Math.abs(row-(clock*22)%40)<1)
   box(px-size/2,py-size/2,Math.ceil(size)-1,Math.ceil(size)-1,bright?'#ddffed':tone>.25?'#42ff93':'#02b95b')
   if(morph<.1&&tone<.64){
    c.fillStyle='#075331';c.fillText((row+Math.floor(clock*5)+Math.floor(x)+40)%2,Math.round(px),Math.round(py+3))
   }
  }
  c.globalAlpha=1
  if(t>3.25&&t<4.68){
   for(const x of [258,366])box(x,172,18,t>3.92?5:10,'#60ff9c')
  }
  if(morph===1){
   for(let x=-9;x<=10;x++)for(let dy=-1;dy<=1;dy++){
    const y=7-Math.abs(x+3)+dy
    box(317+6*x,cy+6*y-3,5,5,dy===0?'#aeffcf':'#42ff93')
   }
  }
  if(t>5.3){
   c.globalAlpha=ease((t-5.3)/.3)
   label('SYSTEM COMPROMISED',200,23,'#79ffb1','monospace')
   if(t>6.05){
    c.globalAlpha=ease((t-6.05)/.25)
    c.shadowBlur=quiet?0:18;c.shadowColor='#00df6d'
    label('ACCESS GRANTED',267,84,'#c9ffdc')
    c.shadowBlur=0
    box(165,288,310,2,'#19e87b')
    label('P A C K E T   P A N I C   /   C L A S S   V I C T O R Y',315,11,'#69ed9d','monospace')
   }
   c.globalAlpha=1
  }
  for(let y=0;y<360;y+=4)box(0,y,640,1,'#00150928')
 }
 let frame,start,preview,enabled,owned=false,bus,seen='',playing=false
 function silence(){
  if(bus){bus.disconnect();bus=null}
 }
 function score(){
  silence()
  if(!enabled||!playing||!ac||ac.state!=='running')return
  bus=ac.createGain();bus.gain.value=.38;bus.connect(ac.destination)
  const offset=(performance.now()-start)/1000
  function note(at,hz,to,len,volume,wave='triangle'){
   if(at<offset-.03)return
   const time=ac.currentTime+Math.max(0,at-offset)
   const osc=ac.createOscillator(),gain=ac.createGain()
   osc.type=wave;osc.frequency.setValueAtTime(hz,time)
   osc.frequency.exponentialRampToValueAtTime(to,time+len)
   gain.gain.setValueAtTime(0,time);gain.gain.linearRampToValueAtTime(volume,time+.01)
   gain.gain.exponentialRampToValueAtTime(.0001,time+len)
   osc.connect(gain);gain.connect(bus);osc.start(time);osc.stop(time+len+.01)
  }
  for(const t of [.06,.44])note(t,880,660,.09,.14,'square')
  note(.8,145,39,2.3,.6,'sine')
  for(let i=0;i<31;i++)note(.82+i*.078,330+137*(i%7),220,.08,.05,'square')
  note(3.1,98,49,1.5,.55)
  for(let i=0;i<8;i++)note(3.78+i*.09,80+i*100,38,.085,.14,'sawtooth')
  note(4.64,110,1760,.75,.22)
  for(const [i,hz] of [392,494,587,784,988].entries())note(5.32+i*.18,hz,hz,1,.24)
  for(const hz of [98,196,294,392,494,784])note(6.14,hz,hz,1.78,.22)
 }
 function soundLabel(){
  button('sound').textContent=enabled?'◖ Sound on':'◖ Sound off'
  button('sound').setAttribute('aria-pressed',String(enabled))
 }
 button('sound').onclick=async()=>{
  enabled=!enabled
  try{
   if(enabled){
    if(!ac){
     ac=new AudioContext()
     for(const name of ['fx','track']){ac[name]=ac.createGain();ac[name].connect(ac.destination)}
    }
    await ac.resume()
   }
  }catch{enabled=false;status.textContent='Audio unavailable'}
  soundLabel();score()
 }
 function animate(){
  const t=(performance.now()-start)/1000
  draw(t)
  if(t<8){frame=requestAnimationFrame(animate);return}
  playing=false;silence()
  if(!preview){close();return}
  status.textContent='Preview complete'
  button('close').textContent='Close'
 }
 function play(offset=0){
  cancelAnimationFrame(frame)
  start=performance.now()-offset;playing=true
  status.textContent='';button('close').textContent='Skip ›'
  score();animate()
 }
 function open(isPreview,offset=0){
  preview=isPreview;enabled=!!sound&&ac?.state==='running'
  if(!dialog.open)dialog.showModal()
  if(ac&&music)ac.track.gain.value=0
  soundLabel();play(offset)
 }
 function close(){
  playing=false;cancelAnimationFrame(frame);silence()
  if(ac&&music)ac.track.gain.value=1
  if(owned&&document.fullscreenElement===document.documentElement)document.exitFullscreen().catch(()=>{})
  owned=false
  if(dialog.open)dialog.close()
 }
 button('close').onclick=close
 dialog.oncancel=e=>{e.preventDefault();close()}
 button('again').onclick=()=>play()
 button('full').onclick=async()=>{
  try{
   if(document.fullscreenElement)await document.exitFullscreen()
   else {await document.documentElement.requestFullscreen();owned=true}
  }catch{status.textContent='Fullscreen unavailable. Use your browser’s fullscreen control.'}
 }
 document.addEventListener('fullscreenchange',()=>{
  button('full').textContent=document.fullscreenElement?'Exit fullscreen':'⛶ Fullscreen'
 })
 function sync(r){
  if(r.hp!==0||!r.victory||!['review','final'].includes(r.phase))return
  const id=r.code+'-'+r.victory.at
  if(seen===id||sessionStorage.ppVictory===id)return
  seen=id;sessionStorage.ppVictory=id
  if(r.victory.elapsed<8000)open(false,r.victory.elapsed)
 }
 return {preview:()=>open(true),sync}
})()
