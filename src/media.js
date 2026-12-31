// The small document index stays in localStorage. Larger originals go to
// IndexedDB as blobs and are never placed in HTML or sent to a server.
const mediaTypes=['image','pdf','audio','video']
const pictures=['valley','pacific','summit']
const samples=[
 {id:'valley',name:'Yosemite Valley.webp',type:'image'},
 {id:'pacific',name:'Pacific Coast.webp',type:'image'},
 {id:'summit',name:'Winter Light.webp',type:'image'},
 {id:'guide',name:'Welcome.pdf',type:'pdf'},
 {id:'tides',name:'Tides.mp4',type:'video'},
 {id:'surf',name:'Surf.wav',type:'audio'}
]
const mediaById=k=>samples.find(d=>d.id===k)||lookup(k)
const inPlayer=d=>d?.type==='audio'||d?.type==='video'
const binary=d=>mediaTypes.includes(d?.type)
const mediaFor=app=>[...docs.filter(d=>live(d)&&(binary(d)||d.type==='png')),...samples].filter(d=>inPlayer(d)===(app==='player'))
const mediaState={viewer:{},player:{}}
const sampleURL=k=>'data:image/webp;base64,'+DATA.photos[k]
const tempFiles=new Map()
let dbPromise
function getDB(){
 if(!dbPromise)dbPromise=new Promise((ok,bad)=>{
   const req=indexedDB.open(scope+'.media',1)
   req.onupgradeneeded=()=>req.result.createObjectStore('files')
   req.onsuccess=()=>ok(req.result)
   req.onerror=()=>bad(req.error)
 })
 return dbPromise
}
async function storage(op,k,v){
 const db=await getDB()
 return new Promise((ok,bad)=>{
   const tx=db.transaction('files',op==='get'?'readonly':'readwrite')
   const store=tx.objectStore('files')
   const req=op==='get'?store.get(k):op==='put'?store.put(v,k):store.delete(k)
   tx.oncomplete=()=>ok(req.result)
   tx.onabort=()=>bad(tx.error)
 })
}
async function putBlob(file){
 const k='blob-'+Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')
 try{await storage('put',k,file)}
 catch{
   // WebKit can support IndexedDB but refuse Blob values in a private store.
   try{await storage('put',k,{type:file.type,bytes:await file.arrayBuffer()})}
   catch{tempFiles.set(k,file);toast('Storage unavailable. Export this file before leaving this tab.')}
 }
 return k
}
function forgetBlob(k){
 if(!k||docs.some(d=>binary(d)&&d.text===k))return
 tempFiles.delete(k)
 storage('delete',k).catch(()=>{})
}
async function mediaBlob(d){
 if(samples.includes(d)){
   if(d.type==='image')return new Blob([bytes(DATA.photos[d.id])],{type:'image/webp'})
   return new Blob([bytes(DATA[d.id])],{type:d.type==='pdf'?'application/pdf':d.type==='audio'?'audio/wav':'video/mp4'})
 }
 if(d.type==='png')return new Blob([bytes(d.text.split(',')[1])],{type:'image/png'})
 const blob=tempFiles.get(d.text)||await storage('get',d.text)
 if(!blob)throw Error('Original unavailable. Reimport the file to open it.')
 return blob instanceof Blob?blob:new Blob([blob.bytes],{type:blob.type})
}
function kind(file){
 if(file.type==='application/pdf'||/\.pdf$/i.test(file.name))return 'pdf'
 if(/^image\/(jpeg|png|webp|avif|gif|bmp|heic)$/.test(file.type)||/\.(png|jpe?g|webp|gif|avif|bmp|heic)$/i.test(file.name))return 'image'
 if(file.type.startsWith('audio/')||/\.(mp3|m4a|wav|ogg|flac|aac|opus)$/i.test(file.name))return 'audio'
 if(file.type.startsWith('video/')||/\.(mp4|webm|mov|m4v|ogv)$/i.test(file.name))return 'video'
 return null
}
async function importMedia(file,folder){
 const type=kind(file)
 if(!type)return toast('Choose a supported image, PDF, audio or video file.')
 if(!file.size||file.size>256*1024*1024)return toast('Choose a non-empty file up to 256 MiB.')
 const key=await putBlob(file)
 const d=addFile(file.name,key,type,folder)
 d.size=file.size;persist()
 if(!tempFiles.has(key))alertUser(fileIcon(d),'Added to '+directory(inFolder(d)),d.name,'document:'+d.id)
 return d
}
actions.chooseMedia=app=>{
 const input=$('#mediaImport')
 input.accept=app==='player'?'audio/*,video/*':['wall','photos'].includes(app)?'image/*':'image/*,application/pdf'
 input.dataset.for=app
 input.click()
}
$('#mediaImport').onchange=async e=>{
 const files=[...e.target.files],app=e.target.dataset.for
 e.target.value=''
 const imported=[]
 for(const file of files){
   const d=await importMedia(file,kind(file)==='image'?'pictures':'downloads')
   if(d)imported.push(d)
 }
 if(!imported.length)return
 if(app==='photos'&&photoView&&imported[0].type==='image')return photoView.imported(imported[0])
 if(app==='wall'&&imported[0].type==='image')return setPhoto(imported[0])
 showMedia(imported[0])
}
function disposeMedia(app){
 const state=mediaState[app]
 if(state.video){state.video.pause();state.video.removeAttribute('src');state.video.load()}
 if(state.url)URL.revokeObjectURL(state.url)
 state.obs?.disconnect()
 state.paint?.cancel()
 state.loading?.destroy()?.catch(()=>{})
 mediaState[app]={}
 if(app==='player')syncSound()
}
function showMedia(d){
 if(!live(d))return
 const app=inPlayer(d)?'player':'viewer'
 if(!win(app)){mediaState[app].first=d;launch(app)}
 else {launch(app);openMedia(app,d)}
}
actions.media=k=>showMedia(mediaById(k))
actions.saveMedia=app=>exportBinary(mediaState[app].doc)
async function exportBinary(d){
 if(!d)return
 try{
   const file=await mediaBlob(d)
   const a=document.createElement('a')
   a.href=URL.createObjectURL(file);a.download=d.name;a.click()
   setTimeout(()=>URL.revokeObjectURL(a.href),45000)
 }catch(e){toast(e.message)}
}
actions.mediaSide=app=>content(app).classList.toggle('folded')
actions.setPhoto=()=>setPhoto(mediaState.viewer.doc)
actions.mediaExport=app=>actions.saveMedia(app)
for(const app of ['player','viewer'])builders[app]=()=>{
 const d=mediaState[app].first||mediaFor(app)[0]
 openMedia(app,d)
}
function mediaList(app){
 const s=mediaState[app]
 const host=win(app)&&$('.library',content(app))
 if(!host)return
 const items=mediaFor(app)
 host.innerHTML=['My files','Included'].map((label,i)=>{
   const group=items.filter(d=>samples.includes(d)===!!i)
   return group.length?'<h4>'+label+'</h4>'+group.map(d=>cmd('media:'+d.id,(d.type==='image'&&samples.includes(d)?'<img src="'+sampleURL(d.id)+'" alt="">':sym(d.type==='pdf'?'pdf':inPlayer(d)?'play':'image'))+'<span class="ell">'+esc(d.name)+'</span>','class="'+(s.doc===d?'selected':'')+'" title="'+esc(d.name)+'"')).join(''):''
 }).join('')
}
function openMedia(app,d,autoplay=false){
 if(!live(d))return
 disposeMedia(app)
 const s=mediaState[app],player=app==='player'
 s.doc=d;s.index=1;s.zoom=0;s.angle=0
 saveWindows()
 const c=content(app)
 title(app,'')
 toolbar(app,tool('mediaSide:'+app,'sidebar','Toggle sidebar')+'<b class="ell mediaName">'+esc(d.name)+'</b><span class="spacer"></span>'+
   (!player?tool('zoomMedia:out','minus','Zoom out')+tool('zoomMedia:in','plus','Zoom in')+tool('zoomMedia:fit','fit','Fit to window')+tool('rotate','rotate','Rotate right')+(d.type!=='pdf'?tool('setPhoto','desk','Set as wallpaper'):''):'')+
   tool('chooseMedia:'+app,'folder','Open files…')+tool('saveMedia:'+app,'share','Export original'))
 c.innerHTML='<aside class="library"></aside><div class="mediaMain"><div class="stage"><span class="waiting">Opening…</span></div><div class="transport"></div></div>'
 mediaList(app)
 const stage=$('.stage',c),bar=$('.transport',c)
 s.stage=stage;s.bar=bar
 s.problem=msg=>{
   if(mediaState[app]!==s)return
   stage.innerHTML='<div class="mediaProblem">'+esc(msg)+'<br>'+cmd('chooseMedia:'+app,'Open another file','class="btn"')+'</div>'
 }
 c.ondragover=e=>e.preventDefault()
 c.ondrop=async e=>{
   e.preventDefault()
   const file=e.dataTransfer.files[0],doc=lookup(e.dataTransfer.getData('text/x-cove'))
   if(file)await importOne(file,'downloads')
   else if(live(doc)&&(binary(doc)||doc.type==='png'))showMedia(doc)
 }
 mediaBlob(d).then(async blob=>{
   if(mediaState[app]!==s)return
   if(d.type==='pdf')return loadPDF(s,blob)
   s.url=URL.createObjectURL(blob)
   if(player)return playTrack(s,autoplay)
   const img=new Image()
   img.alt=d.name
   img.ondragstart=e=>e.preventDefault()
   img.onerror=()=>s.problem('This image could not be decoded.')
   img.onload=()=>{
     if(mediaState.viewer!==s)return
     s.img=img
     stage.replaceChildren(img)
     bar.innerHTML='<span>'+img.naturalWidth+' × '+img.naturalHeight+'</span><span class="spacer"></span><b id="zoomRead"></b>'
     observeStage(s)
   }
   img.src=s.url
 }).catch(e=>s.problem(e.message))
}
function observeStage(s){
 s.obs=new ResizeObserver(()=>{if(!s.zoom)renderPreview(s)})
 s.obs.observe(s.stage)
 renderPreview(s)
}
let renderer
async function pdfLibrary(){
 if(!renderer)renderer=(async()=>{
   const modules=[]
   for(const data of DATA.pdfjs){
     const script=await new Response(new Blob([bytes(data)]).stream().pipeThrough(new DecompressionStream('gzip'))).blob()
     const url=URL.createObjectURL(new Blob([script],{type:'text/javascript'}))
     try{modules.push(await import(url))}finally{URL.revokeObjectURL(url)}
     if(modules.length===1)globalThis.pdfjsWorker=modules[0]
   }
   return modules[1]
 })()
 return renderer
}
async function loadPDF(s,blob){
 const lib=await pdfLibrary()
 if(mediaState.viewer!==s)return
 const data=new Uint8Array(await blob.arrayBuffer())
 if(mediaState.viewer!==s)return
 s.loading=lib.getDocument({data,isEvalSupported:false,useSystemFonts:true,useWasm:false,stopAtErrors:false,maxImageSize:32000000})
 s.loading.onPassword=()=>{s.problem('Password-protected PDFs are unsupported.');s.loading.destroy().catch(()=>{})}
 s.pdf=await s.loading.promise
 if(mediaState.viewer!==s)return
 s.bar.innerHTML=tool('page:-1','left','Previous page')+'<input id="pageNo" type="number" aria-label="Page number" min="1" max="'+s.pdf.numPages+'" value="1"> of '+s.pdf.numPages+tool('page:1','right','Next page')+'<span class="spacer"></span><b id="zoomRead"></b>'
 const input=$('#pageNo')
 input.onchange=()=>goToPage(Math.round(+input.value))
 input.onkeydown=e=>{if(e.key==='Enter')input.blur()}
 observeStage(s)
}
function goToPage(n){
 const s=mediaState.viewer
 if(!s.pdf)return
 s.index=Math.min(s.pdf.numPages,Math.max(1,n||1))
 s.stage.scrollTop=0
 renderPreview(s)
}
actions.page=step=>goToPage(mediaState.viewer.index+Number(step))
actions.rotate=()=>{const s=mediaState.viewer;s.angle=(s.angle+90)%360;renderPreview(s)}
actions.zoomMedia=k=>{
 const s=mediaState.viewer
 s.zoom=k==='fit'?0:Math.min(5,Math.max(.04,(s.zoom||s.scale||1)*(k==='out'?.8:1.25)))
 renderPreview(s)
}
async function renderPreview(s){
 if(mediaState.viewer!==s||!s.stage.clientWidth||(!s.pdf&&!s.img))return
 const ticket=s.ticket=(s.ticket||0)+1
 s.paint?.cancel()
 try{
   const page=s.pdf?await s.pdf.getPage(s.index):null
   if(mediaState.viewer!==s||ticket!==s.ticket)return
   const rotation=((page?.rotate||0)+s.angle)%360
   const rotated=s.angle%180!==0
   const natural=page?page.getViewport({scale:1,rotation}):{width:rotated?s.img.naturalHeight:s.img.naturalWidth,height:rotated?s.img.naturalWidth:s.img.naturalHeight}
   const fit=Math.min((s.stage.clientWidth-32)/natural.width,(s.stage.clientHeight-32)/natural.height)
   const scale=s.scale=s.zoom||Math.max(.015,fit)
   $('#zoomRead').textContent=Math.round(scale*100)+'%'
   const w=Math.ceil(natural.width*scale),h=Math.ceil(natural.height*scale)
   if(!page){
      const box=document.createElement('div')
      Object.assign(box.style,{width:w+'px',height:h+'px',position:'relative'})
      Object.assign(s.img.style,{width:(rotated?h:w)+'px',height:(rotated?w:h)+'px',transform:'translate(-50%,-50%) rotate('+s.angle+'deg)'})
      box.append(s.img);s.stage.replaceChildren(box)
      return
   }
   $('#pageNo').value=s.index
   $('[data-do="page:-1"]').disabled=s.index===1
   $('[data-do="page:1"]').disabled=s.index===s.pdf.numPages
   const ratio=Math.min(devicePixelRatio||1,2,Math.sqrt(12000000/(w*h)),8000/Math.max(w,h))
   const viewport=page.getViewport({scale:scale*ratio,rotation})
   const canvas=document.createElement('canvas')
   canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height)
   canvas.style.width=w+'px';canvas.style.height=h+'px'
   canvas.setAttribute('aria-label','Page '+s.index+' of '+s.pdf.numPages)
   s.paint=page.render({canvas,canvasContext:canvas.getContext('2d'),viewport})
   await s.paint.promise
   if(mediaState.viewer===s&&ticket===s.ticket)s.stage.replaceChildren(canvas)
 }catch(e){if(ticket===s.ticket&&e.name!=='RenderingCancelledException')s.problem('This page could not be displayed.')}
}
function playTrack(s,auto){
 const video=s.video=document.createElement('video')
 video.controls=true;video.playsInline=true;video.preload='metadata'
 const audio=s.doc.type==='audio'
 s.stage.classList.toggle('audioOnly',audio)
 s.stage.replaceChildren(video)
 if(audio)s.stage.insertAdjacentHTML('afterbegin','<div class="album">'+art('player')+'<b class="ell">'+esc(s.doc.name)+'</b></div>')
 video.onerror=()=>s.problem('Your browser cannot play this format. Try MP3, WAV or an H.264 MP4.')
 s.bar.innerHTML=tool('track:-1','previous','Previous track')+tool('togglePlayback','play','Play or pause')+tool('track:1','next','Next track')+'<span id="playTime">0:00</span><span class="spacer"></span>'+tool('loop','loop','Repeat track')+'<select id="speed" aria-label="Playback speed">'+[.5,.75,1,1.25,1.5,2].map(v=>'<option '+(v===1?'selected':'')+' value="'+v+'">'+v+'×</option>').join('')+'</select>'
 const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
 const update=()=>{
    if(mediaState.player!==s)return
    updateNowPlaying(video)
    $('#playTime').textContent=clock(video.currentTime)+' / '+clock(Number.isFinite(video.duration)?video.duration:0)
    $('[data-do=togglePlayback]').innerHTML=sym(video.paused?'play':'pause')
 }
 video.onplay=video.onpause=video.ontimeupdate=video.onloadedmetadata=update
 video.onended=()=>{const list=mediaFor('player');if(list.indexOf(s.doc)+1<list.length)actions.track(1);else alertUser('player','Playback finished',s.doc.name)}
 $('#speed').onchange=e=>video.playbackRate=+e.target.value
 attachVolume(video)
 video.src=s.url
 if(auto)video.play().catch(()=>{})
}
actions.track=k=>{
 const a=mediaFor('player'),s=mediaState.player
 if(a.length)openMedia('player',a[(a.indexOf(s.doc)+Number(k)+a.length)%a.length],s.video&&!s.video.paused||s.video?.ended)
}
actions.togglePlayback=()=>{
 const v=mediaState.player.video
 if(!v)return
 if(v.paused)v.play().catch(()=>toast('Use the player controls to start playback.'))
 else v.pause()
}
actions.loop=(_,b)=>{const v=mediaState.player.video;v.loop=!v.loop;b.classList.toggle('active',v.loop);b.setAttribute('aria-pressed',v.loop)}
document.addEventListener('keydown',e=>{
 if(dialog.open||!overview.hidden||e.metaKey||e.ctrlKey||e.altKey||e.target.closest('input,textarea,select,[contenteditable]'))return
 if(active==='player'&&e.key===' '&&!e.target.closest('video')){e.preventDefault();actions.togglePlayback()}
 if(active!=='viewer')return
 const s=mediaState.viewer
 if(['ArrowRight','ArrowLeft','PageDown','PageUp'].includes(e.key)){
   e.preventDefault()
   const step=['ArrowRight','PageDown'].includes(e.key)?1:-1
   if(s.pdf)actions.page(step)
   else{const a=mediaFor('viewer');showMedia(a[(a.indexOf(s.doc)+step+a.length)%a.length])}
 }
 if(['+','=','-','0'].includes(e.key))actions.zoomMedia(e.key==='0'?'fit':e.key==='-'?'out':'in')
})
let lookURL=''
function clearLook(){
 for(const v of $$('audio,video',dialog)){v.pause();v.removeAttribute('src');v.load()}
 if(lookURL){URL.revokeObjectURL(lookURL);lookURL=''}
}
dialog.addEventListener('close',clearLook)
async function quickMedia(d,header){
 clearLook()
 dialogBox(header+'<div id="peekFile">Opening…</div>','quick')
 const host=$('#peekFile')
 try{
   const file=await mediaBlob(d)
   if(!host.isConnected||!dialog.open)return
   if(d.type==='pdf'){
     const lib=await pdfLibrary()
     const task=lib.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,useSystemFonts:true,useWasm:false,maxImageSize:32000000})
     task.onPassword=()=>{task.destroy().catch(()=>{});host.textContent='Password-protected PDF'}
     try{
       const pdf=await task.promise,page=await pdf.getPage(1),view=page.getViewport({scale:1})
       const viewport=page.getViewport({scale:Math.min(1250/view.width,1600/view.height)})
       const canvas=document.createElement('canvas')
       canvas.width=viewport.width;canvas.height=viewport.height
       await page.render({canvas,canvasContext:canvas.getContext('2d'),viewport}).promise
       host.replaceChildren(canvas)
     }finally{await task.destroy()}
   }else{
     const item=document.createElement(d.type==='image'?'img':d.type)
     item.controls=true
     if(inPlayer(d))attachVolume(item)
     item.src=lookURL=URL.createObjectURL(file)
     host.replaceChildren(item)
   }
 }catch{host.textContent='Preview unavailable for this file.'}
}
