// Pixel people for Context Valley: the cast that walks along the top edge of the
// message box, one cast per era. Plain browser JavaScript with no dependencies,
// so the mockup page and the Valley plugin load the same file.

// ---------- tiny pixel-grid helpers ----------
function grid(w, h) { return { w, h, d: new Array(w * h).fill(null) } }
function px(g, x, y, c) { if (c && x >= 0 && y >= 0 && x < g.w && y < g.h) g.d[y * g.w + x] = c }
function rect(g, x0, y0, x1, y1, c) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) px(g, x, y, c) }
function fromRows(rows, pal) {
  const w = Math.max(...rows.map(r => r.length)), g = grid(w, rows.length)
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (pal[ch]) px(g, x, y, pal[ch]) }))
  return g
}
// Place several grids side by side, all standing on the same ground line.
function compose(parts) {
  const h = Math.max(...parts.map(p => p.g.h)), w = Math.max(...parts.map(p => p.x + p.g.w)), out = grid(w, h)
  for (const p of parts) {
    const oy = h - p.g.h
    for (let y = 0; y < p.g.h; y++) for (let x = 0; x < p.g.w; x++) { const c = p.g.d[y * p.g.w + x]; if (c) px(out, p.x + x, oy + y, c) }
  }
  return out
}
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16), c = v => Math.max(0, Math.min(255, Math.round(v * f)))
  return '#' + [c(n >> 16), c(n >> 8 & 255), c(n & 255)].map(v => v.toString(16).padStart(2, '0')).join('')
}
function bake(g) {
  const c = document.createElement('canvas'); c.width = g.w; c.height = g.h
  const x = c.getContext('2d')
  g.d.forEach((col, i) => { if (col) { x.fillStyle = col; x.fillRect(i % g.w, (i / g.w) | 0, 1, 1) } })
  return c
}

