// v0.10.01 : petits PC (portable sans carte graphique). Qualité automatique (RES_K = résolution du jeu, LITE = effets
// légers) et réglage Paramètres > Jeu > Qualité (SET.quality : auto / haute / eco).
// 1. Horloge virtuelle (comme tests_fps60.js) : un écran qui suit (60 et 144 Hz) ne baisse jamais rien ; un PC à 8 img/s
//    passe en effets légers en moins d'une seconde de jeu, puis la résolution descend jusqu'à 0,45 au plus bas ; le niveau
//    trouvé est noté dans la sauvegarde et repris à la partie suivante ; même chose dans les menus (effets légers seuls).
// 2. Réglage manuel : Haute = rien ne baisse, même à 8 img/s ; Économie = effets légers tout de suite et toujours ;
//    retour à Auto ; la ligne « Qualité » de la page Jeu (souris et clavier) ; le choix survit au rechargement.
// 3. Vraie machine ralentie (Chromium sans carte graphique, processeur ralenti ×4) : effets légers en moins de 3 s.
// 4. Le jeu se dessine sans erreur en effets légers (toutes les salles, page des chapitres, mercerie).
// Usage : node outils/tests/tests_petits_pc.js
const { chromium } = require('playwright');
const path = require('path'), url = require('url');
const GAME = url.pathToFileURL(process.env.GAME || path.resolve(__dirname, '../../dist/aventure.html')).href;
(async () => {
  const out = [], ok = (c, m) => out.push((c ? 'PASS ' : 'FAIL ') + m);
  const errs = [];
  // ---------------------------------------------------------------- 1 et 2 : horloge virtuelle
  const b = await chromium.launch();
  const ctx = await b.newContext({viewport:{width:1280, height:720}});
  await ctx.addInitScript(() => {
    let now = 1000, queue = [];
    performance.now = () => now;
    window.requestAnimationFrame = cb => { queue.push(cb); return queue.length; };
    window.cancelAnimationFrame = () => {};
    window.__screen = (hz, ms) => { const end = now + ms, per = 1000 / hz; while(now < end){ now += per; const q = queue; queue = []; for(const cb of q) cb(now); } };
    Object.defineProperty(navigator, 'getGamepads', {configurable:true, value:() => [null, null, null, null]});
  });
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(GAME + '?skipIntro=1'); await p.waitForTimeout(300);
  await p.evaluate(() => localStorage.clear());
  await p.reload(); await p.waitForTimeout(300);
  const T = (fn, a) => p.evaluate(fn, a);
  // le dessin est coupé (__light) : seule la boucle et la qualité automatique comptent ici
  await T(() => { const r0 = window.render; window.__light = true; window.render = a => { if(!window.__light) r0(a); }; });
  const play = (ci = 0, ri = 0) => T(([ci, ri]) => {
    window.hurt = window.killPlayer = window.die = () => {};
    newRun(ci); if(ri) loadRoom(ci, ri); fade = 0; fadeDir = 0; setState('play'); if(cine) finishCine(); cine = null; bannerT = 0; talk = null; bossDemo = null;
  }, [ci, ri]);
  const q = () => T(() => ({k:RES_K, lite:LITE, saved:SET.qAuto || null, mode:SET.quality || 'auto'}));
  ok((await q()).k === 1 && (await q()).lite === false, 'partie neuve : pleine résolution, effets normaux');

  // a) un bon PC : rien ne baisse, à 60 comme à 144 Hz, même en changeant de salle
  await play(0, 0);
  for(const hz of [60, 144]){ await T(hz => __screen(hz, 6000), hz); await T(() => loadRoom(0, 1)); await T(hz => __screen(hz, 4000), hz); }
  let s = await q();
  ok(s.k === 1 && !s.lite, `bon PC (60 et 144 Hz, 20 s) : rien ne baisse (RES_K ${s.k}, effets légers ${s.lite})`);
  ok(!s.saved, 'bon PC : rien n\'est noté dans la sauvegarde');

  // b) un PC à 8 img/s : effets légers en moins d'une seconde (après la courte grâce d'une salle neuve)
  await T(() => { perfQ.vite = 0; });   // un autre PC, jamais vu rapide
  await play(1, 0);
  let tLite = -1;
  for(let t = 125; t <= 4000; t += 125){ await T(() => __screen(8, 125)); if((await q()).lite){ tLite = t; break; } }
  ok(tLite > 0 && tLite <= 1500, `PC à 8 img/s : effets légers au bout de ${tLite} ms de jeu (attendu ≤ 1,5 s)`);
  await T(() => __screen(8, 8000));
  s = await q();
  ok(s.lite && s.k <= 0.6 && s.k >= 0.45, `PC à 8 img/s, 8 s plus tard : résolution ${s.k} (attendu entre 0,45 et 0,6)`);
  await T(() => __screen(8, 8000));
  ok((await q()).k >= 0.45, 'jamais sous 0,45');
  ok(s.saved && s.saved.lite === true && Math.abs(s.saved.k - s.k) < 0.001, `niveau noté dans la sauvegarde (${JSON.stringify(s.saved)})`);
  // le niveau est gardé d'une salle à l'autre
  await T(() => loadRoom(1, 1)); await T(() => __screen(8, 200));
  ok((await q()).lite, 'salle suivante : toujours en effets légers');
  // partie suivante : repris au démarrage
  await T(() => persist());
  await p.reload(); await p.waitForTimeout(300);
  await T(() => { const r0 = window.render; window.__light = true; window.render = a => { if(!window.__light) r0(a); }; });
  s = await q();
  ok(s.lite && s.k <= 0.6, `après rechargement : effets légers et résolution ${s.k} repris tout de suite`);
  // le PC suit de nouveau (60 Hz) : la qualité remonte peu à peu, une salle à la fois
  await play(0, 0);
  for(let i = 0; i < 12; i++){ await T(() => __screen(60, 16000)); await T(i => loadRoom(0, i % 4), i); }
  s = await q();
  ok(s.k === 1 && !s.lite, `le PC suit de nouveau : retour à la pleine qualité (RES_K ${s.k}, effets légers ${s.lite})`);

  // c) dans les menus (toujours nets) : seuls les effets légers s'allument
  await T(() => { setSetting('qAuto', null); RES_K = 1; LITE = false; toMenu(); });
  await T(() => __screen(60, 3000));
  ok(!(await q()).lite, 'menu à 60 img/s : effets normaux');
  await T(() => __screen(8, 2500));
  s = await q();
  ok(s.lite, 'menu à 8 img/s : effets légers en moins de 2,5 s');
  ok(await T(() => CANVAS_UI && canvas.width >= 1270), 'menu : toujours en pleine résolution (texte net)');

  // d) réglage manuel par la ligne « Qualité » de la page Jeu
  const row = () => T(() => { const r = jeuRows().find(r => r.id === 'quality'); return r ? {label:r.label, v:r.get(), txt:r.fmt(r.get()), opts:r.options} : null; });
  let r = await row();
  ok(r && r.label === 'Qualité' && r.opts.join() === 'auto,haute,eco' && r.txt === 'Auto', `ligne « Qualité » dans Paramètres > Jeu (${r && r.txt})`);
  await T(() => { goPage('settings', 1); goPage('jeu', 1); menu.t = 1; menu.from = null; menu.sel.jeu = jeuRows().findIndex(r => r.id === 'quality'); });
  await T(() => menuKey('arrowright'));
  r = await row();
  ok(r.v === 'haute' && r.txt === 'Haute', `flèche droite : ${r.txt}`);
  s = await q();
  ok(s.k === 1 && !s.lite, 'Haute : pleine résolution et effets normaux tout de suite');
  await play(1, 0);
  await T(() => __screen(8, 10000));
  s = await q();
  ok(s.k === 1 && !s.lite, `Haute, PC à 8 img/s pendant 10 s : rien ne baisse (RES_K ${s.k}, effets légers ${s.lite})`);
  await T(() => { toMenu(); fade = 0; fadeDir = 0; pendingAction = null; goPage('settings', 1); goPage('jeu', 1); menu.t = 1; menu.from = null; menu.sel.jeu = jeuRows().findIndex(r => r.id === 'quality'); });
  await T(() => menuKey('enter'));
  r = await row();
  ok(r.v === 'eco' && r.txt === 'Économie', `Entrée : ${r.txt}`);
  s = await q();
  ok(s.lite && s.k <= 0.85, `Économie : effets légers tout de suite (RES_K ${s.k})`);
  await play(0, 0);
  for(let i = 0; i < 6; i++){ await T(() => __screen(60, 16000)); await T(i => loadRoom(0, i % 4), i); }
  s = await q();
  ok(s.lite && s.k <= 0.85, `Économie, PC rapide pendant 96 s : les effets légers restent (RES_K ${s.k})`);
  await T(() => persist());
  await p.reload(); await p.waitForTimeout(300);
  s = await q();
  ok(s.mode === 'eco' && s.lite, 'après rechargement : Économie gardée');
  // la souris : clic sur la ligne = valeur suivante (Économie → Auto)
  await T(() => { window.__light = false; goPage('settings', 1); goPage('jeu', 1); menu.t = 1; menu.from = null; });
  await T(() => __screen(60, 400));
  const hit = await T(() => { const h = (menu.hits || []).find(h => h.id === 'jeu:quality'); return h ? {x:h.x + h.w / 2, y:h.y + h.h / 2} : null; });
  if(hit){
    const box = await p.evaluate(() => { const r = canvas.getBoundingClientRect(); return {x:r.left, y:r.top, k:r.width / W}; });
    await p.mouse.click(box.x + hit.x * box.k, box.y + hit.y * box.k);
    await T(() => __screen(60, 100));
  } else await T(() => rowActivate(jeuRows().find(r => r.id === 'quality')));
  r = await row();
  ok(r.v === 'auto', `clic sur la ligne : retour à ${r.txt}` + (hit ? '' : ' (par rowActivate : zone de clic non trouvée)'));
  await b.close();

  // ---------------------------------------------------------------- 3 : vraie machine ralentie
  const b2 = await chromium.launch({args:['--disable-gpu']});
  const c2 = await b2.newContext({viewport:{width:1366, height:768}, deviceScaleFactor:1});
  await c2.addInitScript(() => Object.defineProperty(navigator, 'getGamepads', {configurable:true, value:() => [null, null, null, null]}));
  const p2 = await c2.newPage();
  p2.on('pageerror', e => errs.push(e.message));
  await p2.goto(GAME + '?skipIntro=1'); await p2.waitForTimeout(800);
  await p2.evaluate(() => { localStorage.clear(); });
  await p2.reload(); await p2.waitForTimeout(1200);
  const cdp = await c2.newCDPSession(p2);
  await cdp.send('Emulation.setCPUThrottlingRate', {rate:4});
  await p2.evaluate(() => { window.hurt = window.killPlayer = window.die = () => {}; newRun(1); fade = 0; fadeDir = 0; setState('play'); if(cine) finishCine(); cine = null; bannerT = 0; talk = null; bossDemo = null; window.__t0 = performance.now(); });
  let tl = -1;
  for(let i = 0; i < 40; i++){ await p2.waitForTimeout(250); const l = await p2.evaluate(() => LITE ? performance.now() - __t0 : -1); if(l >= 0){ tl = l; break; } }
  ok(tl >= 0 && tl < 3000, `machine ralentie ×4 sans carte graphique : effets légers au bout de ${Math.round(tl)} ms (attendu < 3 s)`);
  await p2.waitForTimeout(4000);
  const rk = await p2.evaluate(() => RES_K);
  ok(rk < 1 && rk >= 0.45, `machine ralentie : résolution baissée à ${rk}`);
  await cdp.send('Emulation.setCPUThrottlingRate', {rate:1});

  // ---------------------------------------------------------------- 4 : tout se dessine en effets légers
  const bad = await p2.evaluate(() => {
    const e = [];
    LITE = true; RES_K = 0.45; window.requestAnimationFrame = () => 0;
    for(let ci = 0; ci < CHAPTERS.length; ci++) for(let ri = 0; ri < CHAPTERS[ci].rooms.length; ri++){
      try{ newRun(ci); loadRoom(ci, ri); fade = 0; fadeDir = 0; setState('play'); if(cine) finishCine(); cine = null; bossDemo = null; talk = null; canvasModeSync(false); for(let i = 0; i < 8; i++){ step(); render(1); } }
      catch(x){ e.push(`${ci}:${ri} ${x.message}`); }
    }
    try{ toMenu(); for(const pg of ['chapters', 'look', 'settings']){ goPage(pg, 1); for(let i = 0; i < 24; i++){ step(); render(1); } } }
    catch(x){ e.push('menus ' + x.message); }
    return e;
  });
  ok(bad.length === 0, 'toutes les salles, la page des chapitres et la mercerie se dessinent en effets légers' + (bad.length ? ' : ' + bad.slice(0, 3).join(' | ') : ''));
  await b2.close();

  ok(errs.length === 0, 'aucune erreur JavaScript' + (errs.length ? ' : ' + errs.slice(0, 3).join(' | ') : ''));
  console.log(out.join('\n'));
  const fails = out.filter(l => l.startsWith('FAIL')).length;
  console.log(`\n${out.length - fails} / ${out.length} réussis`);
  process.exit(fails ? 1 : 0);
})();
