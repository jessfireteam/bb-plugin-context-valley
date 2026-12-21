import { readFile } from "node:fs/promises"
import { files } from "./paintings"
import type { BbPluginApi } from "@get-bb/plugin-sdk"
import {z} from "zod"

export default function valley(bb: BbPluginApi) {
  // Exact registered names only, with BB's normal authentication.
  for(const name of files){
    const url = new URL("./webp/"+name, import.meta.url)
    bb.http.route("GET", "/"+name, async ()=>{
      const bytes=await readFile(url)
      return new Response(new Uint8Array(bytes), {headers:{
        "Content-Type":"image/webp",
        "Cache-Control":"private, max-age=31536000, immutable",
        "X-Content-Type-Options":"nosniff"
      }})
    })
  }
  bb.settings.define({
    strength: { type: "number", label: "Landscape at the edges (%)", default: 78, experimental_schema:z.number().int().min(0).max(100) },
    motion: { type: "boolean", label: "Birds, reflections and window lights", default: true },
  })
}
