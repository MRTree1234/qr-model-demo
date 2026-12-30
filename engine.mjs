import {decode,textFeatures,softmax} from './network.mjs'
import {plus,pretrain} from './plus.mjs'
import {audioProcess,readAudio} from './audio.mjs'
import {vision,scaled} from './vision.mjs'
export {plus,decode}
export const num=id=>String(id).padStart(2,'0')
export const catalog=await (await fetch('catalog.json')).json()
export const loadCode=async id=>(await fetch('links/'+num(id)+'.txt')).text()
export const kind=t=>t.kind==='vector'?'vector':['tts','text'].includes(t.kind)?'text':t.group==='声音'?'audio':'image'
export async function loadSample(t,s){
 if(kind(t)==='audio'){
  const buf=s instanceof File?await s.arrayBuffer():await (await fetch('samples/'+s)).arrayBuffer()
  return readAudio(buf)
 }
 if(kind(t)==='image'){
  const im=new Image()
  im.src=s instanceof File?URL.createObjectURL(s):'samples/'+s
  try{await im.decode();return scaled(im,1280)}finally{if(s instanceof File)URL.revokeObjectURL(im.src)}
 }
 return String(s)
}
export async function compute(model,input,local){
 const t=model.task
 let result
 if(t.plus)result=await pretrain(t,input,local)
 else if(t.group==='声音')result=audioProcess(model,input)
 else if(kind(t)==='image')result=vision(model,input)
 else{
  const x=t.kind==='text'?textFeatures(t,input):input.trim().split(/[\s,，;；]+/).map(Number)
  if(x.length!==t.dims[0]||!x.every(Number.isFinite)||x.some(v=>Math.abs(v)>1e10))throw Error('请输入 '+t.dims[0]+' 个有效数字。')
  result={pred:model.run(x)}
 }
 if(result.pred&&!result.pred.every(Number.isFinite))throw Error('输出溢出，请检查输入范围。')
 if(result.probs||result.pred&&(t.labels||result.labels)){
  const labels=result.labels||t.labels
  const p=result.probs||softmax(result.pred)
  result.rank=Array.from(p,(score,j)=>({name:labels[j],score})).sort((a,b)=>b.score-a.score).slice(0,5)
 }else if(result.pred)result.value=Number((result.pred[0]*(t.factor||1)).toFixed(3))+(t.units||'')
 return result
}
