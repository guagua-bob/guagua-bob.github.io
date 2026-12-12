const canvas=find('canvas'),context=canvas.getContext('2d')
let pieces=[],drag=null,historyStack=[]
function render(){
 context.fillStyle='#faf5e8'
 context.fillRect(0,0,1230,1200)
 context.fillStyle='#d5cbb9'
 for(let row=30;row<1200;row+=48)for(let column=30;column<1230;column+=48)context.fillRect(column,row,4,4)
 context.fillStyle='#2346d6';context.font='bold 34px monospace'
 context.fillText('XINYING  /  STICKER CLUB',48,78)
 context.fillText(find('time').textContent,963,1156)
 for(const piece of pieces){
 context.save()
 context.translate(piece.left,piece.top)
 context.rotate(piece.rotation)
 context.shadowColor='#49381d4d';context.shadowBlur=14;context.shadowOffsetY=12
 context.drawImage(piece.image,-piece.width/2,-piece.height/2,piece.width,piece.height)
 context.restore()
 }
}
function remember(){
 historyStack.push(pieces.map(piece=>({...piece})))
 if(historyStack.length>50)historyStack.shift()
}
tiles.forEach((src,index)=>{
 const button=document.createElement('button'),image=new Image()
 image.alt=names[index]||['滑板兔','打碟兔','吉他兔','飞船兔'][index-12]
 image.src=src;button.append(image)
 button.onclick=()=>{
 remember()
 const factor=325/Math.max(image.naturalWidth,image.naturalHeight)
 pieces.push({image,left:222+pieces.length%3*390,top:260+Math.floor(pieces.length/3)%3*345,width:image.naturalWidth*factor,height:image.naturalHeight*factor,rotation:Math.random()*.42-.21})
 render();note(534,.22)
 if(single())go(8,1)
 }
 find('#tray').append(button)
})
function point(event){
 const [left,top]=coords(event,pages[17])
 return [(left-canvas.offsetLeft)*canvas.width/canvas.offsetWidth,(top-canvas.offsetTop)*canvas.height/canvas.offsetHeight]
}
function hit(left,top){
 return pieces.findLastIndex(piece=>Math.abs(left-piece.left)<piece.width/2&&Math.abs(top-piece.top)<piece.height/2)
}
canvas.onpointerdown=event=>{
 if(state.held)return
 const [left,top]=point(event),index=hit(left,top)
 if(index<0)return
 remember();canvas.setPointerCapture(event.pointerId)
 const piece=pieces.splice(index,1)[0]
 pieces.push(piece);drag={piece,horizontal:left-piece.left,vertical:top-piece.top}
 render()
}
canvas.onpointermove=event=>{
 if(!drag)return
 const [left,top]=point(event)
 drag.piece.left=Math.max(70,Math.min(1160,left-drag.horizontal))
 drag.piece.top=Math.max(70,Math.min(1130,top-drag.vertical))
 render()
}
canvas.onlostpointercapture=()=>drag=null
canvas.ondblclick=event=>{
 const index=hit(...point(event))
 if(index>=0){remember();pieces.splice(index,1);render()}
}
find('#play').onclick=()=>{if(single())go(8,1);else find('#tray button').click()}
if(!single())find('#play').textContent='贴一张独处 →'
find('#undo').onclick=()=>{pieces=historyStack.pop()||pieces;render()}
find('#clear').onclick=()=>{remember();pieces=[];render()}
find('#save').onclick=()=>{
 const link=document.createElement('a')
 link.download='我的贴纸手账.png';link.href=canvas.toDataURL();link.click()
}
render()
