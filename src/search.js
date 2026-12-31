// Calculations use the same parser and Blood evaluator as Sheets.
function instantAnswer(q){
 const m=q.match(/^(-?\d*\.?\d+)\s*([\w/]+)\s+(?:in|to)\s+([\w/]+)$/i)
 if(m){
   const unit=x=>Object.values(units).flatMap(Object.keys).find(k=>k.toLowerCase()===x.toLowerCase())
   const to=unit(m[3]),v=convertUnits(+m[1],unit(m[2]),to)
   if(Number.isFinite(v))return +v.toPrecision(10)+' '+to
 }
 if(q.length<120&&/^[\d .()+\-*/×÷]+$/.test(q)&&/[+\-*/×÷]/.test(q)){
   const value=compute({A1:'='+q.replaceAll('×','*').replaceAll('÷','/')}).A1
   if(Number.isFinite(value))return String(value)
 }
}
function searchItems(raw){
 const q=raw.trim().toLowerCase(),items=[]
 const add=(name,icon,category,run,detail='',d=null,rank=0)=>{
   const title=name.toLowerCase()
   const score=title===q?1:title.startsWith(q)?2:title.includes(q)?3:detail.toLowerCase().includes(q)?5:9
   if(rank||score<9)items.push({name,icon,category,run,detail,d,score:rank||score})
 }
 if(q){
   const answer=instantAnswer(q)
   if(answer!=null)add(answer,'calc','Result',()=>copyAnswer(answer),'Return to copy',null,-1)
   for(const [label,id,action] of [
     ['Window Layouts','cove','layoutLibrary'],['Keyboard Shortcuts','settings','keyGuide'],['New Note','notes','newnote'],['New Folder','folder','folder'],['Edit Widgets','settings','editWidgets'],
     ['Storage and Backups','settings','pref:storage'],['Sound Settings','player','pref:sound'],['Change Wallpaper','photos','pref:appearance'],
     ['Toggle Dark Mode','settings','night'],['Mission Control','cove','overview'],['Show Desktop','cove','show'],
     ['Open Downloads','folder','dir:downloads'],['Open Documents','folder','dir:docs'],['Open Trash','trash','dir:trash']
   ])add(label,id,'Action',()=>dispatch(action))
   for(const [i,l] of savedLayouts().entries())add(l.name,'cove','Window layout',()=>actions.useLayout(i))
   for(const id of additions.filter(k=>!installed(k)))add(apps[id][0],id,'App Store',()=>{storePage='discover';launch('store');storeFilter=apps[id][0];builders.store()})
   for(const p of people())add(p.name,'contacts','Contact',()=>{contactID=p.id;contactQuery='';launch('contacts');builders.contacts()},[p.email,p.company,p.phone].join(' '))
   for(const e of preferences.events)add(e.text,'calendar','Event',()=>actions.calendarEvent(e.id),e.date+' '+e.time)
   for(const t of preferences.tasks)if(!t.done)add(t.text,'tasks','Reminder',()=>launch('tasks'),t.date||'')
   for(const b of preferences.bookmarks||[])if(webURL(b.url))add(b.name,'browser','Bookmark',()=>openInBrowser(b.url),b.url)
 }
 for(const id of applications())add(apps[id][0],id,'Application',()=>launch(id))
 for(const d of [...docs.filter(live),...samples]){
   const detail=samples.includes(d)?'Included':directory(inFolder(d))
   const match=q&&!d.name.toLowerCase().includes(q)&&sourceDoc(d)&&d.text.toLowerCase().includes(q)
   add(d.name,fileIcon(d),match?'Contents':labelFor(d),()=>actions.openPreview(d.id),detail,d,match?6:0)
 }
 return items.sort((a,b)=>a.score-b.score).slice(0,35)
}
async function copyAnswer(value){
 try{await navigator.clipboard.writeText(value);toast('Copied '+value)}
 catch{dialogBox('<h2>Result</h2><input class="entry" readonly value="'+esc(value)+'"><div class="actions">'+cmd('quitDialog','Done','class="btn"')+'</div>');$('input',dialog).select()}
}
actions.spot=()=>{
 dialogBox('<div class="flex">'+sym('search')+'<input aria-label="Search" maxlength="200" placeholder="Spotlight Search" spellcheck="false"></div><div id="hits"></div><footer></footer>','spot spotlight')
 const input=$('input',dialog),hits=$('#hits')
 let results=[],index=0
 function render(){
   results=searchItems(input.value)
   hits.innerHTML=sep+(results.map(({name,icon,category,detail},i)=>'<button class="row '+(index===i?'current':'')+'" data-spot="'+i+'">'+art(icon)+'<span class="ell">'+esc(name)+(detail?'<em class="ell">'+esc(detail)+'</em>':'')+'</span><small>'+esc(category)+'</small></button>').join('')||'<p>No matches</p>')
   const current=$('.current',hits)
   hits.setAttribute('role','listbox');hits.setAttribute('aria-label','Search results')
   input.setAttribute('role','combobox');input.setAttribute('aria-controls','hits');input.setAttribute('aria-expanded','true')
   for(const option of $$('[data-spot]',hits)){
     option.id='result'+option.dataset.spot
     option.setAttribute('role','option');option.setAttribute('aria-selected',option===current)
   }
   if(current)input.setAttribute('aria-activedescendant',current.id)
   else input.removeAttribute('aria-activedescendant')
   current?.scrollIntoView({block:'nearest'})
   $('footer',dialog).textContent=results[index]?.d?'⌥ Space  Quick Look     ·     Return  Open':'Search apps, files and contacts or try  12 km to mi'
 }
 function open(i,peek=false){
   const item=results[i]
   if(!item)return
   if(peek)return item.d?previewFile(item.d,results.map(r=>r.d).filter(Boolean)):undefined
   dialog.close();item.run()
 }
 hits.onclick=e=>{const b=e.target.closest('[data-spot]');if(b)open(+b.dataset.spot)}
 input.oninput=()=>{index=0;render()}
 input.onkeydown=e=>{
   if(e.key==='Enter'){e.preventDefault();open(index)}
   if(e.altKey&&e.code==='Space'){e.preventDefault();e.stopPropagation();open(index,true)}
   if(['ArrowDown','ArrowUp'].includes(e.key)&&results.length){
     e.preventDefault();index=(index+(e.key==='ArrowDown'?1:-1)+results.length)%results.length;render()
   }
 }
 render();input.focus()
}

