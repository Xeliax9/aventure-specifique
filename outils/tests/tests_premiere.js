// v0.10.01 : la toute première ouverture du jeu (13h_premiere_fois.js) : sauvegarde vide -> scène -> titre avec « Jouer »
// -> ouverture du chapitre 1. Une seule fois ; passable ; clavier, souris, manette ; « Animations réduites » ; démo ; saison 1.
// Usage : node outils/tests/tests_premiere.js
const { chromium } = require('playwright');
const path = require('path'), url = require('url'), fs = require('fs'), os = require('os');
const f = n => n.startsWith('file:') ? n : url.pathToFileURL(path.resolve(__dirname, '../../dist', n)).href;
(async () => {
  const b = await chromium.launch();
  const out = [], ok = (c, m) => out.push((c ? 'PASS ' : 'FAIL ') + m);
  async function open(nom, {sauve, opts, param = ''} = {}){
    const ctx = await b.newContext({viewport:{width:1280, height:720}, ...opts});
    await ctx.addInitScript(() => { Object.defineProperty(navigator, 'getGamepads', {configurable:true, value:() => [null, null, null, null]}); });
    if(sauve) await ctx.addInitScript(s => { if(!localStorage.getItem('platformer_save_v2')) localStorage.setItem('platformer_save_v2', s); }, JSON.stringify(sauve));
    const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
    const pret = async () => { await p.waitForTimeout(400); await p.evaluate(() => { window.requestAnimationFrame = () => 0; }); await p.waitForTimeout(60); };
    await p.goto(f(nom) + param); await pret();
    const T = (fn, a) => p.evaluate(fn, a);
    return {ctx, p, errs, T, recharge:async () => { await p.reload(); await pret(); },
      run:n => T(n => { for(let i = 0; i < n; i++){ step(); if(i % 5 === 0) render(1); } render(1); }, n),
      key:k => T(k => { window.dispatchEvent(new KeyboardEvent('keydown', {key:k})); window.dispatchEvent(new KeyboardEvent('keyup', {key:k})); }, k)};
  }
  const debut = q => q.T(() => { INTRO.fontsOk = true; introStart(); });
  const fin = async (q, nom) => { ok(!q.errs.length, 'aucune erreur (' + nom + ') ' + q.errs.join(' | ')); await q.ctx.close(); };

  // ---- 1. sauvegarde vide : toute la scène, puis Jouer au clavier
  let q = await open('aventure.html');
  ok(await q.T(() => state === 'intro' && INTRO.prem && INTRO.phase === PREMIERE), 'sauvegarde vide : la scène de la première fois');
  ok(await q.T(() => freshSave().salle1 === false && !save.salle1), 'salle1 est dans freshSave(), encore faux');
  await debut(q);
  const n = await q.T(() => { let n = 0; while(INTRO.phase === PREMIERE && n < 2000){ step(); if(n % 5 === 0) render(1); n++; } return n; });
  ok(n > 200 && n <= 360, `la scène dure ${n} pas (6 s au plus)`);
  ok(await q.T(() => INTRO.phase === TITLE_SCREEN && PREM.x === PREM_X && PREM.lance === PREM_LANCE && PREM.h === 0), 'à la fin : XELIAX près du coussin, la ficelle posée');
  await q.run(100); await q.key('x'); await q.key('Escape');
  ok(await q.T(() => INTRO.phase === TITLE_SCREEN), 'une touche au hasard ne lance pas la partie');
  await q.key(' ');
  ok(await q.T(() => INTRO.phase === PREM_DEPART), 'Espace : « Jouer »');
  await q.key(' ');
  await q.run(76);
  ok(await q.T(() => state === 'opening' && chIndex === 0 && rIndex === 0 && !INTRO.prem && !INTRO.snap && INTRO.phase === MAIN_MENU), 'puis l\'ouverture du chapitre 1, sans passer par les menus');
  await q.run(40);
  ok(await q.T(() => fade === 0 && fadeDir === 0 && state === 'opening'), 'le noir s\'est ouvert sur l\'ouverture');
  // ---- la salle 1-1 pas finie : la scène revient, même après avoir joué et ramassé des pièces
  await q.T(() => { save.bank = 5; persist(); });
  await q.recharge();
  ok(await q.T(() => state === 'intro' && INTRO.prem && INTRO.phase === PREMIERE), 'relancé sans avoir fini la salle 1-1 : la scène revient');
  await debut(q); await q.run(480); await q.key(' '); await q.run(80);
  ok(await q.T(() => state === 'opening'), 'et « Jouer » relance l\'ouverture du chapitre 1');
  // ---- XELIAX passe la porte de la salle 1-1 : le démarrage habituel
  ok(await q.T(() => { endOpening(); for(const e of [...enemies, ...bats]) e.alive = false; let n = 0; while(!exitT && n++ < 300){ player.x = door.x + door.w / 2 - 11; player.y = door.y + door.h - player.h; player.vy = 0; hasKey = true; step(); } for(let i = 0; i < 60; i++) step(); return rIndex === 1 && save.salle1 === true && JSON.parse(localStorage.getItem(SAVE_KEY)).salle1 === true; }), 'la porte de la salle 1-1 passée : retenu dans la sauvegarde');
  await q.recharge();
  ok(await q.T(() => state === 'intro' && !INTRO.prem && INTRO.phase === BOOT_CREDITS), 'ensuite : le démarrage habituel');
  // « Effacer la progression » : on repart de zéro, la scène aussi
  await q.T(() => { menu.resetT = 100; resetProgress(); });
  ok(await q.T(() => debutNeuf()), 'progression effacée : la première fois recommence au prochain lancement');
  await fin(q, 'jeu complet');

  // ---- 2. passer, souris, Paramètres
  q = await open('aventure.html'); await debut(q); await q.run(10);
  await q.p.mouse.click(640, 200);
  ok(await q.T(() => INTRO.phase === PREMIERE), 'pas de passage avant 0,3 s');
  await q.run(60); await q.p.mouse.click(640, 200);
  ok(await q.T(() => INTRO.phase === TITLE_SCREEN && premPose() && PREM.x === PREM_X), 'un clic passe la scène : le titre, tout est en place');
  await q.p.mouse.click(640, 655);
  ok(await q.T(() => INTRO.phase === TITLE_SCREEN), 'pas de double clic (0,4 s)');
  await q.run(90); await q.p.mouse.click(300, 200);
  ok(await q.T(() => INTRO.phase === TITLE_SCREEN), 'un clic à côté des boutons ne fait rien');
  await q.p.mouse.move(640, 655);
  ok(await q.T(() => canvas.style.cursor === 'pointer'), 'la souris sur « Jouer » : le curseur change');
  await q.p.mouse.click(1170, 676); await q.run(60);
  ok(await q.T(() => state === 'title' && menu.page === 'settings' && !menu.splash && !INTRO.snap && !INTRO.prem), '« Paramètres » : la page s\'ouvre');
  await q.key('Escape'); await q.run(30);
  ok(await q.T(() => menu.page === 'home'), 'Échap : l\'accueil');
  await fin(q, 'souris');

  // ---- 3. manette
  q = await open('aventure.html'); await debut(q); await q.run(40);
  await q.T(() => padDown('a')); ok(await q.T(() => INTRO.phase === TITLE_SCREEN), 'manette : A passe la scène');
  await q.run(90); await q.T(() => padDown('down')); ok(await q.T(() => PREM.sel === 1), 'la croix choisit « Paramètres »');
  await q.T(() => padDown('up')); await q.T(() => padDown('a')); ok(await q.T(() => INTRO.phase === PREM_DEPART), 'A : « Jouer »');
  await fin(q, 'manette');

  // ---- 4. Animations réduites : pas de caméra, pas de course
  q = await open('aventure.html', {opts:{reducedMotion:'reduce'}}); await debut(q); await q.run(120);
  ok(await q.T(() => REDUCED && INTRO.phase === PREMIERE && PREM.x < 0), 'animations réduites : les crédits seuls, rien ne bouge');
  await q.run(40); ok(await q.T(() => INTRO.phase === TITLE_SCREEN && premPose()), 'puis le titre, en fondu');
  await q.run(40); await q.key('Enter'); await q.run(80);
  ok(await q.T(() => state === 'opening'), 'et « Jouer » mène à l\'ouverture');
  await fin(q, 'animations réduites');

  // ---- 5. quelqu'un qui a déjà joué (sauvegarde d'avant, sans salle1) ; ?skipIntro=1 ; démo ; version saison 1
  q = await open('aventure.html', {sauve:{unlocked:2, openingSeen:true, resetV1:true}});
  ok(await q.T(() => INTRO.phase === BOOT_CREDITS && !INTRO.prem), 'ancienne sauvegarde : jamais la scène de la première fois'); await fin(q, 'ancienne sauvegarde');
  q = await open('aventure.html', {param:'?skipIntro=1'});
  ok(await q.T(() => state === 'title' && menu.page === 'home' && !INTRO.prem), '?skipIntro=1 : l\'accueil'); await fin(q, 'skipIntro');
  for(const nom of ['demo.html', 'saison1.html']){
    q = await open(nom); await debut(q); await q.run(480); await q.key(' '); await q.run(80);
    ok(await q.T(() => state === 'opening' && chIndex === 0), nom + ' : la même première fois, jusqu\'à l\'ouverture');
    await q.T(() => { save.salle1 = true; persist(); }); await q.recharge(); ok(await q.T(() => !INTRO.prem && INTRO.phase === BOOT_CREDITS), nom + ' : plus rien une fois la salle 1-1 finie'); await fin(q, nom);
  }

  // ---- 6. ancienne sauvegarde qui n'a que sa reprise : la reprise perdue (game over puis menu), toujours pas de scène
  q = await open('aventure.html', {sauve:{resetV1:true, resume:{0:{ri:2, score:0, got:[]}}}});
  ok(await q.T(() => !INTRO.prem && save.salle1 === true), 'ancienne reprise en salle 1-3 : retenu comme salle 1-1 finie');
  await q.T(() => { introOpen(); playChapter(0); state = 'over'; keepResume(); });
  ok(await q.T(() => !save.resume[0]), 'game over puis menu : la reprise est effacée');
  await q.recharge();
  ok(await q.T(() => !INTRO.prem && INTRO.phase === BOOT_CREDITS), 'au lancement suivant : toujours pas la scène'); await fin(q, 'reprise perdue');
  // ---- 7. sortie de la version 1.0.0 : la remise à zéro redonne la scène, une fois la salle 1-1 finie plus rien
  const v1 = path.join(os.tmpdir(), 'aventure_v1_premiere.html');
  fs.writeFileSync(v1, fs.readFileSync(path.resolve(__dirname, '../../dist/aventure.html'), 'utf8').replace(/const VERSION = '[^']*'/, "const VERSION = 'v1.0.0'"));
  q = await open(url.pathToFileURL(v1).href, {sauve:{unlocked:5, salle1:true}});
  ok(await q.T(() => VERSION === 'v1.0.0' && save.resetV1 && INTRO.prem && INTRO.phase === PREMIERE), 'remise à zéro 1.0.0 : la scène revient');
  await q.T(() => { save.salle1 = true; persist(); }); await q.recharge();
  ok(await q.T(() => !INTRO.prem && INTRO.phase === BOOT_CREDITS), '1.0.0, salle 1-1 finie : le démarrage habituel'); await fin(q, 'version 1.0.0');
  fs.rmSync(v1, {force:true});

  await b.close();
  console.log(out.join('\n'));
  const e = out.filter(l => l.startsWith('FAIL')).length;
  console.log(e ? `${e} ÉCHEC(S)` : `TOUT PASSE (${out.length})`);
  process.exit(e ? 1 : 0);
})();