// ---------- people: one builder so every figure shares the same proportions ----------
const DARK = '#2a2320', WOOD = '#9a7a52', METAL = '#b9bec4'
const SKIN = ['#e6b890', '#c98f66', '#8d5a3b', '#f0cfae']
const HAIR = ['#5a4030', '#2f2a2a', '#a8743c', '#c9c2b8', '#7a4a2a', '#3d2f2a']
// Clothes for the repeats in a crowd: the same muted cloth colours the main casts wear.
const CLOTH = ['#b06a55', '#6f86a3', '#8fa58a', '#c9a14f', '#8f7fa8', '#c98f5a', '#7d8a6a', '#b56b6b', '#93a7bd', '#a9a184']
const pick = (hex, step) => CLOTH[([...hex].reduce((n, ch) => n + ch.charCodeAt(0), 0) + step) % CLOTH.length]
// Which copy of a figure is being drawn. 0 is the original. A crowd repeats the cast as 1, 2, 3.
let VARIANT = 0
function dressed(o) {
  if (!VARIANT) return o
  const turn = c => c && pick(c, VARIANT * 3)
  const hatFollows = o.hatc && (o.hatc === o.top || o.hatc === o.robe)
  const out = { ...o, skin: SKIN[(SKIN.indexOf(o.skin) + VARIANT) % SKIN.length], hair: HAIR[(HAIR.indexOf(o.hair) + 1 + VARIANT * 2) % HAIR.length], top: turn(o.top), robe: turn(o.robe) }
  if (hatFollows) out.hatc = o.hatc === o.top ? out.top : out.robe
  if (o.beard) out.beard = out.hair
  if (o.carry === 'roller' || o.carry === 'umbrella' || o.carry === 'backpack') out.item = turn(o.item)
  return out
}
function human(o) {
  o = dressed(o)
  const W = 16, H = 16, ox = 6
  const legH = o.small ? 3 : 4, torsoH = o.small ? 4 : 5
  const ly = H - legH, ty = ly - torsoH, hy = ty - 3
  const top = o.top, arm = shade(top, .82), bottom = o.bottom || top, far = shade(bottom, .72), shoe = o.shoe || '#4a3b2e'
  const skin = o.skin, item = o.item || WOOD
  const frames = []
  for (let f = 0; f < 4; f++) {
    const g = grid(W, H), contact = f % 2 === 0, nearFwd = f === 0
    // carried behind the body, drawn first
    if (o.carry === 'roller') { rect(g, ox - 5, ly - 2, ox - 3, 14, item); px(g, ox - 4, ly - 1, shade(item, 1.25)); px(g, ox - 5, 15, '#8b8f94'); px(g, ox - 3, 15, '#8b8f94'); px(g, ox - 2, ty + 2, '#c9ccd0') }
    if (o.carry === 'backpack') { rect(g, ox - 2, ty, ox - 1, ty + 3, item); px(g, ox - 2, ty + 1, shade(item, 1.25)) }
    if (o.carry === 'sack') { rect(g, ox - 3, ty - 1, ox - 1, ty + 2, item); px(g, ox - 2, ty - 2, item); px(g, ox - 3, ty, shade(item, .8)); px(g, ox - 1, ty - 1, shade(item, 1.15)) }
    // legs
    if (o.robe) {
      rect(g, ox, ly, ox + 3, 14, o.robe); px(g, ox, ly + 1, shade(o.robe, .8))
      if (contact) { px(g, ox - 1, 14, o.robe); px(g, ox + 4, 14, o.robe); px(g, ox, 15, shoe); px(g, ox + 3, 15, shoe) } else { px(g, ox + 1, 15, shoe); px(g, ox + 2, 15, shoe) }
    } else if (!contact || o.board) {
      rect(g, ox, ly, ox + 1, 14, far); rect(g, ox + 2, ly, ox + 3, 14, bottom); rect(g, ox, 15, ox + 3, 15, shoe)
    } else {
      const back = nearFwd ? far : bottom, front = nearFwd ? bottom : far
      rect(g, ox, ly, ox + 1, ly, back); rect(g, ox + 2, ly, ox + 3, ly, front)
      for (let y = ly + 1; y <= 14; y++) {
        const s = y > ly + 1 || legH < 4 ? 1 : 0
        rect(g, ox - s, y, ox + 1 - s, y, back); rect(g, ox + 2 + s, y, ox + 3 + s, y, front)
      }
      rect(g, ox - 1, 15, ox, 15, shoe); rect(g, ox + 3, 15, ox + 5, 15, shoe)
    }
    if (o.board) { rect(g, ox - 2, 15, ox + 5, 15, o.board); px(g, ox - 2, 15, shade(o.board, 1.3)); px(g, ox + 5, 15, shade(o.board, 1.3)) }
    // torso
    rect(g, ox, ty, ox + 3, ty + torsoH - 1, top)
    if (o.apron) rect(g, ox + 2, ty + 2, ox + 3, ty + torsoH - 1, o.apron)
    if (o.stripe) { rect(g, ox, ty + 1, ox + 3, ty + 1, o.stripe); rect(g, ox, ty + 3, ox + 3, ty + 3, o.stripe) }
    // arms
    const c = o.carry
    if (c === 'roller') { px(g, ox, ty + 1, arm); px(g, ox - 1, ty + 2, skin) }
    else if (c === 'sack') { px(g, ox, ty, arm); px(g, ox - 1, ty, skin) }
    else if (c === 'staff' || c === 'umbrella') { px(g, ox + 3, ty + 1, arm); px(g, ox + 4, ty + 2, skin) }
    else if (c === 'basket' || c === 'tool') { px(g, ox + 2, ty + 1, arm); px(g, ox + 3, ty + 2, arm); px(g, ox + 4, ty + 2, skin) }
    else if (c === 'barrel' || c === 'handcart') { px(g, ox + 2, ty + 1, arm); px(g, ox + 3, ty + 2, arm); px(g, ox + 4, ty + 3, skin) }
    else if (c === 'plank') { px(g, ox + 3, ty + 1, skin) }
    else if (c === 'phone') { px(g, ox + 3, ty + 1, arm); px(g, ox + 4, ty, skin); px(g, ox + 4, ty - 1, '#bfe9ff') }
    else if (c === 'case') { px(g, ox + 1, ty + 1, arm); px(g, ox + 1, ty + 2, arm); px(g, ox + 1, ty + 3, skin) }
    else if (contact && !o.board) {
      if (nearFwd) { px(g, ox + 1, ty + 1, arm); px(g, ox, ty + 2, arm); px(g, ox - 1, ty + 3, skin); px(g, ox + 4, ty + 2, shade(top, .7)); px(g, ox + 5, ty + 3, skin) }
      else { px(g, ox + 2, ty + 1, arm); px(g, ox + 3, ty + 2, arm); px(g, ox + 4, ty + 3, skin); px(g, ox - 1, ty + 2, shade(top, .7)) }
    } else { px(g, ox + 1, ty + 1, arm); px(g, ox + 1, ty + 2, arm); px(g, ox + 1, ty + 3, skin) }
    // head
    rect(g, ox, hy, ox + 3, hy + 2, skin); rect(g, ox, hy, ox + 3, hy, o.hair); px(g, ox, hy + 1, o.hair); px(g, ox + 2, hy + 1, DARK)
    if (o.long) { px(g, ox, hy + 2, o.hair); px(g, ox - 1, hy + 2, o.hair); px(g, ox, ty, o.hair) }
    if (o.beard) { px(g, ox + 2, hy + 2, o.beard); px(g, ox + 3, hy + 2, o.beard) }
    if (o.visor) rect(g, ox + 1, hy + 1, ox + 3, hy + 1, o.visor)
    const hat = o.hat, hc = o.hatc
    if (hat === 'straw') { rect(g, ox - 1, hy, ox + 4, hy, hc); rect(g, ox, hy - 1, ox + 3, hy - 1, hc); px(g, ox + 1, hy - 1, shade(hc, .85)) }
    if (hat === 'cap') { rect(g, ox, hy - 1, ox + 3, hy - 1, hc); rect(g, ox, hy, ox + 4, hy, hc) }
    if (hat === 'wide') { rect(g, ox - 2, hy, ox + 5, hy, hc); rect(g, ox, hy - 2, ox + 3, hy - 1, hc); px(g, ox, hy - 3, '#e8d9a0'); px(g, ox - 1, hy - 2, '#e8d9a0') }
    if (hat === 'wrap') { rect(g, ox, hy - 1, ox + 3, hy, hc); px(g, ox, hy + 1, hc); px(g, ox - 1, hy + 1, hc) }
    if (hat === 'beanie') { rect(g, ox + 1, hy - 1, ox + 2, hy - 1, hc); rect(g, ox, hy, ox + 3, hy, hc) }
    if (hat === 'hood') { rect(g, ox, hy - 1, ox + 3, hy, hc); rect(g, ox - 1, hy, ox, hy + 2, hc); px(g, ox - 1, ty, hc) }
    if (hat === 'top') { rect(g, ox - 1, hy, ox + 4, hy, hc); rect(g, ox, hy - 3, ox + 3, hy - 1, hc); rect(g, ox, hy - 1, ox + 3, hy - 1, o.band || '#b56b6b') }
    // carried in front
    if (c === 'staff') {
      const kind = o.staff || 'hoe', sx = ox + 5
      const topY = kind === 'cane' ? ty + 2 : kind === 'pole' || kind === 'rod' ? 0 : hy
      rect(g, sx, topY, sx, 15, WOOD)
      if (kind === 'hoe') { rect(g, sx, hy - 1, sx + 2, hy - 1, METAL); px(g, sx + 2, hy, METAL) }
      if (kind === 'crook') { px(g, sx, hy - 1, WOOD); px(g, sx + 1, hy - 2, WOOD); px(g, sx + 2, hy - 1, WOOD); px(g, sx + 2, hy, WOOD) }
      if (kind === 'shovel') { rect(g, sx - 1, hy - 2, sx + 1, hy - 1, METAL); px(g, sx, hy - 3, METAL) }
      if (kind === 'pole') { px(g, sx, 0, f % 2 ? '#ffd27a' : '#ffb24a'); px(g, sx + 1, 1, '#ffd27a') }
      if (kind === 'rod') { for (let i = 0; i < 4; i++) px(g, sx + 1 + i, i, WOOD); rect(g, sx + 4, 4, sx + 4, 8, '#d8d2c4') }
      if (kind === 'cane') px(g, sx - 1, ty + 2, WOOD)
      if (kind === 'broom') { rect(g, sx - 1, 13, sx + 2, 14, '#e3c878'); rect(g, sx - 1 + (f % 2), 15, sx + 2 + (f % 2), 15, '#c9a85a') }
    }
    if (c === 'basket') { rect(g, ox + 4, ty + 3, ox + 6, ty + 4, item); px(g, ox + 5, ty + 2, item); px(g, ox + 4, ty + 3, o.fill || '#d95b43'); px(g, ox + 6, ty + 3, o.fill2 || '#e6c35a') }
    if (c === 'case') { rect(g, ox, ty + 4, ox + 3, ty + 6, item); px(g, ox + 1, ty + 4, shade(item, 1.3)) }
    if (c === 'tool') { px(g, ox + 5, ty + 1, WOOD); px(g, ox + 6, ty, WOOD); rect(g, ox + 6, ty - 1, ox + 8, ty - 1, METAL) }
    if (c === 'plank') { rect(g, ox - 5, ty, ox + 9, ty, '#c9a36a'); rect(g, ox - 5, ty - 1, ox + 9, ty - 1, '#b58a52') }
    if (c === 'barrel') {
      rect(g, ox + 6, 11, ox + 8, 15, item); rect(g, ox + 5, 12, ox + 9, 14, item)
      const band = shade(item, .65); if (f % 2) rect(g, ox + 7, 11, ox + 7, 15, band); else rect(g, ox + 5, 13, ox + 9, 13, band)
    }
    if (c === 'handcart') { rect(g, ox + 5, 9, ox + 9, 13, item); rect(g, ox + 5, 11, ox + 9, 11, shade(item, .7)); px(g, ox + 7, 10, '#e0c27a'); rect(g, ox + 6, 14, ox + 7, 15, '#8b8f94'); px(g, ox + 5, 14, WOOD) }
    if (c === 'umbrella') { rect(g, ox + 4, hy - 2, ox + 4, ty + 1, '#8b8f94'); rect(g, ox + 1, hy - 4, ox + 6, hy - 4, item); rect(g, ox - 1, hy - 3, ox + 8, hy - 3, item); px(g, ox + 4, hy - 4, shade(item, 1.25)) }
    frames.push(g)
  }
  const stand = bake(frames[1])
  return { walk: o.board ? [stand] : frames.map(bake), idle: [stand], w: W, h: H, stride: 2.2 }
}

