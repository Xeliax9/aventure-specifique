// mesure le coût de step()/render() le long d'une salle (téléportation de start à la porte)
const { chromium } = require(process.env.PW || require('path').resolve(__dirname, '../../../node_modules/playwright'));
const url = require('url');
const [VW, VH] = (process.env.SIZE || '1280x720').split('x').map(Number);
const GPU = !!process.env.GPU;
const rooms = process.argv.slice(2);   // "ci:ri"
(async () => {
  const args = ['--enable-precise-memory-info', '--js-flags=--expose-gc'];
  if(GPU) args.push('--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--use-angle=d3d11', '--enable-accelerated-2d-canvas');
  const b = await chromium.launch({args});
  const ctx = await b.newContext({viewport:{width:VW, height:VH}});
  await ctx.addInitScript(() => {
    Object.defineProperty(navigator, 'getGamepads', {configurable:true, value:() => [null, null, null, null]});
    window.requestAnimationFrame = () => 0;
    window.__cv = 0;
    const ce = document.createElement; document.createElement = function(t){ if(String(t).toLowerCase() === 'canvas') window.__cv++; return ce.apply(this, arguments); };
    window.__count = false; window.__calls = {};
    const P = CanvasRenderingContext2D.prototype;
    for(const m of ['save', 'fill', 'stroke', 'drawImage', 'fillRect', 'fillText', 'createLinearGradient', 'createRadialGradient', 'clip', 'arc', 'lineTo']){
      const f = P[m]; P[m] = function(){ if(window.__count) window.__calls[m] = (window.__calls[m] || 0) + 1; return f.apply(this, arguments); };
    }
    for(const k of ['shadowBlur', 'filter']){
      const d = Object.getOwnPropertyDescriptor(P, k);
      Object.defineProperty(P, k, {get:d.get, set(v){ if(window.__count && v && v !== 'none') window.__calls[k] = (window.__calls[k] || 0) + 1; d.set.call(this, v); }, configurable:true});
    }
  });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(url.pathToFileURL(process.env.GAME || require('path').resolve(__dirname, '../../../dist/aventure.html')).href);
  await p.waitForTimeout(600);
  for(const spec of rooms){
    const [ci, ri] = spec.split(':').map(Number);
    const r = await p.evaluate(({ci, ri, N}) => {
      autoQuality = () => {}; RES_K = 1; fitCanvas();
      input.left = input.right = input.jumpHeld = input.up = input.down = false;
      newRun(ci); if(ri) loadRoom(ci, ri);
      fade = 0; fadeDir = 0; pendingAction = null; setState('play');
      if(typeof finishCine === 'function' && cine) finishCine();
      bannerT = 0; lives = 99; bossDemo = null; talk = null;
      if(chapter.bonus){ timerRunning = true; }
      window.hurt = () => {}; window.killPlayer = () => {}; window.die = () => {}; window.srDeath = () => {};
      const tiny = document.createElement('canvas').getContext('2d', {willReadFrequently:true});
      const flush = () => { tiny.drawImage(canvas, 0, 0, 1, 1); tiny.getImageData(0, 0, 1, 1); };
      const s0 = {x:room.start.x, y:room.start.y};
      const d = door ? {x:door.x, y:door.y + door.h - player.h} : {x:room.w - 60, y:room.start.y};
      const marks = [0, 0.25, 0.5, 0.8, 1], out = [];
      const buckets = marks.map(() => ({st:[], rj:[], rf:[]}));
      const cv0 = __cv;
      const lens = () => ({particles:particles.length, bullets:bullets.length, shots:shots.length, popups:popups.length, flyers:flyers.length, ambient:ambient.length,
        enemies:enemies.length, bats:bats.length, ghosts:player.ghosts.length, srGhost:srun.ghost.length, fires:fires.length, collected:collected.size,
        BANDS:BANDS.size, bandTiles:[...BANDS.values()].reduce((a, q) => a + q.tiles.length, 0), PL_TILE_PX:Math.round(PL_TILE_PX / 1e6 * 10) / 10,
        bakedPlat:platforms.filter(q => q._spr && !q._spr.fail).length, failPlat:platforms.filter(q => q._spr && q._spr.fail).length,
        bigTiles:platforms.reduce((a, q) => a + (q._spr && q._spr.tiles ? q._spr.tiles.size : 0), 0),
        GLOW:GLOW_SPR.size, VIG:VIG_SPR.size, CLOUD:CLOUD_SPR.size, FAR:FAR_STRIPS.size, LAYERS:LAYERS.size, canvases:__cv - cv0,
        heapMB:Math.round(performance.memory.usedJSHeapSize / 1e5) / 10});
      const at = t => ({x:s0.x + (d.x - s0.x) * t, y:s0.y + (d.y - s0.y) * t});
      for(let i = 0; i <= N; i++){
        const t = i / N, q = at(t);
        player.x = q.x; player.y = q.y; player.vx = 0; player.vy = 0; player.dead = false; player.invuln = 60; lives = 99;
        let a = performance.now(); step(); const st = performance.now() - a;
        if(state !== 'play'){ state = 'play'; } player.dead = false; respawnT = 0; talk = null; cine = null; bossDemo = null;
        a = performance.now(); render(0.5); const rj = performance.now() - a; flush(); const rf = performance.now() - a;
        // seau : ±4 % autour de chaque repère
        marks.forEach((m, k) => { if(Math.abs(t - m) <= 0.04){ buckets[k].st.push(st); buckets[k].rj.push(rj); buckets[k].rf.push(rf); } });
        marks.forEach((m, k) => {
          if(Math.round(t * N) === Math.round(m * N)){
            window.__calls = {}; window.__count = true; render(0.5); window.__count = false;
            if(window.gc) window.gc();
            out[k] = {mark:m, camX:Math.round(camX), camY:Math.round(camY), ...lens(), calls:{...window.__calls}};
          }
        });
      }
      const med = q => { const c = [...q].sort((x, y) => x - y); return c.length ? c[c.length >> 1] : 0; };
      const p95 = q => { const c = [...q].sort((x, y) => x - y); return c.length ? c[Math.floor(c.length * 0.95)] : 0; };
      out.forEach((o, k) => { o.step = +med(buckets[k].st).toFixed(3); o.renderJS = +med(buckets[k].rj).toFixed(2); o.render = +med(buckets[k].rf).toFixed(2); o.renderP95 = +p95(buckets[k].rf).toFixed(2); });
      return {room:`${ci}:${ri} ${room.name} ${room.w}x${room.h}`, canvas:`${canvas.width}x${canvas.height}`, out};
    }, {ci, ri, N:+(process.env.N || 1000)});
    console.log(`\n== ${r.room} (canvas ${r.canvas})`);
    for(const o of r.out){
      const {mark, calls, ...rest} = o;
      console.log(`${String(Math.round(mark * 100)).padStart(3)}% step ${o.step} | render js ${o.renderJS} | render+flush ${o.render} (p95 ${o.renderP95}) | cam ${o.camX},${o.camY}`);
      console.log('     ' + Object.entries(rest).filter(([k]) => !['step', 'renderJS', 'render', 'renderP95', 'camX', 'camY'].includes(k)).map(([k, v]) => k + '=' + v).join(' '));
      console.log('     appels: ' + Object.entries(calls).map(([k, v]) => k + '=' + v).join(' '));
    }
  }
  errs.slice(0, 5).forEach(e => console.log('ERREUR ' + e));
  await b.close();
})();
