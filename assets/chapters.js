const journal=window.SZ
const labels=['独处','白日梦','出逃','搁浅','旁观','隐匿','思考','睡觉','趴着','发呆','坐着','晕倒','滑板兔','打碟兔','吉他兔','飞船兔']
const art={}
Object.assign(journal.TEX,Object.fromEntries(labels.map((label,index)=>[label,tiles[index]])))
;['flower','star','play','bolt','bow','cube','R'].forEach((key,index)=>journal.TEX['toy/'+key]=tiles[[1,0,12,13,10,15,14][index]])
journal.preload=Promise.all(Object.entries(journal.TEX).map(async ([key,src])=>{art[key]=await journal.loadImg(src)}))
const modal=document.querySelector('dialog'),viewer=document.querySelector('#viewer')
modal.querySelector('button').onclick=()=>modal.close()
modal.onclick=event=>{if(event.target===modal)modal.close()}
function enlarge(key){
 const image=new Image()
 image.src=labels.includes(key)?'assets/solen/'+key+'.png':'assets/'+key+'.webp'
 image.alt='作品细节 · 点击缩放'
 image.onclick=()=>image.classList.toggle('big')
 viewer.replaceChildren(image);modal.showModal()
}
function contact(){
 viewer.innerHTML='<article><h2>想看完整案例？</h2>手账只展示了部分页面。想聊聊设计过程和方案取舍，欢迎直接找我！<p>微信　Libzhongxxun</p><img width="144" src="assets/wechat.png" alt="微信二维码"><p><a href="mailto:548311745@qq.com">548311745@qq.com ↗</a></p></article>'
 modal.showModal()
}
function link(href){
 const anchor=document.createElement('a')
 anchor.href=href
 if(href.endsWith('.pdf'))anchor.download=href
 document.body.append(anchor);anchor.click();anchor.remove()
}
const download=()=>link('周欣颖-求职简历.pdf')
const jump=index=>()=>journal.home.riffleTo(index)
const selected={character:1,after:true,ticket:false,seen:{},vellum:false}
const sheets=[
 ['home','本手账属于 · 今日'],
 ['exp','关于欣颖 · 成长经历','你好，我是欣颖。','从店铺到界面'],
 ['index','作品目录','设计项目  /  01—02','角色与视觉  /  03—04'],
 ['youya','游鸭 APP · 体验改版','更快找到合适的地陪','把行程确认清楚'],
 ['pp','PP 语音 · 能量漫游季','能量漫游季','签到、任务与奖励'],
 ['solen','SOLEN · 系列盲盒','SOLEN 情绪收藏','今天是哪一种心情？'],
 ['daily','日常视觉练习','色彩和光影','把甜味带进界面'],
 ['ability','设计能力 · 工具袋','我的设计工具袋','写给自己的提醒'],
 ['play','贴纸游乐场','撕一张，贴一张','你的这一页'],
 ['contact','联系欣颖','谢谢你翻到这里。','欢迎来找我聊聊！']
]
function paint(page,spread){
 const chapter=page.k,side=page.side,left=side==='L',number=chapter*2+(left?1:2)
 const context=page.ctx,blue='#2346d6',ink='#232a4e'
 spread.regions=spread.regions.filter(area=>area.side!==side)
 context.clearRect(0,0,14.8,21)
 page.header({left:'NO. '+String(number).padStart(2,'0'),right:'XINYING  /  DESIGN JOURNAL',folio:String(number),side})
 page.marker(1,2.82,5.7,.42,{color:'#c8f53c',alpha:.7})
 page.print(sheets[chapter][left?2:3],1,3.1,{font:'disp',size:.92,color:ink})
 function line(text,top,size=.52,color=ink){page.hand(text,1.1,top,{size,color})}
 function copy(text,top){page.para(text,1.1,top,12.45,{size:.45,lh:1.65,font:'print',color:ink})}
 function region(x,y,width,height,label,click){spread.region(side,x,y,x+width,y+height,{label,click})}
 function button(text,top,click,x=1.1,width=6.2,color=blue){
 context.fillStyle=color;journal.roundRect(context,x,top,width,1.05,.11);context.fill()
 page.print(text,x+width/2,top+.73,{size:.46,font:'disp',align:'center',color:color===blue?'#fff':ink})
 region(x,top,width,1.05,text,click)
 }
 function photo(key,x,y,width,height,angle=0,click=()=>enlarge(key),caption='点击放大'){
 const image=art[key],scale=Math.min(width/image.width,height/image.height)
 const wide=image.width*scale,tall=image.height*scale
 context.save();context.translate(x+width/2,y+height/2);context.rotate(angle)
 context.shadowColor='#39281744';context.shadowOffsetY=9;context.shadowBlur=16
 context.fillStyle='#fffdf8';context.fillRect(-width/2-.13,-height/2-.13,width+.26,height+.26)
 context.shadowColor='transparent'
 context.drawImage(image,-wide/2,-tall/2,wide,tall)
 context.restore()
 if(click)region(x,y,width,height,caption,click)
 }
 function update(){paint(page,spread);page.commit()}
 function tape(x,y,pat=1){
 if(!spread.st['tape'+number]){
 spread.tape(side,{x,y,ang:-.1,len:3.6,w:.74,pat,seed:.41,z:.035,enter:{t0:.2,dur:.45}})
 spread.st['tape'+number]=true
 }
 }
 if(number===3){
 photo('me/portrait',1.3,4.6,5.3,6.9,-.065,null);tape(2,4.5)
 page.hand('周欣颖',7.65,6,{size:.92,color:blue})
 ;['福州大学 · 2029 届','产品设计本科','UI & UX 设计师'].forEach((text,index)=>page.hand(text,7.7,7.6+index*1.28,{size:.45}))
 line('一个认真研究体验，也喜欢制造惊喜的设计师。',13.6,.48)
 copy('我喜欢从让人犹豫的那一步开始：是选项太多，还是少了一句确认？在游鸭，我把这个问题放进了从筛选到预约的流程。',15)
 button('去看游鸭改版  →',18.1,jump(3))
 }else if(number===4){
 line('01   独立运营电商店铺',5,.61,blue)
 copy('负责商品视觉策划、详情页信息架构和用户咨询。顾客反复问到的问题，提醒我哪些信息需要更早出现。',6.3)
 line('02   学院文娱部门干事',10,.61,blue)
 copy('参与策划大型舞台活动，制作线上线下宣传物料；同时担任班级团支书。',11.3)
 page.marker(1,14.7,10,.52,{color:'#ffcb78'})
 line('2025 学期奖学金  ·  绩点前 10%',15.1)
 button('下载求职简历  ↓',18,download)
 }else if(chapter===2){
 const list=left?[['case4','01  游鸭 APP / 体验改版',3],['case58','02  PP 语音 / 运营设计',4]]:[['出逃','03  SOLEN / 盲盒 IP',5],['case75','04  日常视觉练习',6]]
 list.forEach(([key,text,dest],index)=>{
 const top=4.3+index*7.6
 photo(key,1.4,top,11.9,5.4,index?.024:-.024,jump(dest),'翻到这一章')
 button(text+'   ↗',top+5.6,jump(dest),1.55,11.6,index?'#c8f53c':blue)
 })
 tape(5.4,4.4)
 }else if(number===7){
 line('UX 设计   /   2026.10 — 12',4.35,.43,blue)
 copy('用户带着目的地来，先要在首页寻找入口。把目的地搜索放在第一步，降低查找和比较的成本。',5.55)
 photo(selected.after?'after':'before',1.5,8.2,11.8,7.15,-.02,()=>enlarge('case14'))
 tape(5.3,8.2)
 button('改版前',16.1,()=>{selected.after=false;update()},1.2,5.9,selected.after?'#deddfc':blue)
 button('改版后',16.1,()=>{selected.after=true;update()},7.5,5.9,selected.after?blue:'#deddfc')
 line('点击小样，放大查看搜索入口的完整对比。',18.6,.42)
 }else if(number===8){
 copy('先看报价和服务标签，再核对预约信息。用行程卡把分散在聊天中的关键信息放回同一处。',4.9)
 photo('case16',1.1,7.35,6,6,-.04);photo('case18',7.6,7.35,6,6,.04)
 line('筛选条件 ↗                 确认反馈 ↗',14.35,.42)
 page.marker(1,15.95,9.1,.5,{color:'#c8f53c'})
 line('行程方案定制：下单转化率 +25%',16.35,.55,blue)
 line('改版前后对比',17.2,.37)
 button('查看完整案例 ↗',18.2,contact)
 }else if(number===9){
 line('PP 语音  ·  UI 设计  /  2026.06 — 07',4.45,.45,blue)
 photo('case55',2.45,5.45,9.65,11.6,-.045);tape(5.6,5.4,5)
 line('把暑期任务串成一次太空漫游。',18.7)
 }else if(number===10){
 copy('用户每天能做什么，离奖励还有多远？我把签到、任务进度和领取反馈串起来，让每次完成都有回应。',4.85)
 photo(selected.ticket?'case60':'case58',1.5,7.45,11.65,8.35,.02)
 button(selected.ticket?'已领取   /   还原票根  ↻':'ENERGY PASS   ✂   撕开副券',16.6,()=>{selected.ticket=!selected.ticket;journal.sfx.play('tear');update()},1.45,11.7,'#c3b4ff')
 button('看完整活动方案 ↗',18.4,contact)
 }else if(number===11){
 const name=labels[selected.character]
 line('系列盲盒  /  2026.02 — 03',4.45,.45,blue)
 photo(name,1.9,5.45,11,11.9,-.045);tape(5.45,5.42,5)
 line('No. 0'+(selected.character+1)+'    '+name+'   ·   点击查看细节',18.85,.5)
 }else if(number===12){
 copy('保留粉发、耳机和低垂的眼睛，让服装、纹理和颜色说出角色的心情。点选一款，换到左页收藏。',4.8)
 labels.slice(0,6).forEach((name,index)=>{
 const x=1.25+index%3*4.24,y=7.5+Math.floor(index/3)*6.05
 photo(name,x,y,3.7,4.3,index%2?.04:-.04,()=>{
 selected.character=index
 const other=journal.content.page(5,'L');paint(other,spread);other.commit();update()
 if(journal.mobile())enlarge(name)
 },'收藏 '+name)
 if(selected.character===index)page.marker(x+.75,y+4.88,2.2,.44,{color:'#c8f53c'})
 page.hand(name,x+1,y+5.15,{size:.47})
 })
 }else if(chapter===6){
 const key=left?'case75':'case76'
 line(left?'01   把甜品拆成颜色、形状和光。':'02   用浅色与柔光衬托界面里的商品。',4.6,.49)
 const reveal=()=>{if(selected.seen[key])return enlarge(key);selected.seen[key]=true;journal.sfx.play('press');update()}
 photo(key,1.55,6.1,11.65,10.5,left?-.025:.025,reveal,'显影 / 放大')
 if(!selected.seen[key]){context.fillStyle='#2b2448b5';context.fillRect(1.55,6.1,11.65,10.5)}
 tape(5.1,6)
 button(selected.seen[key]?'放大查看 ↗':'点击照片显影',17.8,reveal)
 }else if(number===15){
 ;[['01   需求梳理','用 GPT、Gemini 辅助归纳反馈，再回到原始材料核对问题的场景与优先级。'],['02   原型验证','用 Figma 组织流程和组件，借助 Codex 制作交互原型，走一遍真实的操作路径。'],['03   视觉与动态','用 Photoshop 合成视觉素材，通过 Flow 和 Weave 探索角色的动态表达。']].forEach(([heading,text],index)=>{
 const top=5.5+index*4.7
 page.marker(1,top-.36,4.9,.52,{color:['#c8f53c','#ffbd9b','#c1bcff'][index]});line(heading,top,.62);copy(text,top+1.3)
 })
 }else if(number===16){
 photo('吉他兔',2,5,10.6,9.9,.045,null)
 line('视觉要有性格，操作要有回应。',16.25)
 if(!selected.vellum){context.fillStyle='#eeeaf4e0';context.fillRect(1.5,4.7,11.8,10.6);line('　　点击掀开硫酸纸  ↗',10,.65,blue)}
 region(1.5,4.7,11.8,10.6,'掀起 / 放下',()=>{selected.vellum=!selected.vellum;journal.sfx.play('peel');update()})
 button('去贴一张贴纸 →',18,jump(8))
 }else if(chapter===8){
 if(left){line('把喜欢的角色拖到右页。也可以直接点选。',4.45,.44)}
 else{button('保存这一页 ↓',17.95,()=>journal.home.savePage('R'));button('全部归位 ↻',17.95,()=>spread.items.forEach(item=>{item.side=item.base.side;Object.assign(item.st,item.base)}),8,5.4,'#c8f53c')}
 }else if(number===19){
 line('你好！',5.4,.65,blue)
 copy('我是周欣颖，福州大学产品设计专业 2029 届学生，正在寻找 UI / UX 设计机会。',7.1)
 copy('如果你想看更多项目细节，或者聊聊团队正在解决的问题，欢迎联系我。',10.6)
 line('　　　　　　　　　周欣颖  ♡',15.4,.58,blue)
 button('下载求职简历 ↓',18,download)
 }else{
 photo('wechat',4.05,5,6.7,6.7,-.015,null);tape(5.6,5.05)
 line('微信     Libzhongxxun',13.35)
 line('邮箱     548311745@qq.com  ↗',14.85)
 line('电话     138 5898 2799  ↗',16.35)
 region(1,14,12,1.2,'发邮件',()=>link('mailto:548311745@qq.com'))
 region(1,15.5,12,1.2,'拨打电话',()=>link('tel:13858982799'))
 button('返回作品目录 ↗',18.25,jump(2))
 }
}
journal.SPREADS=sheets.map(([id,title])=>({id,title,L:paint,R:paint}))
journal.SPREADS[8].build=spread=>{
 const atlas=spread.atlas(labels.map(name=>({k:name,c:journal.dieCut(art[name],320,15)})))
 const layer=spread.layer(atlas,{order:12})
 labels.forEach((name,index)=>{
 const column=index%4,row=Math.floor(index/4)
 spread.item(layer,name,'L',2.3+column*3.3,6.6+row*3.45,2.55,(index%3-1)*.11,{kind:'sticker',flags:{move:true,click:item=>{
 item.side=item.side==='L'?'R':'L'
 item.st.x=item.base.x;item.st.y=item.base.y
 journal.sfx.play('stick')
 }}})
 })
}
function step(delta){
 if(!journal.home.ready)return
 journal.home.step(delta)
}
document.querySelector('#prev').onclick=()=>step(-1)
document.querySelector('#next').onclick=()=>step(1)
journal.sfx.unlock()