// ---------- animals, vehicles and machines, drawn by hand ----------
function animal(rowsA, rowsB, pal, extra) {
  const a = fromRows(rowsA, pal), b = fromRows(rowsB, pal)
  return Object.assign({ walk: [bake(a), bake(b)], idle: [bake(a)], w: a.w, h: a.h, stride: 2.4 }, extra || {})
}
const cowBody = [
  "..............h.h.",
  ".............WWWW.",
  "..WWBBWWWWWWWWeWWp",
  ".WWWBBBWWWBBWWWWWp",
  "tWWWWBBWWBBBWWWW..",
  "tWWWWWWWWWBBWWW...",
  "t.WWWWWWWWWWWWW..."]
const cow = () => animal(
  [...cowBody, "..WWg.uu..gWW.....", "..WWg.....gWW.....", "..kkk.....kkk....."],
  [...cowBody, "..WWg.uu..gWW.....", ".WW..g...g..WW....", ".kk..k...k..kk...."],
  { W: '#e9e2d0', B: '#7a543c', h: '#cdbf9a', e: DARK, p: '#d9a39a', t: '#7a543c', g: '#b9b09c', u: '#d9a39a', k: '#4a3d33' })

function bird(pal) {
  const a = fromRows([".....r.", "....WWy", "G..WeW.", "GGGWWW.", ".GWWW..", "..o.o..", "..oo.oo"], pal)
  const b = fromRows([".....r.", "....WWy", "G..WeW.", "GGGWWW.", ".GWWW..", "...o...", "..ooo.."], pal)
  const peck = fromRows([".......", ".......", "G..WW..", "GGGWWWr", ".GWWWeW", "..o.oWy", "..oo.oo"], pal)
  return { walk: [bake(a), bake(b)], idle: [bake(a), bake(a), bake(peck), bake(a), bake(peck)], w: 7, h: 7, stride: 1.4, idleFps: 3 }
}
const hen = () => bird({ W: '#efe8d8', G: '#efe8d8', r: '#d0553f', y: '#e3ac3d', o: '#d9973a', e: DARK })
const gull = () => bird({ W: '#f1efe8', G: '#9aa3ab', y: '#e3ac3d', o: '#d9973a', e: DARK })

const deerBody = [
  "...........A..A.",
  "...........AA.A.",
  "............AAA.",
  "............NNN.",
  "............NeNk",
  "...........NNN..",
  ".tNNNNNNNNNNN...",
  ".NNNNNNNNNNNN...",
  ".NNNNNNNNNNN....",
  ".NLLLLLLLNNN...."]
const deer = () => animal(
  [...deerBody, "..N.n....N.n....", "..N.n....N.n....", "..N.n....N.n....", "..k.k....k.k...."],
  [...deerBody, "..N.n....N.n....", ".N...n..N...n...", ".N...n..N...n...", ".k...k..k...k..."],
  { A: '#d8c9a8', N: '#b98a5a', n: '#8f6a45', L: '#e6d6b8', e: DARK, k: '#4a3d33', t: '#efe8d8' })

function hare() {
  const pal = { H: '#b9a58a', E: '#b9a58a', e: DARK, t: '#efe8d8' }
  const a = fromRows(["....E...", "....EH..", "...HHeH.", ".HHHHHH.", "tHHHHH..", "..H..H.."], pal)
  const b = fromRows(["........", ".....E..", "....EHeH", ".HHHHHH.", "tHHHH...", "H.....H."], pal)
  const sit = fromRows(["....E...", "....EH..", "...HHeH.", "..HHHH..", "tHHHHH..", "..HH.H.."], pal)
  const twitch = fromRows(["...E....", "....EH..", "...HHeH.", "..HHHH..", "tHHHHH..", "..HH.H.."], pal)
  return { walk: [bake(a), bake(b)], idle: [bake(sit), bake(sit), bake(twitch), bake(sit)], w: 8, h: 6, stride: 2, idleFps: 2 }
}
const dog = (coat = '#b98a5a') => animal(
  ["........D..", ".......DDDk", "t......DeD.", "tDDDDDDDD..", ".DDDDDDDD..", ".D.d..D.d..", ".D.d..D.d.."],
  ["........D..", ".......DDDk", "t......DeD.", "tDDDDDDDD..", ".DDDDDDDD..", ".D.d..D.d..", "D...d.D...d"],
  { D: coat, d: shade(coat, .72), t: coat, e: DARK, k: DARK }, { stride: 1.8 })
const sheep = () => animal(
  ["..WWWWWW...", ".WWWWWWWfff", "WWWWWWWWfef", "WWWWWWWWWf.", ".WWWWWWW...", "..k.k..k.k.", "..k.k..k.k."],
  ["..WWWWWW...", ".WWWWWWWfff", "WWWWWWWWfef", "WWWWWWWWWf.", ".WWWWWWW...", "..k.k..k.k.", ".k...kk...k"],
  { W: '#ece6d8', f: '#6a5f56', e: '#efe8d8', k: '#5a5048' })
