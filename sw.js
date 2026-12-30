const version='qr-model-demo-v2',scope=self.registration.scope
const core=["QR50.zip", "app.mjs", "audio.mjs", "catalog.json", "check.html", "codes/01-plus.png", "codes/01.png", "codes/02-plus.png", "codes/02.png", "codes/03-plus.png", "codes/03.png", "codes/04-plus.png", "codes/04.png", "codes/05.png", "codes/06.png", "codes/07.png", "codes/08.png", "codes/09.png", "codes/10.png", "codes/11.png", "codes/12.png", "codes/13.png", "codes/14.png", "codes/15.png", "codes/16.png", "codes/17.png", "codes/18.png", "codes/19.png", "codes/20.png", "codes/21.png", "codes/22.png", "codes/23.png", "codes/24.png", "codes/25.png", "codes/26.png", "codes/27.png", "codes/28.png", "codes/29.png", "codes/30.png", "codes/31.png", "codes/32.png", "codes/33.png", "codes/34.png", "codes/35.png", "codes/36.png", "codes/37.png", "codes/38.png", "codes/39.png", "codes/40.png", "codes/41.png", "codes/42.png", "codes/43.png", "codes/44.png", "codes/45.png", "codes/46.png", "codes/47.png", "codes/48.png", "codes/49.png", "codes/50.png", "codes/start.png", "config.json", "engine.mjs", "index.html", "inputs.mjs", "links/01.txt", "links/02.txt", "links/03.txt", "links/04.txt", "links/05.txt", "links/06.txt", "links/07.txt", "links/08.txt", "links/09.txt", "links/10.txt", "links/11.txt", "links/12.txt", "links/13.txt", "links/14.txt", "links/15.txt", "links/16.txt", "links/17.txt", "links/18.txt", "links/19.txt", "links/20.txt", "links/21.txt", "links/22.txt", "links/23.txt", "links/24.txt", "links/25.txt", "links/26.txt", "links/27.txt", "links/28.txt", "links/29.txt", "links/30.txt", "links/31.txt", "links/32.txt", "links/33.txt", "links/34.txt", "links/35.txt", "links/36.txt", "links/37.txt", "links/38.txt", "links/39.txt", "links/40.txt", "links/41.txt", "links/42.txt", "links/43.txt", "links/44.txt", "links/45.txt", "links/46.txt", "links/47.txt", "links/48.txt", "links/49.txt", "links/50.txt", "metrics.csv", "network.mjs", "offline.mjs", "plus.mjs", "runtime/jsQR.js", "runtime/ort.wasm.min.js", "samples/audio2700.wav", "samples/audio2800.wav", "samples/audio2900.wav", "samples/det0.png", "samples/det5.png", "samples/det9.png", "samples/digit2700.wav", "samples/digit2800.wav", "samples/digit2900.wav", "samples/fashion0.png", "samples/fashion1.png", "samples/fashion2.png", "samples/lfw-1.png", "samples/lfw-2.png", "samples/lfw-3.png", "samples/mnist0.png", "samples/mnist1.png", "samples/mnist2.png", "samples/rot-1.png", "samples/rot-2.png", "samples/rot-3.png", "samples/tone20-0.wav", "samples/tone20-3.wav", "samples/tone20-7.wav", "samples/tone21-0.wav", "samples/tone21-3.wav", "samples/tone21-7.wav", "samples/v10-11.png", "samples/v10-12.png", "samples/v10-13.png", "samples/v11-11.png", "samples/v11-12.png", "samples/v11-13.png", "samples/v13-11.png", "samples/v13-12.png", "samples/v13-13.png", "samples/v15-11.png", "samples/v15-12.png", "samples/v15-13.png", "samples/v16-11.png", "samples/v16-12.png", "samples/v16-13.png", "samples/v2-11.png", "samples/v2-12.png", "samples/v2-13.png", "samples/v6-11.png", "samples/v6-12.png", "samples/v6-13.png", "samples/v7-11.png", "samples/v7-12.png", "samples/v7-13.png", "samples/v8-11.png", "samples/v8-12.png", "samples/v8-13.png", "samples/v9-11.png", "samples/v9-12.png", "samples/v9-13.png", "samples/vad2700.wav", "samples/vad2800.wav", "samples/vad2900.wav", "scan.mjs", "sources.html", "style.css", "vision.mjs"]
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(version)
 let i=0
 async function job(){
  while(i<core.length){
   const path=core[i++]
   if(await cache.match(path))continue
   const response=await fetch(path,{cache:'reload'})
   if(!response.ok)throw Error(path)
   await cache.put(path,response)
  }
 }
 await Promise.all(Array.from({length:6},job))
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{
 const req=e.request
 if(req.method!=='GET'||!req.url.startsWith(scope))return
 e.respondWith((async()=>{
  const url=new URL(req.url);url.hash='';url.search=''
  const key=url.href===scope?scope+'index.html':url.href
  const cache=await caches.open(version),saved=await cache.match(key)
  if(saved)return saved
  const res=await fetch(req)
  if(res.ok&&res.status===200&&key.startsWith(scope+'runtime/'))await cache.put(key,res.clone()).catch(()=>{})
  return res
 })())
})
