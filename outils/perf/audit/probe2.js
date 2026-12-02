// Coût d'une bascule pause <-> jeu (ce que fait chaque « blur » d'onglet), selon RES_K. node probe2.js <resk> [dsf] [vw] [vh] [chapitre]
const ROOT = 'C:/Users/Xeliax9/Documents/MAIN(pas_le_character_hein)/STPLEVRAITPS/aventure-specifique';
const { chromium } = require(ROOT + '/node_modules/playwright');
const url = require('url');
const GAME = url.pathToFileURL(ROOT + '/dist/aventure.html').href;
const RESK = +(process.argv[2] || 1), DSF = +(process.argv[3] || 1), VW = +(process.argv[4] || 1280), VH = +(process.argv[5] || 720), CH = +(process.argv[6] || 0);
(async () => {
  const b = await chromium.launch({channel:'chromium'});
  const ctx = await b.newContext({viewport:{width:VW, height:VH}, deviceScaleFactor:DSF});
  await ctx.addInitScript(() => {
    Object.defineProperty(navigator, 'getGamepads', {configurable:true, value:() => [null, null, null, null]});
    const ce = document.createElement.bind(document);
    window.__cv = 0; window.__cvPx = 0;
    document.createElement = (t, o) => { const e = ce(t, o); if(String(t).toLowerCase() === 'canvas'){ window.__cv++; } return e; };
    // pixels alloués : on surveille les affectations de width/height sur les canvas
    const d = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, 'height');
    Object.defineProperty(HTMLCanvasElement.prototype, 'height', {configurable:true, get:d.get, set(v){ d.set.call(this, v); window.__cvPx += this.width * v; }});
  });
  const p = await ctx.newPage();
  await p.goto(GAME); await p.waitForTimeout(500);
  await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(800);
  await p.evaluate(ch => { newRun(ch); }, CH); await p.waitForTimeout(1500);
  await p.evaluate(r => {
    setState('play'); RES_K = r; perfQ.drops = 0;
    const r0 = window.render; window.__R = [];
    window.render = a => { const t0 = performance.now(), c0 = __cv, px0 = __cvPx; r0(a); window.__R.push({ms:performance.now() - t0, st:state, cv:__cv - c0, mpx:(__cvPx - px0) / 1e6, cw:canvas.width}); };
    window.__auto = window.autoQuality;
    window.autoQuality = () => {};   // on fige RES_K pour mesurer la bascule seule
  }, RESK);
  await p.waitForTimeout(1500);
  const res = [];
  for(let i = 0; i < 10; i++){
    await p.evaluate(() => { __R.length = 0; window.dispatchEvent(new Event('blur')); });   // comme un changement d'onglet
    await p.waitForTimeout(400);
    const pause = await p.evaluate(() => __R.slice(0, 20));
    await p.evaluate(() => { __R.length = 0; setState('play'); });
    await p.waitForTimeout(400);
    const play = await p.evaluate(() => __R.slice(0, 20));
    const sum = (A, n) => A.slice(0, n).reduce((x, f) => x + f.ms, 0);
    res.push({pauseFirst:+pause[0].ms.toFixed(1), pause16:+sum(pause, 16).toFixed(1), pauseCv:pause.reduce((x, f) => x + f.cv, 0), pauseMpx:+pause.reduce((x, f) => x + f.mpx, 0).toFixed(1), cwPause:pause[0].cw,
      playFirst:+play[0].ms.toFixed(1), play5:+sum(play, 5).toFixed(1), playMax:+Math.max(...play.map(f => f.ms)).toFixed(1), playCv:play.reduce((x, f) => x + f.cv, 0), playMpx:+play.reduce((x, f) => x + f.mpx, 0).toFixed(1), cwPlay:play[0].cw});
  }
  const steady = await p.evaluate(() => { const A = __R.slice(-60); return +(A.reduce((x, f) => x + f.ms, 0) / A.length).toFixed(2); });
  console.log(JSON.stringify({RESK, DSF, VW, VH, CH, steadyRenderMs:steady, res}));
  await b.close();
})();
