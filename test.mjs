import {stage,progress,eras,angle} from './eras.ts'
import assert from 'node:assert/strict'
for(const [i,[threshold]] of eras.entries()){
  assert.equal(stage(progress(threshold,100)),i)
  assert.equal(stage(threshold-1),Math.max(0,i-1))
}
assert.equal(stage(null),0)
assert.equal(progress(10,0),null)
assert.equal(progress(NaN,100),null)
assert.equal(progress(-1,10),null)
assert.equal(progress(259000,258400),100)
assert.equal(stage(progress(97297,258400)),2)
assert.notEqual(angle('thread',0).mirror,angle('thread',1).mirror)
assert.deepEqual(angle('other',3),angle('other',3))
console.log("All 8 thresholds, missing/invalid usage, overflow, and valley changes passed")

import {landscapeFrame} from './framing.ts'
assert.deepEqual(landscapeFrame(2721,1302),{width:2721,left:0})
assert.deepEqual(landscapeFrame(1200,960),{width:1440,left:-120})
for (const [w,h] of [[2721,1302],[1840,1222],[430,832],[1160.5,811],[1280,800]]) {
  const {width,left}=landscapeFrame(w,h)
  assert.ok(left<=0 && left+width>=w && width/1.5>=h)
  assert.equal(left+width/2,w/2)
}
console.log("Full-workspace framing passed for wide, tall, fractional and phone layouts")
