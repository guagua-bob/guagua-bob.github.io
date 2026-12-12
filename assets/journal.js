const chapters=['首页','关于我','作品目录','游鸭','PP 语音','SOLEN','视觉练习','设计能力','贴纸','联系我']
const pages=[...book.children,...find('#chapters').content.children]
const dialog=find('dialog'),viewer=find('#viewer')
const single=()=>book.offsetWidth===540
Object.assign(state,{chapter:0,side:0,turning:false})
pages.slice(2).forEach((page,index)=>{
 const number=index+2
 page.className='leaf '+(number%2?'right':'left')
 page.dataset.label=String(Math.floor(number/2)+1).padStart(2,'0')+'   /   '+chapters[Math.floor(number/2)]
 page.dataset.no='P. '+String(number+1).padStart(2,'0')
 page.hidden=true
 book.append(page)
})
function display(){
 pages.forEach((page,index)=>page.hidden=Math.floor(index/2)!==state.chapter)
 book.classList.toggle('next',single()&&!!state.side)
 book.style.setProperty('--pile',state.chapter+'px')
 find('output').textContent=(state.chapter+1)+' / 10'+(single()?(state.side?' 右':' 左'):' · '+chapters[state.chapter])
 find('#prev').disabled=!state.chapter&&(!single()||!state.side)
 find('#next').disabled=state.chapter===9&&(!single()||!!state.side)
 camera(state.time)
}
display()
addEventListener('resize',display)
function rustle(){
 if(!soundEnabled||audio.state!=='running')return
 const buffer=audio.createBuffer(1,Math.floor(audio.sampleRate*.43),audio.sampleRate)
 const samples=buffer.getChannelData(0)
 let previous=0
 for(let index=0;index<samples.length;index++){
 const progress=index/samples.length
 previous=.84*previous+.16*(Math.random()-.5)
 samples[index]=previous*Math.sin(progress*Math.PI)**2*(.24+.09*Math.sin(progress*30))
 }
 const source=audio.createBufferSource()
 source.buffer=buffer;source.connect(audio.destination);source.start()
}
function finishIntro(){
 if(state.time<6.6){cancelAnimationFrame(frame);draw(6.6)}
}
function turn(front,back,forward,done){
 const strips=[],count=24,wide=540/count
 const copies=[front,back].map(page=>{
 const copy=page.cloneNode(true)
 copy.hidden=false
 copy.querySelectorAll('[id]').forEach(node=>{node.dataset.copy=node.id;node.removeAttribute('id')})
 copy.querySelectorAll('[name]').forEach(node=>node.removeAttribute('name'))
 return copy
 })
 for(let index=0;index<count;index++){
 const strip=document.createElement('div')
 strip.className='slice';strip.inert=true
 strip.style.width=(wide+.65)+'px'
 book.append(strip);strips.push(strip)
 }
 const start=performance.now()
 function paint(now){
 const progress=Math.min(1,(now-start)/740)
 const phase=(1-Math.cos(progress*Math.PI))/2
 let position=540,lift=0
 strips.forEach((strip,index)=>{
 const angle=phase*Math.PI+.51*Math.sin(phase*Math.PI)*(index/count-.35)
 const next=position+(forward?1:-1)*wide*Math.cos(angle)
 const reverse=angle>Math.PI/2
 const sourceIndex=forward!==reverse?index:count-1-index
 if(strip.reverse!==reverse){
 const copy=copies[Number(reverse)].cloneNode(true)
 copy.style.left=-sourceIndex*wide+'px'
 strip.replaceChildren(copy)
 const canvas=copy.querySelector('canvas')
 if(canvas)canvas.getContext('2d').drawImage((reverse?back:front).querySelector('canvas'),0,0)
 strip.reverse=reverse
 }
 const rise=Math.sin(angle)*wide
 const center=lift+rise/2
 const slope=(next>position?1:-1)*rise*.035/wide
 lift+=rise
 strip.style.transform='matrix('+Math.abs(next-position)/wide+','+(-slope)+',0,'+(1+center*.00032)+','+Math.min(position,next)+','+(-center*.035+slope*wide/2)+')'
 strip.style.filter='brightness('+(1-.28*Math.sin(angle)+.07*Math.sin(index/count*Math.PI))+')'
 strip.style.zIndex=10+index
 position=next
 })
 if(progress<1)requestAnimationFrame(paint)
 else{strips.forEach(strip=>strip.remove());done()}
 }
 paint(start)
}
function go(chapter,side=0,instant=false){
 if(state.turning||chapter<0||chapter>=chapters.length)return
 finishIntro();release()
 const old=state.chapter,previousSide=state.side
 if(chapter===old&&(!single()||side===previousSide))return
 state.turning=true
 book.classList.add('turning')
 const forward=chapter>old
 function done(){
 const initial=book.style.transform
 state.chapter=chapter;state.side=side;state.turning=false
 book.classList.remove('turning')
 display()
 if(!single()&&!reduce&&!instant&&!params.has('nogl'))book.animate([{transform:initial},{transform:book.style.transform}],{duration:360,easing:'ease-out'})
 }
 rustle()
 if(reduce||instant||params.has('nogl')){done();return}
 if(single()){
 done()
 const direction=chapter===old?side>previousSide:forward
 pages[chapter*2+side].animate([{transform:'translateX('+(direction?55:-55)+'px) rotateY(20deg)',opacity:.45},{transform:'none',opacity:1}],{duration:370,easing:'ease-out'})
 return
 }
 const front=pages[old*2+Number(forward)],back=pages[chapter*2+Number(!forward)]
 front.hidden=true
 pages[chapter*2+Number(forward)].hidden=false
 turn(front,back,forward,done)
}
function step(delta){
 if(dialog.open||state.held)return
 if(single()){
 const index=state.chapter*2+state.side+delta
 go(Math.floor(index/2),index%2)
 }else go(state.chapter+delta)
}
find('#next').onclick=()=>step(1)
find('#prev').onclick=()=>step(-1)
find('#again').onclick=()=>{
 if(state.turning)return
 go(0,0,true)
 if(!reduce)start()
}
let lastWheel=-1000
onwheel=event=>{
 if(dialog.open||Math.abs(event.deltaY)<8||event.ctrlKey)return
 const now=performance.now(),gap=now-lastWheel
 lastWheel=now
 if(state.time<6.6){speed=7;return}
 if(gap>190)step(Math.sign(event.deltaY))
}
addEventListener('keydown',event=>{
 if(dialog.open||event.altKey||event.ctrlKey)return
 if(['ArrowDown','ArrowRight','PageDown'].includes(event.key))step(1)
 if(['ArrowUp','ArrowLeft','PageUp'].includes(event.key))step(-1)
 if(event.key==='Home')go(0)
 if(event.key==='End')go(9,1)
})
let touch
addEventListener('touchstart',event=>{
 touch=event.target.closest('canvas,dialog')||event.touches.length!==1?null:event.touches[0]
},{passive:true})
addEventListener('touchend',event=>{
 if(!touch||dialog.open)return
 const end=event.changedTouches[0],horizontal=touch.clientX-end.clientX,vertical=touch.clientY-end.clientY
 const delta=Math.abs(horizontal)>Math.abs(vertical)?horizontal:vertical
 if(Math.abs(delta)>48)step(Math.sign(delta))
 touch=null
})
find('#ink').onclick=()=>{
 if(state.held){release();return}
 finishIntro();state.held=true;stamp.style.pointerEvents='none'
}
function updateInk(){
 document.body.classList.toggle('holding',state.held)
 find('#ink').textContent=state.held?'放回印章':'✿ 盖章'
}
for(const type of ['click','keydown','contextmenu'])document.addEventListener(type,updateInk)
document.addEventListener('click',event=>{
 if(state.held&&event.target.closest('section')){
 event.stopPropagation()
 document.onclick(event)
 }
},true)
function show(image){
 const full=new Image()
 full.src=image;full.alt='作品细节，点击切换原始大小'
 full.onclick=()=>full.classList.toggle('big')
 viewer.replaceChildren(full)
 dialog.showModal()
}
find('#close').onclick=()=>dialog.close()
dialog.onclick=event=>{if(event.target===dialog)dialog.close()}
document.addEventListener('click',event=>{
 const button=event.target.closest('button')
 if(!button)return
 if(button.dataset.go!==undefined){
 button.classList.add('done')
 go(+button.dataset.go,Number(button.dataset.go==='9'))
 }
 if(button.hasAttribute('data-lock')){
 viewer.innerHTML='<article><h2>后面的故事，留给我们见面聊。</h2><p>这里仅展示部分页面。想了解完整的设计过程、交互细节和取舍，欢迎来找我聊聊！</p><img src="assets/wechat.png" alt="微信二维码"><p>微信　Libzhongxxun</p><a href="mailto:548311745@qq.com">发邮件给欣颖 ↗</a></article>'
 dialog.showModal()
 }
 if(button.dataset.case)show('assets/case'+button.dataset.case+'.webp')
 if(button.hasAttribute('data-zoom'))show(button.querySelector('img').src)
 if(button.dataset.compare){
 const before=button.dataset.compare==='before'
 find('.compare img').src='assets/'+button.dataset.compare+'.webp'
 find('.compare img').alt=before?'改版前':'改版后'
 find('#reason').textContent=before?'原入口混在首页内容中，用户需要先找搜索。':'把目的地搜索放在第一步，先确定去哪儿。'
 document.querySelectorAll('[data-compare]').forEach(tab=>tab.classList.toggle('active',tab===button))
 }
 if(button.classList.contains('develop')){
 if(button.classList.contains('ready'))show(button.querySelector('img').src)
 else{button.classList.add('ready');button.lastChild.textContent='点击放大 ↗';rustle()}
 }
})
find('#tear').onclick=()=>{
 const torn=find('#tear').classList.toggle('torn')
 rustle()
 find('#tear').textContent=torn?'已领取　/　还原票根 ↻':'ENERGY　/　PASS　✂　撕下副券'
 find('#reward').textContent=torn?'奖励弹窗强调获得的物品，让用户清楚知道任务的结果。':'从兔子、星球到能量条，用同一套视觉线索连接活动入口和任务反馈。'
 const poster=find('#tear').previousElementSibling.querySelector('img')
 poster.src='assets/case'+(torn?60:58)+'.webp'
 poster.alt=torn?'奖励弹窗':'视觉推导'
 if(!reduce)find('#tear').animate([{translate:'26px 0',rotate:'6deg'},{translate:'0',rotate:'-1deg'}],300)
}
document.querySelectorAll('details').forEach(item=>item.addEventListener('toggle',()=>{
 if(item.open)document.querySelectorAll('details').forEach(other=>{if(item!==other)other.open=false})
}))
find('.vellum button').onclick=event=>{
 event.target.setAttribute('aria-expanded',event.target.getAttribute('aria-expanded')!=='true')
 rustle()
}
const names=['独处','白日梦','出逃','搁浅','旁观','隐匿','思考','睡觉','趴着','发呆','坐着','晕倒']
const moods=['羊羔绒帽与斑点领巾','星星帽、暖黄耳机与条纹衫','灰色针织帽与歪戴的小皇冠','红色格纹领巾与奶白耳机','紫色羽绒服与黑框眼镜','棕色绒帽与斜挎包']
names.slice(0,6).forEach((name,index)=>{
 const button=document.createElement('button')
 button.innerHTML='<img src="assets/solen/'+name+'.png" alt="">'+name
 if(index===1)button.className='active'
 button.onclick=()=>{
 find('#collection .active').classList.remove('active');button.classList.add('active')
 const image=find('.box img')
 image.src=button.firstChild.src;image.alt=name
 find('#mood').textContent='0'+(index+1)+'　'+name+'　／　'+moods[index]
 if(!reduce)image.animate([{scale:.7,rotate:'-8deg'},{scale:1,rotate:'0deg'}],320)
 note(330+index*45,.32)
 }
 find('#collection').append(button)
})
find('#inspect').onclick=()=>show(find('.box img').src)