const cat = (coat = '#d98f4a') => animal(
  ["t.....C.C", "t.....CCC", ".tCCCCCeC", "..CCCCCC.", "..C.c.C.c"],
  ["......C.C", "tt....CCC", "..CCCCCeC", "..CCCCCC.", ".C..c..Cc"],
  { C: coat, c: shade(coat, .72), t: coat, e: DARK }, { stride: 1.6 })

function donkeyCart() {
  const dp = { G: '#a39b90', D: '#625b53', M: '#ddd5c6', e: DARK, g: '#817a71', d: '#4a443e' }
  const body = ["...........D.D..", "...........GGG..", "..........DGGeG.", ".GGGGGGGGGDGGGMM", "DGGGGGGGGGGG.MM.", "DGGGGGGGGGGG....", "D.GGGGGGGGGG...."]
  const dA = fromRows([...body, "..GGg....gGG....", "..GGg....gGG....", "..ddd....ddd...."], dp)
  const dB = fromRows([...body, "..GGg....gGG....", ".GG..g..g..GG...", ".dd..d..d..dd..."], dp)
  const cp = { c: '#c96f4a', C: '#e0c27a', r: '#5f8f8a', b: '#d9d2c0', T: '#a9743f', t: '#8a5c30', S: '#8a5c30', k: '#7a6a58', o: '#d8c9a8' }
  const top = ["...ccCCrr......", "..cCCccrrb.....", ".TTTTTTTTTTT...", ".TttttttttTT...", ".TTTTTTTTTTTSSS", "....kkkk......."]
  const cA = fromRows([...top, "...kko.kk......", "...k.oo.k......", "...kk.okk......", "....kkkk......."], cp)
  const cB = fromRows([...top, "...kk.okk......", "...k.oo.k......", "...kko.kk......", "....kkkk......."], cp)
  const a = compose([{ g: cA, x: 0 }, { g: dA, x: 14 }]), b = compose([{ g: cB, x: 0 }, { g: dB, x: 14 }])
  return { walk: [bake(a), bake(b)], idle: [bake(a)], w: a.w, h: a.h, stride: 2.4 }
}

const WHEEL_A = [".k...k.....k...k.", ".k.o.k.....k.o.k.", ".k...k.....k...k.", "..kkk.......kkk.."]
const WHEEL_B = [".k.o.k.....k.o.k.", ".k...k.....k...k.", ".k.o.k.....k.o.k.", "..kkk.......kkk.."]
function scooter() {
  const pal = { h: '#ece7dc', s: '#e0b08a', e: DARK, B: '#3fb58a', j: '#e8703c', a: '#c95f33', H: METAL, p: '#6f7d96', R: '#d9d3c6', k: '#8a9098', o: '#d9d3c6' }
  const top = ["......hhh........", ".....hhhh........", ".....hsse........", "..BBB.jjj........", "..BBBjjjjaa.H....", "..BBBjjjj.aaH....", "..BBB.ppp...R....", ".RRRRRRpppp.R....", ".RRRRRRRRRRRR....", "..kkk.RRRRR.kkk.."]
  return animal([...top, ...WHEEL_A], [...top, ...WHEEL_B], pal, { stride: 3 })
}
function cyclist() {
  const pal = { h: '#6f6a62', s: '#e6b890', e: DARK, j: '#7d8fa8', a: '#6a7a92', H: METAL, p: '#5f5a52', S: DARK, F: '#b56b6b', k: '#8a9098', o: '#d9d3c6', P: '#4a3b2e' }
  const top = ["......hhhh.......", "......hsse.......", "......sss........", ".....jjj.........", "....jjjjaa.......", "....jjj..aaH.....", "....ppp....H.....", "...Sppp....F....."]
  const a = fromRows([...top, "..kkkFpFFFFFkkk..", ".k...kFp..Fk...k.", ".k.o.k.Fp.Fk.o.k.", ".k...k..P..k...k.", "..kkk.......kkk.."], pal)
  const b = fromRows([...top, "..kkkFFpFFFFkkk..", ".k.o.kFPp.Fk.o.k.", ".k...k.F..Fk...k.", ".k.o.k.....k.o.k.", "..kkk.......kkk.."], pal)
  return { walk: [bake(a), bake(b)], idle: [bake(a)], w: a.w, h: a.h, stride: 3 }
}

const BOT = { M: '#bcc5cc', m: '#818c95', c: '#6fe3e0', o: '#f0a04a', a: '#f0a04a', T: '#a9743f', t: '#e0c27a', k: '#8a9098', S: '#e3c878', s: '#c9a85a', W: WOOD }
function robot(kind) {
  const broom = kind === 'broom', st = broom ? ".W" : ""
  const hold = kind === 'trunk' ? ["mTTTT", "mTtTT", ".TTTT"] : broom ? ["mmW", "..W", "..W"] : ["", "", ""]
  const top = [
    "....a...." + st, "..MMMMM.." + st, "..MMcMc.." + st, "..MMMMM.." + st, "...mmm..." + st, ".MMMMMMM." + st,
    ".MMoMMMM" + hold[0], ".MMMMMMM" + hold[1], ".MMMMMMM" + hold[2],
    "..mmmmm.." + st, "..M...M.." + st, "..M...M.." + st]
  // the broom's bristles slide one pixel between frames, so the robot sweeps as it walks
  const a = fromRows([...top, "..M....M." + (broom ? "SSSS" : ""), "..MM...MM" + (broom ? "ssss" : "")], BOT)
  const b = fromRows([...top, ".M....M.." + (broom ? ".SSSS" : ""), ".MM...MM." + (broom ? ".ssss" : "")], BOT)
  const w = Math.max(a.w, b.w)
  return { walk: [bake(a), bake(b)], idle: [bake(a), bake(b)], w, h: a.h, stride: 2.2, idleFps: kind === 'broom' ? 2 : .001 }
}
const rover = () => animal(
  ["..a.....", ".MMMMMM.", ".MMMcMc.", ".MMMMMM.", ".MoMMMM.", ".mmmmmm.", "ok.ok.ok", "kk.kk.kk"],
  ["..a.....", ".MMMMMM.", ".MMMcMc.", ".MMMMMM.", ".MoMMMM.", ".mmmmmm.", "kk.kk.kk", "ko.ko.ko"], BOT, { stride: 1.6 })
