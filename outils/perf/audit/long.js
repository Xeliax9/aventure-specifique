// test long : MIN minutes simulées dans une salle, XELIAX immobile qui tire sans arrêt (invulnérable)
const { chromium } = require(process.env.PW || require('path').resolve(__dirname, '../../../node_modules/playwright'));
const url = require('url');
const [ci, ri] = (process.argv[2] || '8:0').split(':').map(Number);
const MIN = +(process.env.MIN || 5);
(async () => {
  const b = await chromium.launch({args:['--enable-precise-memory-info', '--js-flags=--expose-gc', ...(process.env.GPU ? ['--ignore-gpu-blocklist','--enable-gpu-rasterization','--use-angle=d3d11','--enable-accelerated-2d-canvas'] : [])]});
  const ctx = await b.newContext({viewport:{width:1280, height:720}});
  await ctx.addInitScript(() => { Object.defineProperty(navigator, 'getGamepads', {configurable:true, value:() => [null, null, null, null]}); window.requestAnimationFrame = () => 0;
    window.__cv = 0; const ce = document.createElement; document.createElement = function(t){ if(String(t).toLowerCase() === 'canvas') window.__cv++; return ce.apply(this, arguments); }; });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(url.pathToFileURL(process.env.GAME || require('path').resolve(__dirname, '../../../dist/aventure.html')).href);
  await p.waitForTimeout(600);
  await p.evaluate(({ci, ri, X}) => {
    autoQuality = () => {}; RES_K = 1; fitCanvas();
    newRun(ci); if(ri) loadRoom(ci, ri);
    fade = 0; fadeDir = 0; pendingAction = null; setState('play'); if(cine) finishCine(); bannerT = 0; lives = 99; bossDemo = null; talk = null;
    canShoot = true; hasDJ = true; hasDash = true;
    if(chapter.bonus) timerRunning = true;
    window.__pos = {x:X == null ? room.start.x : X, y:room.start.y};
    window.__tiny = document.createElement('canvas').getContext('2d', {willReadFrequently:true});
  }, {ci, ri, X:process.env.X ? +process.env.X : null});
  const chunks = MIN * 2;   // une mesure toutes les 30 s simulées
  console.log(`salle ${ci}:${ri}, ${MIN} min simulées (step à chaque image, render 1 image sur 3)`);
  for(let c = 0; c <= chunks; c++){
    const r = await p.evaluate(({first}) => {
      const st = [], rf = [];
      const F = first ? 1 : 1800;
      for(let i = 0; i < F; i++){
        player.x = __pos.x; player.y = __pos.y; player.vx = 0; player.dead = false; player.invuln = 60; lives = 99;
        // tir toutes les 12 images, demi-tour toutes les 240, saut toutes les 90
        input.shootPressed = frame % 12 === 0; if(frame % 240 === 0) player.facing = -(player.facing || 1);
        input.jumpPressed = frame % 90 === 0; input.dashPressed = frame % 150 === 0;
        let a = performance.now(); step(); st.push(performance.now() - a);
        if(state !== 'play') state = 'play'; respawnT = 0; talk = null; cine = null; bossDemo = null;
        if(i % 3 === 0){ a = performance.now(); render(0.5); __tiny.drawImage(canvas, 0, 0, 1, 1); __tiny.getImageData(0, 0, 1, 1); rf.push(performance.now() - a); }
      }
      if(window.gc) window.gc();
      const med = q => { const c = [...q].sort((x, y) => x - y); return c.length ? c[c.length >> 1] : 0; };
      const mx = q => q.length ? Math.max(...q) : 0;
      return {min:+(frame / 3600).toFixed(1), step:+med(st).toFixed(3), stepMax:+mx(st).toFixed(1), render:+med(rf).toFixed(2), renderMax:+mx(rf).toFixed(1),
        particles:particles.length, bullets:bullets.length, shots:shots.length, popups:popups.length, flyers:flyers.length, ghosts:player.ghosts.length,
        enemiesAlive:enemies.filter(e => e.alive).length, batsAlive:bats.filter(e => e.alive).length, srGhost:srun.ghost.length, canvases:__cv,
        BANDS:BANDS.size, GLOW:GLOW_SPR.size, CLOUD:CLOUD_SPR.size, score, heapMB:+(performance.memory.usedJSHeapSize / 1e6).toFixed(2), nodes:document.getElementsByTagName('*').length};
    }, {first:c === 0});
    console.log(JSON.stringify(r));
  }
  errs.slice(0, 5).forEach(e => console.log('ERREUR ' + e));
  await b.close();
})();
