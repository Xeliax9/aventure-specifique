// Le secours de Firefox (14, SECOURS) : un jeu fluide qui tombe à 28 images/s est refait, même après une rechute, en qualité Haute,
// pendant l'attente de 45 s (perfQ.vain) et après 6 réparations. Un PC lent depuis toujours n'est pas concerné.
const {chromium} = require('playwright'), path = require('path'), url = require('url');
(async () => {
  const b = await chromium.launch(); let rate = 0;
  const ok = (v, t) => { console.log((v ? 'PASS ' : 'FAIL ') + t); if(!v) rate++; };
  const joue = async (ua, quality, sc) => {
    const c = await b.newContext({viewport:{width:1280, height:720}, ...(ua ? {userAgent:ua} : {})}), p = await c.newPage();
    p.on('pageerror', e => ok(false, 'erreur : ' + e.message));
    await p.goto(url.pathToFileURL(path.resolve(__dirname, '../../dist/aventure.html')).href + '?skipIntro=1'); await p.waitForTimeout(500);
    const r = await p.evaluate(([quality, sc]) => {
      window.requestAnimationFrame = () => 0; SET.quality = quality; qualityStart(); newRun(2); loadRoom(2, 2); setState('play'); fade = 0; fadeDir = 0; canvasModeSync(false); render(1); DECOR.N = null;
      let t = performance.now(); performance.now = () => t; let n = 0; const quand = [], j0 = jeteImages; jeteImages = e => { n++; quand.push(Math.round((t - t0) / 100) / 10); return j0(e); };
      const va = (dt, ms) => { for(let k = 0; k < ms; k += dt){ t += dt; autoQuality(dt); } };
      va(sc.avant, 20000); const t0 = t; n = 0;
      if(sc.vain) perfQ.vain = t + 45000; if(sc.use) NEUF.n = 6;
      if(sc.menu){ setState('title'); canvasModeSync(true); goPage('look'); PERF_GRACE = 0; }
      va(sc.lent || 36, sc.ms); return {n, quand, ui:CANVAS_UI};
    }, [quality, sc]);
    await c.close(); return r;
  };
  const FF = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:140.0) Gecko/20100101 Firefox/140.0';
  let r = await joue(FF, 'auto', {avant:4.2, ms:3000, vain:true}); ok(!r.ui && r.n === 1 && r.quand[0] < 2.5, `pendant l'attente de 45 s : refait en ${r.quand[0]} s`);
  r = await joue(FF, 'auto', {avant:4.2, ms:3000, use:true, vain:true}); ok(r.n === 1, `après 6 réparations : encore refait (${r.n})`);
  r = await joue(FF, 'haute', {avant:4.2, ms:3000}); ok(r.n === 1, `en qualité Haute : refait (${r.n})`);
  r = await joue(FF, 'haute', {avant:4.2, ms:60000}); ok(r.n >= 3 && r.n <= 5, `PC occupé une minute : essais espacés, pas de boucle (${r.quand.join(' ; ')} s)`);
  r = await joue(FF, 'haute', {avant:36, ms:20000}); ok(r.n === 0, `PC lent depuis le début : rien n'est refait (${r.n})`);
  r = await joue('', 'haute', {avant:4.2, ms:20000}); ok(r.n === 0, `hors de Firefox : rien n'est refait (${r.n})`);
  r = await joue(FF, 'auto', {avant:4.2, ms:6000, use:true, menu:true, lent:22.7}); ok(r.ui && r.n >= 1, `boutique à 44 images/s, après 6 réparations : refaite (${r.n}, menu ${r.ui})`);
  r = await joue(FF, 'haute', {avant:16.7, ms:20000, lent:17}); ok(r.n === 0, `écran à 60 Hz : rien n'est refait (${r.n})`);
  await b.close(); process.exit(rate ? 1 : 0);
})();
