// Documents store edited data in the same local file system as Notes.
const officeNames={writer:'Document',sheets:'Spreadsheet'}
const writers={writer:null,sheets:null}
function starterDocs(){
 const today=Date.now()
 return [
  {id:1,type:'txt',name:'Packing list',text:'For the weekend\n\n• Train tickets\n• Camera and charger\n• Notebook and pencil\n• Water bottle\n• A book for the ride home',time:today},
  {id:2,type:'writer',name:'Weekend plans',text:'<h1>A weekend away</h1><p>Leave on the first train. Find a seat by the window and watch the city give way to fields.</p><h2>Saturday</h2><p>Pick up a map at the station, then walk to the old quarter. We have a table by the river for lunch.</p><ul><li>Visit the print studio</li><li>Browse the book market</li><li>Walk back along the river at sunset</li></ul><h2>Sunday</h2><p>Keep the morning free. The train home leaves at <b>4:15 pm</b>.</p>',time:today-2000},
  {id:3,type:'sheets',name:'Trip budget',text:JSON.stringify({cells:{A1:'Expense',B1:'Quantity',C1:'Unit price',D1:'Amount',A2:'Train tickets',B2:'2',C2:'850',D2:'=B2*C2',A3:'Hotel',B3:'1',C3:'2400',D3:'=B3*C3',A4:'Meals',B4:'4',C4:'350',D4:'=B4*C4',A5:'Museum',B5:'2',C5:'150',D5:'=B5*C5',A6:'Total',D6:'=SUM(D2:D5)',A8:'Budget',D8:'7000',A9:'Remaining',D9:'=D8-D6'},bold:['A1','B1','C1','D1','A6','D6','A9','D9'],fill:['A1','B1','C1','D1','A6','B6','C6','D6']}),time:today-5000}
 ]
}
function openOffice(id){
 const d=lookup(id)
 if(!d||d.deleted)return
 const app=d.type
 for(const [id,state] of extra)if(state.doc===d.id)return launch(id)
 writers[app]=d.id
 if(win(app)){launch(app);builders[app]()}else launch(app)
}
function officeDoc(app){
 const all=docs.filter(d=>d.type===app&&!d.deleted&&![...extra.values()].some(v=>v.doc===d.id))
 const d=all.find(d=>d.id===writers[app])||all[0]||addFile('Untitled '+officeNames[app],'',app)
 writers[app]=d.id
 const n=officeNames[app].toLowerCase()
 title(app,'')
 toolbar(app,tool('officeList:'+app,'folder','Open '+n)+'<input class="officeName" aria-label="'+officeNames[app]+' name" maxlength="90" value="'+esc(d.name)+'">'+tool('newOffice:'+app,'new','New '+n)+tool('export:'+d.id,'share',app==='writer'?'Export HTML':'Export CSV'))
 const input=$('.officeName',win(app))
 input.onfocus=()=>input.select()
 input.onkeydown=e=>{if(e.key==='Enter')input.blur()}
 input.oninput=()=>{d.name=input.value.trim()||'Untitled';changed(d)}
 input.onblur=()=>input.value=d.name
 return d
}
function changed(d,id=d.type==='py'?'python':d.type){
 d.time=Date.now()
 const ok=persist()
 const status=$('.saveMark',win(id))
 if(status)status.textContent=ok?'Saved to Files':'Unsaved · export a copy'
 drawFiles()
}
actions.newOffice=app=>{
 const d=addFile('Untitled '+officeNames[app],'',app)
 openOffice(d.id)
 $('.officeName',win(app)).focus()
}
actions.officeList=(app,el)=>popup(el,docs.filter(d=>!d.deleted&&d.type===app).map(d=>row('document:'+d.id,esc(d.name))).join('')+sep+row('newOffice:'+app,'New '+officeNames[app]))
actions.newFile=()=>family(active)==='code'?actions.codeCreate():family(active)==='browser'?actions.webNew():extra.has(active)?actions.newWindow():active==='stickies'?actions.stickyNew():active==='contacts'?actions.addContact():active==='writer'||active==='sheets'?actions.newOffice(active):actions.newnote()

