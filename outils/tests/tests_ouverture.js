// v53 : cinématique d'ouverture du chapitre 1 ; la pie reste cachée dans la démo. Usage : node outils/tests/tests_ouverture.js [dossier-captures]
const { chromium } = require('playwright');
const path = require('path'), url = require('url');
(async () => {
  const shots = process.argv[2];
  const b = await chromium.launch();
  const out = [], ok = (c, m) => out.push((c ? 'PASS ' : 'FAIL ') + m);
  const open = async file => {
    const p = await b.newPage({viewport:{width:1280, height:720}});
    p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await p.goto(url.pathToFileURL(path.resolve(__dirname, '../../dist', file)).href);
    await p.waitForTimeout(300);
    await p.evaluate(() => { localStorage.clear(); });
    await p.reload(); await p.waitForTimeout(300);
    await p.evaluate(() => { window.requestAnimationFrame = () => 0; });
    await p.waitForTimeout(100);
    return p;
  };
  const p = await open('aventure.html');
  const T = fn => p.evaluate(fn);
  const run = n => p.evaluate(`(() => { for(let i = 0; i < ${n}; i++) step(); render(1); })()`);

  // première fois : impossible de passer, dure 10 à 14 s, le chrono ne tourne pas
  await T(() => {   // les images, sans ce que le jeu pose dessus
    window.pix = () => { render(1); return ctx.getImageData(0, 0, canvas.width, canvas.height).data; };
    window.ecart = (a, b) => { let n = 0; for(let i = 0; i < a.length; i += 4) if(Math.abs(a[i] - b[i]) > 12 || Math.abs(a[i + 1] - b[i + 1]) > 12 || Math.abs(a[i + 2] - b[i + 2]) > 12) n++; return n * 400 / a.length; };   // % de pixels changés
  });
  await T(() => { menu.splash = null; playChapter(0); });
  ok(await T(() => state === 'opening' && !OP.skippable), 'chapitre 1 : la cinématique démarre, pas de saut la première fois');
  for(const [name, t] of [['a-aube', 60], ['a-vol', 144], ['b-reveil', 290], ['c-cri', 350], ['d-larme', 396], ['e-course', 530]]){
    const now = await T(() => OP.t);
    await run(t - now);
    if(shots) await p.screenshot({path:path.join(shots, name + '.png')});
    if(name === 'a-aube'){ await T(() => { input.jumpPressed = true; }); await run(2); ok(await T(() => state === 'opening' && !OP.done), 'Espace ne passe pas la première fois'); }
  }
  ok(await T(() => player.vx > 3 && player.x < 0 && camX < 0), 'il court vers la salle, dans son vrai décor');
  // le passage au jeu : la dernière image de l'ouverture et la première du jeu sont la même
  const c = await T(() => {
    let a = null, b = null, n = 0, avant = 0;
    while(state === 'opening' && n < 400){ if(OP.go > 0 || OP.frein) { b = a; a = pix(); if(b) avant = ecart(a, b); } step(); n++; }
    const z = {pose:JSON.stringify([anim.curFace, anim.lid, anim.dy]), av:avant, t:OP.t, etat:state, x:player.x, y:player.y, vx:player.vx, f:player.facing, sol:player.onGround, cam:[camX, camY, prevCamX, camZoom.z], hud:opHudFade(), fade, appear:anim.appear};
    z.ecart = ecart(a, pix()); return z;
  });
  ok(c.etat === 'play' && c.t >= 600 && c.t <= 840, 'le jeu commence après 10 à 14 s (' + (c.t / 60).toFixed(1) + ' s)');
  ok(c.x === 30 && c.y === 312 && c.vx === 0 && c.f === 1 && c.sol, 'XELIAX est au départ de la salle, posé, tourné vers la droite');
  ok(c.cam.join() === '0,0,0,1' && c.fade === 0 && c.appear === 1, 'la caméra est celle du jeu, pas de fondu au noir ni de réapparition');
  ok(c.ecart < 0.6 && c.ecart < c.av + 0.4, 'aucune coupure : ' + c.ecart.toFixed(2) + ' % des pixels changent au passage (' + c.av.toFixed(2) + ' % à l’image d’avant)');
  ok(c.hud === 1 && await T(() => bannerT > 240), 'cœurs, pièces, chrono et carton du chapitre arrivent après');
  ok(await T(() => chIndex === 0 && rIndex === 0 && checkpoint.x === 30 && checkpoint.y === 300 && enemies.every(e => platforms[e.on] && !platforms[e.on].ouv)), 'la salle 1-1, son départ et ses ennemis sont inchangés');
  ok(await T(() => elapsed === 0 && !timerRunning), 'le chrono ne compte pas la cinématique');
  ok(await T(() => save.openingSeen === true), 'la cinématique est retenue comme vue');
  ok(await T(() => { input.right = true; step(); step(); const r = player.x > 30.5 && timerRunning; input.right = false; return r; }), 'il obéit dès la première image, et le chrono part à ce moment');
  await run(60);
  ok(await T(() => opHudFade() === 0 && bannerT > 0), 'une seconde après, le HUD et le carton sont là');

  // recommencer après une mort : pas de cinématique
  await T(() => { startChapter(0, false); setState('play'); });
  ok(await T(() => state === 'play'), 'recommencer le chapitre ne la rejoue pas');

  // deuxième fois : Espace passe
  await T(() => { setState('title'); fade = 0; fadeDir = 0; playChapter(0); });
  await run(40);
  ok(await T(() => state === 'opening' && OP.skippable), 'la deuxième fois, on peut passer');
  await run(200);
  const s = await T(() => { const a = pix(); input.jumpPressed = true; step(); return {e:state, ecart:ecart(a, pix()), x:player.x, y:player.y, cam:camX, z:camZoom.z, fade, n:platforms.some(p => p.ouv)}; });
  ok(s.e === 'play' && s.x === 30 && s.y === 312 && s.cam === 0 && s.z === 1 && !s.n, 'Espace passe la cinématique : on joue tout de suite, au même endroit');
  ok(s.ecart < 0.1 && s.fade === 0, 'passée : elle s’efface sur la salle, sans noir (' + s.ecart.toFixed(2) + ' %)');
  ok(await T(() => { input.jumpPressed = true; input.jumpHeld = true; step(); const v = player.vy < -5; input.jumpHeld = false; return v; }), 'passée : le saut répond à l’image suivante');
  await run(30);
  ok(await T(() => !OP.snap), 'passée : l’image gardée est rendue');

  // les autres chapitres n'ont pas de cinématique
  await T(() => { setState('title'); fade = 0; fadeDir = 0; save.unlocked = 2; playChapter(1); });
  ok(await T(() => state === 'play'), 'chapitre 2 : pas de cinématique');
  ok(await T(() => BONUS_CH.length === 1 && !CHAPTERS.some(c => /Cosmos/.test(c.name))), 'v62 : plus de bonus « Le Cosmos », un seul bonus');
  ok(!p.errs.length, 'aucune erreur JavaScript (jeu complet) ' + p.errs.join(' | '));

  // démo, avec une sauvegarde qui a fini la saison 1
  const d = await open('demo.html');
  const D = fn => d.evaluate(fn);
  ok(await D(() => { save.bestCh[STORY_END] = 60000; save.unlocked2 = 2; save.s2Done = true; return !s2Visible(); }), 'démo : saison 2 cachée malgré une sauvegarde complète');
  ok(await D(() => { menu.splash = null; menu.page = 'home'; menu.fly = null; menu.flyT = 1; let seen = false; for(let i = 0; i < 4000; i++){ menu.flyT = Math.min(menu.flyT, 1); updateMenu(); if(menu.fly) seen = true; } return !seen; }), 'démo : la pie ne passe jamais');
  ok(await D(() => { for(let i = 0; i < 300; i++) if(/pie|Ma ficelle est bien/.test(homeLine())) return false; return true; }), 'démo : XELIAX ne parle pas de la pie');
  ok(await D(() => { SET.creator = true; const v = s2Visible(); SET.creator = false; return v; }), 'démo : admin connecté, la saison 2 réapparaît');
  // v54 : la pie qui vole quand l'admin se déconnecte disparaît aussitôt (et la bulle qui parle d'elle aussi)
  ok(await D(() => {
    setSetting('creator', true); menu.splash = null; menu.page = 'home'; menu.fly = null; menu.flyT = 1; updateMenu();
    if(!menu.fly) return false;
    menu.bubble = {text:'La pie n’a qu’à bien se tenir !', t:200, max:230, s2:true};
    settingsRows().find(r => r.id === 'admin').act();
    updateMenu();
    let seen = !!menu.fly || !!menu.bubble;
    for(let i = 0; i < 4000; i++){ menu.flyT = Math.min(menu.flyT, 1); updateMenu(); if(menu.fly) seen = true; }
    return !SET.creator && !seen;
  }), 'démo : admin déconnecté pendant que la pie vole, elle disparaît et ne revient pas');
  ok(await D(() => { SET.creatorFound = true; return !jeuRows().some(r => r.id === 'creator'); }), 'démo : pas d\'interrupteur « mode créateur » (seulement la connexion admin)');
  ok(await D(() => { playChapter(0); return state === 'opening'; }), 'démo : la cinématique se joue aussi');
  ok(!d.errs.length, 'aucune erreur JavaScript (démo) ' + d.errs.join(' | '));

  // v54 : jeu complet en mode créateur puis démo dans le même navigateur (même sauvegarde en local)
  await D(() => {
    const s = JSON.parse(localStorage.getItem('platformer_save_v2'));
    s.unlocked = 5; s.unlocked2 = 4; s.s2Done = true; s.bestCh[STORY_END] = 60000;
    s.settings.creator = true; s.settings.creatorFound = true; delete s.settings.demoAdmin;
    s.owned = Object.assign(s.owned || {}, {lave:true}); s.settings.skin = 'galaxie';
    localStorage.setItem('platformer_save_v2', JSON.stringify(s));
  });
  await d.reload(); await d.waitForTimeout(300); await D(() => { window.requestAnimationFrame = () => 0; });
  ok(await D(() => demoOn() && !SET.creator && !s2Visible() && !isUnlocked(S2_FIRST)), 'démo : le mode créateur du jeu complet n\'ouvre pas la démo');
  ok(await D(() => { menu.splash = null; menu.page = 'home'; menu.fly = null; let seen = false; for(let i = 0; i < 4000; i++){ menu.flyT = Math.min(menu.flyT, 1); updateMenu(); if(menu.fly) seen = true; } return !seen; }), 'démo : la pie ne passe pas non plus dans ce cas');
  ok(await D(() => skinOf().id === 'indigo'), 'démo : XELIAX garde la couleur de départ (pas celle du jeu complet)');
  ok(await D(() => { setSetting('creator', true); const st = JSON.parse(localStorage.getItem('platformer_save_v2')).settings; const a = st.creator === true && st.demoAdmin === true && s2Visible();
    setSetting('creator', false); const st2 = JSON.parse(localStorage.getItem('platformer_save_v2')).settings; return a && st2.creator === true && st2.demoAdmin === false && !s2Visible(); }),
    'démo : connexion admin rangée à part, le mode créateur du jeu complet reste intact');
  await d.goto(url.pathToFileURL(path.resolve(__dirname, '../../dist/aventure.html')).href); await d.waitForTimeout(300);   // même navigateur, même sauvegarde
  ok(await D(() => SET.creator === true && s2Visible() && isUnlocked(S2_FIRST)), 'jeu complet : toujours en mode créateur après la démo');
  ok(await D(() => skinOf().id === 'galaxie'), 'jeu complet : la couleur choisie revient');
  ok(!d.errs.length, 'aucune erreur JavaScript (démo puis jeu complet) ' + d.errs.join(' | '));

  console.log(out.join('\n'));
  console.log(`${out.filter(x => x.startsWith('PASS')).length} réussis, ${out.filter(x => x.startsWith('FAIL')).length} échoués`);
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
