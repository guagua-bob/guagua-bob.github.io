const find=selector=>document.querySelector(selector)
const book=find('#book'), stamp=find('#stamp'), params=new URLSearchParams(location.search)
const reduce=params.has('rm')||matchMedia('(prefers-reduced-motion: reduce)').matches
const state=window.__site={time:0,held:false,marks:0}
function fit(){
 state.fit=Math.min(innerWidth/(book.offsetWidth+145),innerHeight/912)
 camera(state.time)
}
onresize=fit
const glyphs=[
[[16,7,15,83,4,118],[16,7,112,5,113,114,94,111],[35,34,92,32],[62,16,63,57],[28,59,98,56],[39,75,40,101],[39,75,85,73,86,100],[39,100,86,100]],
[[53,5,13,17,13,76,3,110],[13,46,54,44],[37,46,35,113],[83,4,60,48],[73,28,121,25,110,47],[88,45,82,79,57,115],[86,63,99,92,121,115]],
[[12,4,12,37,52,36,56,26],[46,10,14,24],[6,57,55,54],[33,45,32,110,20,105],[22,65,3,95],[34,74,53,88],[64,9,124,7],[94,10,84,32],[69,32,67,90],[69,32,117,30,117,88],[93,48,91,82,59,115],[95,91,123,114]]]
glyphs.forEach((glyph,letter)=>glyph.forEach((stroke,index)=>{
 for(let point=2;point<stroke.length;point+=2){
 const left=stroke[point-2],top=stroke[point-1],wide=stroke[point]-left,tall=stroke[point+1]-top
 const tape=document.createElement('i')
 const tone=['#234cd5','#ff5c3b','#234cd5'][letter]
 const pattern=['linear-gradient(90deg,#fff2,transparent)','repeating-linear-gradient(45deg,#fff3 0 3px,transparent 3px 7px)','radial-gradient(#fff6 1.5px,transparent 2px) 0 0/8px 8px'][index%3]
 tape.style.cssText='left:'+(letter*151+left)+'px;top:'+(top-7)+'px;width:'+(Math.hypot(wide,tall)+12)+'px;height:15px;rotate:'+Math.atan2(tall,wide)+'rad;translate:'+(-6*Math.cos(Math.atan2(tall,wide)))+'px '+(-6*Math.sin(Math.atan2(tall,wide)))+'px;background:'+pattern+','+tone
 tape.dataset.in=.45+find('h1').childElementCount*.061
 find('h1').append(tape)
 }
}))
find('time').textContent=new Date().toLocaleDateString('sv-SE').replaceAll('-','.')
const audio=new AudioContext(),music=find('#music')
let soundEnabled=true
function note(freq,length,volume=.05){
 if(!soundEnabled||audio.state!=='running')return
 const oscillator=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime
 oscillator.frequency.value=freq
 gain.gain.setValueAtTime(0,now)
 gain.gain.linearRampToValueAtTime(volume,now+.012)
 gain.gain.exponentialRampToValueAtTime(.0001,now+length)
 oscillator.connect(gain).connect(audio.destination)
 oscillator.start();oscillator.stop(now+length)
}
function resumeSound(event){
 if(soundEnabled&&audio.state==='suspended'&&event?.target!==music)audio.resume()
}
music.onclick=event=>{
 event.stopPropagation()
 soundEnabled=!soundEnabled
 music.textContent=soundEnabled?'♫　关闭声音':'♫　开启声音'
 if(soundEnabled)audio.resume()
 else audio.suspend()
 setBackground(soundEnabled)
}
for(const gesture of ['pointerdown','click','keydown'])document.addEventListener(gesture,resumeSound)
resumeSound()
const clips=[]
function animate(target,frames,start,duration){
 const clip=target.animate(frames,{duration:duration*1000,easing:target===stamp?'linear':'ease-out',fill:'both'})
 clip.pause();clips.push([clip,start])
}
for(const item of document.querySelectorAll('[data-in]')){
 const photo=item.tagName==='FIGURE'
 animate(item,[{opacity:0,transform:photo?'translate(390px,-260px) rotate(32deg)':'translateY(-48px) scale(1.3)'},{opacity:getComputedStyle(item).opacity,transform:'none'}],Number(item.dataset.in),photo?.75:.31)
}
animate(find('.intro'),[{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0)'}],3.8,2.8)
const shots=[
 [0,2.65,29,-7,16,185,215],
 [1.1,2.26,24,-4,10,262,248],
 [2.14,1.77,32,8,-8,738,204],
 [2.75,1.62,33,9,-10,770,213],
 [4.25,1.26,26,3,-7,453,355],
 [6.6,1,20,1,-4,540,365]]
function camera(time){
 const mobile=book.offsetWidth===540
 const keys=mobile?[[0,1.28,18,-4,8,235,230],[2.7,1.08,14,3,-5,270,300],[6.6,1,9,0,-2,270,348]]:shots
 if(state.chapter&&time>=6.6)keys[keys.length-1]=[6.6,1,mobile?5:12,0,mobile?0:(state.chapter%2?1.6:-1.6),mobile?270:540,353]
 const index=Math.max(0,keys.findLastIndex(key=>key[0]<=time))
 const before=keys[Math.max(0,index-1)],from=keys[index],to=keys[index+1]||from,after=keys[index+2]||to
 const fraction=(time-from[0])/(to[0]-from[0]||1)
 const [,zoom,pitch,yaw,roll,focusX,focusY]=from.map((value,axis)=>{
 const change=to[axis]-value
 const enter=(to[axis]-before[axis])*.34,exit=after===to?0:(after[axis]-value)*.34
 return value+fraction*(enter+fraction*(3*change-2*enter-exit+fraction*(enter+exit-2*change)))
 })
 book.style.transform='scale('+state.fit*zoom+') perspective(1550px) rotateX('+pitch+'deg) rotateY('+yaw+'deg) rotateZ('+roll+'deg) translate('+(book.offsetWidth/2-focusX)+'px,'+(340-focusY)+'px)'
}
fit()
animate(stamp,[{transform:'none',easing:'ease-out'},{transform:'translate(10px,-157px) scale(1.3)',offset:.22,easing:'ease-in'},{transform:'translate(4px,-96px) scale(.93)',offset:.34375,easing:'ease-out'},{transform:'translate(7px,-135px)',offset:.49,easing:'ease-in-out'},{transform:'none'}],1.6,1.6)
let speed=Number(params.get('ts'))||1,last=performance.now(),frame
function draw(time){
 document.body.classList.toggle('opening',time<4.55)
 camera(time)
 if(state.time<2.15&&time>=2.15)note(106,.23,.23)
 state.time=time
 for(const [clip,start] of clips)clip.currentTime=Math.max(0,(time-start)*1000)
}
function tick(now){
 draw(Math.min(6.6,state.time+Math.max(0,now-last)*speed/1000))
 last=now
 if(state.time<6.6)frame=requestAnimationFrame(tick)
}
function start(){
 cancelAnimationFrame(frame);speed=Number(params.get('ts'))||1;last=performance.now();draw(0);frame=requestAnimationFrame(tick)
}
if(params.has('it'))draw(+params.get('it'))
else if(!params.has('intro')&&(reduce||params.has('nointro')||params.has('nogl')))draw(6.6)
else {draw(0);beginJournal(music).then(start)}
function release(){
 state.held=false;stamp.removeAttribute('style');find('.hint').textContent='↖ 点我盖章'
}
function coords(event,page){
 const matrix=new DOMMatrix(getComputedStyle(book).transform)
 const horizontal=event.clientX-innerWidth/2,vertical=event.clientY-innerHeight/2
 const across=matrix.m11-horizontal*matrix.m14,down=matrix.m21-horizontal*matrix.m24
 const along=matrix.m12-vertical*matrix.m14,depth=matrix.m22-vertical*matrix.m24
 const right=horizontal*matrix.m44-matrix.m41,bottom=vertical*matrix.m44-matrix.m42
 const determinant=across*depth-down*along
 return [(right*depth-bottom*down)/determinant+book.offsetWidth/2-page.offsetLeft,(bottom*across-right*along)/determinant+340]
}
document.onpointermove=event=>{
 if(!state.held||state.chapter||book.offsetWidth===540&&!book.classList.contains('next'))return
 const [left,top]=coords(event,find('.right'))
 stamp.style.cssText='pointer-events:none;left:'+(left-45)+'px;top:'+(top-94)+'px;scale:1.1'
}
document.onclick=event=>{
 if(event.target.closest('#again,#ink,dialog'))return
 if(state.time<6.6)speed=7
 const page=event.target.closest('section')
 if(state.held){
 event.preventDefault()
 if(!page){release();return}
 const mark=document.createElement('span'),[left,top]=coords(event,page)
 mark.className='mark';mark.textContent=['✿','♡','✳','☻','☆','✓'][state.marks++%6]
 mark.style.cssText='left:'+left+'px;top:'+top+'px;rotate:'+(Math.random()*40-20)+'deg'
 page.append(mark);note(102,.22,.25);return
 }
 if(event.target.closest('#stamp')){
 state.held=true;stamp.style.pointerEvents='none';find('.hint').textContent='点纸面盖章'
 }
}
onwheel=()=>{if(state.time<6.6)speed=7}
onkeydown=event=>{if(event.key==='Escape')release()}
oncontextmenu=event=>{if(state.held){event.preventDefault();release()}}