function loader() {
  const top = ["..TTTT...........", "..TtTTTTTT.......", "..TTTTtTTT..a....", "..TTTTTTTT.MMM...", ".MMMMMMMMMMMcM...", ".MMMMMMMMMMMMM...", ".MoMMMMMMMMMMMM..", ".mmmmmmmmmmmmmm..", "..kkk.......kkk.."]
  return animal([...top, ...WHEEL_A], [...top, ...WHEEL_B], BOT, { stride: 3 })
}
function drone() {
  const a = fromRows(["ppp...ppp", "..m...m..", ".MMMMMMM.", ".MoMMMcM.", "...mmm..."], { ...BOT, p: '#e6edf2' })
  const b = fromRows([".p.....p.", "..m...m..", ".MMMMMMM.", ".MoMMMcM.", "...mmm..."], { ...BOT, p: '#e6edf2' })
  return { walk: [bake(a), bake(b)], idle: [bake(a), bake(b)], w: 9, h: 5, stride: .8, idleFps: 12 }
}

// ---------- the twenty casts, in the same order as Valley's eras ----------
const H = human, S = SKIN
// Each entry: n = name, m = how to draw it, v = walking speed in sprite pixels a second.
// burst = short dashes with pecking stops, pass = crosses without stopping, fly = hovers above the edge.
export const ERAS = [
  { name: 'First light', cast: [
    { n: 'Deer', m: deer, v: 3, pause: [4, 10] },
    { n: 'Hare', m: hare, v: 9, burst: true },
    { n: 'Hare', m: hare, v: 9, burst: true, sheet: false } ] },
  { name: 'The footpath', cast: [
    { n: 'Wanderer', m: () => H({ skin: S[1], hair: '#5a4030', top: '#7d8a6a', bottom: '#6f6250', hat: 'hood', hatc: '#7d8a6a', carry: 'staff', staff: 'plain' }), v: 4.5 },
    { n: 'Dog', m: () => dog(), v: 7, pause: [1, 4] },
    { n: 'Hare', m: hare, v: 9, burst: true } ] },
  { name: 'The homestead', cast: [
    { n: 'Farmer', m: () => H({ skin: S[0], hair: '#5a4030', top: '#c2ab7e', bottom: '#8a765c', hat: 'straw', hatc: '#e6cb7a', carry: 'staff' }), v: 4.5 },
    { n: 'Farmhand', m: () => H({ skin: S[1], hair: '#7a4a2a', long: true, top: '#b06a55', robe: '#b06a55', apron: '#e8dcc3', hat: 'wrap', hatc: '#e8dcc3', carry: 'basket', item: '#b98a4e', fill: '#d95b43', fill2: '#8fb35a' }), v: 4 },
    { n: 'Cow', m: cow, v: 2.2, pause: [4, 10] },
    { n: 'Hen', m: hen, v: 6, burst: true },
    { n: 'Hen', m: hen, v: 6, burst: true, sheet: false } ] },
  { name: 'The chapel', cast: [
    { n: 'Monk', m: () => H({ skin: S[3], hair: '#8a765c', top: '#8a6a4a', robe: '#8a6a4a', hat: 'hood', hatc: '#8a6a4a' }), v: 3.2, pause: [4, 9] },
    { n: 'Shepherd', m: () => H({ skin: S[0], hair: '#5a4030', top: '#a9a184', bottom: '#7a6a55', hat: 'straw', hatc: '#d8c488', carry: 'staff', staff: 'crook' }), v: 4 },
    { n: 'Sheep', m: sheep, v: 3, pause: [3, 8] },
    { n: 'Sheep', m: sheep, v: 3, pause: [3, 8], sheet: false } ] },
  { name: 'First sail', cast: [
    { n: 'Fisher', m: () => H({ skin: S[1], hair: '#3d2f2a', top: '#6f8fa3', bottom: '#7a6a55', hat: 'straw', hatc: '#d8c488', carry: 'staff', staff: 'rod' }), v: 4 },
    { n: 'Net carrier', m: () => H({ skin: S[2], hair: '#2f2a2a', top: '#c9b38a', bottom: '#6f6250', carry: 'sack', item: '#9aa58a' }), v: 4.5 },
    { n: 'Gull', m: gull, v: 6, burst: true } ] },
  { name: 'The quay', cast: [
    { n: 'Dockhand', m: () => H({ skin: S[2], hair: '#2f2a2a', top: '#c9b38a', bottom: '#6f6250', carry: 'barrel', item: '#a9743f' }), v: 3.5, pause: [2, 5] },
    { n: 'Sailor', m: () => H({ skin: S[0], hair: '#5a4030', top: '#e8e2d2', stripe: '#5f7fa8', bottom: '#5f6f8a', hat: 'cap', hatc: '#5f6f8a', carry: 'sack', item: '#c9b38a' }), v: 4.5 },
    { n: 'Gull', m: gull, v: 6, burst: true },
    { n: 'Gull', m: gull, v: 6, burst: true, sheet: false } ] },
  { name: 'Harbor village', cast: [
    { n: 'Villager', m: () => H({ skin: S[3], hair: '#a8743c', long: true, top: '#6f9a8a', robe: '#b56b6b', carry: 'basket', item: '#b98a4e', fill: '#e6c35a', fill2: '#8fb35a' }), v: 4 },
    { n: 'Child', m: () => H({ small: true, skin: S[0], hair: '#5a4030', top: '#d07a52', bottom: '#8a765c' }), v: 8, pause: [1, 3] },
    { n: 'Child', m: () => H({ small: true, skin: S[2], hair: '#2f2a2a', long: true, top: '#e0c35a', robe: '#6f86a3' }), v: 8, pause: [1, 3] },
    { n: 'Cat', m: () => cat(), v: 6, pause: [3, 9] } ] },
  { name: 'The market', cast: [
    { n: 'Merchant', m: () => H({ skin: S[1], hair: '#3d2f2a', top: '#3f8f88', robe: '#8f3a48', hat: 'wide', hatc: '#8f3a48' }), v: 4 },
    { n: 'Donkey cart', m: donkeyCart, v: 3, pause: [3, 6] },
    { n: 'Shopper', m: () => H({ skin: S[3], hair: '#a8743c', long: true, top: '#d1a94f', robe: '#6f86a3', carry: 'basket', item: '#b98a4e', fill: '#e08a3c', fill2: '#d95b43' }), v: 4.5 },
    { n: 'Child', m: () => H({ small: true, skin: S[0], hair: '#5a4030', top: '#d07a52', bottom: '#8a765c' }), v: 7, pause: [1, 3] } ] },
  { name: 'The shipyard', cast: [
    { n: 'Carpenter', m: () => H({ skin: S[0], hair: '#7a4a2a', beard: '#7a4a2a', top: '#b9a37a', bottom: '#6f6250', apron: '#8a6a4a', carry: 'plank' }), v: 3.8 },
    { n: 'Shipwright', m: () => H({ skin: S[2], hair: '#2f2a2a', top: '#7d8fa8', bottom: '#6f6250', hat: 'cap', hatc: '#6f6250', carry: 'tool' }), v: 4.5 },
    { n: 'Dockhand', m: () => H({ skin: S[1], hair: '#3d2f2a', top: '#c9b38a', bottom: '#7a6a55', carry: 'barrel', item: '#a9743f' }), v: 3.5 },
    { n: 'Yard dog', m: () => dog('#8f8478'), v: 7, pause: [2, 6] } ] },
  { name: 'Steam', cast: [
    { n: 'Stoker', m: () => H({ skin: S[1], hair: '#2f2a2a', top: '#7a7470', bottom: '#5f5a55', hat: 'cap', hatc: '#5f5a55', carry: 'staff', staff: 'shovel' }), v: 4 },
    { n: 'Gentleman', m: () => H({ skin: S[3], hair: '#4a4340', beard: '#4a4340', top: '#5f6a7d', bottom: '#56607a', hat: 'top', hatc: '#56607a', band: '#b56b6b', carry: 'staff', staff: 'cane' }), v: 3.6, pause: [3, 7] },
    { n: 'Newsboy', m: () => H({ small: true, skin: S[0], hair: '#7a4a2a', top: '#b9a37a', bottom: '#6f6250', hat: 'cap', hatc: '#8a765c', carry: 'case', item: '#e8e2d2' }), v: 7.5, pause: [1, 3] } ] },
  { name: 'The railway', cast: [
    { n: 'Porter', m: () => H({ skin: S[2], hair: '#2f2a2a', top: '#a34a4a', bottom: '#5f5a55', hat: 'cap', hatc: '#a34a4a', carry: 'handcart', item: '#a9743f' }), v: 4, pause: [2, 5] },
    { n: 'Conductor', m: () => H({ skin: S[0], hair: '#5a4030', top: '#56678a', bottom: '#56678a', hat: 'cap', hatc: '#3f4f70', carry: 'phone' }), v: 3.5, pause: [3, 8] },
    { n: 'Passenger', m: () => H({ skin: S[3], hair: '#a8743c', long: true, top: '#8fa58a', robe: '#6f8a7a', hat: 'wide', hatc: '#d8c9a8', carry: 'case', item: '#a9743f' }), v: 4.5 } ] },
  { name: 'Electric dusk', cast: [
    { n: 'Lamplighter', m: () => H({ skin: S[1], hair: '#3d2f2a', top: '#6f6a62', bottom: '#5f5a55', hat: 'cap', hatc: '#5f5a55', carry: 'staff', staff: 'pole' }), v: 3.5, pause: [3, 6] },
    { n: 'Cyclist', m: cyclist, v: 16, pass: true, gap: [5, 10] },
    { n: 'Evening stroll', m: () => H({ skin: S[3], hair: '#4a4340', top: '#8f7fa8', robe: '#6f6088', hat: 'wide', hatc: '#6f6088' }), v: 3.2 },
    { n: 'Evening stroll', m: () => H({ skin: S[0], hair: '#5a4030', top: '#6d7f9c', bottom: '#56678a', hat: 'top', hatc: '#56678a', band: '#d8c9a8' }), v: 3.2 } ] },
  { name: 'The ferry', cast: [
    { n: 'Commuter', m: () => H({ skin: S[3], hair: '#4a4340', top: '#8a8f6a', bottom: '#5f6a5a', carry: 'umbrella', item: '#b56b6b' }), v: 4.5 },
    { n: 'Commuter', m: () => H({ skin: S[2], hair: '#2f2a2a', long: true, top: '#6f86a3', robe: '#56678a', carry: 'umbrella', item: '#e0c35a' }), v: 4.2 },
    { n: 'Deckhand', m: () => H({ skin: S[1], hair: '#3d2f2a', top: '#e8e2d2', stripe: '#5f7fa8', bottom: '#5f6f8a', hat: 'beanie', hatc: '#5f6f8a', carry: 'sack', item: '#c9b38a' }), v: 4.5 },
    { n: 'Gull', m: gull, v: 6, burst: true } ] },
  { name: 'High rises', cast: [
    { n: 'Office worker', m: () => H({ skin: S[3], hair: '#4a4340', top: '#6d7f9c', bottom: '#56678a', shoe: '#3c3a3a', carry: 'case', item: '#b07a45' }), v: 5.5 },
    { n: 'On the phone', m: () => H({ skin: S[2], hair: '#2f2a2a', top: '#ddd7cb', bottom: '#6d7f9c', shoe: '#3c3a3a', carry: 'phone' }), v: 3.2, pause: [4, 9] },
    { n: 'Courier', m: () => H({ skin: S[1], hair: '#3d2f2a', top: '#e8703c', bottom: '#5f6470', hat: 'cap', hatc: '#3fb58a', carry: 'backpack', item: '#3fb58a' }), v: 8, pause: [1, 2] },
    { n: 'Delivery scooter', m: scooter, v: 26, pass: true, gap: [6, 12] } ] },
  { name: 'A million windows', cast: [
    { n: 'Commuter', m: () => H({ skin: S[0], hair: '#5a4030', top: '#c98f5a', bottom: '#5f6470', carry: 'phone' }), v: 5 },
    { n: 'Commuter', m: () => H({ skin: S[2], hair: '#2f2a2a', long: true, top: '#b56b8a', bottom: '#56678a', carry: 'case', item: '#d9d3c6' }), v: 6 },
    { n: 'Commuter', m: () => H({ skin: S[3], hair: '#c9c2b8', top: '#8fa3b8', bottom: '#6f6a62', carry: 'umbrella', item: '#6fb3c9' }), v: 4.5 },
    { n: 'Student', m: () => H({ skin: S[1], hair: '#3d2f2a', top: '#e0c35a', bottom: '#5f6470', hat: 'beanie', hatc: '#b56b6b', carry: 'backpack', item: '#6f86a3' }), v: 6.5, pause: [1, 3] },
    { n: 'Delivery scooter', m: scooter, v: 26, pass: true, gap: [4, 8] } ] },
  { name: 'Skyways', cast: [
    { n: 'Hoverboarder', m: () => H({ skin: S[1], hair: '#3d2f2a', top: '#6fb3c9', bottom: '#5f6470', visor: '#6fe3e0', board: '#6fe3e0' }), v: 14, pass: true, gap: [3, 7] },
    { n: 'Commuter', m: () => H({ skin: S[3], hair: '#4a4340', top: '#ddd7cb', bottom: '#6d7f9c', carry: 'phone' }), v: 4.5 },
    { n: 'Courier drone', m: drone, v: 12, fly: 9, pause: [1, 3] },
    { n: 'Delivery rover', m: rover, v: 6, pause: [2, 5] } ] },
  { name: 'The future city', cast: [
    { n: 'Citizen', m: () => H({ skin: S[2], hair: '#2f2a2a', top: '#d9d3c6', bottom: '#8fa3b8', visor: '#6fe3e0' }), v: 4.5 },
    { n: 'Walker robot', m: () => robot(), v: 4.5 },
    { n: 'Citizen', m: () => H({ skin: S[0], hair: '#c96f4a', long: true, top: '#6fb3c9', robe: '#56788a', carry: 'phone' }), v: 4 },
    { n: 'Delivery rover', m: rover, v: 6, pause: [2, 5] },
    { n: 'Courier drone', m: drone, v: 12, fly: 10, pause: [1, 3] } ] },
  { name: 'The ark yard', cast: [
    { n: 'Loader', m: loader, v: 5, pause: [2, 5] },
    { n: 'Porter robot', m: () => robot('trunk'), v: 4.5 },
    { n: 'Engineer', m: () => H({ skin: S[1], hair: '#3d2f2a', top: '#e8703c', bottom: '#5f6470', hat: 'cap', hatc: '#e6c35a', carry: 'phone' }), v: 4, pause: [3, 8] },
    { n: 'Porter robot', m: () => robot('trunk'), v: 4.5, sheet: false } ] },
  { name: 'Last boarding', line: true, cast: [
    { n: 'Traveler', m: () => H({ skin: S[0], hair: '#5a4030', top: '#cf9560', bottom: '#6f6a62', carry: 'roller', item: '#5f8f8a' }), v: 4.5 },
    { n: 'Traveler', m: () => H({ skin: S[2], hair: '#2f2a2a', long: true, top: '#93a7bd', bottom: '#5f6a7a', carry: 'roller', item: '#b56b6b' }), v: 4.5 },
    { n: 'Child', m: () => H({ small: true, skin: S[3], hair: '#a8743c', top: '#e0c35a', bottom: '#6f7d96', hat: 'beanie', hatc: '#c95b4a' }), v: 4.5 },
    { n: 'Traveler', m: () => H({ skin: S[1], hair: '#6a6460', top: '#b86f6f', bottom: '#6f6a62', hat: 'cap', hatc: '#6f6a62', carry: 'roller', item: '#d9c27a' }), v: 4.5 },
    { n: 'Porter robot', m: () => robot('trunk'), v: 4.5 },
    { n: 'Traveler', m: () => H({ skin: S[3], hair: '#c9c2b8', top: '#dcd3ad', bottom: '#7a765c', carry: 'roller', item: '#8fa3b8' }), v: 4.5, sheet: false } ] },
  { name: 'After departure', cast: [
    { n: 'Sweeper robot', m: () => robot('broom'), v: 2.2, pause: [5, 12] } ] },
]

