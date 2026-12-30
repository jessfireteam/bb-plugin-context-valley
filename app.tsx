import {landscapeFrame} from "./framing"
import { useState, useEffect, useRef, useLayoutEffect, memo, type CSSProperties } from "react"
import { createPortal } from "react-dom"
import { definePluginApp, useSettings, useSdk, useRpc, experimental_useThread, useRealtimeConnectionState } from "@get-bb/plugin-sdk/app"
import type { rpc as valleyRpc } from "./server"
import { hueShift, stage, eras, progress, lastEra, range, air, type Air as AirKind } from "./eras"
import {files,thumbnails} from "./paintings"
import {usePainting} from "./artwork"
import { css } from "./style"
import { createStage, type Stage, crowdSize, roster } from "./people.mjs"

const show = "context-valley:open"
type Reading = {loaded:boolean,pct:number|null, cycle:number, estimated:boolean}
function useReading(threadId:string) {
  const sdk=useSdk()
  const status=experimental_useThread(threadId).thread?.status
  const connection=useRealtimeConnectionState()
  const [reading, set]=useState<Reading>({loaded:false,pct:null,cycle:0,estimated:false})
  useEffect(()=>{
    let disposed=false, busy=false, last:number|null=null, cycle=0, loaded=false
    const controller=new AbortController()
    async function read() {
      if(disposed || busy || document.hidden) return
      busy=true
      try{
        const {usage}=await sdk.threads.context({threadId,signal:controller.signal})
        const pct=usage?progress(usage.usedTokens,usage.modelContextWindow):null
        if(!loaded || (pct??0)<(last??0)){
          try {
            const events=await sdk.threads.events.list({threadId,types:["thread/compacted"],limit:100,order:"desc",signal:controller.signal})
            cycle=events.length
            loaded=true
          }catch { loaded=false }
        }
        last=pct
        const estimated=!!usage?.estimated
        if(!disposed) set(old=>old.loaded && old.pct===pct && old.cycle===cycle && old.estimated===estimated?old:{loaded:true,pct,cycle,estimated})
      }catch { if(!disposed)set(old=>old.loaded?old:{...old,loaded:true}) }
      finally{busy=false}
    }
    void read()
    const timer=status==="active"?window.setInterval(read,12000):undefined
    document.addEventListener("visibilitychange",read)
    return ()=>{disposed=true;controller.abort();window.clearInterval(timer);document.removeEventListener("visibilitychange",read)}
  },[sdk,threadId,status,connection])
  return reading
}

// Restrict the painting to this thread's viewport, including when two panes are open.
function usePane(anchor:React.RefObject<HTMLSpanElement|null>){
  const [pane,setPane]=useState<HTMLElement|null>(null)
  useLayoutEffect(()=>{
    const root=anchor.current?.closest('[data-split-pane-id]') ?? anchor.current?.parentElement
    if(!root) return
    const find=()=>setPane(root.querySelector<HTMLElement>('[data-thread-window]'))
    find()
    const observer=new MutationObserver(find)
    observer.observe(root,{childList:true})
    return ()=>observer.disconnect()
  },[anchor])
  return pane
}

