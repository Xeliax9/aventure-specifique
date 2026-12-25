// Temps passé par le fil principal à programmer la musique, en vrai (contexte audio qui joue), par seconde de musique.
// usage : node outils/perf/musique_tick.js avant.html après.html
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const b = await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
  for(const f of process.argv.slice(2)){
    const p = await b.newPage(); await p.goto(require('url').pathToFileURL(path.resolve(f)).href + '?skipIntro=1'); await p.waitForTimeout(500); await p.mouse.click(300, 300); await p.waitForTimeout(1500);
    console.log(path.basename(f), await p.evaluate(async () => {
      const r = {}; window.requestAnimationFrame = () => 0;
      for(const id of ['hills', 'night', 'escape', 'boss']){
        const q = musStart(id); let ms = 0, mx = 0; const t0 = ac.currentTime;
        while(ac.currentTime < t0 + 6){ const a = performance.now(); musSchedule(q, ac.currentTime); const d = performance.now() - a; ms += d; mx = Math.max(mx, d); await new Promise(z => setTimeout(z, 50)); }
        q.out.disconnect(); r[id] = `${(ms / 6).toFixed(2)} ms/s, pire ${mx.toFixed(1)} ms`;
      }
      return r;
    }));
    await p.close();
  }
  await b.close();
})();
