import { readFile } from "node:fs/promises"
import { files } from "./paintings"
import { defineRpcContract, type BbPluginApi } from "@get-bb/plugin-sdk"
import {z} from "zod"

// How much of a provider's five-hour allowance is used, as a percentage. Null when BB cannot tell.
export const rpc = defineRpcContract({
  window: { input: z.object({ providerId: z.string().min(1) }), output: z.object({ used: z.number().nullable() }) },
})
// Only the fields Valley reads. Providers may add more.
const listed = z.looseObject({ resources: z.array(z.looseObject({ id: z.string(), providerId: z.string(), scope: z.looseObject({ kind: z.string() }) })) })
const measured = z.looseObject({ usage: z.looseObject({ status: z.string(), windows: z.array(z.looseObject({ kind: z.string().optional(), usedPercent: z.number() })).optional() }) })
const LIST = "provider-usage.v1.listResources", GET = "provider-usage.v1.getResource"

export default function valley(bb: BbPluginApi) {
  // Every open thread asks once a minute, so answers are kept for a minute per provider.
  // A fresh measurement is requested at most every five minutes. In between, BB's own cached reading is used.
  const kept = new Map<string, { at: number, fresh: number, used: number | null }>()
  async function windowUsed(providerId: string): Promise<number | null> {
    const now = Date.now(), old = kept.get(providerId)
    if (old && now - old.at < 60_000) return old.used
    const refresh = !old || now - old.fresh > 300_000
    let used: number | null = null
    try {
      const sources = await bb.sdk.plugins.experimental_discoverRpc({ method: LIST })
      const ids = Array.from(new Set(sources.map(s => s.pluginId).filter(id => id !== bb.pluginId)))
      for (const pluginId of ids) {
        const { resources } = await bb.sdk.plugins.callRpc({ pluginId, method: LIST, input: {}, outputSchema: listed }).catch(() => ({ resources: [] }))
        const mine = resources.filter(r => r.providerId === providerId)
        const resource = mine.find(r => r.scope.kind === "host") ?? mine[0]
        if (!resource) continue
        const { usage } = await bb.sdk.plugins.callRpc({ pluginId, method: GET, input: { resourceId: resource.id, refresh }, outputSchema: measured })
        const windows = usage.status === "ok" ? usage.windows ?? [] : []
        // Use the five-hour window. A provider without one (GPT reports only a weekly window)
        // falls back to its shortest window, daily before weekly.
        const short = ["five-hour", "daily", "weekly", "custom"].map(kind => windows.filter(w => (w.kind ?? "custom") === kind)).find(group => group.length) ?? []
        // Some providers report a window per model. The fullest one is the one about to stop you.
        if (short.length) used = Math.max(...short.map(w => w.usedPercent))
        break
      }
    } catch (error) {
      bb.log.warn("Could not read the five-hour window for " + providerId + ": " + (error instanceof Error ? error.message : String(error)))
      used = old?.used ?? null
    }
    kept.set(providerId, { at: now, fresh: refresh ? now : old?.fresh ?? 0, used })
    return used
  }
  bb.rpc.register(rpc, { window: async ({ providerId }) => ({ used: await windowUsed(providerId) }) })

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
    motion: { type: "boolean", label: "Background motion (drifting air, birds and lights on the painting)", default: true },
    people: { type: "boolean", label: "Little people walking on the message box", default: true },
    crowd: { type: "boolean", label: "More people as your five-hour limit gets close", default: true },
  })
}
