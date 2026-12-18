// v63 (perf) : changement d'onglet et lag en fin de salle.
// (a) une seule boucle requestAnimationFrame après 20 allers-retours d'onglet ; (b) au retour, au plus une étape de
// rattrapage et un compteur d'images/s juste ; (c) une pause d'onglet ne réalloue pas le canvas ; (d) le compte des
// tuiles de plateformes reste borné après 5 changements de qualité dans 3-2 Les Stalactites, et la fin de salle ne
// coûte pas deux fois plus cher ; (e) particules plafonnées ; (f) F3 affiche / masque le diagnostic ; (g) les pièces
// ramassées sont enregistrées quand on quitte la page.
// Lancer : node outils/tests/tests_perf.js (GAME = autre fichier que dist/aventure.html)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({channel:'chromium'});   // nouveau headless : le gel de page (CDP) y arrête vraiment les images
  const game = require('url').pathToFileURL(process.env.GAME || require('path').resolve(__dirname, '../../dist/aventure.html')).href;
  const out = [], errs = [];
  const ok = (c, m) => out.push((c ? 'PASS ' : 'FAIL ') + m);
  const ctx = await b.newContext({viewport:{width:1280, height:720}});
  await ctx.addInitScript(() => {
    Object.defineProperty(navigator, 'getGamepads', {configurable:true, value:() => [null, null, null, null]});   // une vraie manette peut être branchée
    window.__hid = false;
    Object.defineProperty(document, 'hidden', {configurable:true, get:() => window.__hid});
    Object.defineProperty(document, 'visibilityState', {configurable:true, get:() => window.__hid ? 'hidden' : 'visible'});
  });
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(game); await p.waitForTimeout(500);
  await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(700);
  const frames = n => p.evaluate(n => new Promise(res => { let k = 0; const f = () => (++k >= n ? res() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);
  const play = (ci, ri) => p.evaluate(([ci, ri]) => {
    window.hurt = () => {}; window.killPlayer = () => {}; window.die = () => {};
    newRun(ci); if(ri) loadRoom(ci, ri); fade = 0; fadeDir = 0; pendingAction = null; setState('play'); if(cine) finishCine(); bannerT = 0; talk = null; bossDemo = null;
  }, [ci, ri]);

  // ---- (a), (b), (c) : allers-retours d'onglet ----
  await play(0, 0); await frames(30);
  await p.evaluate(() => {
    window.__steps = []; let n = 0; const s0 = step; step = () => { n++; s0(); };
    const r0 = render; render = a => { window.__steps.push(n); n = 0; r0(a); };
    window.__cw = 0; const d = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, 'width');
    Object.defineProperty(HTMLCanvasElement.prototype, 'width', {configurable:true, get:d.get, set(v){ if(this === canvas && v !== this.width) window.__cw++; d.set.call(this, v); }});
    RES_K = 0.85; fitCanvas();   // qualité déjà baissée : avant, chaque pause d'onglet repassait en pleine résolution
  });
  await frames(10);
  await p.evaluate(() => { __cw = 0; });
  const cdp = await ctx.newCDPSession(p);
  for(let i = 0; i < 20; i++){
    await p.evaluate(() => { window.dispatchEvent(new Event('blur')); __hid = true; document.dispatchEvent(new Event('visibilitychange')); });
    // comme Chrome : la page cachée est gelée (plus aucune image ni minuterie), puis réveillée
    await cdp.send('Page.setWebLifecycleState', {state:'frozen'}); await p.waitForTimeout(150); await cdp.send('Page.setWebLifecycleState', {state:'active'});
    await p.evaluate(() => { __steps.length = 0; __hid = false; document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('focus')); });
    await frames(3);
  }
  const r1 = await p.evaluate(() => ({raf:typeof RAF_LIVE === 'undefined' ? -1 : RAF_LIVE, maxSteps:Math.max(0, ...__steps), cw:__cw, state, w:canvas.width}));
  ok(r1.raf === 1, `(a) une seule boucle rAF après 20 allers-retours (en attente : ${r1.raf})`);
  ok(r1.maxSteps <= 1, `(b) au retour, au plus 1 étape par image (vu : ${r1.maxSteps})`);
  ok(r1.cw === 0 && r1.state === 'pause', `(c) la pause d'onglet ne réalloue pas le canvas (${r1.cw} réallocations, état ${r1.state}, canvas ${r1.w})`);
  // compteur d'images/s : un onglet caché 1,2 s ne doit pas le faire chuter
  // Le vrai défaut (avant la v63) rattrapait 6 étapes d'un coup, à chaque fois ; sur un PC chargé une image peut durer 50 ms et
  // demander 3 ou 4 étapes sans défaut : on mesure jusqu'à 4 fois (un vrai défaut échoue à chaque essai).
  let fb = {fps:0, steps:99};
  for(let essai = 0; essai < 4 && !(fb.fps >= 40 && fb.steps <= 3); essai++){
    await p.evaluate(() => setState('play')); await frames(60);
    await p.evaluate(() => { __hid = true; document.dispatchEvent(new Event('visibilitychange')); });
    await cdp.send('Page.setWebLifecycleState', {state:'frozen'}); await p.waitForTimeout(1200); await cdp.send('Page.setWebLifecycleState', {state:'active'});
    // la dernière image date d'avant le départ (1,2 s) : c'est ce que voit la boucle quand Chrome a vraiment arrêté les images
    await p.evaluate(() => { const t = performance.now() - 1200; last = t; lastDraw = t; __steps.length = 0; __hid = false; document.dispatchEvent(new Event('visibilitychange')); });
    await p.waitForTimeout(300);   // avant : la première image après le retour comptait les 1,2 s cachées (≈ 1 img/s affichée)
    fb = await p.evaluate(() => ({fps:fpsShown, steps:Math.max(0, ...__steps)}));
  }
  ok(fb.fps >= 40, `(b) compteur d'images/s juste après un retour d'onglet : ${fb.fps} img/s`);
  // 2 ou 3 = une image en retard, sans gravité ; le vrai défaut (avant la v63) en rattrapait 6 d'un coup
  ok(fb.steps <= 3, `(b) pas de rattrapage après 1,2 s cachée (au plus ${fb.steps} étape par image)`);
  // une pause qui dure devient nette (texte net, comme avant)
  await p.evaluate(() => setState('pause')); await p.waitForTimeout(900);
  const sharp = await p.evaluate(() => ({ui:CANVAS_UI, w:canvas.width}));
  ok(sharp.ui && sharp.w === 1280, `une pause qui dure repasse en pleine résolution (canvas ${sharp.w})`);
  await p.evaluate(() => { setState('play'); RES_K = 1; fitCanvas(); });

  // ---- (d) budget des tuiles dans 3-2 Les Stalactites (écran 2560 × 1440 : les grandes plateformes y sont en tuiles) ----
  const ctx2 = await b.newContext({viewport:{width:2560, height:1440}});
  await ctx2.addInitScript(() => Object.defineProperty(navigator, 'getGamepads', {configurable:true, value:() => [null, null, null, null]}));
  const p2 = await ctx2.newPage(); p2.on('pageerror', e => errs.push(e.message));
  await p2.goto(game); await p2.waitForTimeout(600);
  const d = await p2.evaluate(() => {
    window.hurt = () => {}; window.killPlayer = () => {}; window.die = () => {};
    autoQuality = () => {};
    newRun(7); loadRoom(7, 1); fade = 0; fadeDir = 0; setState('play'); if(cine) finishCine(); bannerT = 0; lives = 99;
    RES_K = 1; CANVAS_UI = false; fitCanvas();
    const end = door ? {x:door.x, y:door.y + door.h - player.h} : {x:room.w - 60, y:room.start.y};
    const at = t => { player.x = room.start.x + (end.x - room.start.x) * t; player.y = room.start.y + (end.y - room.start.y) * t; player.vx = player.vy = 0; player.dead = false; player.invuln = 60; step(); state = 'play'; };
    let full = 0; const dS = drawSolid, dW = drawWall;
    drawSolid = function(){ if(PL_PASS === 0) full++; return dS.apply(this, arguments); };
    drawWall = function(){ if(PL_PASS === 0) full++; return dW.apply(this, arguments); };
    const tEnd = () => { const q = []; full = 0; for(let i = 0; i < 30; i++){ at(0.85); const a = performance.now(); render(0.5); q.push(performance.now() - a); } q.sort((x, y) => x - y); return {ms:q[15], full}; };
    const cross = () => { for(let i = 0; i <= 200; i++){ at(i / 200 * 0.85); render(0.5); } };
    cross(); for(let i = 0; i < 40; i++) render(0.5);
    const before = tEnd();
    let maxPx = PL_TILE_PX;
    for(const k of [0.85, 0.7225, 0.614, 0.85, 1]){ RES_K = k; fitCanvas(); cross(); for(let i = 0; i < 40; i++){ render(0.5); } maxPx = Math.max(maxPx, PL_TILE_PX); }
    const after = tEnd();
    drawSolid = dS; drawWall = dW;
    return {room:room.name, before, after, maxPx, px:PL_TILE_PX};
  });
  await ctx2.close();
  ok(d.maxPx <= 5e7 && d.px <= 5e7, `(d) ${d.room} : tuiles ≤ 50 Mpx après 5 changements de qualité (max ${(d.maxPx / 1e6).toFixed(1)}, fin ${(d.px / 1e6).toFixed(1)})`);
  ok(d.after.full === 0, `(d) aucune plateforme redessinée en entier en fin de salle (${d.after.full})`);
  ok(d.after.ms < d.before.ms * 2 + 1, `(d) render en fin de salle : ${d.before.ms.toFixed(2)} → ${d.after.ms.toFixed(2)} ms`);

  // ---- (e) particules plafonnées ----
  const e = await p.evaluate(() => {
    for(let i = 0; i < 3000; i++) particles.push({x:player.x, y:player.y, vx:0, vy:0, life:200, max:200, color:'#fff', grav:0, size:2, type:'dot'});
    step(); return particles.length;
  });
  ok(e <= 600, `(e) particules plafonnées : ${e}`);

  // ---- (f) F3 ----
  await play(0, 0); await frames(5);
  const f0 = await p.evaluate(() => typeof DIAG === 'undefined' ? null : DIAG.on);
  await p.keyboard.press('F3'); await frames(5);
  const f1 = await p.evaluate(() => typeof DIAG === 'undefined' ? {} : ({on:DIAG.on, lines:DIAG.lines && DIAG.lines.length, raf:DIAG.lines && DIAG.lines.find(s => s.includes('rAF'))}));
  await p.keyboard.press('F3'); await frames(3);
  const f2 = await p.evaluate(() => typeof DIAG === 'undefined' ? null : DIAG.on);
  ok(f0 === false && f1.on && f1.lines >= 7 && !f2, `(f) F3 allume puis éteint le diagnostic (${f1.lines} lignes)`);
  ok(/boucles rAF 1$/.test(f1.raf || ''), `(f) le diagnostic compte 1 boucle rAF (« ${f1.raf} »)`);

  // ---- (g) pièces sauvegardées au pagehide ----
  const g = await p.evaluate(() => {
    const k = SAVE_KEY, b0 = save.bank || 0;
    persist();
    addBank(3);
    const mid = (JSON.parse(localStorage.getItem(k)).bank || 0);
    window.dispatchEvent(new Event('pagehide'));
    return {b0, mid, after:JSON.parse(localStorage.getItem(k)).bank || 0};
  });
  ok(g.mid === g.b0 && g.after === g.b0 + 3, `(g) pièces écrites au pagehide (avant ${g.b0}, regroupé ${g.mid}, après ${g.after})`);
  const g2 = await p.evaluate(async () => {
    const b0 = save.bank || 0; addBank(2);
    await new Promise(r => setTimeout(r, 1300));
    return {b0, saved:JSON.parse(localStorage.getItem(SAVE_KEY)).bank || 0};
  });
  ok(g2.saved === g2.b0 + 2, `(g) en jeu, pièces écrites dans la seconde (${g2.saved})`);

  // ---- (h) fin de chapitre sur un grand écran (2100 × 1300, ×1 et ×2) : indice de la suite puis résultats ----
  // avant : pendant l'indice, tout le jeu sous le voile était redessiné à chaque image (stateT remis à 0) et l'image du
  // prochain chapitre peinte à ×3 dans une découpe : 10 img/s en rendu logiciel ; le panneau en bois était repeint à
  // chaque image de son zoom d'entrée et 14 images sur 50 (reflet de la ficelle)
  for(const dsf of [1, 2]){
    const c3 = await b.newContext({viewport:{width:2100, height:1300}, deviceScaleFactor:dsf});
    await c3.addInitScript(() => { Object.defineProperty(navigator, 'getGamepads', {configurable:true, value:() => [null, null, null, null]}); window.requestAnimationFrame = () => 0; });
    const p3 = await c3.newPage(); p3.on('pageerror', e => errs.push(e.message));
    await p3.goto(game); await p3.waitForTimeout(600);
    const h = await p3.evaluate(() => {
      const tiny = document.createElement('canvas').getContext('2d', {willReadFrequently:true});
      const flush = () => { tiny.drawImage(canvas, 0, 0, 1, 1); tiny.getImageData(0, 0, 1, 1); };
      newRun(0); loadRoom(0, 3); fade = 0; fadeDir = 0; setState('play'); if(cine) finishCine(); bannerT = 0;
      for(let i = 0; i < 10; i++){ step(); render(0.5); }
      let scenes = 0, skins = 0; const ds = drawScene, ps = panelSkinDraw;
      drawScene = function(){ scenes++; return ds.apply(this, arguments); };
      panelSkinDraw = function(){ skins++; return ps.apply(this, arguments); };
      chapterClear();
      const one = () => { step(); CANVAS_UI = typeof uiCanvas === 'function' ? uiCanvas() : UI_STATES.has(state); fitCanvas(); const a = performance.now(); render(0.5); flush(); return performance.now() - a; };
      const med = q => { q.sort((x, y) => x - y); return q[q.length >> 1]; };
      const teaser = !!(clearInfo && clearInfo.teaser);
      for(let i = 0; i < 40; i++) one();
      scenes = 0; const tq = []; for(let i = 0; i < 120; i++) tq.push(one());
      const tScenes = scenes;
      if(clearInfo) clearInfo.teaser = null; stateT = 0;
      skins = 0; for(let i = 0; i < 40; i++) one();
      const entrySkins = skins;
      scenes = 0; skins = 0; const rq = []; for(let i = 0; i < 120; i++) rq.push(one());
      drawScene = ds; panelSkinDraw = ps;
      return {teaser, tScenes, tMed:med(tq), entrySkins, rScenes:scenes, rSkins:skins, rMed:med(rq), cw:canvas.width};
    });
    await c3.close();
    const L = `(h) ×${dsf} canvas ${h.cw}`;
    ok(h.teaser && h.tScenes <= 2, `${L} : indice, jeu sous le voile redessiné ${h.tScenes} fois en 120 images (au plus 2)`);
    ok(h.entrySkins <= 3 && h.rSkins === 0, `${L} : panneau en bois peint ${h.entrySkins} fois à l'entrée, ${h.rSkins} ensuite`);
    ok(h.rScenes === 0, `${L} : résultats, jeu figé (${h.rScenes} redessins)`);
    // limites larges (rendu logiciel, machine partagée) : avant, l'indice prenait 24 ms (×1) et 78 ms (×2)
    ok(h.tMed < (dsf === 1 ? 12 : 30), `${L} : image de l'indice ${h.tMed.toFixed(1)} ms`);
    ok(h.rMed < (dsf === 1 ? 12 : 30), `${L} : image des résultats ${h.rMed.toFixed(1)} ms`);
  }

  await b.close();
  console.log(out.join('\n'));
  const fails = out.filter(s => s.startsWith('FAIL')).length;
  console.log(`\n${out.length - fails} PASS, ${fails} FAIL, ${errs.length} erreurs JS` + (errs.length ? '\n' + errs.join('\n') : ''));
  process.exit(fails || errs.length ? 1 : 0);
})();
