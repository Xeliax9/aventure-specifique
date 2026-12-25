// La version en ligne à la sortie (node outils/build.js --saison1 --out dist/saison1.html), dans le vrai moteur :
// toute la saison 1, l'annonce de la saison 2, puis plus rien d'ouvert (chapitres 4 à 8), sauf pour l'admin.
// usage : node outils/tests/tests_saison1.js   (captures dans outils/tmp/saison1/)
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '../..'), CAP = path.join(ROOT, 'outils', 'tmp', 'saison1');
const url = f => require('url').pathToFileURL(path.join(ROOT, 'dist', f)).href;
fs.mkdirSync(CAP, {recursive:true});
(async () => {
  const b = await chromium.launch();
  let pass = 0, fail = 0; const errs = [];
  const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); c ? pass++ : fail++; };
  const open = async (f, store) => {
    const ctx = await b.newContext({viewport:{width:1280, height:720}});
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(f + ' : ' + e.message));
    await p.addInitScript(() => { Object.defineProperty(navigator, 'getGamepads', {configurable:true, value:() => [null, null, null, null]}); });   // une vraie manette branchée au PC ne doit pas jouer pendant le test
    if(store) await p.addInitScript(s => { if(!sessionStorage.getItem('mis')){ localStorage.setItem('platformer_save_v2', s); sessionStorage.setItem('mis', '1'); } }, JSON.stringify(Object.assign({resetV1:true}, store)));
    await p.goto(url(f) + '?skipIntro=1'); await p.waitForTimeout(600);
    await p.evaluate(() => { window.requestAnimationFrame = () => 0; });
    return p;
  };
  const steps = (p, n) => p.evaluate(n => { for(let i = 0; i < n; i++) step(); render(1); }, n);
  const touche = async (p, k, n = 40) => { await p.keyboard.press(k); await steps(p, n); };
  const chapitres = async p => { await p.evaluate(() => { fade = 0; fadeDir = 0; menu.splash = null; setState('title'); menu.page = 'home'; menu.t = 1; goPage('chapters'); }); await steps(p, 60); };
  // essaie d'entrer dans chaque chapitre de la suite, par le clavier, le bouton JOUER, la validation et playChapter.
  // Chapitres 0 à 3 = saison 1, 4 = bonus, 5 à 8 = saison 2 : aucune salle au-delà du chapitre 3 ne doit être chargée
  const portes = async (p, nom) => {
    await p.evaluate(() => { menuSel = defaultChapter(); });
    await chapitres(p);
    ok(await p.evaluate(() => !menu.reveal && state === 'title'), nom + ' : pas de révélation « Saison 2 débloquée »');
    ok(await p.evaluate(() => [4, 5, 6, 7, 8].every(i => !isUnlocked(i))), nom + ' : chapitres 4 à 8 fermés');
    ok(await p.evaluate(() => seasonOf(menuSel) === 1), nom + ' : le menu s\'ouvre sur la saison 1');
    const dedans = [];
    await p.evaluate(() => { const L = window.__load = loadRoom; window.__loin = []; loadRoom = (c, r) => { if(c > STORY_END) __loin.push(c + ':' + r); return L(c, r); }; });
    const etat = () => p.evaluate(() => `${state}, chapitre ${chIndex}, fondu ${fadeDir}`);
    const note = async m => { if(!(await p.evaluate(() => state === 'title' && chIndex >= 0 && chIndex <= STORY_END))) dedans.push(`${m} (${await etat()})`); };
    if(await p.evaluate(() => s2Visible())){
      await touche(p, 's'); ok(await p.evaluate(() => menuSel >= S2_FIRST), nom + ' : S montre la saison 2');
      while(await p.evaluate(() => menuSel > S2_FIRST)) await touche(p, 'ArrowLeft', 10);
      for(let i = 5; i <= 8; i++){
        for(const k of ['Space', 'Enter', 'ArrowUp', 'w']){ await touche(p, k); await note(`${k} sur ${i}`); }
        await p.evaluate(() => deck.play.click()); await steps(p, 40); await note('JOUER sur ' + i);
        await p.evaluate(() => confirmAction()); await steps(p, 40); await note('valider sur ' + i);
        if(await p.evaluate(i => menuSel !== i, i)) dedans.push('la carte ' + i + ' n\'est pas choisie');
        await touche(p, 'ArrowRight', 20);
      }
    }
    // au clavier, les flèches ne vont pas plus loin que le chapitre 4
    for(let i = 0; i < 9; i++) await touche(p, 'ArrowRight', 10);
    ok(await p.evaluate(() => menuSel <= STORY_END || s2Visible()), nom + ' : la flèche droite s\'arrête à la saison 1');
    await chapitres(p);
    const refus = [];
    for(let i = 4; i <= 8; i++){
      // (playChapter ne fait rien pendant un fondu : on part d'un menu posé, sinon l'essai ne prouverait rien)
      const r = await p.evaluate(i => { toast = {text:'', t:0, max:0}; const pret = state === 'title' && fadeDir === 0; playChapter(i); return {pret, refuse:toast.text === lockText(i) && fadeDir === 0 && state === 'title'}; }, i);
      if(!r.pret || !r.refuse) refus.push(i + (r.pret ? '' : ' (menu pas prêt)'));
      await steps(p, 40); await note('playChapter ' + i);
    }
    ok(!refus.length, nom + ' : playChapter 4 à 8 répond « fermé »' + (refus.length ? ' — sauf ' + refus.join(', ') : ''));
    ok(!dedans.length, nom + ' : aucune entrée vers la suite' + (dedans.length ? ' : ' + dedans.join(', ') : ''));
    const loin = await p.evaluate(() => { loadRoom = __load; return __loin; });
    ok(!loin.length, nom + ' : aucune salle après le chapitre 4 chargée, même derrière le menu' + (loin.length ? ' : ' + loin.join(', ') : ''));
    ok(await p.evaluate(() => !settingsRows().some(r => r.id === 'bonus' || r.id === 'test' || r.demoOff)), nom + ' : Paramètres tout ouverts, sans défi final ni page de test');
  };

  // ---- 1. un nouveau joueur : l'ouverture, puis les chapitres 1 à 4 à la suite
  let p = await open('saison1.html');
  ok(await p.evaluate(() => SAISON1 && !DEMO && !s2Visible() && isUnlocked(0) && !isUnlocked(1)), 'nouvelle partie : chapitre 1 ouvert, pas de saison 2 en vue');
  for(const [i, page] of [[1, 'settings'], [2, 'credits']]){
    await p.evaluate(i => { menu.splash = null; fade = 0; fadeDir = 0; menu.page = 'home'; menu.t = 1; homeActivate(i); }, i); await steps(p, 40);
    ok(await p.evaluate(g => menu.page === g, page), 'accueil : « ' + page + ' » s\'ouvre');
  }
  for(const g of ['look', 'son', 'jeu', 'controls']){ await p.evaluate(g => { goPage(g); }, g); await steps(p, 40); }
  ok(await p.evaluate(() => { SET.skin = 'menthe'; const r = skinOf().id; SET.skin = 'indigo'; return r === 'menthe'; }), 'la couleur de XELIAX se change');
  await p.evaluate(() => { menu.page = 'home'; menu.t = 1; openPetFromHome(); }); await steps(p, 60);
  ok(await p.evaluate(() => state === 'pet'), 'le coin de XELIAX s\'ouvre');
  await p.evaluate(() => closePet()); await steps(p, 60);
  await chapitres(p); await p.evaluate(() => playChapter(0)); await steps(p, 2);
  ok(await p.evaluate(() => state === 'opening'), 'chapitre 1 : la cinématique d\'ouverture');
  for(let i = 0; i < 3; i++){
    await p.evaluate(i => { fade = 0; fadeDir = 0; pendingAction = null; newRun(i); fade = 0; fadeDir = 0; chapterClear(); }, i);
    await steps(p, 400);
    await p.evaluate(() => confirmAction()); await steps(p, 60);
    ok(await p.evaluate(i => state === 'play' && chIndex === i + 1, i), `chapitre ${i + 1} fini : le chapitre ${i + 2} s'ouvre`);
  }
  // ---- 2. finir 4-4 : l'annonce, les résultats, le menu
  await p.evaluate(() => { loadRoom(3, CHAPTERS[3].rooms.length - 1); setState('play'); chapterClear(); });
  ok(await p.evaluate(() => state === 'annonce' && !ANN.test), 'fin de 4-4 : l\'annonce de la saison 2');
  await p.evaluate(() => { while(ANN.t < ANN_END + 40) step(); render(1); });
  await p.screenshot({path:path.join(CAP, '1-annonce.png')});
  await touche(p, 'Space', 120);
  ok(await p.evaluate(() => state === 'win' && clearInfo.season === 1), 'puis l\'écran des résultats');
  await p.screenshot({path:path.join(CAP, '2-resultats.png')});
  await touche(p, 'Space', 120);
  ok(await p.evaluate(() => state === 'title' && menu.page === 'chapters' && menuSel === 3 && !menu.reveal), 'puis le menu, sur le chapitre 4');
  await steps(p, 60);
  ok(await p.evaluate(() => !!menu.or && skinOpen(SKINS.find(s => s.id === 'or')) && !skinOpen(SKINS.find(s => s.id === 'cristal'))), 'la couleur Or est offerte au retour au menu (pas le Cristal)');
  await steps(p, 260); await p.evaluate(() => render(1)); await p.screenshot({path:path.join(CAP, '2b-or.png')});
  await touche(p, 'Space', 40);
  ok(await p.evaluate(() => !menu.or && save.orVu && !save.orDue && skinOf().id === 'or'), 'Espace : XELIAX porte l\'or, la scène ne se rejoue pas');
  await touche(p, 's', 90);
  ok(await p.evaluate(() => menuSel === 3 && !s2Visible() && MAIN_CH.every(i => CHAPTERS[i].season !== 2) && !menu.fly), 'S : aucune carte ni trace de la saison 2 (pas de spoil)');
  await p.screenshot({path:path.join(CAP, '3-saison2.png')});
  await portes(p, 'saison 1 finie');
  ok(await p.evaluate(() => !save.s2Revealed && !save.s2Seen), 'la révélation reste intacte pour l\'ouverture de la saison 2');
  // relancer la page : pareil
  await p.reload(); await p.waitForTimeout(600); await p.evaluate(() => { window.requestAnimationFrame = () => 0; });
  ok(await p.evaluate(() => save.bestCh[3] != null && !isUnlocked(5)), 'après rechargement : saison 1 gardée, saison 2 fermée');
  await p.context().close();

  // ---- 3. sauvegarde du jeu complet, tout fini, avec des reprises en saison 2
  const reprise = {ri:1, score:0, coins:0, got:[], elapsed:0, chStart:0};
  const complet = {unlocked:5, unlocked2:4, s2Done:true, s2Seen:true, s2Revealed:true, lastSeason:2, goldFicelle:true, bank:50,
    bestCh:[9e4, 9e4, 9e4, 9e4, 9e4, 9e4, 9e4, 9e4, 9e4], gems:[true, true, true, true, false, true], resume:{2:reprise, 5:reprise, 6:reprise, 7:reprise, 8:reprise}, settings:{creator:false}};
  p = await open('saison1.html', complet);
  await portes(p, 'sauvegarde du jeu complet');
  await p.evaluate(() => playChapter(2)); await steps(p, 60);
  ok(await p.evaluate(() => state === 'play' && chIndex === 2 && rIndex === 1), 'la reprise d\'un chapitre de la saison 1 marche');
  await p.context().close();

  // ---- 4. sauvegardes de la démo (joueur, puis admin de la démo)
  p = await open('saison1.html', {unlocked:3, bestCh:[9e4, 9e4], settings:{creator:false, demoAdmin:false}});
  await portes(p, 'sauvegarde de la démo');
  await p.evaluate(() => playChapter(2)); await steps(p, 60);
  ok(await p.evaluate(() => state === 'play' && chIndex === 2), 'démo finie : le chapitre 3 se joue tout de suite');
  await p.context().close();
  p = await open('saison1.html', {unlocked:3, bestCh:[9e4, 9e4], settings:{creator:false, demoAdmin:true}});
  ok(await p.evaluate(() => !isUnlocked(5)), 'admin de la démo : à reconnecter ici');

  // ---- 5. l'admin connecté : tout est ouvert ; déconnecté : tout se referme
  await p.evaluate(() => setSetting('creator', true));
  await chapitres(p);
  ok(await p.evaluate(() => [4, 5, 6, 7, 8].every(isUnlocked) && settingsRows().some(r => r.id === 'test') && settingsRows().some(r => r.id === 'bonus')), 'admin connecté : chapitres 4 à 8, défi final et page de test ouverts');
  await p.evaluate(() => { menu.reveal = null; playChapter(5); }); await steps(p, 60);
  ok(await p.evaluate(() => state !== 'title' && chIndex === 5), 'admin connecté : la saison 2 se joue');
  await p.evaluate(() => { toMenu(); setSetting('creator', false); }); await steps(p, 60);
  await portes(p, 'admin déconnecté');
  await p.context().close();

  // ---- 6. le jeu complet et la démo ne changent pas
  p = await open('aventure.html', {unlocked:5, bestCh:[9e4, 9e4, 9e4, 9e4]});
  ok(await p.evaluate(() => !SAISON1 && !s1On() && isUnlocked(5) && s2Ouverte() && revealDue() && cardInfo(6).badge[0] === 'Verrouillé'), 'jeu complet : la saison 2 s\'ouvre, avec sa révélation');
  await p.context().close();
  p = await open('demo.html', {unlocked:5, bestCh:[9e4, 9e4, 9e4, 9e4]});
  ok(await p.evaluate(() => DEMO && !SAISON1 && !isUnlocked(2) && !s2Visible() && cardInfo(2).badge[0] === 'Démo' && lockText(2) === 'Pas disponible dans la démo'), 'démo : chapitres 1 et 2 seulement');
  await p.context().close();

  ok(errs.length === 0, 'aucune erreur JavaScript' + (errs.length ? ' : ' + errs.join(' | ') : ''));
  console.log(fail ? fail + ' échec(s)' : 'TOUT PASSE (' + pass + ')');
  await b.close();
  process.exit(fail ? 1 : 0);
})();