// Rewrite editing output with a small set of inert tags and text alignment.
// Pasted material is always plain text. No user-provided scripts are executed.
function cleanDocument(html){
 const t=document.createElement('template')
 t.innerHTML=html
 function serialize(node,depth){
   if(node.nodeType===3)return esc(node.textContent)
   if(node.nodeType!==1||depth>64)return ''
   const tag=node.localName
   if(['script','style','object','svg','iframe'].includes(tag))return ''
   if(tag==='br')return '<br>'
   const inside=Array.from(node.childNodes,a=>serialize(a,depth+1)).join('')
   if(!['h1','h2','h3','blockquote','p','div','b','i','em','u','s','strong','ol','ul','li','pre','span','strike'].includes(tag))return inside
   const a=node.style.textAlign||node.getAttribute('align')
   const styles=[]
   if(['left','center','right','justify'].includes(a))styles.push('text-align:'+a)
   if(['bold','700'].includes(node.style.fontWeight))styles.push('font-weight:bold')
   if(node.style.fontWeight==='normal')styles.push('font-weight:normal')
   if(node.style.fontStyle==='italic')styles.push('font-style:italic')
   if(node.style.textDecoration.includes('underline'))styles.push('text-decoration:underline')
   return '<'+tag+(styles.length?' style="'+styles.join(';')+'"':'')+'>'+inside+'</'+tag+'>'
 }
 return Array.from(t.content.childNodes,n=>serialize(n,0)).join('')
}
const paperCSS='body{font:17px/1.62 Georgia,serif;color:#202634;max-width:680px;margin:48px auto;padding:0 24px} h1,h2,h3{font-family:system-ui;line-height:1.2} h1{font-size:34px} h2{font-size:22px}'
function writerHTML(d){
 return '<!doctype html><html><head><meta charset="utf-8"><title>'+esc(d.name)+'</title><style>'+paperCSS+'</style></head><body>'+cleanDocument(d.text)+'</body></html>'
}
builders.writer=()=>buildWriter('writer',officeDoc('writer'))
function buildWriter(id,d){
 const c=content(id),suffix=id==='writer'?'':id

 const formats=[['bold','<b>B</b>','Bold'],['italic','<i>I</i>','Italic'],['underline','<u>U</u>','Underline'],['justifyLeft',sym('alignLeft'),'Align left'],['justifyCenter',sym('alignCenter'),'Center'],['justifyRight',sym('alignRight'),'Align right'],['insertUnorderedList',sym('list'),'Bullets'],['insertOrderedList','1.','Numbered list'],['undo',sym('undo'),'Undo'],['redo',sym('redo'),'Redo']]
 c.innerHTML='<div class="ribbon"><select id="paragraph'+suffix+'" aria-label="Paragraph style"><option value="p">Body</option><option value="h1">Title</option><option value="h2">Heading</option><option value="blockquote">Quote</option></select>'+formats.map(([k,label,t],i)=>(i%3===0?'<i></i>':'')+'<button data-format="'+k+'" title="'+t+'" aria-label="'+t+'">'+label+'</button>').join('')+'</div><div class="paperScroll"><article aria-label="Document body" class="paper" id="paper'+suffix+'" contenteditable="true" spellcheck="true"></article></div><footer class="officeFoot"><span id="words'+suffix+'"></span><span class="spacer"></span><span class="saveMark">Saved to Files</span></footer>'
 const paper=$('#paper'+suffix)
 paper.innerHTML=cleanDocument(d.text)
 const count=()=>{
   const text=paper.innerText.replace(/\s+/gu,' ')
   const data=new TextEncoder().encode(text)
   let n=0
   for(let i=0;i<data.length;i+=524288){
     const slice=data.subarray(i,i+524288)
     new Uint8Array(core.memory.buffer,scratch,slice.length).set(slice)
     n+=core.word_count(scratch,slice.length)
     if(i&&data[i]!==32&&data[i-1]!==32)n--
   }
   $('#words'+suffix).textContent=n+' word'+(n===1?'':'s')+'   ·   '+Array.from(text).length+' characters'
 }
 function syncFormat(){
   if(!paper.contains(getSelection()?.anchorNode))return
   const tag=document.queryCommandValue('formatBlock').toLowerCase()
   $('#paragraph'+suffix).value=['h1','h2','blockquote'].includes(tag)?tag:'p'
   for(const b of $$('[data-format]',c))b.classList.toggle('chosen',document.queryCommandState(b.dataset.format))
 }
 const edit=()=>{d.text=cleanDocument(paper.innerHTML);changed(d,id);count();syncFormat()}
 paper.oninput=edit
 paper.onkeyup=paper.onmouseup=syncFormat
 paper.onpaste=e=>{e.preventDefault();document.execCommand('insertText',false,e.clipboardData.getData('text/plain'))}
 paper.ondrop=e=>e.preventDefault()
 $('#paragraph'+suffix).onchange=e=>{const t=e.target.value;paper.focus();document.execCommand('formatBlock',false,t);edit()}
 for(const b of $$('[data-format]',c)){
   b.onmousedown=e=>e.preventDefault()
   b.onclick=()=>{paper.focus();document.execCommand(b.dataset.format,false);edit()}
 }
 count()
}
