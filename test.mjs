import {stage,progress,eras,angle,range,lastEra} from './eras.ts'
import assert from 'node:assert/strict'
assert.equal(eras.length,20)
for (const capacity of [100, 258400, 128003]) {
  for (const [i,[threshold]] of eras.slice(0,-1).entries()) {
    const first = Math.ceil(capacity * threshold / 100)
    assert.equal(stage(progress(first,capacity)),i)
    if (i) assert.equal(stage(progress(first-1,capacity)),i-1)
  }
  assert.equal(stage(progress(capacity,capacity)),lastEra-1)
  assert.equal(stage(progress(capacity+1,capacity)),lastEra)
  assert.equal(stage(progress(capacity*2,capacity)),lastEra)
}
assert.equal(range(18),'94–100%')
assert.equal(range(19),'Over 100%')
assert.equal(stage(null),0)
assert.equal(progress(10,0),null)
assert.equal(progress(NaN,100),null)
assert.equal(progress(-1,10),null)
assert.equal(progress(10,Infinity),null)
assert.equal(stage(progress(97297,258400)),7)
assert.notEqual(angle('thread',0).mirror,angle('thread',1).mirror)
assert.deepEqual(angle('other',3),angle('other',3))
console.log("All 20 thresholds, missing/invalid usage, overflow, and valley changes passed")

import {landscapeFrame} from './framing.ts'
assert.deepEqual(landscapeFrame(2721,1302),{width:2721,left:0})
assert.deepEqual(landscapeFrame(1200,960),{width:1440,left:-120})
for (const [w,h] of [[2721,1302],[1840,1222],[430,832],[1160.5,811],[1280,800]]) {
  const {width,left}=landscapeFrame(w,h)
  assert.ok(left<=0 && left+width>=w && width/1.5>=h)
  assert.equal(left+width/2,w/2)
}
console.log("Full-workspace framing passed for wide, tall, fractional and phone layouts")