function useMargins(pane:HTMLElement|null, layer:React.RefObject<HTMLDivElement|null>){
  useLayoutEffect(()=>{
    if(!pane || !layer.current) return
    const el=layer.current
    // Use the common parent of the timeline and right panel, even on a cold open.
    const workspace=pane.closest<HTMLElement>("[data-split-resize-grid-root]") ?? pane.closest<HTMLElement>("[data-app-content-shell]") ?? pane
    let rows:HTMLElement|null=null
    const measure=()=>{
      const width=Math.max(workspace.getBoundingClientRect().width,pane.getBoundingClientRect().width)
      const frame=landscapeFrame(width,pane.clientHeight)
      el.style.setProperty('--vl-width',frame.width+'px')
      el.style.setProperty('--vl-left',frame.left+'px')
      const col=rows?.isConnected && rows.offsetWidth?rows.offsetWidth:Math.min(pane.clientWidth,768)
      const room=Math.max(0,(pane.clientWidth-col)/2)
      el.style.setProperty('--v-space',Math.max(16,room-4)+'px')
      el.style.setProperty('--v-fade',String(Math.min(1,Math.max(.18,room/82))))
    }
    const observer=new ResizeObserver(measure)
    const bind=()=>{
      if(rows?.isConnected)return
      if(rows)observer.unobserve(rows)
      rows=pane.querySelector<HTMLElement>('[data-timeline-items]')
      if(rows)observer.observe(rows)
      measure()
    }
    observer.observe(pane)
    if(workspace!==pane)observer.observe(workspace)
    bind()
    const search=new MutationObserver(bind)
    search.observe(pane,{childList:true,subtree:true})
    return ()=>{observer.disconnect();search.disconnect()}
  },[pane,layer])
}

// The era's cast walks along the top edge of this thread's message box.
// Medium figures at a normal pace.
// The share of this thread's provider's five-hour allowance that is used, from 0 to 1.
// A Claude thread reads Claude's window and a GPT thread reads GPT's.
function useWindow(threadId:string, on:boolean){
  const rpc=useRpc<typeof valleyRpc>()
  const providerId=experimental_useThread(threadId).thread?.providerId
  const [used,set]=useState(0)
  useEffect(()=>{
    if(!on || !providerId){set(0);return}
    let disposed=false
    const read=async()=>{
      if(document.hidden)return
      try{
        const answer=await rpc.call("window",{providerId})
        if(!disposed && answer.used!==null)set(Math.min(1,Math.max(0,answer.used/100)))
      }catch{ /* keep the last reading */ }
    }
    void read()
    const timer=window.setInterval(read,60000)
    document.addEventListener("visibilitychange",read)
    return ()=>{disposed=true;window.clearInterval(timer);document.removeEventListener("visibilitychange",read)}
  },[rpc,providerId,on])
  return used
}
function usePeople(anchor:React.RefObject<HTMLSpanElement|null>, era:number, on:boolean, used:number){
  const stage=useRef<Stage|null>(null)
  const latest=useRef(era), crowd=useRef(used)
  latest.current=era
  crowd.current=used
  useEffect(()=>{
    const root=anchor.current?.closest<HTMLElement>('[data-split-pane-id]') ?? anchor.current?.parentElement
    if(!on || !root) return
    let box:HTMLElement|null=null, host:HTMLElement|null=null
    const sizes=new ResizeObserver(()=>stage.current?.resize())
    const drop=()=>{
      stage.current?.destroy();stage.current=null
      host?.remove();host=null
      if(box)sizes.unobserve(box)
      box=null
    }
    // BB keeps a hidden second message box for compact layouts. Use the one on screen.
    const bind=()=>{
      const next=Array.from(root.querySelectorAll<HTMLElement>('form[data-promptbox]')).find(el=>el.offsetParent!==null) ?? null
      if(next===box && host?.isConnected) return
      drop()
      if(!next) return
      box=next
      host=document.createElement('div')
      host.className='vl-people'
      host.setAttribute('aria-hidden','true')
      const canvas=document.createElement('canvas')
      host.appendChild(canvas)
      box.appendChild(host)
      // The people have their own switch. The background motion switch leaves them walking.
      stage.current=createStage(canvas,{scale:2,pace:1,used:crowd.current})
      host.dataset.used=String(crowd.current)
      stage.current.resize()
      stage.current.setEra(latest.current)
      sizes.observe(box)
    }
    bind()
    const timer=window.setInterval(bind,1500)
    return ()=>{window.clearInterval(timer);drop();sizes.disconnect()}
  },[anchor,on])
  useEffect(()=>{stage.current?.setEra(era)},[era])
  useEffect(()=>{
    stage.current?.setUsed(used)
    const host=anchor.current?.closest('[data-split-pane-id]')?.querySelector<HTMLElement>('.vl-people')
    if(host)host.dataset.used=String(used)
  },[used,anchor])
}

