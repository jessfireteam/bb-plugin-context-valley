export const eras = [
  [0, 'First light'], [12, 'The homestead'], [24, 'Harbor village'],
  [38, 'City of sails'], [52, 'The steam age'], [65, 'Ocean liners'],
  [78, 'Evening ferries'], [90, 'A million windows']
] as const
export function progress(used:number, capacity:number) {
  if (!Number.isFinite(used) || !Number.isFinite(capacity) || capacity<=0 || used<0) return null
  return Math.min(100, Math.floor(used*100/capacity))
}
export function stage(percent:number|null) {
  let index=0
  for(const [i,[threshold]] of eras.entries()) if((percent??0)>=threshold) index=i
  return index
}
// Repeatable across clients. Change the aspect of the bay after each compaction.
export function angle(id:string, cycle:number){
  let n=0
  for(const c of id) n=(n*31+c.charCodeAt(0))|0
  return {mirror:Boolean((n+cycle)&1), hue:(Math.abs(n+cycle*17)%15)-7}
}
