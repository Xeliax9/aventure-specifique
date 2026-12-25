// v63 : la manette (Gamepad API simulée : navigator.getGamepads remplacé) et l'écran « Ouvre cette page sur un PC » sur téléphone.
// Usage : node outils/tests/tests_manette.js [dossier-captures]
const { chromium, devices } = require('playwright');
const path = require('path'), url = require('url');
const GAME = url.pathToFileURL(path.resolve(__dirname, '../../dist/aventure.html')).href;
(async () => {
  const shots = process.argv[2];
  const b = await chromium.launch();
  const out = [], ok = (c, m) => out.push((c ? 'PASS ' : 'FAIL ') + m);

  // ---- une fausse manette Xbox, branchée quand on veut (window.__padOn)
  const ctx = await b.newContext({viewport:{width:1280, height:720}});
  await ctx.addInitScript(() => {
    const btn = () => ({pressed:false, touched:false, value:0});
    window.__pad = {id:'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)', index:0, connected:true, mapping:'standard',
      timestamp:0, axes:[0, 0, 0, 0], buttons:Array.from({length:17}, btn)};
    window.__padOn = false;
    Object.defineProperty(navigator, 'getGamepads', {configurable:true, value:() => [window.__padOn ? window.__pad : null, null, null, null]});
  });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(GAME); await p.waitForTimeout(300);
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem('platformer_save_v2', JSON.stringify({salle1:true, resetV1:true})); });   // salle1 : pas la toute première ouverture (tests_premiere.js)
  await p.reload(); await p.waitForTimeout(300);
  await p.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await p.waitForTimeout(100);
  const T = (fn, a) => p.evaluate(fn, a);
  const run = n => p.evaluate(n => { for(let i = 0; i < n; i++) step(); render(1); }, n);
  // appuyer / relâcher un bouton (numéros de la disposition « standard » : 0 A, 1 B, 2 X, 3 Y, 9 Start, 12-15 croix)
  const hold = (i, on) => p.evaluate(([i, on]) => { const q = window.__pad.buttons[i]; q.pressed = on; q.value = on ? 1 : 0; }, [i, on]);
  const press = async (i, n = 2) => { await hold(i, true); await run(n); await hold(i, false); await run(2); };
  const A = 0, B = 1, X = 2, Y = 3, START = 9, UP = 12, DOWN = 13, LEFT = 14, RIGHT = 15;

  // ---- branchement à chaud
  ok(await T(() => !PAD.on && PAD.ids.size === 0), 'pas de manette au départ');
  await T(() => { window.__padOn = true; }); await run(1);
  ok(await T(() => PAD.ids.size === 1 && PAD.kind === 'xbox'), 'manette branchée : vue au pas suivant (Xbox)');
  ok(await T(() => { const n = document.getElementById('padnote'); return !!n && n.classList.contains('on') && /Manette connectée/.test(n.textContent); }), 'notification « Manette connectée »');

  // ---- menus : la couverture, l'accueil, la répétition, la zone morte
  // v63 : le démarrage (13h_demarrage.js) : crédits, puis écran titre, puis l'accueil
  ok(await T(() => state === 'intro' && INTRO.phase === BOOT_CREDITS), 'au départ : les crédits');
  await run(40);   // après 0,6 s
  await press(A);
  ok(await T(() => state === 'intro' && INTRO.phase === TITLE_SCREEN), 'A passe les crédits : l\'écran titre');
  await run(30); await press(A);
  ok(await T(() => state === 'title' && menu.splash && INTRO.phase === MAIN_MENU), 'A sur l\'écran titre : il s\'ouvre');
  await run(60);
  ok(await T(() => state === 'title' && !menu.splash && menu.page === 'home' && PAD.on), 'on arrive à l\'accueil (mode manette)');
  ok(await T(() => capKey('Espace') === '@a' && capKey('Échap') === '@b' && KEYS_TXT.jump === 'A' && KEYS_TXT.shoot === 'X'), 'mode manette : touches dessinées = boutons A / B, textes = noms des boutons');
  await T(() => { menu.sel.home = 0; });
  await press(DOWN);
  ok(await T(() => menu.sel.home === 1), 'croix bas : bouton suivant');
  await press(UP);
  ok(await T(() => menu.sel.home === 0), 'croix haut : bouton précédent');
  const moves = await T(() => { let n = 0, s = menu.sel.home; window.__pad.buttons[13].pressed = true;
    for(let i = 0; i < 40; i++){ step(); if(menu.sel.home !== s){ n++; s = menu.sel.home; } } window.__pad.buttons[13].pressed = false; step(); return n; });
  ok(moves >= 3 && moves <= 5, `croix gardée : la direction se répète (${moves} pas en 40 images)`);
  await T(() => { menu.sel.home = 0; window.__pad.axes[1] = 0.22; }); await run(30);
  ok(await T(() => menu.sel.home === 0), 'stick à peine poussé (zone morte) : rien ne bouge');
  await T(() => { window.__pad.axes[1] = 0.9; }); await run(1); await T(() => { window.__pad.axes[1] = 0; }); await run(2);
  ok(await T(() => menu.sel.home === 1), 'stick vers le bas : bouton suivant');

  // ---- paramètres > commandes : la colonne « Manette »
  await T(() => { menu.sel.home = 1; }); await press(A); await run(20);
  ok(await T(() => menu.page === 'settings'), 'A : Paramètres');
  await T(() => { seenPowers().shoot = true; menu.sel.settings = settingsRows().findIndex(r => r.id === 'controls'); }); await press(A); await run(20);
  ok(await T(() => menu.page === 'controls'), 'A : page Commandes');
  const ctl = await T(() => { const caps = []; const kc = keycap; keycap = (l, x, y) => { caps.push(l); return kc(l, x, y); }; try{ render(1); } finally { keycap = kc; } return caps; });
  ok(['@a', '@x', '@b', '@y', '@start'].every(c => ctl.includes(c)), 'page Commandes : les boutons de la manette sont dessinés (' + ctl.filter(c => c[0] === '@').join(' ') + ')');
  ok(await T(() => menu.ctrlCol === 1), 'page Commandes à la manette : on arrive dans la colonne « Manette »');
  await press(A);
  ok(await T(() => !menu.bindWait && !menu.padWait && /stick gauche/.test(toast.text)), 'A sur « Aller à gauche » : pas d\'attente, le stick et la croix servent toujours à bouger');
  if(shots) await p.screenshot({path:path.join(shots, 'manette-commandes.png')});
  await press(B); await run(20); await press(B); await run(20);
  ok(await T(() => menu.page === 'home'), 'B, B : retour à l\'accueil');

  // ---- lancer un chapitre (cinématique passable avec A)
  await T(() => { save.openingSeen = true; menu.sel.home = 0; });
  await press(A); await run(20);
  ok(await T(() => menu.page === 'chapters'), 'A sur « Jouer » : la page des chapitres');
  ok(await T(() => /A : jouer/.test(deck.hint.textContent) && /B : retour/.test(deck.hint.textContent)), 'page des chapitres : le rappel montre les boutons de la manette');
  await T(() => { menuSel = 0; });
  await press(A); await run(60);
  ok(await T(() => state === 'opening' && OP.skippable), 'A : le chapitre 1 démarre (cinématique)');
  await press(A); await run(60);
  ok(await T(() => state === 'play' && chIndex === 0 && fadeDir === 0), 'A passe la cinématique : on joue au chapitre 1');

  // ---- en jeu : bouger, sauter, tirer, super tir
  await run(30);
  const x0 = await T(() => player.x);
  await hold(RIGHT, true); await run(30); await hold(RIGHT, false); await run(2);
  const x1 = await T(() => player.x);
  ok(x1 > x0 + 40, `croix droite : XELIAX avance (${Math.round(x0)} -> ${Math.round(x1)})`);
  ok(await T(() => !input.right), 'croix relâchée : il s\'arrête');
  await T(() => { window.__pad.axes[0] = -0.95; }); await run(20); await T(() => { window.__pad.axes[0] = 0; }); await run(2);
  ok(await T(() => player.x) < x1 - 20, 'stick à gauche : il recule');
  await run(20);
  ok(await T(() => player.onGround), 'au sol avant le saut');
  await hold(A, true); await run(3);
  ok(await T(() => player.vy < 0 && !player.onGround && input.jumpHeld), 'A : XELIAX saute (saut gardé)');
  await hold(A, false); await run(2);
  ok(await T(() => !input.jumpHeld), 'A relâché : saut plus court possible');
  await run(60);
  await T(() => { canShoot = true; shots.length = 0; player.shotCD = 0; });
  await press(X, 1);
  ok(await T(() => shots.length > 0), 'X : XELIAX tire');
  await run(30);
  await T(() => { shots.length = 0; });
  await hold(X, true); await run(50);
  ok(await T(() => input.shootHeld && player.charge >= CHARGE_FULL), 'X gardé : le super tir se charge');
  await hold(X, false); await run(2);
  ok(await T(() => !input.shootHeld && shots.length > 0), 'X relâché : le super tir part');

  // ---- pause : Start, choisir une ligne, valider, reprendre
  await press(START);
  ok(await T(() => state === 'pause' && PAD.sel === 0), 'Start : pause, la première ligne est choisie');
  await press(DOWN);
  ok(await T(() => PAD.sel === 1), 'croix bas : ligne suivante');
  await press(UP); await press(A);
  ok(await T(() => state === 'play'), 'A sur « Reprendre » : on rejoue');
  await press(START); await press(B);
  ok(await T(() => state === 'play'), 'B dans la pause : on rejoue');
  await press(START); await run(1);
  if(shots) await p.screenshot({path:path.join(shots, 'manette-pause.png')});
  const menuRow = await T(() => { render(1); return pauseBtns.length; });
  for(let i = 0; i < menuRow - 1; i++) await press(DOWN);   // la dernière ligne : « Retour au menu »
  await press(A); await run(60);
  ok(await T(() => state === 'title'), 'pause > « Retour au menu » avec A : le menu');

  // ---- débranchement en pleine partie : pause
  await T(() => { setState('play'); fade = 0; fadeDir = 0; }); await run(2);
  await T(() => { window.__padOn = false; }); await run(1);
  ok(await T(() => state === 'pause' && !PAD.on && PAD.ids.size === 0), 'manette débranchée en jeu : pause, retour au clavier');
  ok(await T(() => /Manette débranchée/.test(document.getElementById('padnote').textContent)), 'notification « Manette débranchée »');

  // ---- PlayStation : noms et symboles
  await T(() => { window.__pad.id = 'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)'; window.__padOn = true; }); await run(1);
  await press(B); await run(2);
  ok(await T(() => PAD.kind === 'ps' && padName('a') === 'Croix' && KEYS_TXT.dash === 'Rond'), 'manette PlayStation : Croix, Rond, Carré, Triangle');
  // le clavier reprend la main
  await p.keyboard.press('ArrowLeft');
  ok(await T(() => !PAD.on && capKey('Espace') === 'Espace'), 'une touche du clavier : retour aux touches du clavier');
  ok(await T(() => !document.getElementById('pad') && typeof TOUCH === 'undefined'), 'plus de boutons tactiles dans la page');
  ok(await T(() => !document.documentElement.classList.contains('mobile') && document.getElementById('mobile').hidden), 'sur PC : pas d\'écran « téléphone »');
  ok(!errs.length, 'aucune erreur JavaScript ' + errs.join(' | '));
  await ctx.close();

  // ---- téléphone et tablette : l'écran « Ouvre cette page sur un PC », pas de jeu
  for(const dev of ['iPhone 13', 'Pixel 5', 'Galaxy Tab S4', 'iPad (gen 7)']){
    const c = await b.newContext({...devices[dev]});
    const m = await c.newPage();
    const me = []; m.on('pageerror', e => me.push(e.message));
    await m.goto(GAME); await m.waitForTimeout(500);
    const r = await m.evaluate(() => {
      const el = document.getElementById('mobile'), g = document.getElementById('game');
      return {mobile:MOBILE, shown:!el.hidden && getComputedStyle(el).display !== 'none', game:getComputedStyle(g).display, text:el.innerText, room:!!room,
        link:el.querySelector('.m-url').href, wide:document.documentElement.scrollWidth <= window.innerWidth + 1};
    });
    ok(r.mobile && r.shown && r.game === 'none', `${dev} : l'écran pour téléphone s'affiche, le jeu est caché`);
    ok(/se joue sur ordinateur/.test(r.text) && /Ouvre-la sur un ordinateur/.test(r.text) && /clavier/.test(r.text) && /manette/.test(r.text), `${dev} : le texte (ordinateur, clavier ou manette, « Ouvre-la sur un ordinateur »)`);
    ok(r.link === 'https://xeliax9.github.io/aventure-specifique/' && /xeliax9\.github\.io\/aventure-specifique/.test(r.text), `${dev} : l'adresse du jeu`);
    ok(!r.room, `${dev} : le jeu ne démarre pas derrière`);
    // un seul bouton, « M'envoyer le lien » : sans menu de partage, il copie l'adresse et le dit
    const cp = await m.evaluate(async () => {
      let got = null; try{ Object.defineProperty(navigator, 'share', {value:undefined, configurable:true}); }catch(e){}
      Object.defineProperty(navigator, 'clipboard', {value:{writeText:async t => { got = t; }}, configurable:true});
      const btns = [...document.querySelectorAll('#mobile button')]; btns[0].click(); await new Promise(r => setTimeout(r, 50));
      return {n:btns.length, label:btns[0].textContent, got, said:document.querySelector('#mobile .m-etat').textContent};
    });
    ok(cp.n === 1 && cp.label === "M'envoyer le lien" && cp.got === 'https://xeliax9.github.io/aventure-specifique/' && cp.said === 'Lien copié', `${dev} : « M'envoyer le lien » copie l'adresse (${JSON.stringify(cp)})`);
    ok(r.wide, `${dev} : pas de défilement de côté`);
    ok(!me.length, `${dev} : aucune erreur JavaScript ` + me.join(' | '));
    if(shots) await m.screenshot({path:path.join(shots, 'mobile-' + dev.replace(/\W+/g, '-') + '.png')});
    await c.close();
  }

  await b.close();
  console.log(out.join('\n'));
  const fails = out.filter(l => l.startsWith('FAIL')).length;
  console.log(`\n${out.length - fails}/${out.length} réussis`);
  process.exit(fails ? 1 : 0);
})();
