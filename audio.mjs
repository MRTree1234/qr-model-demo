const TAU=Math.PI*2
const clip=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
const mean=a=>a.reduce((s,x)=>s+x,0)/a.length
function fft(r,i,rev=false){
 const n=r.length
 for(let j=1,p=0;j<n;j++){
  let b=n>>1
  for(;p&b;b>>=1)p^=b
  p^=b
  if(j<p){[r[j],r[p]]=[r[p],r[j]];[i[j],i[p]]=[i[p],i[j]]}
 }
 for(let s=2;s<=n;s*=2){
  const ang=TAU/s*(rev?1:-1),wr=Math.cos(ang),wi=Math.sin(ang)
  for(let j=0;j<n;j+=s){
   let a=1,b=0
   for(let k=j;k<j+s/2;k++){
    const l=k+s/2,u=r[l]*a-i[l]*b,v=r[l]*b+i[l]*a
    r[l]=r[k]-u;i[l]=i[k]-v;r[k]+=u;i[k]+=v
    const w=a*wr-b*wi;b=b*wr+a*wi;a=w
   }
  }
 }
 if(rev)for(let k=0;k<n;k++)r[k]/=n
}
function makeReal(r,i){
 for(let k=1;k<128;k++){r[256-k]=r[k];i[256-k]=-i[k]}
 fft(r,i,true)
}
const hann=Array.from({length:256},(_,k)=>.5-.5*Math.cos(TAU*k/255))
function synth(task,run,text){
 if(!/^[0-9]{1,20}$/.test(text))throw Error('请输入 1 至 20 位数字。')
 const all=[]
 for(const char of text){
  const n=task.durations[+char],y=new Float64Array(n+480),frames=Math.floor(n/80)
  for(let j=0;j<=frames;j++){
   const t=j/frames,x=Array(10).fill(0);x[+char]=1;x.push(t)
   for(const h of [1,2,3,5])x.push(Math.sin(Math.PI*t*h),Math.cos(Math.PI*t*h))
   const p=run(x),voiced=clip(p[24]/.48)
   const r=new Float64Array(256),im=r.slice()
   for(let k=1;k<128;k++){
    const loc=clip(k<64?k/4-.5:16+(k-64)/8-.5,0,23),l=Math.floor(loc),a=loc-l
    const m=Math.exp(5*clip(p[l]*(1-a)+p[Math.min(23,l+1)]*a,-1.4,.76))
    const v=voiced*(k>90?.55:1),q=Math.random()*TAU
    const phase=TAU*k*(j*80-128)/256,amp=k%4===0?2.4*v:0
    r[k]=m*(amp*Math.cos(phase)+Math.sqrt(1-v)*Math.cos(q))
    im[k]=m*(amp*Math.sin(phase)+Math.sqrt(1-v)*Math.sin(q))
   }
   makeReal(r,im)
   for(let k=0;k<256;k++)y[j*80+k]+=r[k]*hann[k]
  }
  all.push(...y)
 }
 return Float32Array.from(all)
}
function tone(kind,v,run){
 const r=new Float64Array(4096),im=r.slice(),st=Math.floor((v.length-2048)/2)
 for(let j=0;j<2048;j++)r[j]=(v[st+j]||0)*(.5-.5*Math.cos(TAU*j/2047))
 fft(r,im)
 const a=r.slice(0,2048).map((u,j)=>Math.hypot(u,im[j]))
 const peak=(k,w)=>Math.max(0,...a.slice(k-w,k+w+1))
 if(kind==='pitch')return run(Array.from({length:12},(_,j)=>peak(Math.round(261.625565*2**(j/12)*4096/8000),4)/(Math.max(...a)+1e-7)))
 const k=a.indexOf(Math.max(...a.slice(35,401)),35)
 return run(Array.from({length:12},(_,j)=>peak(k*(j+1),5)/Math.max(1e-9,peak(k,5))))
}
export function audioProcess({task,run},input){
 const kind=task.kind
 if(kind==='tts')return {sound:synth(task,run,input),rate:8000}
 let max=0
 for(const x of input)max=Math.max(max,Math.abs(x))
 if(max<.00005||input.length<400)throw Error('音频过短或没有声音。')
 const v=kind==='spoken'?input.map(x=>x/max):input
 if(kind==='pitch'||kind==='wave')return {pred:tone(kind,v,run)}
 const frames=[]
 for(let start=-128;start<=v.length-128;start+=80){
  const r=new Float64Array(256),im=r.slice(),f=Array(16).fill(0)
  for(let j=0;j<256;j++)r[j]=(v[start+j]||0)*hann[j]
  fft(r,im)
  for(let j=0;j<128;j++)f[j>>3]+=Math.hypot(r[j],im[j])/8
  frames.push({r,im,f:f.map(x=>Math.log(x+.001)),start})
 }
 if(kind==='clean'){
  const min=frames[0].f.map((_,k)=>frames.map(b=>b.f[k]).sort((a,b)=>a-b)[Math.floor(.15*(frames.length-1))])
  const sound=new Float32Array(v.length),scale=sound.slice()
  for(const {r,im,f,start} of frames){
   const mask=run([...f,...f.map((x,k)=>x-min[k])])
   for(let j=0;j<128;j++){const m=clip(mask[j>>3],.03);r[j]*=m;im[j]*=m}
   r[128]=0;makeReal(r,im)
   for(let j=0;j<256;j++)if(start+j>=0&&start+j<v.length){sound[start+j]+=r[j]*hann[j];scale[start+j]+=hann[j]**2}
  }
  return {sound:sound.map((x,k)=>x/Math.max(.1,scale[k])),rate:8000}
 }
 const rows=frames.map(({f})=>{const m=mean(f);return f.map(x=>x-m)})
 const avg=a=>a[0].map((_,k)=>mean(a.map(v=>v[k])))
 const mu=avg(rows),sd=mu.map((x,k)=>Math.sqrt(mean(rows.map(a=>(a[k]-x)**2))))
 const features=[...mu,...sd]
 if(kind==='spoken')for(let i=0,start=0;i<3;i++){
  const n=Math.floor(rows.length/3)+(i<rows.length%3?1:0)
  features.push(...avg(rows.slice(start,start+n)));start+=n
 }
 return {pred:run(features)}
}
export async function readAudio(buf){
 const ctx=new OfflineAudioContext(1,1,8000)
 const audio=await ctx.decodeAudioData(buf)
 return audio.getChannelData(0).slice(0,80000)
}
export function wav(samples,rate){
 const data=new ArrayBuffer(44+samples.length*2),v=new DataView(data)
 const chars=(p,s)=>Array.from(s).forEach((c,k)=>v.setUint8(p+k,c.charCodeAt(0)))
 const set=(p,x)=>v.setUint32(p,x,true)
 chars(0,'RIFF');set(4,data.byteLength-8);chars(8,'WAVEfmt ');set(16,16);set(20,65537)
 set(24,rate);set(28,rate*2);set(32,1048578);chars(36,'data');set(40,samples.length*2)
 let peak=1e-6
 for(const x of samples)peak=Math.max(peak,Math.abs(x))
 samples.forEach((s,j)=>v.setInt16(44+2*j,s/peak*30000,true))
 return new Blob([data],{type:'audio/wav'})
}
