import {decode,catalog,num} from './engine.mjs'
import {pixels,scaled} from './vision.mjs'
export async function scan(source) {
 if(!window.jsQR)throw Error('无法加载解码器。')
 const im=new Image()
 im.src=source instanceof File?URL.createObjectURL(source):source
 try{
  await im.decode()
  for(const max of [740,1110,1600]){
   const c=scaled(im,max)
   const got=window.jsQR(pixels(c).data,c.width,c.height,{inversionAttempts:'dontInvert'})
   if(got){
    const hash=got.data.split('#')[1]
    if(!hash)throw Error('请选择带模型的任务码，目录码不包含权重。')
    if(!/^plus-[1-4]$/.test(hash))decode(hash,catalog)
    return hash
   }
   if(im.width<=max&&im.height<=max)break
  }
  throw Error('未能识别。请使用未裁剪、无压缩的原始 PNG。')
 }finally{if(source instanceof File)URL.revokeObjectURL(im.src)}
}
export const scanTask=t=>scan('codes/'+num(t.id)+(t.plus?'-plus':'')+'.png')
