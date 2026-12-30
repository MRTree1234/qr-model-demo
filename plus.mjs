import {pixels,canvas,scaled,boxes,gray} from './vision.mjs'
const base='runtime/'
let session,key
async function loadVoice(){
 const chunks=await Promise.all(Array.from({length:5},async(_,i)=>{
   const response=await fetch(base+'tts-'+i+'.bin')
   if(!response.ok)throw Error('语音模型下载失败，请检查网络后重试。')
   return new Uint8Array(await response.arrayBuffer())
 }))
 const bytes=new Uint8Array(chunks.reduce((s,x)=>s+x.length,0))
 let offset=0
 for(const part of chunks){bytes.set(part,offset);offset+=part.length}
 const digest=await crypto.subtle.digest('SHA-256',bytes)
 if(Array.from(new Uint8Array(digest),c=>c.toString(16).padStart(2,'0')).join('')!=='13cf610a20d9bec7d8948801ab073a65d85bf65b793927e3243f6fbf367cd0a5')throw Error('语音模型校验失败，请刷新后重试。')
 return bytes
}
export const plus=[
 {id:1,kind:'tts',title:'英文语音合成',source:'MMS-TTS · VITS INT8',size:'38.36 MB',note:'英文短句，限 100 个字符。16 kHz 输出。Meta / Xenova，CC BY-NC 4.0，仅非商业用途。',examples:['Hello, welcome to the edge AI lab.','This voice runs on your device.','Today is a beautiful day.']},
 {id:2,kind:'sr',title:'图像超分 ×3',source:'Sub-pixel CNN',size:'240 KB',note:'对亮度通道做三倍超分，色度使用插值。输入长边最多 256 像素。',examples:['v2-11.png','v2-12.png','v2-13.png']},
 {id:3,kind:'classify',title:'千类图片分类',source:'ShuffleNet V2 ×0.5',size:'5.51 MB',note:'ImageNet 1000 类，居中裁剪，输出英文标签。原模型官方 Top-1 为 60.552%。',examples:['../runtime/dog.jpg','v2-13.png','v2-11.png']},
 {id:4,kind:'detect',title:'通用目标检测',source:'SSDLite320 · MobileNet V3',size:'13.83 MB',note:'COCO 物体框，显示置信度 ≥ 35% 的目标。原模型官方 COCO 验证集 box mAP 为 21.3，网页后处理有差异。',examples:['../runtime/dog.jpg','v2-13.png','v2-11.png']}
].map(v=>({...v,plus:true,group:v.id===1?'声音':'视觉'}))
export async function release(){if(session){await session.release();session=null}}
export async function pretrain(t,input,local){
 const kind=t.kind
 if(!window.ort)throw Error('浏览器运行库未加载。')
 const ort=window.ort
 if(!session||key!==kind||local){
  await release()
  ort.env.wasm.numThreads=1
  ort.env.wasm.wasmPaths=new URL(base,location.href).href
  session=await ort.InferenceSession.create(local?new Uint8Array(await local.arrayBuffer()):(kind==='tts'?await loadVoice():base+kind+'.onnx'),{executionProviders:['wasm']})
  key=local?'local':kind
 }
 if(kind==='tts'){
  const vocab=await (await fetch(base+'vocab.json')).json()
  const text=input.toLowerCase().trim().replace(/[,.?!;:]/g,' ').replace(/ +/g,' ').trim()
  if(!/^[a-z' -]{1,100}$/.test(text))throw Error('请输入英文短句，数字请拼写为英文单词。')
  const a=[0]
  for(const c of text)a.push(vocab[c],0)
  const ids=new ort.Tensor('int64',BigInt64Array.from(a,BigInt),[1,a.length])
  const mask=new ort.Tensor('int64',new BigInt64Array(a.length).fill(1n),[1,a.length])
  const res=await session.run({input_ids:ids,attention_mask:mask},['waveform'])
  return {sound:res.waveform.data,rate:16000}
 }
 if(kind==='sr'){
  const src=scaled(input,256),w=src.width,h=src.height
  const res=await session.run({input:new ort.Tensor('float32',gray(src).map(v=>v/255),[1,1,h,w])})
  const out=canvas(3*w,3*h),ctx=out.getContext('2d')
  ctx.drawImage(src,0,0,3*w,3*h)
  const f=pixels(out),g=gray(out)
  res.image.data.forEach((v,i)=>{for(let j=0;j<3;j++)f.data[i*4+j]+=v*255-g[i]})
  ctx.putImageData(f,0,0)
  return {image:out,detail:w+' × '+h+' → '+3*w+' × '+3*h+' px'}
 }
 const labels=(await (await fetch(base+'labels.json')).json())[kind]
 const cl=kind==='classify',n=cl?224:320
 const src=canvas(n,n),ctx=src.getContext('2d')
 if(cl){
  const w=input.width,h=input.height,s=Math.min(w,h)*224/256
  ctx.drawImage(input,(w-s)/2,(h-s)/2,s,s,0,0,n,n)
 }else ctx.drawImage(input,0,0,n,n)
 const data=pixels(src).data,x=new Float32Array(3*n*n)
 for(let i=0;i<n*n;i++)for(let j=0;j<3;j++){
  const v=data[4*i+j]/255
  x[j*n*n+i]=cl?(v-[.485,.456,.406][j])/[.229,.224,.225][j]:v
 }
 const res=await session.run({input:new ort.Tensor('float32',x,[1,3,n,n])})
 if(cl)return {pred:res.logits.data,labels}
 const img=scaled(input,800),a=[],b=res.boxes.data
 res.scores.data.forEach((score,i)=>{
  if(score<.35||i%91===0)return
  const j=Math.floor(i/91)*4
  a.push({x:b[j]*img.width,y:b[j+1]*img.height,w:(b[j+2]-b[j])*img.width,h:(b[j+3]-b[j+1])*img.height,label:labels[i%91],score})
 })
 return boxes(img,a,.55)
}
