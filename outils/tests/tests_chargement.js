// v0.10.01 : l'écran de chargement au lancement d'un chapitre (08f_preparation.js, decorNoir), avec la vraie boucle.
// Durée, rien n'avance dessous (chrono, XELIAX), touches, onglet caché, reprise, boss, chapitre suivant, recommencer.
// Usage : node outils/tests/tests_chargement.js
const { chromium } = require('playwright');
const path = require('path'), url = require('url');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({viewport:{width:960, height:540}}), errs = [];
  const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(url.pathToFileURL(path.resolve(__dirname, '../../dist/aventure.html')).href); await p.waitForTimeout(500);
  await p.evaluate(() => {
    save.unlocked = 5; save.salle1 = true; save.openingSeen = true; SET.quality = 'haute'; qualityStart();
    window.att = ms => new Promise(r => setTimeout(r, ms));
    window.SONS = []; for(const k in SFX) if(typeof SFX[k] === 'function'){ const f = SFX[k]; SFX[k] = function(...a){ if(DECOR.t0) SONS.push(k); return f.apply(this, a); }; }
    const vd = voixDit; voixDit = function(...a){ if(DECOR.t0) SONS.push('voix'); return vd.apply(this, a); };
    // lance go(), attend la fin du chargement ; pendant(ms) est appelé une fois, 300 ms après le début
    window.charge = async (go, pendant) => {
      let t = performance.now(); go(); while(!DECOR.t0 && performance.now() - t < 3000) await att(2);
      const t0 = DECOR.t0, long = DECOR.long, x = player.x, e = elapsed, st = stateT; SONS.length = 0; if(!t0) return {ms:0};
      if(pendant){ await att(300); await pendant(); }
      while(DECOR.t0 && performance.now() - t0 < 6000) await att(1);
      return {ms:Math.round(performance.now() - t0), long, fige:Math.abs(player.x - x) < 5 && elapsed - e < 0.2, sons:SONS.join(), etat:state, ri:rIndex, ch:chIndex, press:input.jumpPressed};
    };
    window.menuCh = async i => { toMenu(); fade = 0; fadeDir = 0; goPage('chapters'); selectApp(i); await att(300); };
    window.calme = async () => { const t = performance.now(); while((fade > 0 || fadeDir) && performance.now() - t < 4000) await att(20); };
  });
  const T = (f, a) => p.evaluate(f, a), bon = r => r.long && r.ms >= 1050 && r.ms <= 4200 && r.fige && !r.sons, dit = r => JSON.stringify(r);
  let r;
  for(const i of [1, 2, 3]){ r = await T(async i => { save.resume = {}; await menuCh(i); return charge(() => playChapter(i)); }, i); ok(bon(r) && r.ch === i, `chapitre ${i + 1} : chargement, rien ne bouge ni ne sonne ${dit(r)}`); }
  r = await T(async () => { save.resume = {}; await menuCh(0); const r = await charge(() => playChapter(0), () => { pressJump(); }); await att(150); r.t = OP.t; r.go = OP.go; r.apres = state; return r; });
  ok(bon(r) && r.apres === 'opening' && !r.go, 'chapitre 1 : l\'ouverture commence après, une touche appuyée pendant le chargement ne la passe pas ' + dit(r));
  r = await T(async () => { const boss = CHAPTERS[1].rooms.findIndex(r => r.boss); save.resume = {1:{ri:boss, got:[]}}; await menuCh(1); const r = await charge(() => playChapter(1)); r.boss = !!room.boss; return r; });
  ok(bon(r) && r.boss, 'reprise dans la salle du boss ' + dit(r));
  r = await T(async () => { await calme(); if(cine) finishCine(); setState('play'); return charge(() => loadEtRecommence()); function loadEtRecommence(){ save.resume = {}; loadRoom(1, 0); setState('play'); setState('pause'); pauseRestart(); } });
  ok(!r.long && r.ms < 700, 'recommencer : pas d\'écran de chargement ' + dit(r));
  r = await T(async () => { await calme(); clearInfo = null; setState('chapter'); chIndex = 0; await att(50); return charge(() => { stateT = 999; confirmAction(); }); });
  ok(bon(r) && r.ch === 1, 'chapitre suivant ' + dit(r));
  r = await T(async () => { save.resume = {}; await menuCh(2); const r = await charge(() => playChapter(2), () => { togglePause(); }); r.pause = state; await calme(); r.fade = fade; if(state === 'pause') togglePause(); await att(100); r.apres = state; return r; });
  ok(bon(r) && r.pause === 'play' && r.fade === 0 && r.apres === 'play', 'Échap pendant le chargement : sans effet, puis on joue ' + dit(r));
  r = await T(async () => {
    save.resume = {}; await menuCh(2); let cache = false; Object.defineProperty(document, 'hidden', {configurable:true, get:() => cache});
    const va = v => { cache = v; if(v) window.dispatchEvent(new Event('blur')); document.dispatchEvent(new Event('visibilitychange')); };
    const e0 = elapsed, r = await charge(() => playChapter(2), async () => { va(true); await att(900); va(false); });
    await calme(); r.fade = fade; r.lance = DECOR.lance; r.chrono = elapsed; return r; });
  ok(r.etat === 'pause' && r.fade === 0 && !r.lance && r.chrono < 0.3, 'onglet caché pendant le chargement : en pause au retour, écran visible ' + dit(r));
  r = await T(async () => { save.resume = {}; REDUCED = true; await menuCh(3); return charge(() => playChapter(3)); }).catch(e => ({err:e.message}));
  ok(bon(r), 'animations réduites ' + dit(r));
  ok(!errs.length, 'aucune erreur ' + errs.join(' | '));
  await b.close();
})();
