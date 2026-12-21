export const eras = [
  [0, 'First light'],
  [5, 'The footpath'],
  [10, 'The homestead'],
  [15, 'The chapel'],
  [20, 'First sail'],
  [25, 'The quay'],
  [30, 'Harbor village'],
  [35, 'The market'],
  [40, 'The shipyard'],
  [45, 'Steam'],
  [50, 'The railway'],
  [55, 'Electric dusk'],
  [60, 'The ferry'],
  [65, 'High rises'],
  [70, 'A million windows'],
  [76, 'Skyways'],
  [82, 'The future city'],
  [88, 'The ark yard'],
  [94, 'Last boarding'],
  [100, 'After departure'] // Exclusive. Last boarding includes exactly 100%.
] as const

export const lastEra = eras.length - 1

export function progress(used:number, capacity:number) {
  if (!Number.isFinite(used) || !Number.isFinite(capacity) || capacity<=0 || used<0) return null
  // Check before rounding. Providers can report slightly more than the window.
  return used > capacity ? used * 100 / capacity : Math.floor(used * 100 / capacity)
}

export function stage(percent:number|null) {
  if (percent === null) return 0
  if (percent > 100) return lastEra
  for (let i=lastEra-1; i>0; i--) if (percent>=eras[i][0]) return i
  return 0
}

export function range(era:number) {
  if (era === lastEra) return 'Over 100%'
  const end = era === lastEra-1 ? 100 : eras[era+1][0]-1
  return eras[era][0]+'–'+end+'%'
}

// Repeatable across clients. Change the aspect of the bay after each compaction.
export function angle(id:string, cycle:number){
  let n=0
  for(const c of id) n=(n*31+c.charCodeAt(0))|0
  return {mirror:Boolean((n+cycle)&1), hue:(Math.abs(n+cycle*17)%15)-7}
}