// Tiny moving details drawn independently of the paintings.
const Weather=memo(function Weather({era,cycle}:{era:number,cycle:number}){
  if(era===lastEra) return null
  const boarding=era===lastEra-1
  const city=era>=11
  return <>
    {cycle>0 && era<11 && <svg viewBox="0 0 768 512" preserveAspectRatio="none" className="vl-far">
      {Array.from({length:Math.min(50,cycle*12)},(_,i)=>{
        const x=346+((i*17)%58), h=3+((i*7)%11)
        return <g key={i}><rect x={x} y={283-h} height={h} width="3.5" fill="#505570"/><rect x={x+1} y={284-h} width="1" height="1" fill="#ffe19c"/></g>
      })}
    </svg>}
    {!city && <div className="vl-flight">{[0,1,2].map(i=><svg key={i} style={{left:i*14,top:i===1?0:6+i*2}} width="11" height="5" viewBox="0 0 11 5"><path d="M0 1Q4 0 5 4Q7 1 11 1" fill="none" stroke="#322822" strokeWidth="1.3"/></svg>)}</div>}
    {Array.from({length:boarding?22:city?42:16},(_,i)=>{
      const light=city && i>=16
      const x=boarding ? (light?14:10)+(i*4.61)%11 : light ? (i%2===0?12:77)+(i*5.32)%18 : 42+(i*7.19)%16
      const y=light?46+(i*8.12)%12:76+(i*3.145)%8
      return <i className={light?"vl-signal":"vl-ripple"} key={i} style={{left:x+"%",top:y+"%",animationDelay:-i*1.79+"s",animationDuration:3+i%6+"s"}}/>
    })}
  </>
})
// Drifting specks in the air: pollen, haze, ash and embers, rain, rising sparks, then dust.
// Positions come from the index, so a speck keeps its place when the count grows.
const spread=(i:number,k:number)=>{const v=Math.sin(i*12.9898+k*78.233)*43758.5453;return v-Math.floor(v)}
const amounts:Record<AirKind,[number,number]>={motes:[16,34],haze:[5,10],ash:[16,32],rain:[14,40],sparks:[16,40],dust:[26,26]}
const Air=memo(function Air({kind,fill}:{kind:AirKind,fill:number}){
  const [few,many]=amounts[kind]
  const count=Math.round(few+(many-few)*fill)
  const speck=(name:string,i:number,top:number,tall:number,secs:number,vary:number)=>
    <i key={name+i} className={"vl-air vl-"+name} style={{left:spread(i,1)*100+"%",top:top+spread(i,2)*tall+"%",animationDuration:secs+spread(i,3)*vary+"s",animationDelay:-spread(i,4)*(secs+vary)+"s"}}/>
  return <>
    {kind==='motes' && Array.from({length:count},(_,i)=>speck('mote',i,30,55,14,12))}
    {kind==='haze' && Array.from({length:count},(_,i)=>speck('wisp',i,38,30,26,18))}
    {kind==='haze' && Array.from({length:12},(_,i)=>speck('mote',i,30,55,14,12))}
    {kind==='ash' && Array.from({length:count},(_,i)=>speck('ash',i,5,60,13,9))}
    {kind==='ash' && Array.from({length:Math.round(count/3)},(_,i)=>speck('ember',i,55,35,7,6))}
    {kind==='rain' && Array.from({length:count},(_,i)=>speck('rain',i,-8,70,.8,.7))}
    {kind==='sparks' && Array.from({length:count},(_,i)=>speck('spark',i,50,45,5,5))}
    {kind==='dust' && Array.from({length:count},(_,i)=>speck('dust',i,0,70,16,12))}
  </>
})
const View=memo(function View({era,cycle,id,motion,src,sky=true}:{src:string,era:number,cycle:number,id:string,motion:boolean,sky?:boolean}){
  const hue=hueShift(id,cycle)
  return <div aria-hidden="true" className="vl-view" style={{filter:"hue-rotate("+hue+"deg)"}}>
    <img className="vl-paint" src={src} alt="" draggable={false}/>
    <div className={motion?"vl-ambient":"vl-still"}><Weather era={era} cycle={cycle}/>{sky && <Air {...air(era,null)}/>}</div>
  </div>
})
function Landscape({pane,era,cycle,id,strength,motion,src,percent}:{src:string,pane:HTMLElement,era:number,cycle:number,id:string,strength:number,motion:boolean,percent:number|null}){
  const layer=useRef<HTMLDivElement>(null)
  useMargins(pane,layer)
  const [prior,setPrior]=useState({era,cycle,src})
  useEffect(()=>{
    if(era===prior.era && cycle===prior.cycle)return
    const timer=setTimeout(()=>setPrior({era,cycle,src}),2200)
    return ()=>clearTimeout(timer)
  },[era,cycle,prior,src])
  const changing=era!==prior.era||cycle!==prior.cycle
  return <><div className="vl-layer" data-era={era} data-cycle={cycle} ref={layer} aria-hidden="true" style={{"--vl-strength":strength/100} as CSSProperties}>
    {changing && <View {...prior} id={id} motion={false} sky={false}/>}
    <div key={era+"-"+cycle} className={changing?"vl-reveal":"vl-current"}><View src={src} era={era} cycle={cycle} id={id} motion={motion} sky={false}/></div>
  </div>
  {/* The painting fades to almost nothing behind the text, which hid the air with it.
      The air gets its own unfaded layer across the whole thread, still behind the text. */}
  <div className="vl-sky" aria-hidden="true"><div className={motion?"vl-ambient":"vl-still"}><Air {...air(era,percent)}/></div></div>
  </>
}

