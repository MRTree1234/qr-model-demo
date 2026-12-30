const area=document.querySelector('#offline'),status=area.querySelector('span'),btn=area.querySelector('button')
const prefix='qr-model-demo-v2'
const heavy=['ort-wasm-simd-threaded.mjs','ort-wasm-simd-threaded.wasm','tts-0.bin','tts-1.bin','tts-2.bin','tts-3.bin','tts-4.bin','classify.onnx','detect.onnx','sr.onnx','dog.jpg','labels.json','vocab.json'].map(x=>'runtime/'+x)
async function boot(){
 if(!navigator.serviceWorker||!window.caches)throw Error()
 const reg=await navigator.serviceWorker.register('./sw.js')
 const worker=reg.installing||reg.waiting
 if(worker)await new Promise((resolve,reject)=>{
  const check=()=>{if(worker.state==='activated')resolve();if(worker.state==='redundant')reject()}
  worker.addEventListener('statechange',check);check()
 })
 await navigator.serviceWorker.ready
 const cache=await caches.open(prefix)
 if(!await cache.match('./index.html'))throw Error()
 const remaining=async()=>{const set=new Set((await cache.keys()).map(r=>r.url));return heavy.filter(x=>!set.has(new URL(x,document.baseURI).href))}
 async function refresh(){
  const n=(await remaining()).length
  status.textContent=n?'50 个单码模型已离线就绪':'全部 54 个模型已离线就绪'
  btn.hidden=!n
 }
 await refresh()
 btn.onclick=async()=>{
  btn.disabled=true
  try{
   const list=await remaining()
   for(const [i,path] of list.entries()){
    status.textContent='正在保存预训练模型 '+(i+1)+' / '+list.length
    const res=await fetch(path)
    if(!res.ok)throw Error()
    await cache.put(path,res)
   }
   await refresh()
  }catch{status.textContent='下载中断，请检查网络和可用空间。';btn.textContent='继续下载'}
  finally{btn.disabled=false}
 }
}
boot().catch(()=>{status.textContent='离线准备未完成，请联网刷新并允许浏览器存储。'})
