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
let Row, gallery
window.HTMLDialogElement.prototype.showModal=function(){this.open=true}
window.HTMLDialogElement.prototype.close=function(){this.open=false}
globalThis.__bbPluginRuntime={react:React,reactDom,jsxRuntime,pluginSdkApp:{
  definePluginApp:register=>register({slots:{experimental_threadHeaderRow:r=>Row=r.component,experimental_threadAction:r=>gallery=r}}),
  useSdk:()=>sdk,experimental_useThread:()=>({thread:{status:"active"}}),useSettings:()=>({values:{motion:false,people:false}}),useRpc:()=>({call:async()=>({used:null})}),useRealtimeConnectionState:()=>"connected"
}}
globalThis.Event=window.Event;globalThis.CustomEvent=window.CustomEvent
console.log("loading");await import("../dist/app.js");console.log("loaded")
const h=React.createElement
const root=createRoot(document.getElementById("root"))
const render=(...ids)=>root.render(h(React.Fragment,{},...ids.map((id,i)=>h("div",{key:i,"data-split-pane-id":i},h(Row,{threadId:id}),h("div",{"data-thread-window":""})))))
async function expectPanes(expected,withGallery=false){
  const deadline=Date.now()+3000
  while (Date.now()<deadline) {
    await new Promise(resolve=>setTimeout(resolve,20))
    const galleryReady=!withGallery || document.querySelector(`dialog[open] .vl-paint[src*="/era-${expected[0][0]}-"]`)
    if (galleryReady && JSON.stringify(read())===JSON.stringify(expected)) {
      for (const view of document.querySelectorAll('.vl-view')) {
        assert.ok(['','none'].includes(window.getComputedStyle(view).transform),'Keep landmarks on the same shore')
      }
      return
    }
  }
  assert.deepEqual(read(),expected)
  if (withGallery) assert.fail("Gallery painting did not load")
}
const read=()=>Array.from(document.querySelectorAll(".vl-layer"),n=>[+n.dataset.era,+n.dataset.cycle])
render("a","b")
await expectPanes([[0,0],[18,0]])
gallery.item({thread:{id:"a"}}).run()
await expectPanes([[0,0],[18,0]],true)
for (const [i,pc] of [0,5,10,15,20,25,30,35,40,45,50,55,60,65,70,76,82,88,100,100.001].entries()){
  stats.a=[pc,0];document.dispatchEvent(new window.Event("visibilitychange"))
  await expectPanes([[i,0],[18,0]],true)
}
assert.equal(document.querySelector('[data-era="19"] > :last-child .vl-still').childElementCount,0)
stats.a=[4,1];document.dispatchEvent(new window.Event("visibilitychange"))
await expectPanes([[0,1],[18,0]],true)
assert.ok(document.querySelector('.vl-far'))
render("b","a")
await expectPanes([[18,0],[0,1]])
root.unmount()
assert.equal(read().length,0)
console.log("Built Context Valley passed two simulated panes, gallery orientation, twenty readings, compaction + horizon buildings, pane swap and cleanup.")
dom.window.close()
