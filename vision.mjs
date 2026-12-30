import {softmax} from './network.mjs'
export function canvas(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;return c
}
export function scaled(src,limit){
 const s=Math.min(1,limit/Math.max(src.width,src.height))
 const out=canvas(Math.max(1,Math.round(src.width*s)),Math.max(1,Math.round(src.height*s)))
 out.getContext('2d').drawImage(src,0,0,out.width,out.height)
 return out
}
export function pixels(im){return im.getContext('2d').getImageData(0,0,im.width,im.height)}
export function gray(im){
 const a=pixels(im).data
 return Float32Array.from({length:a.length/4},(_,i)=>.299*a[4*i]+.587*a[4*i+1]+.114*a[4*i+2])
}
const bound=(v,n)=>Math.min(n-1,Math.max(0,v))
export function boxes(image,candidates,threshold=.4){
 const overlap=(a,b)=>{
  const h=Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y))
  const w=Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))
  return h*w/(a.w*a.h+b.w*b.h-h*w)
 }
 const keep=[]
 for(const b of candidates.sort((a,b)=>b.score-a.score)){
  if(!keep.some(a=>a.label===b.label&&overlap(a,b)>threshold))keep.push(b)
  if(keep.length>=30)break
 }
 const c=canvas(image.width,image.height),ctx=c.getContext('2d')
 ctx.drawImage(image,0,0)
 const big=image.width>220
 ctx.lineWidth=big?3:1
 ctx.font='bold 15px sans-serif'
 for(const b of keep){
  ctx.strokeStyle='#00f1b1';ctx.strokeRect(b.x,b.y,b.w,b.h)
  if(big){
   const label=b.label+' '+Math.round(b.score*100)+'%',y=Math.max(22,b.y)
   ctx.fillStyle='#00f1b1';ctx.fillRect(b.x,y-22,ctx.measureText(label).width+10,22)
   ctx.fillStyle='#002620';ctx.fillText(label,b.x+5,y-6)
  }
 }
 return {image:c,detail:keep.length?'检测到 '+keep.length+' 个目标 · '+[...new Set(keep.map(v=>v.label))].join('、'):'未检测到符合阈值的目标',count:keep.length}
}
function sample(g,w,h,x,y,rw,rh){
 const a=[]
 for(let j=0;j<8;j++)for(let i=0;i<8;i++){
  const l=x+i*rw/8,r=l+rw/8,t=y+j*rh/8,b=t+rh/8
  let v=0
  for(let yy=Math.floor(t);yy<Math.ceil(b);yy++)for(let xx=Math.floor(l);xx<Math.ceil(r);xx++)
   v+=g[bound(yy,h)*w+bound(xx,w)]*(Math.min(yy+1,b)-Math.max(t,yy))*(Math.min(xx+1,r)-Math.max(l,xx))
  a.push(v*64/(rw*rh*255))
 }
 return a
}
function detector(src,g,run){
 const {width:w,height:h}=src,list=[]
 for(let l=Math.max(16,Math.round(Math.min(w,h)*.28));l<=Math.min(w,h);l=Math.ceil(l*1.19)){
  const step=Math.max(2,Math.round(l/9))
  for(let y=0;y<=h-l;y+=step)for(let x=0;x<=w-l;x+=step){
   const v=sample(g,w,h,x,y,l,l)
   const sum=v.reduce((a,b)=>a+b)
   if(sum<3.4||sum>20)continue
   const score=softmax(run(v))[1]
   if(score<.88)continue
   let edge=0,mx=0,my=0
   v.forEach((a,j)=>{const u=j%8,t=j>>3;mx+=a*u;my+=a*t;if(u===0||u===7||t===0||t===7)edge+=a})
   if(edge>sum*.09)continue
   const cost=.02*Math.hypot(mx/sum-3.5,my/sum-3.5)+.004*Math.abs(9-sum)
   list.push({x,y,w:l,h:l,label:'数字',score:score-cost})
  }
 }
 return boxes(src,list,.22)
}
function stats(v){
 function part(a){
  const z=a.map(Math.abs),n=z.length
  return [z.reduce((a,b)=>a+b)/n/50,z.reduce((a,b)=>a+b*b,0)/n/3000,...[1,3,6,10,20,40,80].map(t=>z.filter(x=>x<t).length/n)]
 }
 const u=[],w=[],l=[]
 for(let i=0;i<1024;i++){
  if(i>=32)u.push(v[i]-v[i-32])
  if(i%32)w.push(v[i]-v[i-1])
  if(i>31&&i<992&&i%32>0&&i%32<31)l.push(v[i+1]+v[i-1]+v[i+32]+v[i-32]-4*v[i])
 }
 return [...part(u),...part(w),...part(l)]
}
export function vision({task,run},input){
 const kind=task.kind,src=scaled(input,kind==='detect'?360:384),g=gray(src),w=src.width,h=src.height
 if(kind==='classify'||kind==='face')return {pred:run(sample(g,w,h,0,0,w,h))}
 if(kind==='detect')return detector(src,g,run)
 if(kind==='blur'||kind==='noise'){
  if(w<32||h<32)throw Error('图片至少为 32×32。')
  let total=0,n=0
  for(let y=0;y+32<=h;y+=32)for(let x=0;x+32<=w;x+=32){
   const a=Array.from({length:1024},(_,k)=>g[(y+(k>>5))*w+x+k%32]),p=run(stats(a))
   total+=kind==='blur'?softmax(p)[1]:p[0];n++
  }
  return kind==='blur'?{probs:[1-total/n,total/n]}:{pred:[total/n]}
 }
 const s=kind==='sr'?2:1,out=canvas(w*s,h*s),ctx=out.getContext('2d')
 ctx.drawImage(src,0,0,w*s,h*s)
 const frame=pixels(out),d=frame.data,luma=gray(out),p=new Float32Array(27)
 if(kind==='bayer')for(let j=0;j<w*h;j++)g[j]=d[4*j+(j%w%2)+(Math.floor(j/w)%2)]
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  if(kind==='inpaint'&&(x%5!==2||y%5!==2))continue
  const base=g[y*w+x];let ix=0
  for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
   if(kind==='inpaint'&&!dx&&!dy)continue
   const val=g[bound(y+dy,h)*w+bound(x+dx,w)]
   p[ix++]=kind==='bayer'||kind==='inpaint'||kind==='segment'?val/255:(val-base)/64
  }
  if(kind==='bayer'){p[ix++]=x%2;p[ix++]=y%2}
  const v=run(p.subarray(0,ix))
  for(let j=0;j<s*s;j++){
   const k=(s*y+Math.floor(j/s))*s*w+x*s+j%s
   if(kind==='bayer')for(let t=0;t<3;t++)d[4*k+t]=255*v[t]
   else if(kind==='edges'||kind==='segment')d[k*4]=d[k*4+1]=d[k*4+2]=v[1]>v[0]?255:0
   else{
    const delta=(kind==='inpaint'?255*v[0]:base+32*v[j])-luma[k]
    for(let t=0;t<3;t++)d[4*k+t]+=delta
   }
  }
 }
 ctx.putImageData(frame,0,0)
 return {image:out,detail:w+' × '+h+' → '+out.width+' × '+out.height+' px'}
}
