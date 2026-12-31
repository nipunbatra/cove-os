// Exercise the actual shipped Wasm using the same frame ABI as desktop.js.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const bytes = fs.readFileSync(path.join(__dirname, '../src/cove.wasm'))
const core = new WebAssembly.Instance(new WebAssembly.Module(bytes)).exports
core.__wasm_call_ctors()
const size = 12
const ptr = core.blood_alloc(8 * size * 4, 16)
const homesPtr = core.blood_alloc(8 * 4, 16)
const frames = new Int32Array(core.memory.buffer, ptr, 8 * size)
const homes = new Int32Array(core.memory.buffer, homesPtr, 8)
const frame = id => frames.subarray(id * size, (id + 1) * size)
const rect = id => [...frame(id).slice(2, 6)]
const event = (id, op, w, h, a=0, b=0) => core.window_event(ptr, frames.length, id, op, a, b, w, h)
const space = (to, move=-1, remove=-1) => core.workspace(ptr, frames.length, homesPtr, homes.length, to, move, remove)
function checkBounds(id, w, h) {
  const [x, y, width, height] = rect(id)
  assert(x >= 0 && y >= 0 && width > 0 && height > 0)
  assert(x + width <= w && y + height <= h, JSON.stringify({id, w, h, rect: rect(id)}))
}

let layouts = 0, pairs = 0
for (const [w,h] of [[320,480],[390,730],[744,504],[769,701],[1001,657],[1280,800],[1440,830],[2049,1201]]) {
  for (const min of [260,334,385]) {
    for (let tile=0; tile<8; tile++) {
      frames.fill(0)
      frame(0).set([0,0,37,49,495,337,0,0,0,0,0,min])
      assert.equal(event(0,0,w,h),0)
      const original = rect(0)
      event(0,6,w,h,tile)
      checkBounds(0,w,h)
      const tiled = rect(0)
      event(0,9,w,h)
      assert.deepEqual(rect(0), [0,0,w,h])
      event(0,9,w,h)
      assert.deepEqual(rect(0),tiled)
      event(0,3,w,h)
      assert.deepEqual(rect(0),original)
      event(0,3,w,h)
      event(0,7,h,w)
      assert.deepEqual(rect(0),[0,0,h,w])
      event(0,3,h,w)
      checkBounds(0,h,w)
      event(0,5,w,h,-1,10000)
      assert.deepEqual(rect(0).slice(2),[Math.min(min,w),h])
      event(0,4,w,h,2*w,-300)
      checkBounds(0,w,h)
      layouts++
    }
  }
  for (const ratio of [-10,0,200,400,500,777,999,1100]) {
    frames.fill(0)
    for (let i=0; i<4; i++) {
      frame(i)[11] = [360,330,280,345][i]
      event(i,0,w,h)
      event(i,6,w,h,i+4)
    }
    const seam = core.split(ptr,frames.length,w,ratio)
    if (w<709) assert.equal(seam,0)
    else {
      assert(seam >= 362 && seam <= w-347)
      assert.equal(rect(0)[2]+4,rect(1)[0])
      assert.equal(rect(0)[2],rect(2)[2])
      assert.equal(rect(1)[2],rect(3)[2])
      assert.equal(rect(1)[2]+rect(1)[0],w)
    }
    for(let i=0;i<4;i++) checkBounds(i,w,h)
    pairs++
  }
}

frames.fill(0)
for(let i=0;i<homes.length;i++){
  homes[i]=i
  event(i,0,1200,800)
}
for(let i=0;i<homes.length;i++){
  assert.equal(space(i),i)
  for(let j=0;j<homes.length;j++) assert.equal(frame(j)[0],i===j?1:5)
}
assert.equal(space(8),-1)
assert.equal(space(0,7),7)
assert.equal(event(7,1,1200,800),0)
assert.equal(space(6),6)
assert.equal(frame(7)[0],6)
assert.equal(space(0,-1,6),6)
assert.equal(frame(7)[0],2)
assert.equal(event(6,8,1200,800),-1)
assert.equal(event(6,8,1200,800),6)
assert.equal(event(6,2,1200,800),0)
assert.equal(event(8,0,1200,800),-1)
assert.equal(event(0,3,0,800),-1)
console.log('Cove Wasm passed',layouts,'window cases,',pairs,'divider cases and all eight desktops')

// Test the conversion ABI used by Spotlight and Unit Converter, including
// round trips across every unit in a dimension.
let conversions = 0
for (const [start, count] of [[10,7], [20,4], [30,3], [40,5], [50,7], [60,3]]) {
  for (let a=start; a<start+count; a++) {
    for (let b=start; b<start+count; b++) {
      const result = core.convert_unit(31.5,a,b)
      assert(Math.abs(core.convert_unit(result,b,a)-31.5)<1e-9)
      conversions++
    }
  }
}
assert(Number.isNaN(core.convert_unit(1,10,50)))
assert.equal(core.convert_unit(100,30,31),212)
assert.equal(core.convert_unit(1,56,54),1048576)
console.log('Passed',conversions,'unit conversion round trips')
let scaled=0
for(const [w,h] of [[240,192],[510,401],[905,721],[1200,800],[2160,1510]]){
  for(const mode of [0,1,2,3,4,5,6,7,8,9,12,19]){
    frames.fill(0)
    frame(2).set([1,5,140,135,700,478,mode,140,135,700,478,335])
    assert.equal(core.scale_layout(ptr+2*size*4,12,1200,800,w,h),1)
    checkBounds(2,w,h)
    assert.equal(frame(2)[1],5)
    assert.equal(frame(2)[6],mode)
    assert(frame(1).every(x=>!x)&&frame(3).every(x=>!x))
    if(mode)event(2,3,w,h)
    checkBounds(2,w,h)
    if(w>=900)assert.equal(frame(2)[2],Math.round(140*w/1200))
    scaled++
  }
}
assert.equal(core.scale_layout(ptr,11,1440,800,320,240),0)
console.log('Passed',scaled,'layout scaling cases')
