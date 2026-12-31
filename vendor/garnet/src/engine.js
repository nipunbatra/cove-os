// One reusable arena for the Blood module. All spans are copied before another call.
export function createEngine(bytes) {
  const wasm = new WebAssembly.Instance(new WebAssembly.Module(bytes)).exports
  wasm.__wasm_call_ctors()
  const encoder = new TextEncoder()
  let size = 0, ptr = 0
  function reserve(n) {
    if (n <= size) return
    if (ptr) wasm.blood_free(ptr, size, 16)
    size = Math.max(n, 65536) * 2
    ptr = wasm.blood_alloc(size, 16)
    if (!ptr) throw Error('Insufficient editor memory')
  }
  function input(text, extra) {
    const raw = encoder.encode(text)
    const n = raw.length, padded = (n + 7) & ~7
    const capacity = extra || (6 * n + 12) * 4
    reserve(padded + capacity)
    new Uint8Array(wasm.memory.buffer, ptr, n).set(raw)
    let offset = i => i
    if (n !== text.length) {
      const map = new Uint32Array(n+1)
      let j=0
      for (let i=0;i<n;i++) {
        map[i] = j
        if ((raw[i+1]&192) !== 128) j += 1
        if (raw[i]>=240) j++
      }
      map[n]=text.length
      offset = i => map[i]
    }
    return {n,offset,at:ptr+padded,words:capacity/4}
  }
  function scan(text,mode) {
    const {n,offset,at,words} = input(text)
    const count = wasm.scan(ptr,n,mode,at,words)
    const spans = new Uint32Array(wasm.memory.buffer,at,count*3)
    const tokens=[], symbols=[], problems=[]
    for (let i=0;i<spans.length;i+=3) {
      const from=offset(spans[i]),to=offset(spans[i+1]),kind=spans[i+2]
      if (kind<20) tokens.push({from,to,kind})
      else if (kind<30) symbols.push({from,to,kind,name:text.slice(from,to)})
      else problems.push({from,to,message:(kind===31?'Unexpected closing':'Unclosed')+' bracket ‘'+text[from]+'’'})
    }
    if (mode===3) try { JSON.parse(text) } catch (e) {
      const from = Math.min(text.length,Number(e.message.match(/position (\d+)/)?.[1] || 0))
      problems.unshift({from,to:Math.min(from+1,text.length),message:e.message})
    }
    return {tokens,symbols,problems}
  }
  function find(text,query,limit=120) {
    const bytes=encoder.encode(query)
    const {n,offset,at}=input(text,limit*4+bytes.length+4)
    const q=at+limit*4
    new Uint8Array(wasm.memory.buffer,q,bytes.length).set(bytes)
    const count=wasm.locate(ptr,n,q,bytes.length,at,limit)
    return Array.from(new Uint32Array(wasm.memory.buffer,at,count),offset)
  }
  function diagnose(text,mode) {
    const {n,at}=input(text,8)
    if(!wasm.diagnose(ptr,n,mode,at,2))return null
    const [line,column]=new Uint32Array(wasm.memory.buffer,at,2)
    return {line,column}
  }
  return {scan,find,diagnose}
}
