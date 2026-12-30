export function controls(t,type,area,file,load,draw,valid,error){
 const tools=document.createElement('div')
 tools.className='tools'
 area.before(tools)
 const add=(label,fn)=>{
  const b=document.createElement('button')
  b.textContent=label;b.onclick=fn;tools.append(b);return b
 }
 if(!file){
  add('清空输入',()=>{const v=area.querySelector('textarea');if(v){v.value='';v.oninput();v.focus()}})
  return
 }
 file.hidden=true;file.style.display='none'
 add(type==='image'?'上传图片':'上传音频',()=>{file.value='';file.click()})
 if(type==='audio'){
  let recorder,timer
  const record=add('开始录音',async()=>{
   if(recorder?.state==='recording'){recorder.stop();return}
   let stream
   try{
    record.disabled=true
    stream=await navigator.mediaDevices.getUserMedia({audio:true})
    if(!valid()){stream.getTracks().forEach(x=>x.stop());return}
    const parts=[]
    recorder=new MediaRecorder(stream)
    recorder.ondataavailable=e=>parts.push(e.data)
    const stop=()=>{if(recorder.state==='recording')recorder.stop()}
    recorder.onstop=()=>{
     stream.getTracks().forEach(x=>x.stop());clearTimeout(timer)
     window.removeEventListener('hashchange',stop);window.removeEventListener('pagehide',stop)
     record.textContent='开始录音'
     if(valid())load(new File(parts,'voice',{type:recorder.mimeType}))
    }
    recorder.start();timer=setTimeout(stop,10000)
    window.addEventListener('hashchange',stop);window.addEventListener('pagehide',stop)
    record.textContent='停止录音'
   }catch{stream?.getTracks().forEach(x=>x.stop());error(Error('无法录音，请允许麦克风权限或上传音频。'))}
   finally{record.disabled=false}
  })
  return
 }
 const camera=document.createElement('input')
 camera.type='file';camera.accept='image/*';camera.setAttribute('capture','environment');camera.hidden=true
 camera.onchange=()=>{if(camera.files[0])load(camera.files[0])}
 tools.append(camera)
 add('拍照',()=>{camera.value='';camera.click()})
 if(t.plus||![3,4,13].includes(t.id))return
 const single=t.id===3
 function board(){
  const c=document.createElement('canvas'),ctx=c.getContext('2d')
  c.width=single?320:640;c.height=320;c.className='pad'
  c.setAttribute('aria-label','手写板')
  ctx.fillStyle='black';ctx.fillRect(0,0,c.width,c.height)
  ctx.lineCap=ctx.lineJoin='round';ctx.lineWidth=single?25:14;ctx.strokeStyle='white'
  const hint=document.createElement('small')
  hint.textContent=single?'写一个数字 0–9，支持手指或鼠标。':'用浅色笔迹写数字，多个数字之间留出空隙。'
  area.className='';area.replaceChildren(c,hint)
  draw(null)
  let active=null
  function paint(e,start){
   const b=c.getBoundingClientRect(),x=(e.clientX-b.left)*c.width/b.width,y=(e.clientY-b.top)*c.height/b.height
   if(start){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+.01,y)}
   else ctx.lineTo(x,y)
   ctx.stroke()
  }
  c.onpointerdown=e=>{if(active!==null)return;active=e.pointerId;c.setPointerCapture(active);paint(e,true)}
  c.onpointermove=e=>{if(active===e.pointerId)paint(e,false)}
  c.onlostpointercapture=e=>{if(active===e.pointerId){active=null;draw(single?normalize(c):c)}}
 }
 add('手写 / 清空',board)
 if(single){board();return true}
}
function normalize(c){
 const d=c.getContext('2d').getImageData(0,0,320,320).data
 let l=320,r=0,t=320,b=0
 for(let i=0;i<320*320;i++)if(d[i*4]>32){
  const x=i%320,y=Math.floor(i/320)
  l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)
 }
 const a=document.createElement('canvas');a.width=a.height=112
 const ctx=a.getContext('2d'),w=r-l+1,h=b-t+1,s=80/Math.max(w,h)
 ctx.fillRect(0,0,112,112);ctx.drawImage(c,l,t,w,h,56-w*s/2,56-h*s/2,w*s,h*s)
 return a
}
