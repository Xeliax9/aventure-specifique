// budget des tuiles épuisé (PL_TILE_PX > PL_TILE_MAX) : coût du rendu le long de la salle, comparé au budget normal
const { chromium } = require(process.env.PW || require('path').resolve(__dirname, '../../../node_modules/playwright'));
const [VW, VH] = (process.env.SIZE || '2560x1440').split('x').map(Number);
(async () => {
  const args = ['--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--use-angle=d3d11', '--enable-accelerated-2d-canvas'];
  const b = await chromium.launch({args: process.env.GPU ? args : []});
  const ctx = await b.newContext({viewport:{width:VW, height:VH}});
  await ctx.addInitScript(() => { Object.defineProperty(navigator, 'getGamepads', {configurable:true, value:() => [null, null, null, null]}); window.requestAnimationFrame = () => 0; });
  const p = await ctx.newPage();
  await p.goto(require('url').pathToFileURL(process.env.GAME || require('path').resolve(__dirname, '../../../dist/aventure.html')).href);
  await p.waitForTimeout(600);
  for(const spec of process.argv.slice(2)){
    const [ci, ri] = spec.split(':').map(Number);
    for(const exhausted of [false, true]){
      const r = await p.evaluate(({ci, ri, exhausted}) => {
        autoQuality = () => {}; RES_K = 1; CANVAS_UI = false; fitCanvas();
        window.hurt = () => {}; window.killPlayer = () => {}; window.die = () => {}; window.srDeath = () => {};
        let full = 0; const dS = drawSolid, dW = drawWall;
        drawSolid = function(){ if(PL_PASS === 0) full++; return dS.apply(this, arguments); };
        drawWall = function(){ if(PL_PASS === 0) full++; return dW.apply(this, arguments); };
        newRun(ci); if(ri) loadRoom(ci, ri);
        fade = 0; fadeDir = 0; pendingAction = null; setState('play'); if(cine) finishCine(); bannerT = 0; lives = 99; bossDemo = null; talk = null;
        const tiny = document.createElement('canvas').getContext('2d', {willReadFrequently:true});
        const flush = () => { tiny.drawImage(canvas, 0, 0, 1, 1); tiny.getImageData(0, 0, 1, 1); };
        const d = door ? {x:door.x, y:door.y + door.h - player.h} : {x:room.w - 60, y:room.start.y};
        const out = [], N = 300, marks = [0, 0.25, 0.5, 0.8, 0.95], bk = marks.map(() => ({js:[], f:[], full:0}));
        const R = room;
        for(let i = 0; i <= N; i++){
          const t = i / N * 0.95;
          player.x = room.start.x + (d.x - room.start.x) * t; player.y = room.start.y + (d.y - room.start.y) * t; player.vx = player.vy = 0; player.dead = false;
          step(); if(state !== 'play') state = 'play'; cine = null; talk = null; bossDemo = null;
          if(exhausted){ PL_TILE_ROOM = room; PL_TILE_PX = 6e7; }   // ce qui arrive après 2 ou 3 changements de RES_K dans une grande salle
          full = 0;
          let a = performance.now(); render(0.5); const js = performance.now() - a; flush(); const f = performance.now() - a;
          marks.forEach((m, k) => { if(Math.abs(t - m) <= 0.04){ bk[k].js.push(js); bk[k].f.push(f); bk[k].full = Math.max(bk[k].full, full); } });
        }
        drawSolid = dS; drawWall = dW;
        const med = q => { const c = [...q].sort((x, y) => x - y); return c.length ? +c[c.length >> 1].toFixed(2) : 0; };
        return {room:R.name, canvas:canvas.width, rows:marks.map((m, k) => `${Math.round(m * 100)}% js ${med(bk[k].js)} ms, image ${med(bk[k].f)} ms, plateformes dessinées en entier ${bk[k].full}`)};
      }, {ci, ri, exhausted});
      console.log(`\n== ${spec} ${r.room} canvas ${r.canvas} — budget ${exhausted ? 'ÉPUISÉ' : 'normal'}`);
      r.rows.forEach(x => console.log('  ' + x));
    }
  }
  await b.close();
})();
