const backgroundMusic=document.createElement('audio')
backgroundMusic.preload='auto'
backgroundMusic.autoplay=true
backgroundMusic.src='assets/safe-again.mp3'
backgroundMusic.loop=true
backgroundMusic.volume=.42
document.body.append(backgroundMusic)
let musicEnabled=true
async function playBackground(event){
 if(!musicEnabled||event?.target?.closest?.('#snd,#music,#entry'))return
 try{
  if(backgroundMusic.paused)await backgroundMusic.play()
  return true
 }catch(error){
  if(error.name==='NotAllowedError')return false
  if(error.name!=='AbortError')console.warn(error)
 }
}
function setBackground(enabled){
 musicEnabled=enabled
 if(enabled)playBackground()
 else {backgroundMusic.autoplay=false;backgroundMusic.pause()}
}
for(const gesture of ['pointerdown','keydown','click'])document.addEventListener(gesture,playBackground)
const autoplayResult=playBackground()
async function beginJournal(toggle){
 const allowed=await Promise.race([autoplayResult,new Promise(resolve=>setTimeout(resolve,2000))])
 if(allowed!==false||!backgroundMusic.paused||!musicEnabled)return
 const entry=document.createElement('dialog')
 entry.id='entry'
 entry.innerHTML='<strong>欣颖的设计手账</strong><span>♫　Lmnl · safe again</span><button>点击开启手账</button><button>静音进入</button>'
 document.body.append(entry)
 await new Promise(resolve=>{
  function enter(silent){
   if(silent)toggle.click()
   else playBackground()
   entry.close()
   entry.remove()
   resolve()
  }
  entry.onkeydown=event=>event.stopPropagation()
  entry.oncancel=event=>{event.preventDefault();enter(true)}
  entry.onclick=event=>{
   event.stopPropagation()
   enter(event.target===entry.lastElementChild)
  }
  entry.showModal()
 })
}
