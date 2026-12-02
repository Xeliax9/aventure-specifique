// v63 : les boutons de la manette se changent dans Paramètres > Commandes (SET.padKeys, 13e_manette.js).
// Manette simulée (navigator.getGamepads remplacé, comme tests_manette.js).
// Usage : node outils/tests/tests_pad_touches.js [dossier-captures]
const { chromium } = require('playwright');
const path = require('path'), url = require('url');
const GAME = url.pathToFileURL(path.resolve(__dirname, '../../dist/aventure.html')).href + '?skipIntro=1';   // v63 : droit à l'accueil (le démarrage est testé par tests_intro.js)
const XBOX = 'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)';
const SONY = 'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)';
(async () => {
  const shots = process.argv[2];
  const b = await chromium.launch();
  const out = [], ok = (c, m) => out.push((c ? 'PASS ' : 'FAIL ') + m);
  const ctx = await b.newContext({viewport:{width:1280, height:720}});
  await ctx.addInitScript(id => {
    const btn = () => ({pressed:false, touched:false, value:0});
    window.__pad = {id, index:0, connected:true, mapping:'standard', timestamp:0, axes:[0, 0, 0, 0], buttons:Array.from({length:17}, btn)};
    window.__padOn = false;
    Object.defineProperty(navigator, 'getGamepads', {configurable:true, value:() => [window.__padOn ? window.__pad : null, null, null, null]});
  }, XBOX);
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const T = (fn, a) => p.evaluate(fn, a);
  const run = n => p.evaluate(n => { for(let i = 0; i < n; i++) step(); render(1); }, n);
  const hold = (i, on) => p.evaluate(([i, on]) => { const q = window.__pad.buttons[i]; q.pressed = on; q.value = on ? 1 : 0; }, [i, on]);
  const press = async (i, n = 2) => { await hold(i, true); await run(n); await hold(i, false); await run(2); };
  const A = 0, B = 1, X = 2, Y = 3, LB = 4, RB = 5, START = 9, UP = 12, DOWN = 13, RIGHT = 15;
  // ouvre le jeu (rAF coupé : on fait avancer le moteur à la main), toutes les actions déjà connues
  const boot = async (clear) => {
    if(clear){ await p.goto(GAME); await p.waitForTimeout(200); await T(() => localStorage.clear()); }
    await p.reload(); await p.waitForTimeout(300);
    await T(() => { window.requestAnimationFrame = () => 0; });
    await p.waitForTimeout(80);
    await T(() => { const s = seenPowers(); s.shoot = s.dash = s.dj = true; save.openingSeen = true; menu.splash = null; menu.t = 1; });
  };
  // va à la page Commandes par les menus, à la manette
  const toControls = async () => {
    await T(() => { goPage('settings'); menu.t = 1; menu.from = null; menu.sel.settings = settingsRows().findIndex(r => r.id === 'controls'); });
    await run(2); await press(A); await run(20);
  };
  const rowOf = id => T(id => keyRows().findIndex(r => r.id === id), id);
  const goRow = async id => { const j = await rowOf(id); await T(j => { menu.sel.controls = j; }, j); };
  const caps = () => T(() => { const c = []; const kc = keycap; keycap = (l, x, y) => { c.push(l); return kc(l, x, y); }; try{ render(1); } finally { keycap = kc; } return c; });
  const shot = async name => { if(shots){ await T(() => { toast.t = 0; }); await run(30); await p.screenshot({path:path.join(shots, name + '.png')}); } };

  await boot(true);
  ok(await T(() => JSON.stringify(SET.padKeys) === JSON.stringify({jump:0, shoot:2, dash:1, talk:3, pause:9})), 'boutons de départ : A sauter, X tirer, B dash, Y parler, Start pause');

  // ---- sans manette : la page le dit, montre les boutons, et ne lance pas d'attente
  await T(() => { goPage('controls'); menu.t = 1; menu.from = null; }); await run(30);
  ok(await T(() => !PAD.on && menu.ctrlCol === 0), 'au clavier : on arrive dans la colonne « Clavier »');
  let c = await caps();
  ok(['@a', '@x', '@b', '@y', '@start'].every(k => c.includes(k)), 'sans manette : les boutons actuels sont quand même dessinés');
  await shot('commandes-clavier');
  await T(() => { menu.sel.controls = keyRows().findIndex(r => r.id === 'jump'); menu.ctrlCol = 1; }); await run(2);
  await shot('commandes-sans-manette');
  await T(() => controlsActivate(menu.sel.controls, 1));
  ok(await T(() => !menu.padWait && /Branche une manette/.test(toast.text)), 'sans manette : « Branche une manette pour changer ses boutons »');

  // ---- manette branchée : on change « Sauter » pour RB
  await T(() => { window.__padOn = true; }); await run(1);
  await toControls();
  ok(await T(() => menu.page === 'controls' && PAD.on && menu.ctrlCol === 1), 'à la manette : page Commandes, colonne « Manette »');
  await goRow('jump'); await run(2);
  await shot('commandes-manette-xbox');
  await press(A);
  ok(await T(() => menu.padWait === 'jump'), 'A sur « Sauter » : en attente d\'un bouton');
  await shot('commandes-attente-bouton');
  await press(DOWN);
  ok(await T(() => menu.padWait === 'jump' && keyRows()[menu.sel.controls].id === 'jump'), 'pendant l\'attente, la croix ne bouge pas la sélection');
  await press(RB);
  ok(await T(() => !menu.padWait && SET.padKeys.jump === 5 && SET.padKeys.dash === 1), 'RB : « Sauter » passe sur RB');
  c = await caps();
  ok(c.includes('@rb') && await T(() => padRowCaps(keyRows().find(r => r.id === 'jump')).join() === '@rb'), 'la page montre RB pour sauter (et plus A)');

  // ---- échange : « Tirer » sur RB -> « Sauter » récupère X
  await goRow('shoot'); await press(A); await press(RB);
  ok(await T(() => SET.padKeys.shoot === 5 && SET.padKeys.jump === 2 && /échangé/.test(toast.text)), 'bouton déjà pris : les deux actions échangent (Tirer RB, Sauter X)');
  ok(await T(() => new Set(Object.values(SET.padKeys)).size === 5), 'jamais deux actions sur le même bouton');

  // ---- annuler : B gardé, Échap, délai
  await goRow('talk'); await press(A);
  await hold(B, true); await run(50); await hold(B, false); await run(2);
  ok(await T(() => !menu.padWait && SET.padKeys.talk === 3 && SET.padKeys.dash === 1), 'B gardé : annulé, rien ne change');
  await press(A); await press(B, 3);
  ok(await T(() => !menu.padWait && SET.padKeys.talk === 1 && SET.padKeys.dash === 3), 'B court : « Parler » passe sur B (le dash prend Y)');
  await press(A); await p.keyboard.press('Escape'); await run(2);
  ok(await T(() => !menu.padWait && menu.page === 'controls'), 'Échap au clavier : annulé, on reste sur la page');
  await T(() => { PAD.on = true; });
  await goRow('pause'); await press(A); await run(370);
  ok(await T(() => !menu.padWait && SET.padKeys.pause === 9), 'sans réponse pendant 6 s : annulé');

  // ---- les menus restent navigables (A valide, B revient, quel que soit le bouton du saut)
  await press(UP);
  ok(await T(() => keyRows()[menu.sel.controls].id === 'talk'), 'croix haut : ligne précédente');
  await press(B); await run(20);
  ok(await T(() => menu.page === 'settings'), 'B : retour aux Paramètres');
  await press(B); await run(20);
  ok(await T(() => menu.page === 'home'), 'B : retour à l\'accueil');
  await T(() => { menu.sel.home = 0; }); await press(A); await run(20);
  ok(await T(() => menu.page === 'chapters'), 'A (qui ne saute plus) valide toujours dans les menus');

  // ---- la sauvegarde garde les boutons
  const saved = await T(() => JSON.stringify(SET.padKeys));
  await boot(false);
  ok(await T(() => JSON.stringify(SET.padKeys)) === saved, 'après rechargement : les boutons choisis sont gardés ' + saved);

  // ---- en jeu : X saute, A ne saute plus ; RB tire ; Y dash ; B parle
  await T(() => { window.__padOn = true; }); await run(1);
  await T(() => { goPage('chapters'); menu.t = 1; menu.from = null; menuSel = 0; }); await run(2);
  await press(A); await run(60);
  if(await T(() => state === 'opening')){ await press(A); await run(60); }
  ok(await T(() => state === 'play' && fadeDir === 0), 'A lance le chapitre 1 : on joue');
  await run(40);
  ok(await T(() => player.onGround), 'au sol');
  await hold(A, true); await run(3);
  ok(await T(() => player.onGround && player.vy >= 0), 'A : XELIAX ne saute plus');
  await hold(A, false); await run(2);
  await hold(X, true); await run(3);
  ok(await T(() => player.vy < 0 && !player.onGround), 'X : XELIAX saute');
  await hold(X, false); await run(60);
  await T(() => { canShoot = true; shots.length = 0; player.shotCD = 0; });
  await press(RB, 1);
  ok(await T(() => shots.length > 0), 'RB : XELIAX tire');
  ok(await T(() => capKey('Espace') === '@x' && shootCap() === '@rb' && padCap('talk') === '@b' && KEYS_TXT.jump === 'X' && KEYS_TXT.shoot === 'RB' && KEYS_TXT.dash === 'Y' && KEYS_TXT.talk === 'B'),
    'touches affichées en jeu : X sauter, RB tirer, Y dash, B parler');
  await press(START);
  ok(await T(() => state === 'pause'), 'Start : pause');
  c = await caps();
  ok(c.includes('@start'), 'pause : « Reprendre » montre le bouton de pause');
  await press(B); await run(2);
  ok(await T(() => state === 'play'), 'B dans la pause : on rejoue (menus fixes)');

  // ---- remettre les boutons de départ (dernière ligne, colonne Manette)
  await T(() => { setState('title'); goPage('controls'); menu.t = 1; menu.from = null; menu.sel.controls = keyRows().length; menu.ctrlCol = 1; }); await run(2);
  await press(A);
  ok(await T(() => JSON.stringify(SET.padKeys) === JSON.stringify({jump:0, shoot:2, dash:1, talk:3, pause:9}) && /Boutons de départ/.test(toast.text)), '« Remettre au départ : les boutons » : boutons de départ remis');
  ok(await T(() => SET.keys.jump === 'w'), 'les touches du clavier ne bougent pas');
  await T(() => { SET.padKeys.jump = 5; SET.padKeys.shoot = 0; menu.sel.controls = keyRows().length; menu.ctrlCol = 0; }); await press(A);
  ok(await T(() => SET.padKeys.jump === 5), '« Remettre au départ : les touches » ne touche pas aux boutons');
  await T(() => { SET.padKeys = Object.assign({}, PAD_DEF); persist(); });

  // ---- la souris : un clic dans la colonne Manette lance l'attente, un autre clic l'annule
  await T(() => { const j = keyRows().findIndex(r => r.id === 'dash'); render(1); const h = menu.hits.find(h => h.id === 'key:' + j + ':1'); h.click(); });
  ok(await T(() => menu.padWait === 'dash'), 'clic dans la colonne Manette : attente d\'un bouton');
  await T(() => controlsActivate(0, 0));
  ok(await T(() => !menu.padWait), 'un autre clic : annulé');

  // ---- PlayStation : symboles et titre de colonne
  await T(id => { window.__pad.id = id; }, SONY); await run(2); await press(DOWN);
  await goRow('jump'); await run(2);
  ok(await T(() => PAD.kind === 'ps'), 'manette PlayStation reconnue');
  await shot('commandes-manette-playstation');

  // ---- anciennes sauvegardes : fusion propre
  const load = async st => { await T(st => { localStorage.setItem('platformer_save_v2', st); }, JSON.stringify(st)); await boot(false); return T(() => JSON.stringify(SET.padKeys)); };
  ok(await load({settings:{}}) === JSON.stringify({jump:0, shoot:2, dash:1, talk:3, pause:9}), 'sauvegarde sans boutons : boutons de départ');
  ok(await load({settings:{padKeys:{jump:7}}}) === JSON.stringify({jump:7, shoot:2, dash:1, talk:3, pause:9}), 'sauvegarde partielle : complétée');
  ok(await load({settings:{padKeys:{jump:2}}}) === JSON.stringify({jump:0, shoot:2, dash:1, talk:3, pause:9}), 'deux actions sur le même bouton : boutons de départ');
  ok(await load({settings:{padKeys:{jump:'x', shoot:42}}}) === JSON.stringify({jump:0, shoot:2, dash:1, talk:3, pause:9}), 'valeurs farfelues : ignorées');

  ok(!errs.length, 'aucune erreur JavaScript ' + errs.join(' | '));
  await b.close();
  console.log(out.join('\n'));
  const fails = out.filter(l => l.startsWith('FAIL')).length;
  console.log(`\n${out.length - fails}/${out.length} réussis`);
  process.exit(fails ? 1 : 0);
})();