// Sprites are drawn the first time an era is needed.
export function sprites(era) {
  const e = ERAS[era]
  for (const c of e.cast) if (!c.def) c.def = variant(c, 0)
  return e.cast
}
function variant(c, v) {
  c.defs ??= []
  if (!c.defs[v]) { VARIANT = v; try { c.defs[v] = c.m() } finally { VARIANT = 0 } }
  return c.defs[v]
}
// How many figures an era shows for a given share of the five-hour window (0 to 1).
// The normal cast holds until half the window is used, then grows to four times as many at the limit.
export const CROWD_FROM = .5, CROWD_TIMES = 4
export function crowdSize(era, used) {
  const n = ERAS[era].cast.length
  if (era === ERAS.length - 1) return n // after departure the lone sweeper stays alone
  const over = Math.min(1, Math.max(0, (used - CROWD_FROM) / (1 - CROWD_FROM)))
  return Math.round(n * (1 + (CROWD_TIMES - 1) * over))
}
// The figures for a crowd of that size: the cast in order, then again in different clothes.
export function roster(era, count) {
  const cast = sprites(era), out = []
  for (let k = 0; out.length < count && k < count * 4; k++) {
    const c = cast[k % cast.length], v = Math.floor(k / cast.length)
    if (c.pass && v >= 2) continue // two scooters are traffic, six are a pile-up
    out.push({ c, def: variant(c, v % 4) })
  }
  return out
}

