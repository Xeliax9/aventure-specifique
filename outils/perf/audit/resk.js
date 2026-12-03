// coût d'un changement de RES_K (qualité automatique) et effet sur le budget des tuiles de plateformes
const { chromium } = require(process.env.PW || require('path').resolve(__dirname, '../../../node_modules/playwright'));
const [VW, VH] = (process.env.SIZE || '2560x1440').split('x').map(Number);
(async () => {
  const b = await chromium.launch({args:['--enable-precise-memory-info', '--js-flags=--expose-gc', ...(process.env.GPU ? ['--ignore-gpu-blocklist','--enable-gpu-rasterization','--use-angle=d3d11','--enable-accelerated-2d-canvas'] : [])]});
  const ctx = await b.newContext({viewport:{width:VW, height:VH}});
  await ctx.addInitScript(() => { Object.defineProperty(navigator, 'getGamepads', {configurable:true, value:() => [null, null, null, null]}); window.requestAnimationFrame = () => 0;
    window.__cv = 0; const ce = document.createElement; document.createElement = function(t){ if(String(t).toLowerCase() === 'canvas') window.__cv++; return ce.apply(this, arguments); };
    window.__ds = 0; });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(require('url').pathToFileURL(process.env.GAME || require('path').resolve(__dirname, '../../../dist/aventure.html')).href);
  await p.waitForTimeout(600);
  for(const spec of process.argv.slice(2)){
    const [ci, ri, frac] = spec.split(':').map(Number);
    const r = await p.evaluate(({ci, ri, frac}) => {
      const aq = autoQuality; autoQuality = () => {}; RES_K = 1; CANVAS_UI = false; fitCanvas();
      // compte les appels de drawSolid / drawWall (dessin complet d'une plateforme, hors cache)
      const dS = drawSolid, dW = drawWall; window.__ds = 0;
      drawSolid = function(){ if(PL_PASS === 0) __ds++; return dS.apply(this, arguments); };
      drawWall = function(){ if(PL_PASS === 0) __ds++; return dW.apply(this, arguments); };
      newRun(ci); if(ri) loadRoom(ci, ri);
      fade = 0; fadeDir = 0; pendingAction = null; setState('play'); if(cine) finishCine(); bannerT = 0; lives = 99; bossDemo = null; talk = null;
      const tiny = document.createElement('canvas').getContext('2d', {willReadFrequently:true});
      const flush = () => { tiny.drawImage(canvas, 0, 0, 1, 1); tiny.getImageData(0, 0, 1, 1); };
      const d = door ? {x:door.x, y:door.y + door.h - player.h} : {x:room.w - 60, y:room.start.y};
      const pos = t => ({x:room.start.x + (d.x - room.start.x) * t, y:room.start.y + (d.y - room.start.y) * t});
      const frameAt = t => { const q = pos(t); player.x = q.x; player.y = q.y; player.vx = player.vy = 0; player.dead = false; player.invuln = 60;
        step(); if(state !== 'play') state = 'play'; cine = null; talk = null; bossDemo = null;
        __ds = 0; const a = performance.now(); render(0.5); flush(); return {ms:performance.now() - a, full:__ds}; };
      const med = q => { const c = [...q].sort((x, y) => x - y); return c[c.length >> 1]; };
      const log = [];
      // 1) traversée complète à RES_K = 1 (toutes les tuiles cuites)
      for(let i = 0; i <= 300; i++) frameAt(i / 300 * frac);
      const steady = () => { const q = []; let full = 0; for(let i = 0; i < 20; i++){ const f = frameAt(frac); q.push(f.ms); full = f.full; } return {med:+med(q).toFixed(1), full}; };
      log.push({k:RES_K, canvas:canvas.width, PL_TILE_MB:+(PL_TILE_PX / 1e6).toFixed(1), ...steady()});
      // 2) la qualité baisse de 3 crans puis remonte (ce que fait autoQuality), à chaque fois on rejoue une traversée
      for(const k of [0.85, 0.7225, 0.614, 0.7225, 0.85, 1]){
        const cv0 = __cv;
        RES_K = k; fitCanvas();
        const first = frameAt(frac);
        let worst = first.ms;
        for(let i = 0; i <= 300; i++){ const f = frameAt(i / 300 * frac); worst = Math.max(worst, f.ms); }
        if(window.gc) gc();
        log.push({k, canvas:canvas.width, firstFrame:+first.ms.toFixed(1), worstDuringTraversal:+worst.toFixed(1), newCanvases:__cv - cv0, PL_TILE_MB:+(PL_TILE_PX / 1e6).toFixed(1), heapMB:+(performance.memory.usedJSHeapSize / 1e6).toFixed(1), ...steady()});
      }
      drawSolid = dS; drawWall = dW; autoQuality = aq;
      return {room:`${ci}:${ri} ${room.name}`, log};
    }, {ci, ri, frac:isNaN(frac) ? 1 : frac});
    console.log(`\n== ${r.room}`);
    r.log.forEach(l => console.log(JSON.stringify(l)));
  }
  errs.slice(0, 5).forEach(e => console.log('ERREUR ' + e));
  await b.close();
})();
