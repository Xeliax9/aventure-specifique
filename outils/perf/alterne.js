// Deux versions du jeu, comparées en alternant de petits lots d'images dans le même navigateur : le bruit du PC (autres
// programmes) touche les deux pareil. Temps d'une image, PIXELS COMPRIS (la file du canvas est vidée avant et après).
//   node outils/perf/alterne.js avant.html apres.html 0:0,3:3 [--fn drawBackground,drawHUD] [--k 0.45] [--lite 1] [--taille 1366x768] [--gpu]
// k = RES_K, lite = effets légers. Sans --gpu : tout au processeur, comme un petit PC. Médiane des lots, en ms.
const {chromium} = require('playwright'), path = require('path'), url = require('url');
const A = process.argv.slice(2), opt = (n, d) => { const i = A.indexOf('--' + n); return i < 0 ? d : A.splice(i, 2)[1]; };
const gi = A.indexOf('--gpu'), GPU = gi >= 0; if(GPU) A.splice(gi, 1);
const fns = opt('fn', '').split(',').filter(Boolean), k = +opt('k', 0.45), lite = +opt('lite', 1), [vw, vh] = opt('taille', '1366x768').split('x').map(Number), lots = +opt('lots', 14);
const [fa, fb, rs] = A;
(async () => {
  const b = await chromium.launch(GPU ? {channel:'chromium', args:['--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--use-angle=d3d11', '--enable-accelerated-2d-canvas']} : {args:['--disable-gpu']});
  const pages = [];
  for(const f of [fa, fb]){
    const p = await b.newPage({viewport:{width:vw, height:vh}}); p.on('pageerror', e => console.log('ERREUR', f, e.message));
    await p.addInitScript(() => { window.requestAnimationFrame = () => 0; });
    await p.goto(url.pathToFileURL(path.resolve(f)).href + '?skipIntro=1'); await p.waitForTimeout(600); pages.push(p);
  }
  const med = a => a.sort((x, y) => x - y)[a.length >> 1];
  for(const r of rs.split(',')){
    const [ci, ri] = r.split(':').map(Number);
    for(const p of pages) await p.evaluate(([ci, ri, k, lite, gpu]) => {
      window.hurt = window.killPlayer = window.die = () => {}; SET.quality = 'haute'; save.demoSeen = {slime:1, swoop:1, arena:1, ascent:1};
      newRun(ci); loadRoom(ci, ri); fade = 0; fadeDir = 0; setState('play'); if(cine) finishCine(); cine = null; bannerT = 0; talk = null; bossDemo = null;
      RES_K = k; LITE = !!lite; CANVAS_UI = false; fitCanvas();
      const px = document.createElement('canvas').getContext('2d', {willReadFrequently:true});
      window.__fl = gpu ? () => { px.drawImage(canvas, 0, 0, 1, 1, 0, 0, 1, 1); px.getImageData(0, 0, 1, 1); } : () => ctx.getImageData(0, 0, 1, 1);
      window.__i = 0;
      window.__lot = (n, fns) => {
        const T = {}, O = {}; let tot = 0;
        for(const f of fns){ O[f] = window[f]; T[f] = 0; if(O[f]) window[f] = function(...a){ __fl(); const t = performance.now(), v = O[f].apply(this, a); __fl(); T[f] += performance.now() - t; return v; }; }
        for(let i = 0; i < n; i++){
          step(); state = 'play'; __i++; prevCamX = camX; camX = Math.min(room.w - W, (__i * 3) % Math.max(1, room.w - W));
          __fl(); const t = performance.now(); render(0.5); __fl(); tot += performance.now() - t;
        }
        for(const f of fns) if(O[f]) window[f] = O[f];
        const o = {TOTAL:tot / n}; for(const f of fns) o[f] = T[f] / n; return o;
      };
      __lot(50, []);
    }, [ci, ri, k, lite, GPU]);
    const R = [{}, {}];
    for(let i = 0; i < lots; i++) for(const j of i % 2 ? [1, 0] : [0, 1]){
      const o = await pages[j].evaluate(fns => __lot(24, fns), fns); for(const f in o) (R[j][f] = R[j][f] || []).push(o[f]);
    }
    console.log(r.padEnd(5), Object.keys(R[0]).map(f => { const a = med(R[0][f]), c = med(R[1][f]); return `${f} ${a.toFixed(2)} → ${c.toFixed(2)} (${a > 0.02 ? (c / a * 100 - 100).toFixed(0) + ' %' : '-'})`; }).join(' | '));
  }
  await b.close();
})();
