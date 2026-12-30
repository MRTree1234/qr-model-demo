export function decode(fragment,catalog){
 const s=fragment.replace(/^#/,'')
 if(!/^[\w-]{30,2953}$/.test(s))throw Error('二维码不完整，请放大原图重扫。')
 const bytes=Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))
 const dv=new DataView(bytes.buffer)
 let crc=-1
 for(const b of bytes.subarray(0,-4)){
  crc^=b
  for(let i=0;i<8;i++)crc=crc&1?(crc>>>1)^0xedb88320:crc>>>1
 }
 if((~crc>>>0)!==dv.getUint32(bytes.length-4,true)) throw Error('CRC 校验失败，数据可能被扫码软件截断。')
 const [magic,ver,id,bits,n,a,b,m,norm]=bytes
 const task=catalog.find(t=>t.id===id)
 if(magic!==81||ver!==1||!task||task.bytes!==bytes.length||bits!==task.bits||task.dims.join()!=[n,a,b,m].join()||norm>1)throw Error('不兼容的模型版本。')
 let pos=9
 const float=()=>{const v=dv.getFloat32(pos,true);pos+=4;if(!Number.isFinite(v))throw Error('参数异常');return v}
 const mu=norm?Array.from({length:n},float):null, sd=norm?Array.from({length:n},float):null
 function unpack(count,bw){
  const scale=float(),values=new Float32Array(count)
  for(let j=0;j<count;j++){
   const q=bw===8?dv.getInt8(pos+j):((bytes[pos+(j>>1)]>>(4*(j%2)))<<28)>>28
   values[j]=q*scale
  }
  pos+=Math.ceil(count*bw/8)
  return values
 }
 const stages=[a,b,m].map((width,i)=>{
  const ins=task.dims[i]
  return {width,ins,w:unpack(width*ins,bits),bias:unpack(width,8),buf:new Float64Array(width)}
 })
 if(pos+4!==bytes.length)throw Error('数据长度异常。')
 const scratch=new Float64Array(n)
 function run(x){
  if(x.length!==n)throw Error('需要 '+n+' 个数值。')
  if(norm){
   for(let j=0;j<n;j++)scratch[j]=(x[j]-mu[j])/sd[j]
   x=scratch
  }
  for(let k=0;k<stages.length;k++){
   const {ins,width,w,bias,buf}=stages[k]
   for(let j=0;j<width;j++){
    let value=bias[j]
    for(let p=j*ins,r=0;r<ins;p++,r++)value+=x[r]*w[p]
    buf[j]=k===2?value:Math.max(0,value)
   }
   x=buf
  }
  return x
 }
 return {task,run}
}
export function softmax(a){
 const vmax=Math.max(...a),p=Array.from(a,v=>Math.exp(v-vmax)),den=p.reduce((a,b)=>a+b)
 return p.map(v=>v/den)
}
export function textFeatures(task,str){
 const s=str.toLowerCase()
 let parts=s.match(/[a-z]+|[0-9]+|[!?$]/g)||[]
 if(task.id===22){
  const t=s.replace(/[^a-zà-ÿ ]/g,'')
  parts=t.split('')
  for(let j=0;j<t.length-1;j++)parts.push(t.slice(j,j+2))
 }
 const counts=new Map()
 for(const word of parts)counts.set(word,(counts.get(word)||0)+1)
 const x=task.vocab.map(v=>counts.get(v)||0),sum=x.reduce((a,b)=>a+b)
 if(!sum)throw Error('没有命中词表，请换一段更长的适用语言文本。')
 return x.map(cur=>task.id===22?30*cur/sum:Math.min(cur,2))
}
