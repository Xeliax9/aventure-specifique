// v0.10 : deux versions du jeu, salle par salle, dans le même navigateur : même parcours, même hasard.
//   node outils/perf/audit/ab.js avant.html apres.html [2560x1440] [salles « ci:ri » séparées par des virgules | toutes]
// 1. image : PIXELS=12 vues par salle (défaut 8) comparées pixel par pixel (écart maximal, part des pixels à plus de 8 et 24/255) ;
// 2. temps : MANCHES=4 passages alternés avant / après (render + GPU) : médiane et 95 % de chaque version ;
// Variables : GPU=1 (vraie carte graphique), SANS_TEMPS=1, SANS_PIXELS=1, DIFF=dossier (images différentes écrites : avant, après).
const { chromium } = require(process.env.PW || 'playwright');
const path = require('path'), url = require('url'), fs = require('fs'), E = process.env;
const [A, B, size = '2560x1440', which = 'toutes'] = process.argv.slice(2);
const [VW, VH] = size.split('x').map(Number), NPX = +(E.PIXELS || 8), RUNS = +(E.MANCHES || 4);
(async () => {
  const b = await chromium.launch({channel:'chromium', args:E.GPU ? ['--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--use-angle=d3d11', '--enable-accelerated-2d-canvas'] : ['--disable-gpu']});
  const errs = [], pages = [];
  for(const f of [A, B]){
    const c = await b.newContext({viewport:{width:VW, height:VH}}), p = await c.newPage(); p.on('pageerror', e => errs.push(path.basename(f) + ' ' + e.message));
    await p.addInitScript(() => {
      Object.defineProperty(navigator, 'getGamepads', {configurable:true, value:() => [null, null, null, null]});
      window.requestAnimationFrame = () => 0;
      let s = 1; Math.random = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; window.__seed = v => { s = v; };
      const now = performance.now.bind(performance); window.__now = now; window.__fige = false; performance.now = () => window.__fige ? 1000 : now();   // temps figé : toutes les cuissons tiennent dans le budget
    });
    await p.goto(url.pathToFileURL(path.resolve(f)).href); await p.waitForTimeout(700);
    await p.evaluate(() => {
      autoQuality = () => {}; RES_K = 1; canvasModeSync(false); fitCanvas();
      window.hurt = window.killPlayer = window.die = window.startExit = () => {};
      const tiny = document.createElement('canvas').getContext('2d', {willReadFrequently:true});
      window.__flush = () => { tiny.drawImage(canvas, 0, 0, 1, 1); tiny.getImageData(0, 0, 1, 1); };
      window.__entre = (ci, ri) => {
        __seed(ci * 100 + ri + 7); frame = 5000; stateT = 0; for(const k in input) input[k] = false;
        newRun(ci); if(ri) loadRoom(ci, ri);
        fade = 0; fadeDir = 0; pendingAction = null; setState('play'); if(cine) finishCine(); cine = null; phaseT = 0;
        bannerT = 0; lives = 99; bossDemo = null; talk = null; hasDJ = canShoot = true; timerRunning = true; toast.t = 0;
        window.__s0 = {x:room.start.x, y:room.start.y}; window.__d = door ? {x:door.x, y:door.y + door.h - player.h} : {x:room.w - 60, y:room.start.y};
      };
      window.__pas = (i, n) => {
        __seed(i * 131 + 17);   // même hasard à chaque étape, même si une version en a tiré plus ou moins à l'image d'avant
        const t = i / n, s0 = __s0, d = __d;
        if(room.boss){
          player.x = room.w / 2 + Math.sin(i * 0.03) * 220; if(i % 50 === 0) input.jumpPressed = true; if(i % 24 === 5) input.shootPressed = true;
          player.facing = boss && boss.x > player.x ? 1 : -1; if(player.y > room.h) player.y = s0.y;
          if(boss && boss.alive && !boss.dying && i > 60 && i % 45 === 0){ boss.inv = 0; boss.shieldT = 0; bossDamage(); }
        } else {
          player.x = s0.x + (d.x - s0.x) * t; player.y = s0.y + (d.y - s0.y) * t; player.vx = 3; player.vy = 0;
          if(room.h > H + 60 && Math.abs(d.y - s0.y) < 200) player.y = (room.h - 80) * (0.5 + 0.45 * Math.sin(i * 0.05));
          if(i % 24 === 5) input.shootPressed = true;
        }
        player.dead = false; player.invuln = 60; lives = 99; talk = null; if(state !== 'play') setState('play'); fade = fadeDir = 0; pendingAction = null;
        step(); __seed(i * 77 + 5);
      };
    });
    pages.push(p);
  }
  const cmp = await (await b.newContext()).newPage();
  const rooms = await pages[0].evaluate(() => CHAPTERS.flatMap((c, ci) => c.rooms.map((r, ri) => ({ci, ri, boss:!!r.boss, name:r.name || ''}))));
  const med = v => [...v].sort((x, y) => x - y)[v.length >> 1], tot = [0, 0];
  for(const r of rooms.filter(r => which === 'toutes' || which.split(',').includes(r.ci + ':' + r.ri))){
    let line = `${r.ci}:${r.ri} ${r.name.slice(0, 20)}`.padEnd(25);
    if(!E.SANS_PIXELS){
      const shots = [];
      for(const p of pages) shots.push(await p.evaluate(({r, n}) => {
        __fige = true; __entre(r.ci, r.ri); const N = r.boss ? 600 : 200, out = [];
        for(let i = 0; i <= N; i++){ __pas(i, N); if(i % Math.floor(N / n) === Math.floor(N / n) - 1){ render(0.5); render(0.5); out.push(canvas.toDataURL('image/png')); } else if(i % 4 === 0) render(0.5); }
        __fige = false; return out;
      }, {r, n:NPX}));
      let max = 0, p8 = 0, p24 = 0, worst = -1;
      for(let i = 0; i < shots[0].length; i++){
        if(shots[0][i] === shots[1][i]) continue;
        const q = await cmp.evaluate(async ([a, c]) => {
          const im = await Promise.all([a, c].map(s => new Promise(ok => { const m = new Image(); m.onload = () => ok(m); m.src = s; }))), D = im.map(m => { const k = document.createElement('canvas'); k.width = m.width; k.height = m.height; const g = k.getContext('2d', {willReadFrequently:true}); g.drawImage(m, 0, 0); return g.getImageData(0, 0, m.width, m.height).data; });
          let max = 0, a8 = 0, a24 = 0, box = [1e9, 1e9, -1, -1]; const w = im[0].width;
          for(let i = 0; i < D[0].length; i += 4){ const d = Math.max(Math.abs(D[0][i] - D[1][i]), Math.abs(D[0][i + 1] - D[1][i + 1]), Math.abs(D[0][i + 2] - D[1][i + 2])); if(d > max) max = d; if(d > 8) a8++; if(d > 24){ a24++; const x = i / 4 % w, y = Math.floor(i / 4 / w); box = [Math.min(box[0], x), Math.min(box[1], y), Math.max(box[2], x), Math.max(box[3], y)]; } }
          const n = D[0].length / 400; return {max, p8:a8 / n, p24:a24 / n, box};
        }, [shots[0][i], shots[1][i]]);
        if(q.max > max){ max = q.max; worst = i; r.box = q.box; } p8 = Math.max(p8, q.p8); p24 = Math.max(p24, q.p24);
        if(E.DIFF && q.p24 > 0){ fs.mkdirSync(E.DIFF, {recursive:true}); shots.forEach((s, k) => fs.writeFileSync(path.join(E.DIFF, `${r.ci}-${r.ri}-${i}-${k ? 'apres' : 'avant'}.png`), Buffer.from(s[i].split(',')[1], 'base64'))); }
      }
      line += ` écart max ${String(max).padStart(3)}  >8 : ${p8.toFixed(4)} %  >24 : ${p24.toFixed(4)} %${worst >= 0 ? ` (vue ${worst}${p24 ? ', zone ' + r.box : ''})` : ' IDENTIQUE'}`;
    }
    if(!E.SANS_TEMPS){
      const T = [[], []], J = [[], []];
      for(let k = 0; k < RUNS; k++) for(const w of k % 2 ? [1, 0] : [0, 1]){
        const q = await pages[w].evaluate(r => { __entre(r.ci, r.ri); const N = 100, t = [], j = [];
          for(let i = 0; i <= N; i++){ __pas(i, N); const a = __now(); render(0.5); const m = __now(); __flush(); if(i > 12){ t.push(__now() - a); j.push(m - a); } } return {t, j}; }, r);
        T[w].push(...q.t); J[w].push(...q.j);
      }
      const s = T.map(v => v.sort((x, y) => x - y)), p95 = v => v[Math.floor(v.length * 0.95)], m0 = med(s[0]), m1 = med(s[1]);
      tot[0] += m0; tot[1] += m1;
      line += ` | image ${m0.toFixed(2)} → ${m1.toFixed(2)} ms (${((m1 / m0 - 1) * 100).toFixed(0)} %), 95 % ${p95(s[0]).toFixed(1)} → ${p95(s[1]).toFixed(1)}, js ${med(J[0]).toFixed(2)} → ${med(J[1]).toFixed(2)}`;
    }
    console.log(line);
  }
  if(tot[0]) console.log(`Somme des médianes : ${tot[0].toFixed(1)} → ${tot[1].toFixed(1)} ms (${((tot[1] / tot[0] - 1) * 100).toFixed(1)} %)`);
  errs.slice(0, 5).forEach(e => console.log('ERREUR ' + e));
  await b.close();
})();
