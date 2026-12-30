import {stage,progress,eras,hueShift,range,lastEra,air} from './eras.ts'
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
assert.equal(hueShift('a',0),0)
assert.equal(hueShift('b',0),1)
assert.equal(hueShift('a',1),2)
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

assert.deepEqual(eras.map((_,i)=>air(i,null).kind),[...Array(4).fill('motes'),...Array(5).fill('haze'),'ash','ash',...Array(6).fill('rain'),'sparks','sparks','dust'])
assert.deepEqual(air(11,55),{kind:'rain',fill:0})
assert.deepEqual(air(16,87),{kind:'rain',fill:1})
assert.deepEqual(air(13,30),{kind:'rain',fill:.5}) // a previewed era ignores the live percentage
assert.deepEqual(air(18,100),{kind:'sparks',fill:1})
assert.deepEqual(air(19,140),{kind:'dust',fill:.5})
console.log("Air bands and their fill passed")

import {crowdSize,ERAS} from './people.mjs'
assert.equal(ERAS.length,20)
for (const [i,era] of ERAS.entries()) {
  const n=era.cast.length
  assert.equal(crowdSize(i,0),n)
  assert.equal(crowdSize(i,.5),n) // the normal cast holds until half the window is used
  assert.equal(crowdSize(i,1),i===19?1:n*4)
  assert.equal(crowdSize(i,3),crowdSize(i,1)) // overage does not grow the crowd further
}
assert.equal(crowdSize(2,.75),13)
console.log("Crowd sizes for the five-hour window passed")
