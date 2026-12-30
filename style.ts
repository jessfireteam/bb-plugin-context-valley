export const css=`
[data-thread-window]:has(> .vl-layer) {position:relative;isolation:isolate}
.vl-layer {
 position:absolute;inset:0;z-index:-1;pointer-events:none;overflow:hidden;container-type:size;
 --v-space:18px;--v-fade:.2;
 opacity:var(--vl-strength);
 mask-image:linear-gradient(to right,rgba(0,0,0,var(--v-fade)),rgba(0,0,0,calc(var(--v-fade) * .74)) calc(var(--v-space) * .40),rgba(0,0,0,.14) calc(var(--v-space) * .88),rgba(0,0,0,.076) var(--v-space),rgba(0,0,0,.076) calc(100% - var(--v-space)),rgba(0,0,0,.14) calc(100% - var(--v-space) * .88),rgba(0,0,0,calc(var(--v-fade) * .74)) calc(100% - var(--v-space) * .40),rgba(0,0,0,var(--v-fade))),
 linear-gradient(to bottom,#0003,transparent 55px,transparent 80%,#0004);
}
.vl-view,.vl-current,.vl-reveal,.vl-paint,.vl-ambient,.vl-still,.vl-far {position:absolute;inset:0;width:100%;height:100%;max-width:none;overflow:hidden;pointer-events:none;user-select:none}
.vl-paint{display:block;object-fit:cover}
.vl-layer .vl-view {inset:50% auto auto var(--vl-left,0px);width:var(--vl-width,100%);height:auto;aspect-ratio:3/2;translate:0 -50%}
.vl-reveal {animation:vl-landfall 2s ease-in-out both}
.vl-far{opacity:.55}
.vl-people{position:absolute;left:12px;right:12px;bottom:100%;pointer-events:none;z-index:1}
.vl-people canvas{display:block;width:100%;image-rendering:pixelated}
.vl-flight{position:absolute;top:19%;left:0;width:44px;height:20px;animation:vl-soar 63s linear -13s infinite}
.vl-flight svg{position:absolute;animation:vl-glide 1.8s ease-in-out infinite alternate}
.vl-flight svg:nth-child(2){animation-delay:-1.1s}
.vl-flight svg:last-child{animation-delay:-.6s}
.vl-signal,.vl-ripple{position:absolute;background:#ffdfa3;animation:vl-shine 4s ease infinite;height:2px;width:2px;box-shadow:0 0 5px #ffa54c}
.vl-ripple{width:.8%;height:1px;background:#ffffda}
.vl-still :is(.vl-flight,.vl-signal,.vl-ripple,.vl-air){display:none}
.vl-sky{position:absolute;inset:0;z-index:-1;pointer-events:none;overflow:hidden;container-type:size}
.vl-air{position:absolute;width:3px;height:3px;border-radius:50%;opacity:0;animation:vl-drift linear infinite;will-change:transform,opacity}
.vl-mote{background:#ffe9b0;box-shadow:0 0 6px 1px #ffd98a}
.vl-wisp{width:30%;height:5%;background:radial-gradient(closest-side,#e4dfd6,transparent);filter:blur(14px);animation-name:vl-waft}
.vl-ash{background:#cfc8bd;animation-name:vl-sift}
.vl-ember{background:#ffb054;box-shadow:0 0 7px 1px #ff8a3c;animation-name:vl-rise}
.vl-rain{width:1px;height:1.7cqh;min-height:10px;border-radius:0;background:linear-gradient(transparent,#a9bccd);rotate:10deg;animation-name:vl-pour}
.vl-spark{background:#ffe2a0;box-shadow:0 0 7px 1px #ffb054;animation-name:vl-ascend}
.vl-dust{background:#f1ede3;animation-name:vl-sift}
@keyframes vl-drift{0%{opacity:0;transform:translate(0,0)}20%{opacity:.95}80%{opacity:.8}100%{opacity:0;transform:translate(5cqw,-4cqh)}}
@keyframes vl-waft{0%{opacity:0;transform:translate(0,0)}35%{opacity:.2}100%{opacity:0;transform:translate(9cqw,-3cqh)}}
@keyframes vl-sift{0%{opacity:0;transform:translate(0,0)}15%{opacity:.85}85%{opacity:.75}100%{opacity:0;transform:translate(-2cqw,24cqh)}}
@keyframes vl-rise{0%{opacity:0;transform:translate(0,0)}15%{opacity:.9}100%{opacity:0;transform:translate(1.5cqw,-22cqh)}}
@keyframes vl-pour{0%{opacity:0;transform:translate(0,0)}12%{opacity:.3}88%{opacity:.3}100%{opacity:0;transform:translate(-5cqh,38cqh)}}
@keyframes vl-ascend{0%{opacity:0;transform:translate(0,0)}12%{opacity:.95}70%{opacity:.7}100%{opacity:0;transform:translate(-1cqw,-42cqh)}}
@media (prefers-reduced-motion:reduce){.vl-air{display:none}}
@keyframes vl-landfall{from{opacity:0}to{opacity:1}}
@keyframes vl-soar{0%{left:-10%;transform:translateY(0)}50%{transform:translateY(25px)}100%{left:110%;transform:translateY(-15px)}}
@keyframes vl-glide{from{transform:scaleY(.45)}to{transform:scaleY(1.08)}}
@keyframes vl-shine{0%,45%,100%{opacity:0}65%{opacity:.85}}
.vl-dialog {box-sizing:border-box;position:fixed;inset:0;margin:auto;padding:0;width:min(94vw,960px,calc(132dvh - 280px));min-width:min(94vw,400px);max-height:95dvh;border:0;border-radius:16px;overflow:auto;background:#181b1b;color:#fff9eb;box-shadow:0 30px 120px #0009;font:14px/1.4 Inter,system-ui,sans-serif;color-scheme:dark}
.vl-dialog::backdrop{background:#080e15ba;backdrop-filter:blur(9px)}
.vl-dialog button{font:inherit;color:inherit;cursor:pointer;transition:background .15s}
.vl-dialog button:focus-visible{outline:2px solid #fff4bf;outline-offset:2px}
.vl-art{position:relative;aspect-ratio:3/2;background:#192027}
.vl-dialog .vl-close{position:absolute;right:14px;top:14px;background:#171c23b5;font-size:24px;display:grid;place-items:center;width:36px;height:36px;border-radius:50%;line-height:1}
.vl-dialog section{padding:16px 22px}
.vl-top,.vl-foot{display:flex;align-items:center;justify-content:space-between;gap:6px}
.vl-cap{font-size:11px;color:#dfbb8b;letter-spacing:.15em;font-weight:600}
.vl-dialog h2{font:normal clamp(23px,3.5vw,32px)/1.1 Georgia,serif;color:#fff9eb;margin:4px 0 0}
.vl-dialog .vl-play{padding:8px 14px;border:1px solid #fff3;border-radius:22px;white-space:nowrap}
.vl-dialog :is(.vl-close,.vl-play):hover{background:#434945}
.vl-stages{display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:6px;margin:14px 0 10px}
.vl-stages button{border-radius:5px;overflow:hidden;opacity:.58;aspect-ratio:1.85;width:100%;min-width:0;min-height:31px;padding:0;border:none}
.vl-stages button:hover{opacity:.92}
.vl-stages button[aria-pressed=true]{opacity:1;outline:2px solid #fbd5a1;outline-offset:1px}
.vl-stages img{display:block;width:100%;height:100%;object-fit:cover}
.vl-foot{font-size:13px;color:#bbc4c4;min-height:24px}
.vl-foot button{color:#ffdaae;white-space:nowrap}
@media(max-width:600px){.vl-dialog section{padding:14px}.vl-stages{gap:5px;grid-template-columns:repeat(5,minmax(0,1fr))}.vl-foot{font-size:12px}.vl-dialog .vl-play{font-size:12px;padding:8px 10px}}
@media(prefers-reduced-motion:reduce){.vl-flight,.vl-ripple,.vl-signal{display:none}.vl-reveal{animation:none}}
`
