// Commands resolve against Cove documents only. The host never gets commands.
builders.terminal=()=>{
 const c=content('terminal')
 c.innerHTML='<pre id="termLog"></pre><form id="termForm"><b id="prompt"></b><input id="shellInput" autocomplete="off" spellcheck="false" autocapitalize="off" aria-label="Terminal command"></form>'
 const input=$('#shellInput'),log=$('#termLog')
 const write=t=>{log.textContent=(log.textContent+t+'\n').slice(-120000);c.scrollTop=c.scrollHeight}
 let cwd='docs',python=false,block=[],running=false,hist=[],n=0
 const prompt=()=>{
   $('#prompt').textContent=python?(block.length?'...':'>>>'):'guest@cove '+(cwd==='home'?'~':directory(cwd))+' %'
   c.scrollTop=c.scrollHeight
 }
 write('Cove OS 1.0  ·  Type help for commands or python for a live session.\n')
 prompt()
 function execute(code,interactive=false,file=null){
   running=true
   input.placeholder='Running…  Ctrl+C to stop'
   runPython('terminal',code,(err,out='')=>{
     if(!interactive)stopPython('terminal')
     running=false;input.placeholder=''
     if(out)write(out.trimEnd())
     if(err)write(err)
     prompt()
   },file?inputFile(file):null,interactive)
 }
 const list=()=>docs.filter(d=>live(d)&&inFolder(d)===cwd)
 const get=name=>list().find(d=>d.name.toLowerCase()===name.toLowerCase())
 const folder=s=>s==='~'||s==='/'?'home':s==='..'?(cwd.startsWith('f')?inFolder(lookup(cwd.slice(1))):'home'):
   ['docs','desktop','downloads','pictures'].find(k=>directory(k).toLowerCase()===s.toLowerCase())||
   (get(s)?.type==='folder'?folderKey(get(s)):null)
 const trim=s=>s.trim().replace(/^["']|["']$/g,'')
 const where=()=>cwd==='home'?'docs':cwd
 input.onkeydown=e=>{
   if(e.ctrlKey&&e.key==='c'){e.preventDefault();stopPython('terminal');block=[];input.value='';prompt();return}
   if(['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();n=Math.min(hist.length,Math.max(0,n+(e.key==='ArrowUp'?-1:1)));input.value=hist[n]||''}
   if(e.key==='Tab'&&!python){
     e.preventDefault()
     const i=input.value.indexOf(' ')+1
     if(i){const file=list().find(d=>d.name.toLowerCase().startsWith(input.value.slice(i).toLowerCase()));if(file)input.value=input.value.slice(0,i)+file.name}
   }
 }
 $('#termForm').onsubmit=e=>{
   e.preventDefault()
   if(running)return
   if(cwd!=='home'&&!validFolder(cwd))cwd='docs'
   const raw=input.value,text=raw.trim()
   if(raw)hist.push(raw)
   n=hist.length;input.value='';write($('#prompt').textContent+' '+raw)
   if(python){
     if(['exit()','quit()','exit'].includes(text)){stopPython('terminal');block=[];python=false;prompt();return}
     if(text&&(block.length||text.endsWith(':'))){block.push(raw);prompt();return}
     const code=block.length?block.join('\n')+'\n':raw;block=[]
     if(code.trim())execute(code,true)
     return
   }
   const key=text.split(/\s+/)[0],tail=text.slice(key.length).trim(),arg=trim(tail)
   const d=get(arg)
   const app=ids.find(k=>k===arg.toLowerCase()||apps[k][0].toLowerCase()===arg.toLowerCase())
   const save=(name,data,append=false)=>{
     const target=get(name)
     if(!name||name.length>90)return write('Choose a shorter file name.')
     if(target){
       if(!['txt','py','csv','html'].includes(target.type))return write('This document uses a different format.')
       target.text=(append?target.text:'')+data;target.time=Date.now()
       persist();drawFiles()
       if(noteID===target.id&&win('notes'))drawNotes()
       if(scriptID===target.id&&win('python'))$('#pythonCode').value=target.text
     }else addFile(name,data,name.endsWith('.py')?'py':name.endsWith('.csv')?'csv':name.endsWith('.html')?'html':'txt',where())
   }
   switch(key){
    case '':break
    case 'help':write('Files   ls · cd · pwd · cat · touch · mkdir · cp · mv · trash · open\nShell   date · echo · whoami · apps · clear · history · help\nPython  python · python -c "print(6*7)" · python demo.py\n        python demo.py < Trip budget  (input as data and input.csv)\nTry     echo Hello > hello.txt    then    open hello.txt\n        open sheets   or   open .   to view this folder');break
    case 'pwd':{
      let k=cwd,path=[]
      while(k!=='home'){path.unshift(directory(k));k=k.startsWith('f')?inFolder(lookup(k.slice(1))):'home'}
      write('/Users/guest/'+path.join('/'));break
    }
    case 'cd':{
      const key=folder(arg||'~')
      if(key)cwd=key;else write('No such folder')
      break
    }
    case 'ls':write(cwd==='home'?'Desktop/   Documents/   Downloads/   Pictures/':list().map(d=>d.name+(d.type==='folder'?'/':'')).join('\n'));break
    case 'apps':write(ids.map(k=>apps[k][0]).join('   '));break
    case 'cat':write(d&&d.type!=='folder'?asText(d):'File not found');break
    case 'touch':if(!d)save(arg,'');break
    case 'mkdir':if(!arg||d)write('Choose a new folder name.');else addFile(arg,'','folder',where());break
    case 'cp':case 'mv':{
      const pair=tail.match(/"[^"]*"|'[^']*'|\S+/g)?.map(trim)||[]
      const [src,dest]=pair,from=src&&get(src)
      if(!from||!dest||pair.length!==2){write('Use '+key+' "source name" "destination name"');break}
      const target=folder(dest)
      if(key==='mv'&&target&&target!=='home')relocate(from,target)
      else if(key==='cp'&&from.type!=='folder')addFile(target?from.name:dest,from.text,from.type,target||where())
      else if(key==='mv'&&!get(dest)){from.name=dest;persist();drawFiles()}
      else write('Choose a new name or destination folder.')
      break
    }
    case 'trash':if(d)actions.trash(d.id);else write('File not found');break
    case 'open':if(arg==='.')changeFolder(cwd);else if(d)actions.document(d.id);else if(folder(arg))changeFolder(folder(arg));else if(app)launch(app);else write('File or app not found');break
    case 'echo':{
      const m=tail.match(/^(.*?)\s*(>>?)\s*(.+)$/)
      if(m)save(trim(m[3]),trim(m[1])+'\n',m[2]==='>>')
      else write(arg)
      break
    }
    case 'python':case 'python3':case 'py':{
      if(!arg){python=true;write('MicroPython · Enter exit() to return. Ctrl+C stops a running program.');break}
      if(tail.startsWith('-c ')){execute(trim(tail.slice(3)));break}
      const [file,source]=tail.split(/\s+<\s+/).map(trim)
      const script=get(file),data=source?get(source):null
      if(source&&!data)write('Input file not found.')
      else if(script&&['py','txt'].includes(script.type))execute(script.text,false,data)
      else write('Script not found. Save a .py file in this folder first.')
      break
    }
    case 'whoami':write('guest');break
    case 'history':write(hist.join('\n'));break
    case 'clear':log.textContent='';break
    case 'date':write(new Date().toString());break
    default:write('Unknown command. Try help.')
   }
   prompt()
 }
 c.onclick=()=>{if(!window.getSelection().toString())input.focus()}
}
