// Code keeps tab IDs, never private copies of files. The active editor has
// an undo buffer. External changes replace stale buffers before the next edit.
let codeRequest,syntaxEngine
const validName=name=>name&&name!=='.'&&name!=='..'&&!/[\/\\:\x00-\x1f]/.test(name)
const sourceDoc=d=>live(d)&&['txt','html','csv','py'].includes(d.type)
const sourceType=name=>/\.py$/i.test(name)?'py':/\.html?$/i.test(name)?'html':/\.[ct]sv$/i.test(name)?'csv':'txt'
const codeMode=d=>Garnet.modeOf(d.name)
const codeLabel=d=>Garnet.names[codeMode(d)]||(d.type==='html'?'HTML':d.type==='csv'?'CSV':'Plain Text')
const codeBadge=d=>'<i class="lang lang'+codeMode(d)+'">'+(['B','Py','JS','{}','Rs'][codeMode(d)]||(d.type==='html'?'&lt;&gt;':'¶'))+'</i>'
const subfolder=k=>k.startsWith('f')?lookup(k.slice(1)):null
const parentKey=k=>subfolder(k)?inFolder(subfolder(k)):'home'
function folderPath(k){
 const list=[]
 while(k&&k!=='home'&&list.length<=docs.length&&!list.includes(k)){list.unshift(k);k=parentKey(k)}
 return list
}
function openCode(d,key,target){
 if(d?.type==='folder'){key=folderKey(d);d=null}
 if(d&&!sourceDoc(d))return toast('Choose a source or plain-text file.')
 const folder=key||(d&&inFolder(d))||destination()
 const id=target&&win(target)?target:family(active)==='code'?active:'code'
 if(!win(id)){codeRequest={d,folder};launch(id)}
 else {launch(id);tabHosts.get(id).open(d,folder)}
}
actions.sourcePicker=()=>{if(family(active)!=='code')launch('code');actions.quickSource()}
actions.editCode=id=>openCode(lookup(id))
actions.codeHere=k=>openCode(null,k)
function refreshViews(){
 for(const host of tabHosts.values())host.sync?.()
 if(win('photos'))syncPhotos()
 if(win('stickies'))syncSticky()
}
function editedSource(d){
 const ok=persist()
 if(noteID===d.id&&win('notes')&&$('#noteText')?.value!==d.text)drawNotes()
 if(scriptID===d.id&&win('python')&&$('#pythonCode').value!==d.text){
   const code=$('#pythonCode')
   code.value=d.text;$('#lines').textContent=code.value.split('\n').map((_,i)=>i+1).join('\n')
 }
 return ok
}
const helloSource='def greeting(name):\n    return "Hello, " + name + "!"\n\n\nfor place in ["Cove", "world"]:\n    print(greeting(place))\n'
builders.code=(id='code')=>{
 const handlers={},root=win(id),c=content(id),state=extra.get(id)
 const request=state?null:codeRequest
 if(!state)codeRequest=null
 const saved=(state?state.editor:preferences.editor)||{}
 const local=name=>$('#'+id+'-'+name,root)||$('#'+name,root)
 const field=name=>'id="'+(state?id+'-':'')+name+'"'
 let folder=request?.folder||saved.folder||'docs',doc,stamped='',side='files',panel='terminal'
 if(!validFolder(folder))folder='docs'
 const tabs=(saved.tabs||[]).map(lookup).filter(sourceDoc)
 const expanded=new Set(),engine=syntaxEngine||=Garnet.engine(bytes(DATA.garnet))
 const all=()=>docs.filter(sourceDoc)
 const treeFiles=()=>all().filter(d=>folderPath(inFolder(d)).includes(folder))
 const snapshot=()=>{
   const view={tabs:tabs.map(d=>d.id),folder,active:doc?.id}
   if(state){state.editor=view;delete state.fresh;saveWindows()}
   else{preferences.editor=view;persist()}
 }
 title(id,'')
 toolbar(id,tool('codeSide','sidebar','Toggle sidebar')+cmd('quickSource',sym('search')+'<span class="ell"></span>','class="codeQuick" title="Quick Open"')+
   tool('codePanel','panel','Toggle panel')+tool('codeExport','share','Export source')+cmd('codeRun',sym('play')+'Run','class="codeRun" title="Run or check · ⌘Enter"'))
 const rail=[['files','files','Explorer'],['search','search','Search folder'],['symbols','branch','Outline'],['issues','warning','Problems']]
 c.innerHTML='<div class="codeWork"><nav class="activity">'+rail.map(([k,i,t])=>tool('codeSide:'+k,i,t)).join('')+'<span class="spacer"></span>'+tool('codePanel:terminal','console','Terminal')+tool('codeOptions','more','Editor actions')+'</nav>'+
   '<section class="codeSide"><div class="codeSideBar"></div><div class="codeTree"></div></section>'+
   '<section class="codeMain"><div class="sourceTabs"></div><div class="sourceCrumb"></div><div class="codeHost"></div><div class="sourceEmpty" hidden>'+art('code')+'<strong>Code</strong>'+cmd('codeCreate','New File…')+cmd('quickSource','Open File…')+'</div>'+
   '<section class="codePanel"><header>'+cmd('codePanel:terminal','Terminal')+cmd('codePanel:issues','Problems')+'<span class="spacer"></span>'+tool('codeStop','stop','Stop program')+tool('codeClear','trash','Clear terminal')+tool('codePop','external','Open this folder in Terminal')+tool('codePanel','close','Hide panel')+'</header><div class="codeShell"></div><div class="codeIssues" hidden></div></section></section></div>'+
   '<footer class="codeFoot">'+cmd('codeSide:issues','0','class="issueCount"')+'<span '+field('sourceSaved')+'></span><span class="spacer"></span>'+cmd('codeLine','Line 1',field('codePos'))+'<span>UTF-8</span><span '+field('modeName')+'></span></footer>'
 const tree=$('.codeTree',c),sideBar=$('.codeSideBar',c),host=$('.codeHost',c),bar=$('.sourceTabs',c)
 const shell=buildShell($('.codeShell',c),id,folder)
 function showSaved(){
   if(!doc)return
   const stored=baselines.get(doc.id)
   local('sourceSaved').textContent=stored?.text===doc.text&&stored.name===doc.name?'Saved to Files':'Unsaved · export a copy'
 }
 const editor=Garnet.editor(host,engine,text=>{
   if(!doc)return
   if(text!==null){
     doc.text=text;doc.time=Date.now()
     stamped=stamp(doc);editedSource(doc)
     showSaved()
     for(const [other,host] of tabHosts)if(other!==id&&host.current?.()===doc)host.sync()
     clearTimeout(updateTimer);updateTimer=setTimeout(drawFiles,220)
     analyze()
     if(side!=='files')drawTree()
   }
   position()
 })
 let updateTimer
 const stamp=d=>d.name+'\0'+d.text
 const position=()=>{const [line,col]=editor.position();local('codePos').textContent='Ln '+line+', Col '+col}
 const firstIn=k=>all().filter(d=>inFolder(d)===k).sort((a,b)=>(codeMode(a)==null)-(codeMode(b)==null))[0]
 function open(d,key){
   if(key&&validFolder(key)){folder=key;expanded.clear();shell.change(folder)}
   if(!d&&key)d=firstIn(key)
   if(d&&!sourceDoc(d))return
   doc=d
   if(doc){
     if(!tabs.includes(doc))tabs.push(doc)
     if(!treeFiles().includes(doc)){folder=inFolder(doc);shell.change(folder)}
     for(const k of folderPath(inFolder(doc)))expanded.add(k)
     stamped=stamp(doc);editor.open(doc);position()
     showSaved()
   }
   host.hidden=!doc;$('.sourceEmpty',c).hidden=!!doc
   if(!doc)local('sourceSaved').textContent=''
   local('codePos').hidden=!doc
   local('modeName').textContent=doc?codeLabel(doc):''
   const run=$('.codeRun',root)
   run.disabled=!doc
   run.innerHTML=sym('play')+(!doc||[1,2].includes(codeMode(doc))?'Run':doc.type==='html'?'Preview':codeMode(doc)===3?'Format':codeMode(doc)==null?'Find':'Check')
   sideHeader();paintTabs();analyze();drawTree();snapshot()
   if(!resuming&&doc&&active===id)editor.focus()
 }
 function paintTabs(){
   bar.innerHTML=tabs.map(t=>'<div draggable="true" class="sourceTab '+(doc===t?'active':'')+'">'+cmd('sourceTab:'+t.id,codeBadge(t)+'<span class="ell">'+esc(t.name)+'</span>','title="'+esc([...folderPath(inFolder(t)).map(directory),t.name].join('/'))+'"')+tool('closeSource:'+t.id,'close','Close '+t.name)+'</div>').join('')
   $('.active',bar)?.scrollIntoView({block:'nearest',inline:'nearest'})
   const path=doc?folderPath(inFolder(doc)):folderPath(folder)
   $('.sourceCrumb',c).innerHTML=path.map(k=>cmd('codeHere:'+k,esc(directory(k)))+sym('right')).join('')+(doc?codeBadge(doc)+esc(doc.name):'')
   $('.codeQuick span',root).textContent=directory(folder)+' — Quick Open'
 }
 function issueList(){
   return doc?editor.analysis().problems:[]
 }
 function jumps(entries){
   return entries.slice(0,80).map(x=>cmd('sourceJump:'+x.from+':'+x.to,'<span class="ell">'+esc(x.message||x.name)+'</span><small>Ln '+doc.text.slice(0,x.from).split('\n').length+'</small>')).join('')
 }
 function analyze(){
   const issues=issueList()
   $('.issueCount',c).innerHTML=sym('warning')+issues.length
   $('[data-do="codePanel:issues"]',c).textContent='Problems ('+issues.length+')'
   $('.codeIssues',c).innerHTML=jumps(issues)||'<p>No structural issues in this file.</p>'
 }
 function sideHeader(){
   $$('.activity [data-do^="codeSide"]',c).forEach(b=>b.classList.toggle('sel',b.dataset.do==='codeSide:'+side&&!c.classList.contains('noSide')))
   sideBar.innerHTML='<header><b>'+rail.find(a=>a[0]===side)[2]+'</b><span class="spacer"></span>'+tool('codeCreate','new','New file')+tool('sourceFolder','folder','New folder')+'</header>'+
     (side==='files'?cmd('codeRoots','<span class="ell">'+esc(directory(folder))+'</span>'+sym('down'),'class="workspaceRoot"'):side==='search'?'<input '+field('codeSearch')+' placeholder="Search this folder" aria-label="Search this folder">':'')
   if(side==='search')local('codeSearch').oninput=drawTree
 }
 function drawTree(){
   const offset=tree.scrollTop
   const children=key=>docs.filter(d=>live(d)&&inFolder(d)===key&&(sourceDoc(d)||d.type==='folder')).sort((a,b)=>(b.type==='folder')-(a.type==='folder')||a.name.localeCompare(b.name))
   function branch(k,depth=0){
     return children(k).map(d=>{
       const dir=d.type==='folder',child=folderKey(d),show=expanded.has(child)
       return cmd(dir?'codeExpand:'+child:'sourceTab:'+d.id,(dir?sym(show?'down':'right')+sym('folder'):codeBadge(d))+'<span class="ell">'+esc(d.name)+'</span>',
        'data-source="'+d.id+'" style="padding-left:'+(10+depth*14)+'px" class="'+(d===doc?'current':'')+'"')+(dir&&show?branch(child,depth+1):'')
     }).join('')
   }
   if(side==='files')tree.innerHTML=branch(folder)||'<p>This folder has no source files.</p>'+cmd('codeCreate','New File…')
   if(side==='issues')tree.innerHTML=$('.codeIssues',c).innerHTML
   if(side==='symbols')tree.innerHTML=(doc&&jumps(editor.analysis().symbols))||'<p>No symbols in this file.</p>'
   if(side==='search'){
     const q=local('codeSearch').value
     const matches=[]
     if(q)for(const d of treeFiles()){
       for(const start of engine.find(d.text,q,80-matches.length)){
         const row=d.text.slice(0,start).split('\n').length
         matches.push(cmd('sourceMatch:'+d.id+':'+start,'<b class="ell">'+esc(d.name)+' · '+row+'</b><span class="ell">'+esc(d.text.split('\n')[row-1].trim())+'</span>','class="searchHit"'))
       }
       if(matches.length>=80)break
     }
     tree.innerHTML=matches.join('')||'<p>'+(q?'No matches.':'Find text across '+esc(directory(folder))+'.')+'</p>'
   }
   tree.scrollTop=offset
 }
 tree.oncontextmenu=e=>{
   const d=lookup(e.target.closest('[data-source]')?.dataset.source)
   if(d){e.preventDefault();menuFor(d,e.clientX,e.clientY)}
 }
 function showPanel(k){
   if(!k){c.classList.toggle('noPanel');return}
   panel=k;c.classList.remove('noPanel')
   $('.codeShell',c).hidden=k!=='terminal';$('.codeIssues',c).hidden=k==='terminal'
   $$('.codePanel header [data-do^="codePanel:"]',c).forEach(b=>b.classList.toggle('selected',b.dataset.do==='codePanel:'+panel))
 }
 function sync(){
   for(const d of [...tabs])if(!sourceDoc(d)){tabs.splice(tabs.indexOf(d),1);editor.forget(d.id)}
   if(!validFolder(folder))folder='docs'
   if(doc&&!live(doc))return open(tabs.at(-1))
   if(doc&&stamp(doc)!==stamped)return open(doc)
   paintTabs();drawTree()
 }
 handlers.codeSide=k=>{
   if(k&&k!==side){side=k;c.classList.remove('noSide');sideHeader();drawTree()}
   else {c.classList.toggle('noSide');sideHeader();drawTree()}
   if(side==='search'&&!c.classList.contains('noSide'))local('codeSearch').focus()
 }
 handlers.codePanel=k=>{showPanel(k);if(k==='terminal')shell.focus()}
 handlers.codeClear=()=>$('#'+id+'-termLog').textContent=''
 handlers.codeStop=()=>stopPython(id)
 handlers.codePop=()=>actions.shellHere(doc?inFolder(doc):folder)
 handlers.sourceTab=id=>open(lookup(id))
 handlers.closeSource=key=>{
   const d=key?lookup(key):doc
   if(!d)return closeApp(id)
   const idx=tabs.indexOf(d)
   if(idx<0)return
   tabs.splice(idx,1);editor.forget(d.id)
   if(doc===d)open(tabs[Math.min(tabs.length-1,idx)])
   else{paintTabs();snapshot()}
 }
 handlers.codeRoots=(_,b)=>popup(b,['docs','desktop','downloads','pictures',...folders().map(folderKey)].map(k=>row('codeHere:'+k,esc(folderPath(k).map(directory).join(' / ')))).join(''))
 handlers.codeExpand=k=>{if(expanded.has(k))expanded.delete(k);else expanded.add(k);drawTree()}
 handlers.sourceJump=(a,b,to)=>editor.jump(+a,+to)
 handlers.sourceMatch=(id,b,start)=>{
   const n=local('codeSearch').value.length
   const q=local('codeSearch').value
   open(lookup(id));local('codeSearch').value=q;drawTree();editor.jump(+start,+start+n)
 }
 function createFile(isDir){
   ask(isDir?'New folder':'New file',isDir?'Untitled':'Untitled.py',name=>{
     if(!validName(name))return toast('Choose a name without path separators.')
     const d=addFile(name,'',isDir?'folder':sourceType(name),folder)
     if(isDir)open(null,folderKey(d));else open(d)
   })
 }
 handlers.codeCreate=()=>createFile(false)
 handlers.sourceFolder=()=>createFile(true)
 handlers.codeFind=()=>{if(doc)editor.find()}
 handlers.codeLine=()=>{if(doc)ask('Go to line',String(editor.position()[0]),value=>{if(/^\d+$/.test(value))editor.goLine(+value)})}
 handlers.codeExport=()=>doc?actions.export(doc.id):toast('Open a file to export it.')
 handlers.codeReveal=()=>{if(doc)revealFile(doc);else changeFolder(folder)}
 handlers.codeLab=()=>{if(doc?.type==='py')actions.script(doc.id)}
 handlers.codeRun=()=>{
   if(!doc)return
   const m=codeMode(doc)
   if(m===1||m===2){showPanel('terminal');shell.run(doc)}
   else if(m===3){
     try{editor.replace(JSON.stringify(JSON.parse(doc.text),null,2)+'\n');toast('JSON formatted')}
     catch{showPanel('issues')}
   }else if(doc.type==='html')showFinch(doc.text,doc.name)
   else if(m==null)editor.find()
   else showPanel('issues')
 }
 handlers.codeOptions=(_,button)=>popup(button,row('quickSource','Quick Open…')+row('codeFind','Find and Replace…','⌘F')+row('codeLine','Go to Line…')+sep+row('codeReveal','Reveal in Files')+row('codePop','Open in Terminal')+(doc?.type==='py'?row('codeLab','Open in Python Lab'):'')+row('codeExport','Export Copy…'))
 handlers.quickSource=()=>{
   dialogBox('<input id="pickSource" class="entry" placeholder="Open a file by name" aria-label="Quick Open"><div id="hits"></div>','spot')
   const input=$('#pickSource')
   const render=()=>$('#hits').innerHTML=all().filter(d=>d.name.toLowerCase().includes(input.value.toLowerCase())).slice(0,40).map(d=>cmd('pickSource:'+d.id,codeBadge(d)+esc(d.name)+'<small>'+esc(directory(inFolder(d)))+'</small>','class="row"')).join('')||'<p>No files found.</p>'
   input.oninput=render;input.onkeydown=e=>{if(e.key==='Enter')$('#hits button')?.click()};render();input.focus()
 }
 handlers.pickSource=id=>{dialog.close();open(lookup(id))}
 root.onkeydown=e=>{
   if(!(e.metaKey||e.ctrlKey))return
   const k=e.key.toLowerCase()
   const action=({enter:'codeRun',p:'quickSource',b:'codeSide',j:'codePanel',f:e.shiftKey?'codeSide:search':'codeFind',w:'closeSource'})[k]
   if(action){e.preventDefault();e.stopPropagation();dispatch(action)}
 }
 c.ondragover=e=>e.preventDefault()
 c.ondrop=e=>{
   e.preventDefault()
   const d=lookup(e.dataTransfer.getData('text/x-cove'))
   if(d)openCode(d,null,id)
   else importFiles(e.dataTransfer.files,folder,id)
 }
 const hostTools={sync,open,showSaved,strip:bar,
   pick:key=>key?tabs.find(t=>t.id===+key):doc,
   receive:d=>open(d,inFolder(d)),
   drop:d=>handlers.closeSource(d.id),
   current:()=>doc,save(){if(doc&&persist()){showSaved();toast('Saved '+doc.name)}},destroy(){
   clearTimeout(updateTimer);stopPython(id);editor.destroy();drawFiles()
 }}
 registerTabs(id,hostTools,handlers)
 if(root.clientWidth<610)c.classList.add('noSide')
 showPanel('terminal')
 if(request)open(request.d,folder)
 else if(state||saved.tabs?.length===0)open(tabs.find(d=>d.id===saved.active)||tabs.at(-1))
 else {
   const last=lookup(saved.active)
   open(sourceDoc(last)?last:treeFiles().find(d=>codeMode(d)!=null)||addFile('hello.py',helloSource,'py',folder))
 }
}
