import {landscapeFrame} from "./framing"
import { useState, useEffect, useRef, useLayoutEffect, memo, type CSSProperties } from "react"
import { createPortal } from "react-dom"
import { definePluginApp, useSettings, useSdk, experimental_useThread, useRealtimeConnectionState } from "@get-bb/plugin-sdk/app"
import { angle, stage, eras, progress, lastEra, range } from "./eras"
import {thumbnails} from "./paintings"
import {usePainting} from "./artwork"
import { css } from "./style"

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
const View=memo(function View({era,cycle,id,motion,src}:{src:string,era:number,cycle:number,id:string,motion:boolean}){
  const {mirror,hue}=angle(id,cycle)
  return <div aria-hidden="true" className="vl-view" style={{transform:mirror?"scaleX(-1)":undefined,filter:"hue-rotate("+hue+"deg)"}}>
    <img className="vl-paint" src={src} alt="" draggable={false}/>
    <div className={motion?"vl-ambient":"vl-still"}><Weather era={era} cycle={cycle}/></div>
  </div>
})
function Landscape({pane,era,cycle,id,strength,motion,src}:{src:string,pane:HTMLElement,era:number,cycle:number,id:string,strength:number,motion:boolean}){
  const layer=useRef<HTMLDivElement>(null)
  useMargins(pane,layer)
  const [prior,setPrior]=useState({era,cycle,src})
  useEffect(()=>{
    if(era===prior.era && cycle===prior.cycle)return
    const timer=setTimeout(()=>setPrior({era,cycle,src}),2200)
    return ()=>clearTimeout(timer)
  },[era,cycle,prior,src])
  const changing=era!==prior.era||cycle!==prior.cycle
  return <div className="vl-layer" data-era={era} data-cycle={cycle} ref={layer} aria-hidden="true" style={{"--vl-strength":strength/100} as CSSProperties}>
    {changing && <View {...prior} id={id} motion={false}/>}
    <div key={era+"-"+cycle} className={changing?"vl-reveal":"vl-current"}><View src={src} era={era} cycle={cycle} id={id} motion={motion}/></div>
  </div>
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
function Row({id}:{id:string}){
  const anchor=useRef<HTMLSpanElement>(null)
  const pane=usePane(anchor)
  const {values}=useSettings()
  const [open,toggle]=useState(false)
  const reading=useReading(id)
  const strength=Number(values?.strength??78), motion=values?.motion!==false
  const painting=usePainting(stage(reading.pct),reading.loaded && !!pane && strength>0)
  useEffect(()=>{
    const onOpen=(e:Event)=>{if((e as CustomEvent).detail===id)toggle(true)}
    window.addEventListener(show,onOpen)
    return ()=>window.removeEventListener(show,onOpen)
  },[id])
  return <>
    <span hidden ref={anchor}/><style>{css}</style>
    {pane && strength>0 && painting && createPortal(<Landscape pane={pane} {...painting} cycle={reading.cycle} id={id} strength={strength} motion={motion}/>,pane)}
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
