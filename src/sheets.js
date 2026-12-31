// The parser only accepts references, decimal literals, arithmetic and the
// listed aggregates. Evaluation goes through Blood, never JavaScript eval.
const columns=26,rows=100
const address=(x,y)=>String.fromCharCode(65+x)+(y+1)
const pos=s=>[s.charCodeAt(0)-65,Number(s.slice(1))-1]
const reference=s=>/^[A-Z]([1-9]\d?|100)$/.test(s)
const functions=['','SUM','AVERAGE','MIN','MAX','COUNT']
function range(a,b){
 const [x,y]=pos(a),[u,v]=pos(b),items=[]
 for(let j=Math.min(y,v);j<=Math.max(y,v);j++)for(let i=Math.min(x,u);i<=Math.max(x,u);i++)items.push(address(i,j))
 return items
}
function compute(cells){
 const memo=new Map(),busy=new Set()
 let fuel=300000
 const fail=(code='#VALUE!')=>{throw Error(code)}
 function value(key){
   if(!reference(key))fail('#REF!')
   if(busy.has(key))fail('#CYCLE!')
   if(memo.has(key))return memo.get(key)
   const raw=String(cells[key]??'').trim()
   if(!raw.startsWith('='))return raw!==''&&Number.isFinite(+raw)?Number(raw):raw
   if(raw.length>600||busy.size>64)fail('#LIMIT!')
   busy.add(key)
   try{
     const tokens=raw.slice(1).toUpperCase().match(/\d*\.?\d+(?:E[-+]?\d+)?|[A-Z]+[0-9]*|[^\s]/g)||[]
     let n=0
     const ops=[],peek=()=>tokens[n],take=()=>tokens[n++]
     const expect=t=>{if(take()!==t)fail()}
     function factor(){
       const t=take()
       if(t==='-'||t==='+'){factor();if(t==='-')ops.push(6,0);return}
       if(t==='('){expression();expect(')')}
       else if(functions.indexOf(t)>0){
          expect('(')
          const values=[]
          while(true){
            const a=take()
            if(reference(a)){
              let keys=[a]
              if(peek()===':'){take();const b=take();if(!reference(b))fail('#REF!');keys=range(a,b)}
              if((fuel-=keys.length)<0||values.length+keys.length>2600)fail('#LIMIT!')
              for(const k of keys){const v=value(k);if(typeof v==='number')values.push(v)}
            }else if(Number.isFinite(+a))values.push(+a)
            else fail()
            if(peek()!==',')break
            take()
          }
          expect(')')
          new Float64Array(core.memory.buffer,scratch,values.length).set(values)
          const ans=core.aggregate(scratch,values.length,functions.indexOf(t))
          if(!Number.isFinite(ans))fail('#DIV/0!')
          ops.push(0,ans)
       }else if(reference(t)){
          const v=value(t)
          if(typeof v!=='number'&&v!=='')fail()
          ops.push(0,+v)
       }else if(Number.isFinite(+t))ops.push(0,+t)
       else fail(/[A-Z]\d/.test(t)?'#REF!':'#VALUE!')
       if(peek()==='%'){take();ops.push(5,0)}
     }
     function term(){factor();while(peek()==='*'||peek()==='/'){const op=take();factor();ops.push(op==='*'?3:4,0)}}
     function expression(){term();while(peek()==='+'||peek()==='-'){const op=take();term();ops.push(op==='+'?1:2,0)}}
     expression()
     if(n!==tokens.length||!ops.length)fail()
     new Float64Array(core.memory.buffer,scratch,ops.length).set(ops)
     const result=core.formula(scratch,ops.length)
     if(!Number.isFinite(result))fail('#DIV/0!')
     memo.set(key,result)
     return result
   }finally{busy.delete(key)}
 }
 const out={}
 for(const k of Object.keys(cells)){
   try{const v=value(k);out[k]=typeof v==='number'?+v.toPrecision(12):v}catch(e){out[k]=e.message.startsWith('#')?e.message:'#VALUE!'}
 }
 return out
}
function sheetData(d){
 const found=d.text?JSON.parse(d.text):{}
 return {cells:{},fill:[],bold:[],...found}
}
function csvText(d){
 const results=compute(sheetData(d).cells)
 let maxX=0,maxY=0
 for(const k of Object.keys(results)){
   const [x,y]=pos(k);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y)
 }
 const lines=[]
 for(let y=0;y<=maxY;y++){
   const row=[]
   for(let x=0;x<=maxX;x++){
     const v=String(results[address(x,y)]??'')
     row.push(/[,"\n\r]/.test(v)?'"'+v.replaceAll('"','""')+'"':v)
   }
   lines.push(row.join(','))
 }
 return lines.join('\r\n')+'\r\n'
}
function parseGrid(text,sep){
 const lines=[['']]
 let quoted=false
 for(let i=0;i<text.length;i++){
   const c=text[i],r=lines.at(-1)
   if(c==='"'&&(quoted||r.at(-1)==='')){
     if(quoted&&text[i+1]==='"'){r[r.length-1]+='"';i++}
     else quoted=!quoted
   }else if(!quoted&&c===sep)r.push('')
   else if(!quoted&&/[\r\n]/.test(c)){
     if(c==='\r'&&text[i+1]==='\n')i++
     if(i+1<text.length)lines.push([''])
   }else r[r.length-1]+=c
 }
 return lines
}
function place(cells,start,lines){
 const [x,y]=pos(start)
 if(lines.length+y>rows||lines.some(r=>r.length+x>columns))return false
 lines.forEach((row,j)=>row.forEach((v,i)=>{
   const k=address(x+i,y+j)
   if(v)cells[k]=v
   else delete cells[k]
 }))
 return true
}
actions.toSheet=id=>{
 const d=lookup(id),cells={}
 if(!place(cells,'A1',parseGrid(d.text,d.name.endsWith('.tsv')?'\t':',')))return toast('This table exceeds 100 rows or 26 columns. Choose a smaller CSV.')
 openOffice(addFile(d.name.replace(/\.[ct]sv$/i,''),JSON.stringify({cells}),'sheets').id)
}
builders.sheets=()=>{
 const d=officeDoc('sheets'),c=content('sheets')
 let data=sheetData(d),key='A1',end=key,results={},undo=[],redo=[],editing=false,selecting=false
 const buttons=[['back',sym('undo'),'Undo'],['next',sym('redo'),'Redo'],['bold','<b>B</b>','Bold'],['fill',sym('fill'),'Highlight'],['sum','Σ','AutoSum'],['sort','A↓','Sort rows by this column']]
 let html='<table><thead><tr><th></th>'+Array.from({length:columns},(_,i)=>'<th>'+String.fromCharCode(65+i)+'</th>').join('')+'</tr></thead><tbody>'
 for(let y=0;y<rows;y++)html+='<tr><th>'+(y+1)+'</th>'+Array.from({length:columns},(_,x)=>'<td data-cell="'+address(x,y)+'"></td>').join('')+'</tr>'
 c.innerHTML='<div class="ribbon">'+buttons.map(([k,s,t])=>'<button data-sheet="'+k+'" title="'+t+'" aria-label="'+t+'">'+s+'</button>').join('')+'<i></i><button data-sheet="csv">Import CSV</button></div><div id="formulaBar"><b id="cellName"></b><i>ƒx</i><input spellcheck="false" id="formula" aria-label="Cell formula"></div><div id="gridSheet" role="grid" tabindex="0">'+html+'</tbody></table></div><footer class="officeFoot"><span id="selection"></span><span class="spacer"></span><span class="saveMark">Saved to Files</span></footer>'
 const grid=$('#gridSheet'),formula=$('#formula')
 const node=Object.fromEntries($$('td',grid).map(el=>[el.dataset.cell,el]))
 const keys=()=>range(key,end)
 function highlight(scroll=false){
   $$('.picked,.current',grid).forEach(el=>el.classList.remove('picked','current'))
   const all=keys(),nums=[]
   for(const a of all){node[a].classList.add('picked');if(typeof results[a]==='number')nums.push(results[a])}
   node[key].classList.add('current')
   $('#cellName').textContent=key+(key===end?'':':'+end)
   formula.value=data.cells[key]??''
   $('#selection').textContent=all.length===1?(typeof results[key]==='string'&&results[key].startsWith('#')?'Check the formula in '+key:'100 rows   ·   26 columns'):all.length+' cells   ·   Sum  '+Number(nums.reduce((a,b)=>a+b,0).toPrecision(10))
   if(scroll){
     const el=node[end],b=el.getBoundingClientRect(),g=grid.getBoundingClientRect()
     if(b.left<g.left+42)grid.scrollLeft+=b.left-g.left-42
     if(b.top<g.top+26)grid.scrollTop+=b.top-g.top-26
     if(b.right>g.right)grid.scrollLeft+=b.right-g.right+5
     if(b.bottom>g.bottom)grid.scrollTop+=b.bottom-g.bottom+5
   }
 }
 function render(save=false){
   const next=compute(data.cells)
   for(const a of new Set([...Object.keys(results),...Object.keys(next)])){
     node[a].textContent=next[a]??''
     node[a].classList.toggle('num',typeof next[a]==='number')
     node[a].classList.toggle('bad',String(next[a]).startsWith('#')&&String(data.cells[a]).startsWith('='))
   }
   results=next
   for(const attr of ['bold','fill']){
     $$('.'+attr,grid).forEach(e=>e.classList.remove(attr))
     for(const a of data[attr])node[a].classList.add(attr)
   }
   if(save){d.text=JSON.stringify(data);changed(d)}
   highlight()
 }
 function record(){undo.push(JSON.stringify(data));if(undo.length>40)undo.shift();redo=[]}
 function set(value){
   if(value===(data.cells[key]??''))return
   record()
   if(value==='')delete data.cells[key];else data.cells[key]=value
   render(true)
 }
 function move(dx,dy,extend=false){
   const [x,y]=pos(extend?end:key)
   end=address(Math.max(0,Math.min(columns-1,x+dx)),Math.max(0,Math.min(rows-1,y+dy)))
   if(!extend)key=end
   highlight(true)
 }
 function commit(){if(editing){editing=false;set(formula.value)}}
 formula.onfocus=()=>editing=true
 formula.onblur=commit
 formula.onkeydown=e=>{
   if(['Enter','Tab','Escape'].includes(e.key)){
     e.preventDefault()
     if(e.key==='Escape'){editing=false;highlight()}else commit()
     grid.focus({preventScroll:true})
     if(e.key!=='Escape')move(e.key==='Tab'?(e.shiftKey?-1:1):0,e.key==='Enter'?(e.shiftKey?-1:1):0)
   }
 }
 grid.onpointerdown=e=>{
   const a=e.target.dataset.cell;if(!a)return
   commit()
   if(!e.shiftKey)key=a
   end=a;selecting=e.pointerType==='mouse';highlight()
   grid.focus({preventScroll:true})
 }
 grid.onpointerover=e=>{const a=e.target.dataset.cell;if(selecting&&e.buttons===1&&a&&a!==end){end=a;highlight()}}
 grid.onpointerup=()=>selecting=false
 grid.ondblclick=()=>{formula.focus();formula.select()}
 function exchange(from,to){if(from.length){to.push(JSON.stringify(data));data=JSON.parse(from.pop());render(true)}}
 grid.onkeydown=e=>{
   const moves={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0],Tab:[e.shiftKey?-1:1,0]}
   if(e.metaKey||e.ctrlKey){
     if(e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?exchange(redo,undo):exchange(undo,redo)}
     return
   }
   if(moves[e.key])move(...moves[e.key],e.shiftKey&&e.key!=='Tab')
   else if(['Backspace','Delete'].includes(e.key)){record();for(const a of keys())delete data.cells[a];render(true)}
   else if(e.key==='Enter'||e.key==='F2'){formula.focus();formula.select()}
   else if(e.key.length===1){formula.focus();formula.value=e.key}
   else return
   e.preventDefault()
 }
 grid.onpaste=e=>{
   e.preventDefault()
   const t=e.clipboardData.getData('text/plain')
   if(t.length>400000)return toast('Paste up to 400,000 characters.')
   const cells={...data.cells}
   if(!place(cells,key,parseGrid(t,'\t')))return toast('Paste inside the 100 × 26 grid.')
   record();data.cells=cells;render(true)
 }
 grid.oncopy=e=>{
   e.preventDefault()
   const a=keys(),out=[]
   let prev=-1
   for(const k of a){const y=pos(k)[1];if(y!==prev)out.push([]);prev=y;out.at(-1).push(results[k]??'')}
   e.clipboardData.setData('text/plain',out.map(r=>r.join('\t')).join('\n'))
 }
 for(const b of $$('[data-sheet]',c))b.onclick=()=>{
   const k=b.dataset.sheet
   if(k==='csv')return $('#tableImport').click()
   if(k==='back')exchange(undo,redo)
   if(k==='next')exchange(redo,undo)
   if(k==='bold'||k==='fill'){
     record()
     const chosen=new Set(data[k]),remove=chosen.has(key)
     for(const a of keys())remove?chosen.delete(a):chosen.add(a)
     data[k]=[...chosen];render(true)
   }
   if(k==='sum'){
     const [x,y]=pos(key)
     if(key===end&&y>0)set('=SUM('+address(x,0)+':'+key[0]+y+')')
     else if(key!==end){
       const chosen=keys(),[u,v]=pos(chosen.at(-1))
       if(v>=rows-1||data.cells[address(u,v+1)])return toast('Leave an empty cell below the selection.')
       key=end=address(u,v+1);set('=SUM('+chosen[0]+':'+chosen.at(-1)+')')
     }else return toast('Select cells to add or choose a blank cell below some numbers.')
   }
   if(k==='sort'){
     const [x]=pos(key),indices=[...new Set(keys().map(a=>pos(a)[1]))]
     if(indices.length<2)return toast('Select two or more rows in the column to sort by.')
     if(indices.some(i=>Object.keys(data.cells).some(a=>pos(a)[1]===i&&data.cells[a].startsWith('='))))return toast('Select rows without formulas to sort them.')
     const sorted=[...indices].sort((a,b)=>String(results[address(x,a)]??'').localeCompare(String(results[address(x,b)]??''),undefined,{numeric:true}))
     record()
     const orig={...data.cells}
     indices.forEach((j,n)=>{for(let i=0;i<columns;i++){const k=address(i,j),v=orig[address(i,sorted[n])];if(v)data.cells[k]=v;else delete data.cells[k]}})
     render(true)
   }
   grid.focus({preventScroll:true})
 }
 render()
}
$('#tableImport').onchange=async e=>{
 const f=e.target.files[0];e.target.value=''
 if(!f)return
 if(f.size>400000)return toast('Choose a CSV under 400 KB.')
 actions.toSheet(addFile(f.name,await f.text(),'csv').id)
}
