// Images par seconde sur un petit PC simulé (sans carte graphique, processeur ralenti ×4, 1366 × 768) : deux versions jouées
// tour à tour, même qualité imposée (RES_K 0,45, effets légers), par la vraie boucle du jeu.
//   node outils/perf/fluide.js avant.html apres.html 0:0,3:3 [tours] [k]
// Pour chaque salle : img/s (médiane des tours), et le temps du fil principal par image (dessin, pixels et étapes compris).
const {chromium} = require('playwright'), path = require('path'), url = require('url');
const [fa, fb, rs, tours = 3, k = 0.45] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({args:['--disable-gpu']}), P = [];
  for(const f of [fa, fb]){
    const ctx = await b.newContext({viewport:{width:1366, height:768}}), p = await ctx.newPage(); p.on('pageerror', e => console.log('ERREUR', f, e.message));
    await p.goto(url.pathToFileURL(path.resolve(f)).href + '?skipIntro=1'); await p.waitForTimeout(700);
    const c = await ctx.newCDPSession(p); await c.send('Performance.enable');
    await p.evaluate(() => { window.__raf = requestAnimationFrame; window.requestAnimationFrame = f => { window.__f = f; if(window.__on) __raf(f); }; });
    P.push({p, c});
  }
  const med = a => a.sort((x, y) => x - y)[a.length >> 1], met = async c => Object.fromEntries((await c.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]));
  for(const r of rs.split(',')){
    const [ci, ri] = r.split(':').map(Number), R = [[], []], T = [[], []];
    for(const {p, c} of P){
      await p.evaluate(([ci, ri, k]) => {
        window.hurt = window.killPlayer = window.die = () => {}; SET.quality = 'haute'; save.demoSeen = {slime:1, swoop:1, arena:1, ascent:1};
        newRun(ci); loadRoom(ci, ri); fade = 0; fadeDir = 0; setState('play'); if(cine) finishCine(); cine = null; bannerT = 0; talk = null; bossDemo = null; RES_K = k; LITE = true; fitCanvas();
      }, [ci, ri, +k]);
    }
    for(let t = 0; t < +tours; t++) for(const j of t % 2 ? [1, 0] : [0, 1]){
      const {p, c} = P[j]; await p.bringToFront(); await c.send('Emulation.setCPUThrottlingRate', {rate:+(process.env.R||4)});
      await p.evaluate(() => { __on = true; loopReset(); __raf(__f); }); await p.waitForTimeout(700);
      const n0 = await p.evaluate(() => { window.__n = 0; if(!window.__r0){ __r0 = render; render = a => { __n++; __r0(a); }; } __n = 0; return performance.now(); }), m0 = await met(c);
      await p.waitForTimeout(1500);
      const m1 = await met(c), [n1, n] = await p.evaluate(() => [performance.now(), __n]);
      await p.evaluate(() => { __on = false; }); await c.send('Emulation.setCPUThrottlingRate', {rate:1});
      R[j].push(n * 1000 / (n1 - n0)); T[j].push((m1.TaskDuration - m0.TaskDuration) * 1000 / n);
    }
    console.log(r.padEnd(5), `img/s ${med(R[0]).toFixed(0)} → ${med(R[1]).toFixed(0)}   fil principal ${med(T[0]).toFixed(1)} → ${med(T[1]).toFixed(1)} ms/image`);
  }
  await b.close();
})();
