import {JSDOM} from "jsdom"
import React from "react"
import * as reactDom from "react-dom"
import * as jsxRuntime from "react/jsx-runtime"
import {createRoot} from "react-dom/client"
import assert from "node:assert/strict"
const dom=new JSDOM('<main id="root"></main>',{pretendToBeVisual:true})
for(const k of ['window','document','MutationObserver','CustomEvent','HTMLElement'])globalThis[k]=dom.window[k]
globalThis.ResizeObserver=class {observe(){}disconnect(){}unobserve(){}}
let stats={a:[0,0],b:[99,0]}
const sdk={threads:{context:async({threadId})=>({usage:{usedTokens:stats[threadId][0],modelContextWindow:100}}),events:{list:async({threadId,types})=>{
  assert.deepEqual(types,["thread/compacted"])
  return Array(stats[threadId][1]).fill({})
}}}}
let Row
globalThis.__bbPluginRuntime={react:React,reactDom,jsxRuntime,pluginSdkApp:{
  definePluginApp:register=>register({slots:{experimental_threadHeaderRow:r=>Row=r.component,experimental_threadAction:()=>{}}}),
  useSdk:()=>sdk,experimental_useThread:()=>({thread:{status:"active"}}),useSettings:()=>({values:{motion:false}}),useRealtimeConnectionState:()=>"connected"
}}
console.log("loading");await import("../dist/app.js");console.log("loaded")
const h=React.createElement
const root=createRoot(document.getElementById("root"))
const render=(...ids)=>root.render(h(React.Fragment,{},...ids.map((id,i)=>h("div",{key:i,"data-split-pane-id":i},h(Row,{threadId:id}),h("div",{"data-thread-window":""})))))
async function expectPanes(expected){
  const deadline=Date.now()+3000
  while (Date.now()<deadline) {
    await new Promise(resolve=>setTimeout(resolve,20))
    if (JSON.stringify(read())===JSON.stringify(expected)) return
  }
  assert.deepEqual(read(),expected)
}
const read=()=>Array.from(document.querySelectorAll(".vl-layer"),n=>[+n.dataset.era,+n.dataset.cycle])
render("a","b")
await expectPanes([[0,0],[18,0]])
for (const [i,pc] of [0,5,10,15,20,25,30,35,40,45,50,55,60,65,70,76,82,88,100,100.001].entries()){
  stats.a=[pc,0];document.dispatchEvent(new window.Event("visibilitychange"))
  await expectPanes([[i,0],[18,0]])
}
assert.equal(document.querySelector('[data-era="19"] > :last-child .vl-still').childElementCount,0)
stats.a=[4,1];document.dispatchEvent(new window.Event("visibilitychange"))
await expectPanes([[0,1],[18,0]])
assert.ok(document.querySelector('.vl-far'))
render("b","a")
await expectPanes([[18,0],[0,1]])
root.unmount()
assert.equal(read().length,0)
console.log("Built Context Valley passed simulated two panes, twenty simulated readings, compaction + horizon buildings, pane swap and cleanup.")
dom.window.close()
