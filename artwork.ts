import {files,thumbnails} from "./paintings"
import {useEffect,useState} from "react"

const pending = new Map<number,Promise<string>>()
const ready = new Map<number,string>()

// Decode first so a slow download can't interrupt a crossfade. Cache URLs by
// era (eight at most). Do not retain decoded Image objects or thread ids.
function fetchPainting(era:number) {
  let request=pending.get(era)
  if (!request) {
    const src="/api/v1/plugins/context-valley/http/"+files[era]
    request=Promise.resolve().then(async ()=>{
      const image=document.createElement("img")
      image.src=src
      await image.decode?.()
      ready.set(era,src)
      return src
    }).finally(()=>pending.delete(era))
    pending.set(era,request)
  }
  return request
}

export function usePainting(era:number,enabled=true) {
  const [last,setLast]=useState<{era:number,src:string}|null>(null)
  useEffect(()=>{
    if(!enabled)return
    let active=true,attempt=0
    let retry:number|undefined
    const load=()=>{
      window.clearTimeout(retry)
      const cached=ready.get(era)
      if(cached){setLast({era,src:cached});return}
      fetchPainting(era).then(src=>{
        if(active)setLast({era,src})
      },()=>{
        if(!active)return
        setLast(previous=>previous??{era,src:thumbnails[era]})
        if(attempt<3)retry=window.setTimeout(load,[1500,5000,15000][attempt++])
      })
    }
    load()
    window.addEventListener("online",load)
    return ()=>{active=false;window.clearTimeout(retry);window.removeEventListener("online",load)}
  },[era,enabled])
  return last
}
