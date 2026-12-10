// v0.10 : toutes les salles, parcourues d'un bout à l'autre (et les boss combattus, phases comprises), image par image.
//   node outils/perf/audit/salles.js [2560x1440] [jeu.html] [salles « ci:ri » séparées par des virgules | boss | toutes]
// Variables : GPU=1 (vraie carte graphique, sinon rendu logiciel), N=nombre d'images, APPELS=1 (dégradés, canvas, clip… par
// image, rangés par fonction), PROFIL=1 (profil du processeur par salle), ALLOC=1 (octets alloués par fonction), JSON=fichier.
// Colonnes : entrée = pire image des 40 premières (cuissons comprises) ; puis render seul (js), image complète, GPU compris
// (médiane, 99 %, pire et son numéro), étape de simulation (moyenne, pire), Ko alloués par image.
const { chromium } = require(process.env.PW || 'playwright');
const path = require('path'), url = require('url'), fs = require('fs');
const [size = '2560x1440', game = path.resolve(__dirname, '../../../dist/aventure.html'), which = 'toutes'] = process.argv.slice(2);
const [VW, VH] = size.split('x').map(Number), N = +(process.env.N || 240), E = process.env;
(async () => {
  const args = ['--enable-precise-memory-info', '--js-flags=--expose-gc'];
  args.push(...(E.GPU ? ['--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--use-angle=d3d11', '--enable-accelerated-2d-canvas'] : ['--disable-gpu']));
  const b = await chromium.launch({channel:'chromium', args});
  const c = await b.newContext({viewport:{width:VW, height:VH}}), p = await c.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(appels => {
    Object.defineProperty(navigator, 'getGamepads', {configurable:true, value:() => [null, null, null, null]});
    window.requestAnimationFrame = () => 0;
    let s = 1; Math.random = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    window.__seed = v => { s = v; };
    if(!appels) return;
    window.__calls = {}; window.__on = false;
    const who = () => { const l = new Error().stack.split('\n').slice(3, 6).map(q => (q.match(/at (?:Object\.)?([\w$.]+)/) || [])[1] || '?'); return l[0] === '?' || l[0] === 'file' ? l.join('<') : l[0]; };
    const P = CanvasRenderingContext2D.prototype;
    for(const m of ['createLinearGradient', 'createRadialGradient', 'clip']){ const f = P[m]; P[m] = function(){ if(window.__on){ const k = m + ' ' + who(); __calls[k] = (__calls[k] || 0) + 1; } return f.apply(this, arguments); }; }
    for(const m of ['fill', 'stroke', 'drawImage', 'fillRect', 'save', 'fillText', 'strokeText']){ const f = P[m]; P[m] = function(){ if(window.__on) __calls[m] = (__calls[m] || 0) + 1; return f.apply(this, arguments); }; }
    const ce = document.createElement; document.createElement = function(t){ if(window.__on && String(t).toLowerCase() === 'canvas'){ const k = 'canvas ' + who(); __calls[k] = (__calls[k] || 0) + 1; } return ce.apply(this, arguments); };
  }, !!E.APPELS);
  await p.goto(url.pathToFileURL(path.resolve(game)).href); await p.waitForTimeout(700);
  const rooms = await p.evaluate(() => CHAPTERS.flatMap((c, ci) => c.rooms.map((r, ri) => ({ci, ri, boss:!!r.boss, name:r.name || ''}))));
  const list = rooms.filter(r => which === 'toutes' || (which === 'boss' ? r.boss : which.split(',').includes(r.ci + ':' + r.ri)));
  const cdp = await c.newCDPSession(p);
  if(E.PROFIL) await cdp.send('Profiler.enable');
  const out = [];
  for(const r of list){
    if(E.PROFIL){ await cdp.send('Profiler.setSamplingInterval', {interval:100}); await cdp.send('Profiler.start'); }
    if(E.ALLOC) await cdp.send('HeapProfiler.startSampling', {samplingInterval:4096, includeObjectsCollectedByMajorGC:true, includeObjectsCollectedByMinorGC:true});
    const q = await p.evaluate(({r, N}) => {
      autoQuality = () => {}; RES_K = 1; canvasModeSync(false); fitCanvas(); __seed(r.ci * 100 + r.ri + 7);
      for(const k in input) input[k] = false;
      const t00 = performance.now(); newRun(r.ci); if(r.ri) loadRoom(r.ci, r.ri); const tLoad = performance.now() - t00;
      fade = 0; fadeDir = 0; pendingAction = null; setState('play'); if(cine) finishCine(); cine = null; phaseT = 0;
      bannerT = 0; lives = 99; bossDemo = null; talk = null; hasDJ = canShoot = true; timerRunning = true;
      window.hurt = window.killPlayer = window.die = window.startExit = () => {};
      const tiny = window.__t || (window.__t = document.createElement('canvas').getContext('2d', {willReadFrequently:true}));
      const flush = () => { tiny.drawImage(canvas, 0, 0, 1, 1); tiny.getImageData(0, 0, 1, 1); };
      const s0 = {x:room.start.x, y:room.start.y}, d = door ? {x:door.x, y:door.y + door.h - player.h} : {x:room.w - 60, y:room.start.y};
      const js = [], im = [], st = [], en = [];
      if(window.gc) gc();
      const mem0 = performance.memory.usedJSHeapSize; let alloc = 0, last = mem0;
      if(window.__calls){ for(const k in __calls) delete __calls[k]; }
      const total = 40 + N * (r.boss ? 3 : 1), phases = [];
      for(let i = 0; i < total; i++){
        const t = Math.max(0, i - 40) / (total - 40);
        if(r.boss){
          player.x = room.w / 2 + Math.sin(i * 0.03) * 220; if(i % 50 === 0) input.jumpPressed = true; if(i % 24 === 5) input.shootPressed = true;
          player.facing = boss && boss.x > player.x ? 1 : -1;
          if(player.y > room.h) player.y = s0.y;
          // le boss perd ses points de vie au fil du combat : toutes les phases sont traversées, la mort aussi
          if(boss && boss.alive && !boss.dying && i > 60 && i % 45 === 0){ boss.inv = 0; boss.shieldT = 0; try{ bossDamage(); }catch(e){ } }
        } else {
          // le héros est promené du départ à la porte ; dans une salle haute et large, il monte et descend
          player.x = s0.x + (d.x - s0.x) * t; player.y = s0.y + (d.y - s0.y) * t; player.vx = 3; player.vy = 0;
          if(room.h > H + 60 && Math.abs(d.y - s0.y) < 200) player.y = (room.h - 80) * (0.5 + 0.45 * Math.sin(i * 0.05));
          if(i % 24 === 5) input.shootPressed = true;
        }
        player.dead = false; player.invuln = 60; lives = 99; if(state !== 'play' && state !== 'talk') setState('play'); fade = fadeDir = 0; pendingAction = null; talk = null; if(state === 'talk') setState('play');
        let a = performance.now(); try{ step(); }catch(e){ window.__err = e.message; } st.push(performance.now() - a);
        if(window.__calls) __on = i >= 40;
        a = performance.now(); render(0.5); const j = performance.now() - a; if(window.__calls) __on = false; flush(); const tot = performance.now() - a;
        const u = performance.memory.usedJSHeapSize; if(u > last) alloc += u - last; last = u;
        if(i < 40) en.push(tot); else { js.push(j); im.push(tot); }
        if(boss) phases.push(boss.phase + (boss.alive ? '' : 'x') + '/' + boss.hp);
      }
      const srt = v => [...v].sort((x, y) => x - y), med = v => srt(v)[v.length >> 1], p99 = v => srt(v)[Math.floor(v.length * 0.99)], max = v => Math.max(...v), avg = v => v.reduce((x, y) => x + y, 0) / v.length;
      const calls = window.__calls ? Object.fromEntries(Object.entries(__calls).map(([k, v]) => [k, +(v / js.length).toFixed(2)]).sort((x, y) => y[1] - x[1])) : null;
      return {load:tLoad, en:max(en), js:med(js), js99:p99(js), jsMax:max(js), im:med(im), im99:p99(im), imMax:max(im), at:im.indexOf(max(im)), st:avg(st), stMax:max(st), ko:alloc / 1024 / total, calls, fin:[...new Set(phases)].slice(-3).join(' '), err:window.__err};
    }, {r, N});
    if(E.PROFIL){
      const {profile:P} = await cdp.send('Profiler.stop'), self = {}, dt = P.timeDeltas, id = new Map(P.nodes.map(n => [n.id, n]));
      P.samples.forEach((s, i) => { const n = id.get(s).callFrame, k = n.functionName || '(anonyme):' + n.lineNumber; self[k] = (self[k] || 0) + dt[i] / 1000; });
      q.profil = Object.entries(self).sort((x, y) => y[1] - x[1]).slice(0, 16).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', ');
    }
    if(E.ALLOC){
      const {profile:P} = await cdp.send('HeapProfiler.stopSampling'), self = {};
      const walk = n => { const s = n.selfSize; if(s){ const k = n.callFrame.functionName || '(anonyme):' + n.callFrame.lineNumber; self[k] = (self[k] || 0) + s; } n.children.forEach(walk); }; walk(P.head);
      q.alloc = Object.entries(self).sort((x, y) => y[1] - x[1]).slice(0, 14).map(([k, v]) => `${k} ${(v / 1024 / (40 + N * (r.boss ? 3 : 1))).toFixed(2)}`).join(', ');
    }
    Object.assign(q, r); out.push(q);
    const f = (v, n = 5) => v.toFixed(1).padStart(n);
    console.log(`${(r.ci + ':' + r.ri).padEnd(5)}${r.name.slice(0, 20).padEnd(20)} charge ${f(q.load)} entrée ${f(q.en)} | js ${q.js.toFixed(2)} 99% ${f(q.js99, 4)} max ${f(q.jsMax)} | image ${f(q.im)} 99% ${f(q.im99)} max ${f(q.imMax)} (n° ${q.at}) | step ${q.st.toFixed(3)} max ${f(q.stMax, 4)} | ${q.ko.toFixed(1)} Ko ${q.fin}${q.err ? ' ERR ' + q.err : ''}`);
    if(q.calls) console.log('      ' + Object.entries(q.calls).filter(([k, v]) => v >= 0.05).map(([k, v]) => `${k} ${v}`).join(', '));
    if(q.profil) console.log('      ' + q.profil); if(q.alloc) console.log('      Ko/image : ' + q.alloc);
  }
  errs.slice(0, 5).forEach(e => console.log('ERREUR ' + e));
  if(E.JSON) fs.writeFileSync(E.JSON, JSON.stringify(out));
  await b.close();
})();
