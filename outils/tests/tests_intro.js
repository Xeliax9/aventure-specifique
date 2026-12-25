// v63 : le démarrage (13h_demarrage.js) : crédits -> écran titre -> accueil.
// Vérifie l'ordre des étapes, la durée des crédits (en pas simulés), le passage interdit avant 0,6 s puis permis,
// ?skipIntro=1, la séquence figée quand l'onglet est caché, une seule boucle requestAnimationFrame, aucune erreur,
// la démo, et rien de tout ça sur téléphone.
// Usage : node outils/tests/tests_intro.js
const { chromium, devices } = require('playwright');
const path = require('path'), url = require('url');
const GAME = url.pathToFileURL(path.resolve(__dirname, '../../dist/aventure.html')).href;
const DEMO = url.pathToFileURL(path.resolve(__dirname, '../../dist/demo.html')).href;
(async () => {
  const b = await chromium.launch();
  const out = [], ok = (c, m) => out.push((c ? 'PASS ' : 'FAIL ') + m);
  const noPad = () => { Object.defineProperty(navigator, 'getGamepads', {configurable:true, value:() => [null, null, null, null]}); };
  async function open(u, opts = {}){
    const ctx = await b.newContext({viewport:{width:1280, height:720}, ...opts});
    await ctx.addInitScript(noPad);
    await ctx.addInitScript(() => { if(!localStorage.getItem('platformer_save_v2')) localStorage.setItem('platformer_save_v2', JSON.stringify({salle1:true, resetV1:true})); });   // le démarrage habituel ; la toute première fois : tests_premiere.js
    // compte les requestAnimationFrame en attente (une seule boucle = jamais plus d'une à la fois)
    await ctx.addInitScript(() => {
      const raf = window.requestAnimationFrame.bind(window);
      window.__rafMax = 0; window.__rafPending = 0; window.__rafCalls = 0;
      window.requestAnimationFrame = cb => { window.__rafPending++; window.__rafCalls++; window.__rafMax = Math.max(window.__rafMax, window.__rafPending); return raf(ts => { window.__rafPending--; cb(ts); }); };
    });
    const p = await ctx.newPage();
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(u); await p.waitForTimeout(500);
    return {ctx, p, errs};
  }

  // ---- 1. le jeu complet
  let {ctx, p, errs} = await open(GAME);
  const T = (fn, a) => p.evaluate(fn, a);
  ok(await T(() => typeof save === 'object' && state === 'intro' && INTRO.phase === BOOT_CREDITS), 'au lancement : les crédits (state intro, BOOT_CREDITS)');
  // une seule boucle : pendant 1 s de vraie lecture, jamais plus d'un requestAnimationFrame en attente
  await p.waitForTimeout(1000);
  ok(await T(() => window.__rafMax === 1 && window.__rafCalls > 20), 'une seule boucle requestAnimationFrame (max en attente : ' + await T(() => window.__rafMax) + ')');
  // la suite au pas près : on arrête la boucle et on fait avancer le moteur à la main
  await T(() => { window.requestAnimationFrame = () => 0; });
  await p.waitForTimeout(80);
  ok(await T(() => INTRO.fontsOk), 'polices prêtes pendant les crédits');
  // durée des crédits : 240 pas (4 s)
  const dur = await T(() => { INTRO.phase = BOOT_CREDITS; INTRO.t = 0; INTRO.log.length = 0; INTRO.log.push(BOOT_CREDITS); let n = 0; while(INTRO.phase === BOOT_CREDITS && n < 1000){ step(); n++; } return n; });
  ok(dur === 240, 'les crédits durent 240 pas = 4 s (' + dur + ')');
  ok(await T(() => state === 'intro' && INTRO.phase === TITLE_SCREEN), 'puis l\'écran titre');
  // fondus : 0,7 s d'entrée, 2,6 s pleins, 0,7 s de sortie
  ok(await T(() => { const a = t => { INTRO.t = t; return introCreditsAlpha(); }; const r = [a(0), a(21), a(42), a(197), a(219), a(239)]; INTRO.t = 0; return r[0] === 0 && r[1] > 0.5 && r[1] < 1 && r[2] === 1 && r[3] === 1 && r[4] > 0 && r[4] < 1 && r[5] < 0.1; }), 'fondu d\'entrée 0,7 s, maintien 2,6 s, fondu de sortie 0,7 s');
  // passer les crédits : interdit avant 0,6 s, permis après ; seulement Échap, Espace, Entrée (ou clic, A)
  const key = k => T(k => { window.dispatchEvent(new KeyboardEvent('keydown', {key:k})); window.dispatchEvent(new KeyboardEvent('keyup', {key:k})); }, k);
  await T(() => { INTRO.phase = BOOT_CREDITS; INTRO.t = 0; for(let i = 0; i < 20; i++) step(); });
  await key(' ');
  ok(await T(() => INTRO.phase === BOOT_CREDITS), 'Espace avant 0,6 s : les crédits restent');
  await T(() => { for(let i = 0; i < 20; i++) step(); });
  await key('ArrowDown');
  ok(await T(() => INTRO.phase === BOOT_CREDITS), 'une flèche ne passe pas les crédits');
  await key('Escape');
  ok(await T(() => INTRO.phase === TITLE_SCREEN && INTRO.t === 0), 'Échap après 0,6 s : écran titre');
  // l'écran titre : rien pendant 0,4 s, puis n'importe quelle touche (pas Maj)
  await key('a');
  ok(await T(() => state === 'intro' && INTRO.phase === TITLE_SCREEN), 'écran titre : pas de double appui (0,4 s)');
  await T(() => { for(let i = 0; i < 30; i++){ step(); render(1); } });
  await key('Shift');
  ok(await T(() => state === 'intro'), 'Maj seule n\'entre pas');
  // onglet caché : tout se fige
  const hid = await T(() => { const t0 = INTRO.t, ph = INTRO.phase; Object.defineProperty(document, 'hidden', {configurable:true, get:() => true}); for(let i = 0; i < 600; i++) step(); const r = INTRO.t === t0 && INTRO.phase === ph; delete document.hidden; return r; });
  ok(hid, 'onglet caché : la séquence est figée (600 pas sans bouger)');
  ok(await T(() => !document.hidden), 'onglet visible de nouveau');
  await key('a');
  ok(await T(() => state === 'title' && menu.page === 'home' && menu.splash && INTRO.phase === MAIN_MENU && INTRO.snap), 'une touche : on entre, l\'écran titre s\'ouvre sur l\'accueil');
  ok(await T(() => musWant() === 'menu'), 'la musique du menu est demandée');
  await T(() => { for(let i = 0; i < 50; i++){ step(); render(1); } });
  ok(await T(() => !menu.splash && !INTRO.snap && menu.page === 'home'), 'ouverture finie en 0,73 s : l\'accueil, l\'image de l\'écran titre est libérée');
  // revenir au menu depuis une partie ne rejoue rien
  await T(() => { playChapter(0); for(let i = 0; i < 80; i++) step(); toMenu(); for(let i = 0; i < 60; i++) step(); });
  ok(await T(() => state === 'title' && INTRO.phase === MAIN_MENU && !menu.splash), 'retour au menu depuis une partie : pas de crédits ni d\'écran titre');
  ok(!errs.length, 'aucune erreur (jeu complet) ' + errs.join(' | '));
  await ctx.close();

  // ---- 2. clic et manette (A) : le même chemin
  ({ctx, p, errs} = await open(GAME));
  await p.evaluate(() => { window.requestAnimationFrame = () => 0; }); await p.waitForTimeout(60);
  await p.evaluate(() => { INTRO.phase = BOOT_CREDITS; INTRO.t = 0; for(let i = 0; i < 40; i++) step(); });
  await p.mouse.click(640, 360);
  ok(await p.evaluate(() => INTRO.phase === TITLE_SCREEN), 'clic après 0,6 s : écran titre');
  await p.evaluate(() => { for(let i = 0; i < 30; i++) step(); padDown('a'); });
  ok(await p.evaluate(() => state === 'title' && INTRO.phase === MAIN_MENU), 'bouton A : on entre');
  ok(await p.evaluate(() => INTRO.log.join('>') === [BOOT_CREDITS, TITLE_SCREEN, MAIN_MENU].join('>')), 'ordre des étapes : crédits > titre > accueil');
  ok(!errs.length, 'aucune erreur (clic, manette) ' + errs.join(' | '));
  await ctx.close();

  // ---- 3. ?skipIntro=1 : l'accueil tout de suite
  ({ctx, p, errs} = await open(GAME + '?skipIntro=1'));
  ok(await p.evaluate(() => state === 'title' && menu.page === 'home' && !menu.splash && INTRO.log.join() === MAIN_MENU), '?skipIntro=1 : ni crédits ni écran titre, l\'accueil');
  ok(!errs.length, 'aucune erreur (?skipIntro=1) ' + errs.join(' | '));
  await ctx.close();

  // ---- 4. la démo : même démarrage
  ({ctx, p, errs} = await open(DEMO));
  ok(await p.evaluate(() => DEMO && typeof save === 'object' && state === 'intro' && INTRO.phase === BOOT_CREDITS), 'démo : les crédits aussi');
  ok(!errs.length, 'aucune erreur (démo) ' + errs.join(' | '));
  await ctx.close();

  // ---- 5. téléphone : l'écran « Ouvre cette page sur un PC », rien d'autre
  ({ctx, p, errs} = await open(GAME, {...devices['iPhone 13']}));
  ok(await p.evaluate(() => MOBILE && state !== 'intro' && INTRO.log.length === 0 && !document.getElementById('mobile').hidden && stateT === 0 && !INTRO.snap), 'téléphone : écran mobile seul, pas de crédits, la boucle du jeu ne tourne pas');
  ok(!errs.length, 'aucune erreur (téléphone) ' + errs.join(' | '));
  await ctx.close();

  await b.close();
  console.log(out.join('\n'));
  const f = out.filter(l => l.startsWith('FAIL')).length;
  console.log(f ? `${f} ÉCHEC(S)` : `TOUT PASSE (${out.length})`);
  process.exit(f ? 1 : 0);
})();
