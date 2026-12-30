import {controls} from './inputs.mjs'
import {catalog,plus,decode,num,loadCode,kind,loadSample,compute} from './engine.mjs'
import {wav} from './audio.mjs'
import {scan,scanTask} from './scan.mjs'
const $=q=>document.querySelector(q),main=$('#main'),base=(await(await fetch('config.json')).json()).base
const groups=['声音','视觉识别','图像处理','文本','结构化数据','时序信号']
let filter='全部',query='',routeIndex=0,audioURL=[]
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
const summaries='朗读输入的英文数字|放大图片并恢复亮度细节|手写一个数字，识别 0–9|框出图片中的手写数字|分辨十类服饰轮廓|减轻照片中的颗粒噪声|改善轻微模糊的细节|减轻压缩造成的块状痕迹|从拜耳采样重建彩色图像|估计缺失像素的亮度|提取图像轮廓|判断字符是否倒置|分离数字笔迹与背景|判断小图块是否包含人脸|判断图像是否清晰|估算灰度噪声强度|听辨英语数字 0–9|判断录音中是否有人声|抑制语音背景噪声|识别单个音符的音高|分辨不同波形|根据一段文字判断语种|判断英文评价的倾向|识别英文垃圾短信|给英文新闻划分主题|判断英文消息的意图|辨别评论涉及的行业'.split('|')
function card(t){
 const div=document.createElement('article');div.className='card'
 const url=t.plus?'#plus-'+t.id:'#task-'+t.id
 const desc=t.plus?['输入英文短句，合成语音','放大图片至三倍尺寸','拍照辨认千类物体','在照片上标出物体位置'][t.id-1]:summaries[t.id-1]||('输入 '+t.dims[0]+' 项'+('花萼与花瓣尺寸|葡萄酒化学指标|麦粒形状特征|玻璃成分与折射率|车型与价格参数|纸币纹理统计量|卫星影像波段值|车辆轮廓特征|声呐频带能量|望远镜成像参数|葡萄酒理化指标|室内环境读数|建筑结构参数|混凝土配比与龄期|天气与时间参数|空气传感器读数|手机动作特征|手部横坐标均值|每小时用电均值|工艺测量值|轮廓距离均值|红外光谱读数|每小时人流量'.split('|')[t.id-28]))
 const name=num(t.id)+(t.plus?'-plus':'')
 div.innerHTML='<div class="row"><span class="category">'+(t.plus?'预训练':t.group)+'</span><span class="mono">'+(t.plus?t.size:'V40 · '+t.bytes+' B')+'</span></div><button class="code" aria-label="放大 '+t.title+' 二维码"><img loading="lazy" src="codes/'+name+'.png" alt="'+t.title+'"></button><h3><a href="'+url+'">'+t.title+'</a></h3><p>'+desc+'</p><div class="row"><a class="link" href="'+url+'">直接试用</a><a download href="codes/'+name+'.png">保存码</a></div>'
 div.querySelector('button').onclick=()=>qr(t)
 return div
}
function home(pro){
 main.innerHTML='<div class="shelf"><h2>'+(pro?'预训练模型':'扫码试模型')+'</h2><span>点二维码放大，点标题直接运行</span><button id="importQR">相册读码</button><input id="fromQR" type="file" hidden accept="image/*"><button id="share">分享目录</button></div><p id="scanError" role="status"></p><div class="bar"><div class="tabs"></div></div><section class="grid"></section>'
 $('#share').onclick=()=>qr(null)
 {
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
 if(pro){tabs.innerHTML='<h2>预训练入口码 · 首次使用需下载权重</h2>';grid.append(...plus.map(card));return}
 function show(){
  const matches=[catalog[2],plus[2],plus[3],plus[0],...catalog.filter(x=>x.id!==3),plus[1]].filter(t=>(filter==='全部'||filter===t.group||(filter==='视觉识别'&&t.group==='视觉'))&&[t.title,t.kind,t.group,t.source,num(t.id)].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  grid.replaceChildren(...matches.map(card))
  if(!matches.length)grid.innerHTML='<p class="empty">没有匹配的任务，试试其他关键词。</p>'
  for(const b of tabs.children)b.classList.toggle('on',b.dataset.g===filter)
 }
 for(const g of ['全部',...groups]){
  const b=document.createElement('button');b.dataset.g=g;b.textContent=g+(g==='全部'?' 54':'')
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
 main.innerHTML='<a class="back" href="'+(t.plus?'#plus':'#')+'">返回模型库</a><div class="row title"><div><span class="badge">'+mode+'</span><h1>'+t.title+'</h1><p>'+t.note+'</p></div><button class="action" id="getqr">'+qrIcon+' 查看二维码</button></div><div class="work"><section class="panel"><div class="row"><h3>输入'+(type==='vector'?' · '+t.dims[0]+' 维':'')+'</h3><button class="minor" id="next">换个样例 ↻</button></div><div id="input"></div>'+(media?'<input class="inputFile" type="file" id="file" aria-label="选择输入文件" accept="'+type+'/*"><small>'+(type==='audio'?'音频只读取前 10 秒，转为 8 kHz 单声道。':'图片按模型所需尺寸缩放。')+'</small>':'')+(t.plus?'<details><summary>使用已还原的 '+t.kind+'.onnx 文件</summary><input id="local" class="inputFile" type="file" accept=".onnx"></details>':'')+'<button id="run" class="action">在此设备运行</button></section><section class="panel" aria-live="polite"><div class="row"><h3>推理结果</h3><small id="time"></small></div><div id="out"><div class="stage"><p>输入已就绪后，点击运行查看结果。</p></div></div></section></div><section class="info">'+info(t)+'</section><p class="note">'+(t.plus?'离线使用前请保存全部模型。请使用支持 WebAssembly SIMD 的现代浏览器。':'网页提供推理器、任务说明、预处理和样例。扫码进入时，模型数值参数取自网址中的片段。')+'</p>'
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
    v.setAttribute('aria-label','输入内容');v.value=input;v.maxLength=10000;v.placeholder=type==='vector'?'输入 '+t.dims[0]+' 个数字，用空格或逗号分隔':'在此输入自己的文字'
    v.oninput=()=>{current=v.value;out.textContent='输入已修改，请重新运行。';time.textContent=''};area.append(v)
   }
   run.disabled=false
  }catch(e){if(tick===seq){area.textContent='无法读取该样本';error(e)}}
 }
 next.onclick=()=>{if(file)file.value='';sample=(sample+1)%t.examples.length;return load(t.examples[sample])}
 if(file)file.onchange=()=>{if(file.files[0])load(file.files[0])}
 run.onclick=async()=>{
  const start=performance.now()
  run.disabled=next.disabled=true;$('.tools').inert=true;area.inert=true
  for(const el of [file,local,area.querySelector('textarea')])if(el)el.disabled=true
  time.textContent='';out.className='';out.textContent=t.plus?'正在载入模型并运行…':'正在计算…'
  try{
   await new Promise(done=>setTimeout(done,16))
   const result=await compute(model,current,local?.files[0])
   if(index!==routeIndex)return
   time.textContent=Math.round(performance.now()-start)+' ms · 含准备时间'
   showResult(out,result)
  }catch(e){error(e)}
  finally{if(index!==routeIndex)return;$('.tools').inert=false;area.inert=false;run.disabled=next.disabled=false;for(const el of [file,local,area.querySelector('textarea')])if(el)el.disabled=false}
 }
 const custom=controls(t,type,area,file,load,value=>{
  ++seq;current=value;run.disabled=!value;time.textContent='';out.className=''
  out.textContent=value?'已读取笔迹，请点击运行。':'请先在画板上书写。'
 },()=>index===routeIndex,error)
 if(!custom){
  if(type==='text'){await load('');run.disabled=true;const v=area.querySelector('textarea');if(v)v.addEventListener('input',()=>{run.disabled=!v.value.trim()})}
  else await next.onclick()
 }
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
