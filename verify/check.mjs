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
const wait=async()=>{await new Promise(r=>setTimeout(r,180));console.log(read())}
const read=()=>Array.from(document.querySelectorAll(".vl-layer"),n=>[+n.dataset.era,+n.dataset.cycle])
render("a","b");await wait()
assert.deepEqual(read(),[[0,0],[7,0]])
for (const [i,pc] of [0,12,24,38,52,65,78,90].entries()){
  stats.a=[pc,0];document.dispatchEvent(new window.Event("visibilitychange"));await wait()
  assert.deepEqual(read(),[[i,0],[7,0]])
}
stats.a=[6,1];document.dispatchEvent(new window.Event("visibilitychange"));await wait()
assert.deepEqual(read(),[[0,1],[7,0]])
assert.ok(document.querySelector('.vl-far'))
render("b","a");await wait()
assert.deepEqual(read(),[[7,0],[0,1]])
root.unmount()
assert.equal(read().length,0)
console.log("Built Context Valley passed simulated two panes, eight live readings, compaction + horizon buildings, pane swap and cleanup.")
dom.window.close()
