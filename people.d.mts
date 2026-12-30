// Types for people.mjs, the pixel cast that walks along the top of the message box.
export const ERAS: {name:string, line?:boolean, cast:unknown[]}[]
export const STAGE_ROWS: number
export const CROWD_FROM: number
export const CROWD_TIMES: number
export function sprites(era:number): unknown[]
/** Figures shown in an era for a share (0 to 1) of the five-hour window. */
export function crowdSize(era:number, used:number): number
export type Stage = {setEra(era:number):void, setUsed(used:number):void, resize():void, set(o:{scale?:number,pace?:number,still?:boolean}):void, readonly era:number|null, readonly visible:number, readonly count:number, destroy():void}
export function createStage(canvas:HTMLCanvasElement, opts?:{scale?:number,pace?:number,still?:boolean,used?:number}): Stage
export function roster(era:number,count:number): {c:{n:string,fly?:number},def:{w:number,h:number,walk:HTMLCanvasElement[]}}[]