function Gallery({id,reading,motion,exit}:{id:string,reading:Reading,motion:boolean,exit:()=>void}){
  const ref=useRef<HTMLDialogElement>(null)
  const [pick,select]=useState<number|null>(null)
  const [playing,play]=useState(false)
  const current=stage(reading.pct), era=pick??current
  const painting=usePainting(era)
  useLayoutEffect(()=>{
    const el=ref.current!
    el.showModal()
    return ()=>el.close()
  },[])
  useEffect(()=>{
    if(!playing || painting?.era!==era) return
    const timer=setTimeout(()=>era===lastEra?play(false):select(era+1),2400)
    return ()=>clearTimeout(timer)
  },[playing,era,painting])
  const choose=(i:number|null)=>{play(false);select(i)}
  return <dialog ref={ref} aria-label="Context Valley landscape" className="vl-dialog" onCancel={exit} onClick={e=>{if(e.target===e.currentTarget)exit()}} onKeyDown={e=>{
    if(e.key==="ArrowRight"||e.key==="ArrowLeft"){
      e.preventDefault();choose(Math.min(lastEra,Math.max(0,era+(e.key==="ArrowRight"?1:-1))))
    }
  }}>
    <div className="vl-card">
      <div className="vl-art">
        {painting && <View id={id} {...painting} motion={motion} cycle={reading.cycle}/>}
        <button type="button" className="vl-close" title="Close" aria-label="Close Context Valley" onClick={exit}>×</button>
      </div>
      <section>
        <div className="vl-top">
          <div><div className="vl-cap">VALLEY {String(reading.cycle+1).padStart(2,'0')}　 /　{range(era)}</div>
          <h2>{eras[era][1]}</h2></div>
          <button type="button" className="vl-play" onClick={()=>{if(!playing)select(0);play(!playing)}}>{playing?"Ⅱ  Pause":"▶  Play all"}</button>
        </div>
        <div className="vl-stages">{eras.map(([t,name],i)=><button type="button" key={t} title={name+" · "+range(i)} aria-label={name} aria-pressed={i===era} onClick={()=>choose(i)}><img src={thumbnails[i]} alt=""/></button>)}</div>
        <div className="vl-foot"><span>{reading.pct===null?"Waiting for context usage":(reading.estimated?"Estimated ":"")+(reading.pct>100?"Over 100%":reading.pct+"%")+" context used"} · {eras[current][1]}{current===lastEra && " · Consider compacting"}</span>
          {pick!==null && <button type="button" onClick={()=>choose(null)}>Back to live</button>}
        </div>
      </section>
    </div>
  </dialog>
}
// The music visualizer requests art only while its party is visible. No
// provider data or thread identity leaves this component. Reuse the exact
// cast (including alternate outfits) shown above the message box.
function useParty(anchor:React.RefObject<HTMLSpanElement|null>, era:number, count:number) {
  const priority=useRef(0)
  useEffect(()=>{
    const el=anchor.current
    const pane=el?.closest<HTMLElement>('[data-split-pane-id]') ?? el?.parentElement
    if(!el || !pane) return
    const changed=()=>window.dispatchEvent(new Event("valley:party-change"))
    const focus=()=>{
      priority.current=performance.now()
      changed()
    }
    const read=(event:Event)=>{
      const view=pane.querySelector('[data-thread-window]') ?? pane
      if(!view.getClientRects().length || view.closest('[hidden],[aria-hidden="true"]'))return
      const request=(event as CustomEvent).detail
      if(!request || !(priority.current>request.priority))return
      request.priority=priority.current
      request.read=()=>({
        era, src:"/api/v1/plugins/context-valley/http/"+files[era],
        cast:roster(era,count).map(({c,def})=>({name:c.n,fly:!!c.fly,frames:def.walk.slice()}))
      })
    }
    if(pane.contains(document.activeElement))priority.current=performance.now()
    pane.addEventListener("pointerdown",focus,true)
    pane.addEventListener("focusin",focus,true)
    window.addEventListener("valley:party-read-v1",read)
    changed()
    return ()=>{
      window.removeEventListener("valley:party-read-v1",read)
      pane.removeEventListener("pointerdown",focus,true)
      pane.removeEventListener("focusin",focus,true)
      changed()
    }
  },[anchor,era,count])
}

