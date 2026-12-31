import {EditorState,StateField,Compartment} from '@codemirror/state'
import {EditorView,Decoration,keymap,lineNumbers,highlightActiveLine,highlightActiveLineGutter,drawSelection} from '@codemirror/view'
import {defaultKeymap,history,historyKeymap,indentWithTab,undo,redo} from '@codemirror/commands'
import {searchKeymap,openSearchPanel,highlightSelectionMatches,search} from '@codemirror/search'
import {closeBrackets,closeBracketsKeymap,autocompletion,completionKeymap,acceptCompletion} from '@codemirror/autocomplete'
import {bracketMatching,indentUnit} from '@codemirror/language'
import {createEngine} from './engine.js'

export const engine=bytes=>createEngine(bytes)
export const names=['Blood','Python','JavaScript','JSON','Rust']
export const modeOf=name=>({__proto__:null,blood:0,py:1,js:2,mjs:2,json:3,rs:4})[name.split('.').pop().toLowerCase()]
const languages=[
  'namespace pub priv fn std let if else match for in while continue break loop return fail fails needs provide struct enum impl mut move true false test assert i64 f64 u32 u64 str bool Vec Option Result',
  'def class import from as for in is not and or if elif else try except finally while break continue yield with return True False None print sum max min range len map sorted enumerate zip str list int float dict',
  'function const let var async await class import export default return for of in true false null undefined console log if else while break continue switch case new this try catch finally throw Math Array Object JSON Promise',
  'true false null',
  'fn pub struct impl enum use type let mut if else match for in continue break while loop return true false const static String Vec Some None Ok Err Result Option i32 i64 f64 usize println'
]

// Maintain one independent undo history and cursor per open tab.
export function editor(host,wasm,notify){
const prefs={indent:4,wrap:false}
let file,view
const wrapSlot=new Compartment(),indentSlot=new Compartment()
function syntax(doc,mode){
  const text=doc.toString()
  if(text.length>180000)return {marks:Decoration.none,symbols:[],tokens:[],problems:[{from:0,to:1,message:'Analysis paused above 180,000 characters.'}]}
  if(mode==null)return {marks:Decoration.none,symbols:[],tokens:[],problems:[]}
  const a=wasm.scan(text,mode)
  const marks=a.tokens.map(t=>Decoration.mark({class:'t'+t.kind}).range(t.from,t.to))
  for(const p of a.problems.slice(0,60))if(p.to>p.from)
    marks.push(Decoration.mark({class:'errorMark',attributes:{title:p.message}}).range(p.from,p.to))
  a.marks=Decoration.set(marks,true)
  return a
}
const info=StateField.define({
  create:state=>syntax(state.doc,file.mode),
  update:(value,tr)=>tr.docChanged?syntax(tr.newDoc,file.mode):value,
  provide:f=>EditorView.decorations.from(f,v=>v.marks)
})
const analysis=()=>view.state.field(info)
function enter(v){
  const sel=v.state.selection.main
  const line=v.state.doc.lineAt(sel.from),before=line.text.slice(0,sel.from-line.from)
  const base=before.match(/^\s*/)[0]
  const extra=/[({[]\s*$/.test(before)||(file.mode===1&&/:\s*$/.test(before))
  const close=extra&&/^[)\]}]/.test(v.state.sliceDoc(sel.to,sel.to+1))
  const left='\n'+base+(extra?' '.repeat(prefs.indent):'')
  v.dispatch({changes:{from:sel.from,to:sel.to,insert:left+(close?'\n'+base:'')},selection:{anchor:sel.from+left.length},scrollIntoView:true,userEvent:'input'})
  return true
}
function complete(ctx){
  if(file.mode==null)return null
  const word=ctx.matchBefore(/[\w$]+/)
  if(!word&&!ctx.explicit)return null
  const options=new Map(languages[file.mode].split(' ').map(label=>[label,{label,type:'keyword'}]))
  for(const token of ctx.state.field(info).tokens.slice(0,4000)){
    if([5,6,7,8,9,10].includes(token.kind)){
      const label=ctx.state.sliceDoc(token.from,token.to)
      if(label!==word?.text&&/^[\w$]+$/.test(label))options.set(label,{label,type:token.kind===6?'function':'variable'})
    }
  }
  return {from:word?.from??ctx.pos,options:[...options.values()],validFor:/[\w$]*/}
}
function initState(f){
  return EditorState.create({doc:f.text,extensions:[
    lineNumbers(),history(),drawSelection(),highlightActiveLineGutter(),highlightActiveLine(),info,
    search({top:true}),highlightSelectionMatches(),bracketMatching(),closeBrackets(),
    EditorState.languageData.of(()=>[{commentTokens:{line:f.mode===1?'#':f.mode===3?undefined:'//'}}]),
    EditorView.contentAttributes.of({autocapitalize:'off',autocorrect:'off',spellcheck:'false','aria-label':'Source code'}),
    wrapSlot.of(prefs.wrap?EditorView.lineWrapping:[]),indentSlot.of(indentUnit.of(' '.repeat(prefs.indent))),
    autocompletion({override:[complete],defaultKeymap:false,maxRenderedOptions:15}),
    keymap.of([...completionKeymap,{key:'Tab',run:acceptCompletion},{key:'Enter',run:enter},...closeBracketsKeymap,indentWithTab,...searchKeymap,...historyKeymap,...defaultKeymap]),
    EditorView.updateListener.of(u=>{
      if(u.docChanged||u.selectionSet)notify(u.docChanged?u.state.doc.toString():null)
    })
  ]})
}
const buffers=new Map()
function open(doc){
  if(view&&file)buffers.set(file.id,{state:view.state,top:view.scrollDOM.scrollTop,mode:file.mode})
  file={id:doc.id,text:doc.text,mode:modeOf(doc.name)}
  const old=buffers.get(doc.id)
  const reuse=old&&old.mode===file.mode&&old.state.doc.toString()===doc.text
  const state=reuse?old.state:initState(file)
  if(view)view.setState(state)
  else view=new EditorView({state,parent:host})
  view.scrollDOM.scrollTop=reuse?old.top:0
}
function jump(from,to=from){
  view.dispatch({selection:{anchor:Math.min(from,view.state.doc.length),head:Math.min(to,view.state.doc.length)},scrollIntoView:true})
  view.focus()
}
return {
  open,analysis,jump,focus:()=>view.focus(),destroy:()=>view?.destroy(),
  forget:id=>{buffers.delete(id);if(file?.id===id)file=null},
  find:()=>openSearchPanel(view),
  position:()=>{const pos=view.state.selection.main.head,line=view.state.doc.lineAt(pos);return [line.number,pos-line.from+1]},
  goLine:n=>jump(view.state.doc.line(Math.max(1,Math.min(n,view.state.doc.lines))).from),
  replace:text=>view.dispatch({changes:{from:0,to:view.state.doc.length,insert:text}}),
  undo:()=>undo(view),redo:()=>redo(view)
}
}
