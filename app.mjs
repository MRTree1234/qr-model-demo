import {catalog,plus,decode,num,loadCode,kind,loadSample,compute} from './engine.mjs'
import {wav} from './audio.mjs'
import {scan,scanTask} from './scan.mjs'
const $=q=>document.querySelector(q),main=$('#main'),base=(await(await fetch('config.json')).json()).base
const groups=['声音','视觉识别','图像处理','文本','结构化数据','时序信号']
const paths=['M3 10v4m4-9v14m5-17v20m5-16v12m4-9v6','M3 8V3h5m8 0h5v5M3 16v5h5m8 0h5v-5M7 12a5 5 0 1 0 10 0a5 5 0 1 0-10 0','M3 4h18v16H3zM3 17l6-6 4 4 3-3 5 5M15 8h1','M3 4h18v13H9l-5 4V4m4 5h9M8 13h5','M3 4h18v16H3zM3 10h18M3 15h18M10 4v16','M3 19h18M3 5v14M6 14l4-5 4 3 6-8']
let filter='全部',query='',routeIndex=0,audioURL=[]
function icon(g){
 const j=Math.max(0,groups.indexOf(g))
 return '<span class="icon c'+j+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[j]+'"/></svg></span>'
}
const qrIcon='<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><path fill-rule="evenodd" d="M1 1h6v6H1zM3 3v2h2V3zM9 1h6v6H9zM11 3v2h2V3zM1 9h6v6H1zM3 11v2h2v-2zM9 9h3v3H9zM12 12h3v3h-3zM13 9h2v2h-2zM9 13h2v2H9z"/></svg>'
function qr(t){
 const url='codes/'+(t?num(t.id)+(t.plus?'-plus':''):'start')+'.png'
 $('#qtitle').textContent=t?t.title:'手机打开模型库'
 $('#qimage').src=url;$('#download').href=url
 $('#qhint').textContent=(t&&!t.plus?'V40-'+t.ec+' · 内含 '+t.bytes+' 字节模型包。':'入口码 · 打开网页后加载权重。')+'请使用手机相机扫码。若长网址被截断，可在首页从相册读取原图。 '+base
 $('#readQR')?.remove()
 if(t&&!t.plus){
  const read=document.createElement('button')
  read.id='readQR';read.className='minor';read.textContent='直接解码这张图片并打开'
  read.onclick=async()=>{
   read.disabled=true
   try{const hash=await scanTask(t);$('#qr').close();location.hash=hash}
   catch(e){$('#qhint').textContent=e.message}
   finally{read.disabled=false}
  }
  $('#qr').append(read)
 }
 $('#qr').showModal()
}
$('#close').onclick=()=>$('#qr').close()
function card(t){
 const div=document.createElement('article');div.className='card'
 const url=t.plus?'#plus-'+t.id:'#task-'+t.id
 div.innerHTML='<div class="row"><span class="category">'+icon(t.group)+t.group+'</span><span class="mono">'+(t.plus?t.size:'№ '+num(t.id))+'</span></div><h3><a href="'+url+'">'+t.title+'</a></h3><div class="stat">'+(t.plus?t.source:'<strong>'+t.value+t.unit+'</strong> '+(t.id===4?'窗口准确率':t.metric)+' · '+t.bytes+' B')+'</div><div class="row"><a class="link" href="'+url+'">打开模型</a><button class="tiny">'+qrIcon+' 二维码</button></div>'
 div.querySelector('button').onclick=()=>qr(t)
 return div
}
function home(pro){
 const title=pro?'预训练模型':'一张码，一个小模型'
 main.innerHTML='<section class="hero"><div><div class="eyebrow">EDGE AI &nbsp; / &nbsp; '+(pro?'ONNX RUNTIME WEB':'QR MODEL LAB')+'</div><h1>'+title+'</h1><p>'+(pro?'扫码打开推理页，按需加载 ONNX 权重和约 11 MB 的运行库。也可以在页面选择已还原的本地模型文件。':'扫描任务码，浏览器直接从网址片段读出量化权重。在下方选模型也能试用，目录会从当前站点加载同一份权重。')+'</p><div class="summary"><span>'+(pro?'4 个预训练模型':'50 个实验模型')+'</span><span>'+(pro?'WASM 单线程':'版本 40 · INT4 / INT8')+'</span><span>输入不上传</span></div></div><button class="start"><img alt="模型库入口" src="codes/start.png">手机打开模型库</button></section><div class="bar"><div class="tabs"></div></div><section class="grid"></section><p class="note">'+(pro?'参考指标来自原始模型文档。页面没有复现完整的 ImageNet 或 COCO 基准。':'指标来自各自留出集，适用范围和测试规模见详情。分类看准确率及宏 F1，PSNR 越高越好，RMSE 越低越好。仅在本项目的两种量化配置间选优。')+'</p>'
 $('.start').onclick=()=>qr(null)
 if(!pro){
  $('.hero .summary').insertAdjacentHTML('afterend','<button id="importQR">从相册读取任务码</button><input id="fromQR" type="file" hidden accept="image/*"><p id="scanError" role="status"></p>')
  $('#importQR').onclick=()=>$('#fromQR').click()
  $('#fromQR').onchange=async e=>{
   const f=e.target.files[0],hint=$('#scanError')
   if(!f)return
   hint.textContent='正在本地解码…'
   try{location.hash=await scan(f)}
   catch(err){hint.textContent=err.message}
   finally{e.target.value=''}
  }
 }
 const grid=$('.grid'),tabs=$('.tabs')
 if(pro){tabs.innerHTML='<h2>按需加载</h2>';grid.append(...plus.map(card));return}
 function show(){
  const matches=catalog.filter(t=>(filter==='全部'||filter===t.group)&&[t.title,t.kind,t.group,t.source,num(t.id)].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  grid.replaceChildren(...matches.map(card))
  if(!matches.length)grid.innerHTML='<p class="empty">没有匹配的任务，试试其他关键词。</p>'
  for(const b of tabs.children)b.classList.toggle('on',b.dataset.g===filter)
 }
 for(const g of ['全部',...groups]){
  const b=document.createElement('button');b.dataset.g=g;b.textContent=g+(g==='全部'?' 50':'')
  b.onclick=()=>{filter=g;show()};tabs.append(b)
 }
 $('.bar').insertAdjacentHTML('beforeend','<label class="search"><svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" fill="none"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/></svg><input type="search" aria-label="搜索模型" placeholder="搜索任务或数据集"></label>')
 const input=$('.search input');input.value=query;input.oninput=()=>{query=input.value;show()};show()
}
function audioTag(samples,rate){
 const el=document.createElement('audio');el.controls=true
 el.src=URL.createObjectURL(wav(samples,rate));audioURL.push(el.src)
 return el
}
function appendMedia(container,item,url,name){
 container.append(item)
 const a=document.createElement('a');a.textContent='保存结果 ↓';a.href=url;a.download=name;a.className='link';container.append(a)
}
function showResult(el,r){
 el.replaceChildren()
 if(r.rank){
  const best=document.createElement('div');best.className='big';best.textContent=r.rank[0].name;el.append(best)
  for(const {name,score} of r.rank){
   const line=document.createElement('div');line.className='line'
   line.innerHTML='<span></span><i><b style="width:'+score*100+'%"></b></i><small>'+(score*100).toFixed(1)+'%</small>'
   line.firstChild.textContent=name;el.append(line)
  }
 }else if(r.value){const p=document.createElement('div');p.className='big';p.textContent=r.value;el.append(p)}
 else{
  const stage=document.createElement('div');stage.className='stage';el.append(stage)
  if(r.image){
   if(r.image.width<170)r.image.className='small'
   appendMedia(stage,r.image,r.image.toDataURL(),'output.png')
  }else{
   const a=audioTag(r.sound,r.rate);appendMedia(stage,a,a.src,'output.wav')
  }
  const hint=document.createElement('p');hint.className='note';hint.textContent=r.detail||r.rate+' Hz · '+(r.sound.length/r.rate).toFixed(2)+' 秒';el.append(hint)
 }
}
function info(t){
 const vals=t.plus?[['模型',t.source],['权重',t.size],['执行后端','WASM'],['权重来源','网页或本地文件']]:[['留出集 '+t.metric,t.value+t.unit],['测试样本',t.test.toLocaleString()],['模型包',t.bytes+' B · INT'+t.bits],['二维码','V40-'+t.ec+' · '+t.urlBytes+' B']]
 return vals.map(([k,v])=>'<div><small>'+k+'</small><strong>'+v+'</strong></div>').join('')+(t.plus?'':'<p>'+t.source+'　·　网络 '+t.dims.join(' → ')+'　·　训练 '+t.train+' / 验证 '+t.validation+(t.macroF1!=null?'　·　宏 F1 '+t.macroF1+'%　·　多数类基线 '+t.majority+'%':'')+(t.baseline?'　·　原始基线 '+t.baseline+' dB':'')+'</p>')
}
async function detail(model,fromCode,index){
 const t=model.task,type=kind(t),media=type==='audio'||type==='image'
 const mode=t.plus?'入口码 · 另载 ONNX 权重':fromCode?'权重已从二维码解出 · CRC 通过':'目录加载 · CRC 通过'
 main.innerHTML='<a class="back" href="'+(t.plus?'#plus':'#')+'">返回模型库</a><div class="row title"><div><span class="badge">'+mode+'</span><h1>'+t.title+'</h1><p>'+t.note+'</p></div><button class="action" id="getqr">'+qrIcon+' 查看二维码</button></div><div class="work"><section class="panel"><div class="row"><h3>输入'+(type==='vector'?' · '+t.dims[0]+' 维':'')+'</h3><button class="minor" id="next">换个样例 ↻</button></div><div id="input"></div>'+(media?'<input class="inputFile" type="file" id="file" aria-label="选择输入文件" accept="'+type+'/*"><small>'+(type==='audio'?'音频只读取前 10 秒，转为 8 kHz 单声道。':'图片按模型所需尺寸缩放。')+'</small>':'')+(t.plus?'<details><summary>使用已还原的 '+t.kind+'.onnx 文件</summary><input id="local" class="inputFile" type="file" accept=".onnx"></details>':'')+'<button id="run" class="action">在此设备运行</button></section><section class="panel" aria-live="polite"><div class="row"><h3>推理结果</h3><small id="time"></small></div><div id="out"><div class="stage"><p>输入已就绪后，点击运行查看结果。</p></div></div></section></div><section class="info">'+info(t)+'</section><p class="note">'+(t.plus?'首次运行将下载模型和运行库，建议使用 Wi-Fi。请使用支持 WebAssembly SIMD 的现代浏览器。':'网页提供推理器、任务说明、预处理和样例。扫码进入时，模型数值参数取自网址中的片段。')+'</p>'
 $('#getqr').onclick=()=>qr(t)
 if(t.id<=4){
  const link=document.createElement('a')
  link.className='link';link.href=t.plus?'#task-'+t.id:'#plus-'+t.id
  link.textContent=t.plus?'试用对应单码模型 →':'另载预训练模型 · '+plus[t.id-1].title+' →'
  $('.title p').after(link)
 }
 const out=$('#out'),run=$('#run'),area=$('#input'),next=$('#next'),time=$('#time'),file=$('#file'),local=$('#local')
 let sample=-1,current,seq=0
 function error(e){out.textContent=e.message||String(e);out.className='error'}
 async function load(value){
  const tick=++seq
  run.disabled=true;area.textContent='读取中…';time.textContent='';out.className='';out.textContent='点击运行查看结果。'
  try{
   const input=await loadSample(t,value)
   if(tick!==seq||index!==routeIndex)return
   area.replaceChildren();current=input
   if(media){
    area.className='stage'
    if(type==='image'&&input.width<170)input.className='small'
    area.append(type==='image'?input:audioTag(input,8000))
   }else{
    const v=document.createElement('textarea')
    v.setAttribute('aria-label','输入内容');v.value=input;v.maxLength=10000
    v.oninput=()=>{current=v.value;out.textContent='输入已修改，请重新运行。';time.textContent=''};area.append(v)
   }
   run.disabled=false
  }catch(e){if(tick===seq){area.textContent='无法读取该样本';error(e)}}
 }
 next.onclick=()=>{if(file)file.value='';sample=(sample+1)%t.examples.length;return load(t.examples[sample])}
 if(file)file.onchange=()=>{if(file.files[0])load(file.files[0])}
 run.onclick=async()=>{
  const start=performance.now()
  run.disabled=next.disabled=true
  for(const el of [file,local,area.querySelector('textarea')])if(el)el.disabled=true
  time.textContent='';out.className='';out.textContent=t.plus?'正在载入模型并运行…':'正在计算…'
  try{
   await new Promise(done=>setTimeout(done,16))
   const result=await compute(model,current,local?.files[0])
   if(index!==routeIndex)return
   time.textContent=Math.round(performance.now()-start)+' ms · 含准备时间'
   showResult(out,result)
  }catch(e){error(e)}
  finally{run.disabled=next.disabled=false;for(const el of [file,local,area.querySelector('textarea')])if(el)el.disabled=false}
 }
 await next.onclick()
}
async function route(){
 const hash=location.hash.slice(1),idx=++routeIndex,pro=hash.startsWith('plus')
 $('#qr').close()
 for(const u of audioURL)URL.revokeObjectURL(u)
 audioURL=[];window.scrollTo(0,0)
 $('#lib').classList.toggle('on',!pro);$('#pro').classList.toggle('on',pro)
 try{
  if(!hash||hash==='plus'){home(pro);return}
  let model,fromCode=false
  if(/^plus-[1-4]$/.test(hash))model={task:plus[Number(hash.at(-1))-1]}
  else if(/^task-\d{1,2}$/.test(hash))model=decode(await loadCode(Number(hash.slice(5))),catalog)
  else{model=decode(hash,catalog);fromCode=true}
  if(idx===routeIndex)await detail(model,fromCode,idx)
 }catch(e){main.innerHTML='<a href="#" class="back">返回模型库</a><p class="error"></p>';$('.error').textContent='无法打开模型。'+e.message}
}
window.onhashchange=route
route()