function Row({id}:{id:string}){
  const anchor=useRef<HTMLSpanElement>(null)
  const pane=usePane(anchor)
  const {values}=useSettings()
  const [open,toggle]=useState(false)
  const reading=useReading(id)
  const strength=Number(values?.strength??78), motion=values?.motion!==false
  const painting=usePainting(stage(reading.pct),reading.loaded && !!pane && strength>0)
  const people=values?.people!==false
  const used=useWindow(id,people && values?.crowd!==false)
  const era=stage(reading.pct)
  usePeople(anchor,era,reading.loaded && people,used)
  useParty(anchor,era,crowdSize(era,used))
  useEffect(()=>{
    const onOpen=(e:Event)=>{if((e as CustomEvent).detail===id)toggle(true)}
    window.addEventListener(show,onOpen)
    return ()=>window.removeEventListener(show,onOpen)
  },[id])
  return <>
    <span hidden ref={anchor}/><style>{css}</style>
    {pane && strength>0 && painting && createPortal(<Landscape pane={pane} {...painting} cycle={reading.cycle} id={id} strength={strength} motion={motion} percent={reading.pct}/>,pane)}
    {open && <Gallery id={id} reading={reading} motion={motion} exit={()=>toggle(false)}/>}
  </>
}
export default definePluginApp(app=>{
  app.slots.experimental_threadHeaderRow({id:'landscape',component:({threadId})=><Row key={threadId} id={threadId}/>})
  app.slots.experimental_threadAction({
    id:"preview",title:"Context Valley",icon:"context-valley/peaks",group:"context-valley",placement:"header",
    useData:()=>null,
    item:({thread})=>({label:"Context Valley",icon:"context-valley/peaks",run:()=>{window.dispatchEvent(new CustomEvent(show,{detail:thread.id}))}})
  })
})