// ---------- the stage: a strip of canvas whose bottom edge is the top of the message box ----------
export const STAGE_ROWS = 22 // stage height in sprite pixels
const LINE_GAP = 30 // spacing of the boarding queue, in sprite pixels
const rand = (a, b) => a + Math.random() * (b - a)

export function createStage(canvas, opts = {}) {
  const view = canvas.ownerDocument.defaultView
  const still = () => opts.still ?? view.matchMedia('(prefers-reduced-motion: reduce)').matches
  const s = { scale: opts.scale ?? 2, pace: opts.pace ?? 1, used: opts.used ?? 0, ents: [], era: null, next: null, W: 0, k: 1, rush: false, leaveT: 0 }
  let raf = 0, last = 0, dead = false

  function resize() {
    const dpr = Math.min(2, view.devicePixelRatio || 1)
    canvas.style.height = STAGE_ROWS * s.scale + 'px'
    const cssW = canvas.getBoundingClientRect().width
    canvas.width = Math.max(1, Math.round(cssW * dpr)); canvas.height = Math.round(STAGE_ROWS * s.scale * dpr)
    s.W = cssW / s.scale; s.k = dpr * s.scale
    draw()
  }
  const fresh = r => ({ c: r.c, def: r.def, dir: Math.random() < .5 ? 1 : -1, phase: rand(0, 9), idle: 0, state: 'walk', t: rand(4, 10), x: -999, bob: rand(0, 6) })
  // A longer queue stands closer together so it still fits along the box.
  const gap = n => Math.max(11, Math.min(LINE_GAP, s.W * .9 / n))
  function spawn(era, onstage) {
    const list = roster(era, crowdSize(era, s.used)), line = ERAS[era].line, n = list.length, g = gap(n)
    s.ents = list.map((r, i) => {
      const e = fresh(r)
      if (line) { e.dir = 1; e.x = onstage ? s.W * .9 - i * g : -e.def.w - 4 - i * g }
      else if (onstage) { e.x = (i + .5) * s.W / n - e.def.w / 2 + rand(-8, 8); if (r.c.pass) { e.state = 'away'; e.t = rand(1, 4) } }
      else { e.state = 'away'; e.t = rand(.2, 2.6) + Math.min(i, 8) * .3; if (!r.c.pass) e.goal = (i + .5) * s.W / n - e.def.w / 2 + rand(-8, 8) }
      return e
    })
    s.era = era; s.rush = !!line && !onstage
  }
  // The five-hour window moved: newcomers walk on from the edges, or the extras walk off.
  function setUsed(used) {
    s.used = Math.min(1, Math.max(0, used))
    if (s.era === null || s.next !== null) return
    if (still()) { spawn(s.era, true); draw(); return }
    const staying = s.ents.filter(e => !e.leaving && !e.gone), want = crowdSize(s.era, s.used), line = ERAS[s.era].line
    if (want > staying.length) {
      const list = roster(s.era, want)
      let tail = Math.min(0, ...staying.map(e => e.x))
      for (let i = staying.length; i < want; i++) {
        const e = fresh(list[i])
        if (line) { e.dir = 1; tail -= gap(want); e.x = tail - e.def.w }
        else { e.state = 'away'; e.t = rand(.2, 3); if (!e.c.pass) e.goal = rand(6, Math.max(7, s.W - e.def.w - 6)) }
        s.ents.push(e)
      }
    } else for (const e of staying.slice(want)) {
      if (e.state === 'away') { e.gone = true; continue }
      e.leaving = true; e.dir = line || e.x + e.def.w / 2 >= s.W / 2 ? 1 : -1
      e.exitV = Math.max(e.c.v * 1.6, (e.dir > 0 ? s.W - e.x : e.x + e.def.w) / 4)
    }
  }
  function setEra(era) {
    if (!ERAS[era]) return
    if (s.era === null || still()) { spawn(era, true); s.next = null; draw(); return }
    if (era === s.era && s.next === null) return
    s.next = era; s.leaveT = 5
    for (const e of s.ents) {
      if (e.state === 'away') { e.gone = true; continue }
      e.leaving = true; e.dir = ERAS[s.era].line || e.x + e.def.w / 2 >= s.W / 2 ? 1 : -1
      // everyone clears the edge within about four seconds, however slowly they normally walk
      e.exitV = Math.max(e.c.v * 1.6, (e.dir > 0 ? s.W - e.x : e.x + e.def.w) / 4)
    }
  }
  function enter(e) {
    if (e.goal != null) e.dir = e.goal < s.W / 2 ? 1 : -1 // come on from the nearer edge
    else if (e.c.pass || e.x < -900) e.dir = Math.random() < .5 ? 1 : -1
    else e.dir = e.x < 0 ? 1 : -1
    e.x = e.dir > 0 ? -e.def.w - 2 : s.W + 2
    e.state = 'walk'; e.t = rand(5, 12)
  }
  function step(dt) {
    const W = s.W, p = s.pace
    if (s.next !== null) {
      s.leaveT -= dt
      if (s.ents.every(e => e.gone) || s.leaveT <= 0) { spawn(s.next, false); s.next = null }
    }
    else if (s.ents.some(e => e.gone)) s.ents = s.ents.filter(e => !e.gone)
    const line = ERAS[s.era].line
    // a new queue hurries on until its leader is well onto the box, then settles to a walk
    if (s.rush && s.ents[0].x > W * .6) s.rush = false
    const loop = Math.max(W + 40, s.ents.length * gap(s.ents.length))
    for (const e of s.ents) {
      if (e.gone) continue
      e.bob += dt
      const w = e.def.w, off = e.x < -w - 2 || e.x > W + 2
      if (e.leaving) { e.x += e.dir * e.exitV * dt; e.phase += e.exitV * dt; if (off) e.gone = true; continue }
      if (e.state === 'away') { e.t -= dt; if (e.t <= 0) enter(e); continue }
      if (e.state === 'pause') {
        e.idle += dt; e.t -= dt
        if (e.t <= 0) { e.state = 'walk'; e.t = e.c.burst ? rand(.8, 2.4) : rand(4, 10); if (Math.random() < .35) e.dir = -e.dir }
        continue
      }
      if (e.goal != null) {
        // hurrying to a place along the box: no stopping until it gets there
        const quick = Math.max(e.c.v * 4, 22) * p; e.x += e.dir * quick * dt; e.phase += quick * dt
        if (e.dir > 0 ? e.x >= e.goal : e.x <= e.goal) { e.goal = null; e.t = rand(1, 7) }
        continue
      }
      const v = e.c.v * p * (s.rush ? 5 : 1); e.x += e.dir * v * dt; e.phase += v * dt; e.t -= dt
      if (line) { if (e.x > W + 2) e.x -= loop; continue }
      if (off && ((e.dir > 0 && e.x > W) || (e.dir < 0 && e.x < 0))) { e.state = 'away'; e.t = (e.c.pass ? rand(e.c.gap[0], e.c.gap[1]) : rand(2, 7)) / p; continue }
      if (e.t <= 0 && !e.c.pass && e.x > 3 && e.x < W - w - 3) {
        const r = e.c.burst ? [1.5, 4] : (e.c.pause || [2, 6])
        e.state = 'pause'; e.t = rand(r[0], r[1]) / p; e.idle = 0
      }
    }
  }
  function draw() {
    const x = canvas.getContext('2d')
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, canvas.width, canvas.height)
    x.imageSmoothingEnabled = false
    for (const e of s.ents) {
      if (e.gone || e.state === 'away') continue
      const d = e.def, paused = e.state === 'pause' && !e.leaving
      const img = paused ? d.idle[Math.floor(e.idle * (d.idleFps || 1)) % d.idle.length] : d.walk[Math.floor(e.phase / d.stride) % d.walk.length]
      const lift = e.c.fly ? e.c.fly + Math.round(Math.sin(e.bob * 2.2)) : 0
      const px0 = Math.round(e.x), py = STAGE_ROWS - d.h - lift
      if (e.dir > 0) x.setTransform(s.k, 0, 0, s.k, px0 * s.k, py * s.k)
      else x.setTransform(-s.k, 0, 0, s.k, (px0 + d.w) * s.k, py * s.k)
      x.drawImage(img, 0, 0)
    }
  }
  function tick(now) {
    if (dead) return
    raf = view.requestAnimationFrame(tick)
    if (now - last < 30) return // about 30 frames a second is plenty for a stroll
    const dt = Math.min(.1, (now - last) / 1000); last = now
    if (s.era === null || still() || canvas.ownerDocument.hidden) return
    step(dt); draw()
  }
  raf = view.requestAnimationFrame(tick)
  return {
    setEra, setUsed, resize,
    set(o) { if (o.scale && o.scale !== s.scale) { s.scale = o.scale; resize() } if (o.pace) s.pace = o.pace; if ('still' in o) { opts.still = o.still; draw() } },
    get era() { return s.next ?? s.era },
    get visible() { return s.ents.filter(e => !e.gone && e.state !== 'away').length },
    get count() { return s.ents.filter(e => !e.gone && !e.leaving).length },
    destroy() { dead = true; view.cancelAnimationFrame(raf) },
  }
}