let lookGroup=[],lookIndex=0
function previewFile(d,list=[d]){
 if(!live(d))return
 lookGroup=list.filter(live)
 if(!lookGroup.includes(d))lookGroup=[d]
 lookIndex=lookGroup.indexOf(d)
 const keys=lookGroup.length>1?tool('peekStep:-1','left','Previous item')+'<small>'+ (lookIndex+1)+' / '+lookGroup.length+'</small>'+tool('peekStep:1','right','Next item'):''
 const header='<header>'+tool('quitDialog','close','Close preview')+art(fileIcon(d))+'<b class="ell">'+esc(d.name)+'</b><span class="spacer"></span>'+keys+cmd('openPreview:'+d.id,'Open','class="btn"')+'</header>'
 if(binary(d))return quickMedia(d,header)
 clearLook()
 let body=''
 if(d.type==='png')body='<img alt="Sketch" src="'+esc(d.text)+'">'
 else if(d.type==='writer')body='<article>'+cleanDocument(d.text)+'</article>'
 else if(d.type==='folder'){
   const entries=docs.filter(f=>live(f)&&inFolder(f)===folderKey(d))
   body='<h2>'+entries.length+' items</h2>'+entries.slice(0,100).map(f=>'<p class="flex">'+art(fileIcon(f))+esc(f.name)+'</p>').join('')
 }else if(['csv','sheets'].includes(d.type)){
   const text=asText(d),lines=parseGrid(text.slice(0,160000),/\.tsv$/i.test(d.name)?'\t':',')
   body='<table class="peekTable">'+lines.slice(0,100).map(r=>'<tr>'+r.slice(0,26).map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('')+'</table>'+
   (text.length>160000||lines.length>100||lines.some(r=>r.length>26)?'<p>Preview truncated. Open the file for more.</p>':'')
 }else{
   let text=d.text.slice(0,80000)
   const mode=codeMode(d)
   if(/\.md$/i.test(d.name)){
     body='<article class="peekMarkdown">'+text.split('\n').map(l=>{
       const m=l.match(/^(#{1,3})\s+(.+)/)
       if(m)return '<h'+m[1].length+'>'+esc(m[2]).replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>')+'</h'+m[1].length+'>'
       return '<div>'+esc(l.replace(/^[-*] /,'• ')).replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/\x60([^\x60]+)\x60/g,'<code>$1</code>')+'</div>'
     }).join('')+'</article>'
   }else if(mode!=null){
     if(mode===3)try{text=JSON.stringify(JSON.parse(text),null,2)}catch{}
     const engine=syntaxEngine||=Garnet.engine(bytes(DATA.garnet))
     let start=0,html=''
     for(const t of engine.scan(text,mode).tokens){
       html+=esc(text.slice(start,t.from))+'<span class="t'+t.kind+'">'+esc(text.slice(t.from,t.to))+'</span>'
       start=t.to
     }
     body='<pre class="peekSource">'+html+esc(text.slice(start))+'</pre>'
   }else body='<pre>'+esc(text)+'</pre>'
   if(d.text.length>80000)body+='<p>Preview truncated.</p>'
 }
 dialogBox(header+'<div>'+body+'</div>','quick')
}
actions.peekStep=n=>previewFile(lookGroup[(lookIndex+Number(n)+lookGroup.length)%lookGroup.length],lookGroup)
dialog.addEventListener('keydown',e=>{
 if(!dialog.classList.contains('quick')||e.target.closest('audio,video'))return
 if(['ArrowLeft','ArrowRight'].includes(e.key)&&lookGroup.length>1){
   e.preventDefault();actions.peekStep(e.key==='ArrowLeft'?-1:1)
 }
})
