// La pause en catégories (v0.10.01) : Recommencer et Réglages sur leur page, clavier, souris, manette, deux volumes.
const path = require('path'), url = require('url'), {chromium} = require('playwright');
const file = url.pathToFileURL(path.join(__dirname, '..', '..', 'dist', 'aventure.html')).href + '?skipIntro=1';
(async () => {
  const b = await chromium.launch(), out = [], errs = [], ok = (c, m) => out.push((c ? 'PASS ' : 'FAIL ') + m);
  const p = await b.newPage({viewport:{width:1280, height:720}}); p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { Object.defineProperty(navigator, 'getGamepads', {configurable:true, value:() => [null, null, null, null]}); });   // une vraie manette branchée au PC ne doit pas jouer pendant le test
  await p.addInitScript(() => { if(!localStorage.getItem('platformer_save_v2')) localStorage.setItem('platformer_save_v2', JSON.stringify({salle1:true, resetV1:true, settings:{vol:8, sound:true}})); });
  await p.goto(file); await p.waitForTimeout(400);
  const T = (f, a) => p.evaluate(f, a), key = k => p.keyboard.press(k), shots = process.argv[2];
  const S = () => T(() => ({st:state, pg:PAUSE.page, n:pauseRows().length, sel:PAD.sel, v:SET.vol, m:SET.volMus, r:rIndex}));
  const run = n => T(n => { for(let i = 0; i < n; i++) step(); render(1); }, n);
  const pause = async () => { await T(() => { fade = 0; fadeDir = 0; pendingAction = null; setState('pause'); }); await run(20); };
  const pos = i => T(i => { const q = pauseBtns[i], r = canvas.getBoundingClientRect(); return {x:r.left + (q.slider ? q.a : q.x + 40) * r.width / W, e:r.left + (q.slider ? q.b : 0) * r.width / W, y:r.top + (q.y + 12) * r.height / H}; }, i);
  const shot = async n => { if(shots) await p.screenshot({path:path.join(shots, n + '.png')}); };
  await T(() => { window.requestAnimationFrame = () => 0; });
  let s = await S(); ok(s.v === 6 && s.m === 8, 'ancienne sauvegarde au volume d\'origine : sons 60 %, musique 80 %');
  await T(() => { newRun(0); loadRoom(0, 1); });
  await pause(); s = await S(); ok(s.n === 4 && s.pg === '', 'quatre lignes seulement'); await shot('pause1');
  // clavier
  await key('r'); await run(2); s = await S(); ok(s.st === 'pause' && s.pg === 'recommencer' && s.n === 3, 'R ouvre « Recommencer »'); await shot('pause2');
  await key('Escape'); s = await S(); ok(s.st === 'pause' && s.pg === '' && s.sel === 1, 'Échap revient à la pause, sur la même ligne');
  await key('r'); await key('r'); await run(60); s = await S(); ok(s.st === 'play' && s.r === 1, 'R puis R : la salle recommence');
  await pause(); await key('r'); await key('c'); await run(60); ok((await S()).r === 0, 'R puis C : le chapitre recommence');
  // v1.0.2 : le chrono affiché repart à zéro avec le chapitre et attend le premier mouvement ; le temps total reste compté
  await T(() => { loadRoom(0, 1); chStartTime = 30000; elapsed = 95000; timerRunning = true; window.__vu = () => { const v = [], f = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function(t, ...a){ v.push(String(t)); return f.call(this, t, ...a); }; try{ setState('play'); render(1); }finally{ CanvasRenderingContext2D.prototype.fillText = f; } return v.join(''); }; });
  ok((await T(() => __vu())).includes(await T(() => fmt(65000).slice(0, 4))), 'le chrono montre le temps du chapitre (1:05)');
  await pause(); await key('r'); await key('c'); await run(60);
  ok(await T(() => rIndex === 0 && elapsed >= 95000 && elapsed === chStartTime && !timerRunning && __vu().includes('0:00')), 'chapitre recommencé : chrono à 0:00, en attente, temps total gardé');
  await T(() => { input.right = true; }); await run(20); ok(await T(() => { input.right = false; return timerRunning && elapsed > chStartTime; }), 'il repart au premier mouvement');
  await T(() => loadRoom(0, 1)); await pause(); await key('c'); await run(60); ok((await S()).r === 0, 'C tout de suite marche toujours');
  await pause(); await key('s'); await run(2); s = await S(); ok(s.pg === 'reglages' && s.n === 5, 'S ouvre les réglages'); await shot('pause3');
  await key('ArrowLeft'); s = await S(); ok(s.v === 5 && s.m === 8, '◀ baisse le son, pas la musique');
  await key('ArrowDown'); await key('ArrowRight'); s = await S(); ok(s.v === 5 && s.m === 9, '▼ puis ▶ : la musique monte, pas le son');
  ok(await T(() => { const o = JSON.parse(localStorage.getItem(SAVE_KEY)).settings; return o.vol === 5 && o.volMus === 9; }), 'les deux volumes sont enregistrés');
  await key('t'); s = await S(); ok(s.st === 'title' && await T(() => menu.page === 'controls'), 'T : la page Commandes');
  await key('Escape'); s = await S(); ok(s.st === 'pause' && s.pg === 'reglages' && s.sel === 2, 'Échap : de retour dans les réglages');
  await key('p'); ok((await S()).pg === 'reglages' || (await S()).st === 'play', 'P : pas de blocage');
  // souris
  await pause(); let q = await pos(2); await p.mouse.click(q.x, q.y); await run(2); ok((await S()).pg === 'reglages', 'clic sur « Réglages »');
  q = await pos(1); await p.mouse.move(q.e, q.y); await p.mouse.down(); await p.mouse.move((q.x + q.e) / 2, q.y + 40); await p.mouse.up();
  s = await S(); ok(s.m === 5 && s.v === 5 && s.st === 'pause', 'glisser le curseur de la musique : 50 %');
  await p.mouse.move(q.x, q.y); ok((await S()).m === 5, 'curseur relâché : il ne suit plus la souris');
  await p.mouse.click(60, 60); s = await S(); ok(s.st === 'pause' && s.pg === 'reglages', 'un clic à côté ne ferme pas les réglages');
  await run(2); q = await pos(4); await p.mouse.click(q.x, q.y); ok((await S()).pg === '', 'clic sur « Retour »');
  await key('Enter'); ok((await S()).st === 'pause' && (await S()).pg === 'reglages', 'Entrée valide la ligne choisie');
  await pause(); await key(' '); ok((await S()).st === 'play', 'Espace sur « Reprendre » : on rejoue');
  // manette
  await pause(); await T(() => { PAD.on = true; }); await T(() => { padDown('down'); padDown('down'); padDown('a'); }); await run(2);
  s = await S(); ok(s.pg === 'reglages' && s.sel === 0, 'manette : « Réglages » avec A'); await shot('pause4');
  await T(() => { padDown('right'); padDown('down'); padDown('left'); }); s = await S(); ok(s.v === 6 && s.m === 4, 'manette : ◀ ▶ règlent les volumes');
  await T(() => padDown('b')); ok((await S()).pg === '' && (await S()).st === 'pause', 'B : retour à la pause');
  await T(() => padDown('b')); ok((await S()).st === 'play', 'B encore : on rejoue'); await T(() => { PAD.on = false; });
  // boss, défi final, scène de fin
  ok(await T(() => { loadRoom(1, CHAPTERS[1].rooms.length - 1); setState('pause'); return pauseRows()[1].act === pauseRestart && pauseRows().length === 4; }), 'boss : un seul « Recommencer le combat », direct');
  ok(await T(() => { newRun(4); setState('pause'); const r = pauseRows(); return r[1].act === srRestart && r[2].act === pauseRestartRoom; }), 'défi final : R relance tout, sans page de plus');
  ok(await T(() => { finaleT = 5; const n = pauseRows().length; finaleT = 0; return n === 2; }), 'scène de fin : reprendre et le son seulement');
  ok(!errs.length, 'aucune erreur ' + errs.join(' | '));
  await b.close(); console.log(out.join('\n')); const e = out.filter(l => l.startsWith('FAIL')).length;
  console.log(e ? `${e} ÉCHEC(S)` : `TOUT PASSE (${out.length})`); process.exit(e ? 1 : 0);
})();
