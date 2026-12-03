// v63 (perf) : la vraie fin du chapitre 1 avec la vraie boucle (porte → indice de la suite → résultats) : images par
// seconde mesurées par la page, durée de render, stateT, capture d'écran. node outils/perf/audit/fin_chapitre.js [l] [h] [dsf]
const ROOT = require('path').resolve(__dirname, '../../..');
const { chromium } = require(process.env.PW || ROOT + '/node_modules/playwright');
const GAME = require('url').pathToFileURL(process.env.GAME || ROOT + '/dist/aventure.html').href;
const VW = +(process.argv[2] || 2100), VH = +(process.argv[3] || 1300), DSF = +(process.argv[4] || 1);
(async () => {
  const b = await chromium.launch({args:process.env.GPU ? ['--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--use-angle=d3d11', '--enable-accelerated-2d-canvas'] : []});
  const ctx = await b.newContext({viewport:{width:VW, height:VH}, deviceScaleFactor:DSF});
  await ctx.addInitScript(() => Object.defineProperty(navigator, 'getGamepads', {configurable:true, value:() => [null, null, null, null]}));
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(GAME); await p.waitForTimeout(700);
  await p.evaluate(teaserSeen => {
    window.__R = [];
    const r0 = render; render = a => { const t = performance.now(); r0(a); __R.push({t, ms:performance.now() - t, st:state, sT:stateT, tz:!!(clearInfo && clearInfo.teaser), cw:canvas.width}); };
    if(teaserSeen){ save.teaserSeen = {0:true}; }
    newRun(0); loadRoom(0, 3); fade = 0; fadeDir = 0; pendingAction = null; setState('play'); if(cine) finishCine(); bannerT = 0;
    chCoins = 7;
  }, !!process.env.SEEN);
  await p.waitForTimeout(500);
  await p.evaluate(() => { startExit(); });
  const marks = [], t0 = Date.now();
  // pas de capture d'écran pendant la mesure (elle bloque la page plusieurs secondes en rendu logiciel)
  for(let k = 0; k < 8; k++){
    await p.waitForTimeout(1000);
    const s = await p.evaluate(() => {
      const now = performance.now(), A = __R.filter(f => f.t > now - 500);
      const med = q => { const c = q.map(f => f.ms).sort((x, y) => x - y); return c.length ? +c[c.length >> 1].toFixed(2) : 0; };
      return {state, stateT, teaser:!!(clearInfo && clearInfo.teaser), fps:A.length * 2, renderMed:med(A), renderMax:+Math.max(0, ...A.map(f => f.ms)).toFixed(1), canvas:canvas.width, ui:CANVAS_UI, fadeDir};
    });
    marks.push({s:k + 1, wall:Date.now() - t0, ...s});
  }
  await p.screenshot({path:ROOT + `/../fin_chapitre_${VW}_${DSF}.png`});
  marks.forEach(m => console.log(JSON.stringify(m)));
  if(errs.length) console.log('ERREURS', errs);
  await b.close();
})();
