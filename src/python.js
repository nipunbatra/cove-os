// Run MicroPython outside the desktop. Use an opaque iframe with no network
// permissions to own the worker. Only explicitly attached text crosses over.
const runtimes={}
function stopPython(id,why='Stopped.'){
 const state=runtimes[id]
 if(state){
   clearTimeout(state.timer)
   state.port.close();state.iframe.remove()
   delete runtimes[id]
   state.finish?.(why)
 }
}
function runJavaScript(id,code,finish){
 // Only an explicit Run creates a worker. Source never enters the desktop DOM.
 const runtime=[
   'const output=(...values)=>postMessage({line:values.map(v=>typeof v==="object"?JSON.stringify(v):String(v)).join(" ")});',
   'for(const key of ["log","info","error","warn","debug","table"])console[key]=output;',
   'onmessage=async()=>{try{await (async()=>{',code,
   '})();postMessage({done:true})}catch(e){postMessage({error:String(e)})}}'
 ].join('\n')
 runWorker(id,'',finish,null,false,runtime)
}
function runPython(id,code,finish,input=null,repl=false){
 runWorker(id,code,finish,input,repl,null)
}
function runWorker(id,code,finish,input,repl,script){
 if(runtimes[id]?.finish)return finish('A program is running. Stop it first.')
 if(!runtimes[id]){
   const iframe=document.createElement('iframe'),channel=new MessageChannel()
   const state=runtimes[id]={port:channel.port1,iframe}
   iframe.hidden=true
   iframe.setAttribute('sandbox','allow-scripts')
   iframe.srcdoc='<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\' \'wasm-unsafe-eval\' blob:; worker-src blob:; connect-src data: blob:"><script>onmessage=e=>{if(e.source!==parent)return;onmessage=null;const p=e.ports[0];try{const w=new Worker(URL.createObjectURL(new Blob([e.data.runtime],{type:"text/javascript"})));w.onerror=a=>p.postMessage({error:a.message||"Python could not start."});w.onmessage=a=>p.postMessage(a.data);p.onmessage=a=>w.postMessage({...a.data,url:e.data.url})}catch(err){p.postMessage({error:String(err)})}}<\/script>'
   iframe.onload=()=>iframe.contentWindow.postMessage({runtime:script||decode(DATA.runtime),url:script?'':'data:application/wasm;base64,'+DATA.micro},'*',[channel.port2])
   document.body.append(iframe)
   state.port.onmessage=({data})=>{
     if(!state.finish)return
     if(typeof data?.line==='string')state.out+=data.line.slice(0,65536)+'\n'
     if(state.out.length>65537)return stopPython(id,'Output limit reached.')
     if(data?.done===true||typeof data?.error==='string'){
       clearTimeout(state.timer)
       const cb=state.finish
       state.finish=null
       cb(typeof data.error==='string'?data.error.slice(0,8000):'',state.out)
     }
   }
 }
 const state=runtimes[id]
 state.out='';state.finish=finish
 state.timer=setTimeout(()=>stopPython(id,'Execution stopped after 10 seconds.'),10000)
 state.port.postMessage({code,input,repl})
}
const demoPython='import math\n\nprint("step,sine,cosine")\nfor x in range(41):\n    t = x / 6\n    y, z = math.sin(t), math.cos(t)\n    print("%d,%.3f,%.3f" % (x, y, z))\n'
let scriptID,attached,resultText=''
actions.newScript=()=>{
 const d=addFile('Untitled.py','','py')
 actions.script(d.id)
 $('.officeName',win('python')).focus()
}
actions.script=id=>{
 scriptID=Number(id)
 if(win('python')){launch('python');builders.python()}else launch('python')
}
function asText(d){
 if(binary(d))return '['+labelFor(d)+']'
 if(d.type==='sheets')return csvText(d)
 if(d.type==='writer'){
   const holder=document.createElement('div')
   holder.innerHTML=cleanDocument(d.text)
   return holder.textContent
 }
 if(d.type==='png')return '[drawing]'
 return d.text
}
function inputFile(d){
 return {name:d.type==='sheets'?d.name+'.csv':d.name,text:asText(d)}
}
function chart(text){
 const [header,...lines]=text.trim().split(/\r?\n/),labels=header.split(',')
 if(lines.length<2||lines.length>5000||labels.length<2||labels.length>6)return ''
 const table=lines.map(l=>l.split(',').map(Number))
 if(table.some(r=>r.length!==labels.length||r.some(v=>!Number.isFinite(v))))return ''
 const xs=table.map(r=>r[0]),ys=table.flatMap(r=>r.slice(1)),a=Math.min(...xs),b=Math.max(...xs),lo=Math.min(...ys),hi=Math.max(...ys)
 const colors=['#0980ff','#e66136','#12a583','#9467cc','#a06937']
 const x=n=>42+448*(n-a)/(b-a||1),y=n=>162-138*(n-lo)/(hi-lo||1)
 let s='<svg role="img" aria-label="Plot of program output" viewBox="0 0 510 200">'
 for(let t=0;t<=4;t++){
   const v=lo+(hi-lo)*t/4
   s+='<path d="M42 '+y(v)+'H490" stroke="currentColor" opacity=".14"/><text x="36" text-anchor="end" y="'+(y(v)+4)+'">'+Number(v.toPrecision(3))+'</text>'
 }
 for(let j=1;j<labels.length;j++)s+='<polyline fill="none" stroke-linejoin="round" stroke-width="2.5" stroke="'+colors[j-1]+'" points="'+table.map(r=>x(r[0])+','+y(r[j])).join(' ')+'"/>'
 return s+'<text x="42" y="181">'+a+'</text><text x="490" y="181" text-anchor="end">'+b+'</text><text x="266" y="185" text-anchor="middle">'+esc(labels[0])+'</text></svg><div>'+labels.slice(1).map((l,i)=>'<b style="color:'+colors[i]+'">'+esc(l)+'</b>').join(' ')+'</div>'
}
builders.python=()=>{
 const available=docs.filter(d=>!d.deleted&&d.type==='py')
 const d=available.find(d=>d.id===scriptID)||available[0]||addFile('Waves.py',demoPython,'py')
 scriptID=d.id
 title('python','')
 toolbar('python',tool('scripts','folder','Open Python script')+'<input class="officeName" aria-label="Script name" maxlength="90" value="'+esc(d.name)+'">'+tool('newScript','new','New script')+tool('export:'+d.id,'share','Export Python')+cmd('runPy','▶ Run','class="btn primary" title="Run with ⌘Enter"'))
 const name=$('.officeName',win('python'))
 name.oninput=()=>{d.name=name.value.trim()||'Untitled.py';changed(d)}
 name.onfocus=()=>name.select()
 const c=content('python')
 c.innerHTML='<div class="pyActions">'+cmd('pyFiles','Attach data…','class="btn"')+'<span class="ell" id="dataName"></span><span class="spacer"></span>'+cmd('pyStop','Stop','class="btn" disabled')+cmd('pyExport','Open in Sheets','class="btn" disabled')+'</div><div class="pySplit"><div id="pyEditor"><pre id="lines"></pre><textarea aria-label="Python source" id="pythonCode" spellcheck="false" autocorrect="off" autocapitalize="off" wrap="off"></textarea></div><div id="pyResult"><div id="pyPlot"></div><pre id="pyOutput">Run the script with ⌘Enter.\nPrint numeric CSV to plot a series.</pre></div></div><footer class="officeFoot"><span>MicroPython · WebAssembly</span><span class="spacer"></span><span class="saveMark">Saved to Files</span></footer>'
 const code=$('#pythonCode'),lines=$('#lines')
 code.value=d.text
 function number(){lines.textContent=code.value.split('\n').map((_,i)=>i+1).join('\n')}
 number()
 code.onscroll=()=>lines.scrollTop=code.scrollTop
 code.oninput=()=>{d.text=code.value;number();changed(d)}
 code.onkeydown=e=>{
   if((e.metaKey||e.ctrlKey)&&e.key==='Enter'){e.preventDefault();actions.runPy()}
   if(e.key==='Tab'){e.preventDefault();code.setRangeText('    ',code.selectionStart,code.selectionEnd,'end');code.oninput()}
 }
 actions.scripts=(_,el)=>popup(el,docs.filter(a=>a.type==='py'&&!a.deleted).map(a=>row('script:'+a.id,esc(a.name))).join('')+sep+row('newScript','New script'))
 const label=()=>$('#dataName').textContent=attached?'data  ←  '+attached.name:''
 label()
 actions.pyFiles=(_,el)=>popup(el,row('attach:0','Detach file')+sep+docs.filter(a=>!a.deleted&&['csv','txt','sheets','writer'].includes(a.type)).map(a=>row('attach:'+a.id,esc(a.name))).join(''))
 actions.attach=id=>{attached=lookup(id);label();if(attached)toast('Use data for the text, or open("input.csv").')}
 actions.pyStop=()=>stopPython('python')
 actions.pyExport=()=>actions.toSheet(addFile('Output.csv',resultText,'csv').id)
 actions.runPy=()=>{
   if(runtimes.python?.finish)return
   const out=$('#pyOutput')
   out.textContent='Running…'
   $('#pyPlot').replaceChildren()
   $('[data-do=pyStop]').disabled=false
   $('[data-do=pyExport]').disabled=true
   runPython('python',d.text,(err,output='')=>{
     stopPython('python')
     if(!out.isConnected)return
     resultText=output
     out.textContent=(output+err)||'Finished with no output.'
     $('#pyPlot').innerHTML=err?'':chart(output)
     $('[data-do=pyStop]').disabled=true
     $('[data-do=pyExport]').disabled=!output||!!err
   },live(attached)?inputFile(attached):null)
 }
}
