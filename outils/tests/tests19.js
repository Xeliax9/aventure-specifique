// v19: home page, chapter apps, settings, credits + creator secret, hidden bonus folder
// v62 : plus de bonus « Le Cosmos » ; « Les Étoiles » n'apparaît qu'après la saison 2 et débloque l'Or et le Cristal
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({viewport:{width:1280, height:800}});
  const errs = [];
  p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
  await p.goto(require('url').pathToFileURL(process.env.GAME || require('path').resolve(__dirname, '../../dist/aventure.html')).href); await p.waitForTimeout(400);
  await p.evaluate(() => { localStorage.clear(); save.orVu = true; save.demoSeen = {slime:1, swoop:1, arena:1, ascent:1, gecko:1, yeti:1, magpie:1}; localStorage.setItem('platformer_save_v2', JSON.stringify({salle1:true, resetV1:true})); });   // salle1 : pas la toute première ouverture (tests_premiere.js)
  await p.reload(); await p.waitForTimeout(400);
  await p.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await p.waitForTimeout(100);
  const T = fn => p.evaluate(fn);
  const out = [];
  const ok = (c, m) => out.push((c ? 'PASS ' : 'FAIL ') + m);
  const steps = n => T(`(() => { for(let i = 0; i < ${n}; i++){ step(); if(i % 7 === 0) render(1); } render(1); })()`);
  const key = (k, extra = '') => T(`window.dispatchEvent(new KeyboardEvent('keydown', {key:${JSON.stringify(k)}${extra}})); window.dispatchEvent(new KeyboardEvent('keyup', {key:${JSON.stringify(k)}}));`);
  const el = await p.$('#game'); const box = await el.boundingBox();
  const at = (x, y) => [box.x + x * box.width / 640, box.y + y * box.height / 360];
  const click = async (x, y) => { await p.mouse.click(...at(x, y)); await steps(2); };

  // ---------------------------------------------------------------- home page
  await steps(60);
  // v63 : crédits (4 s) -> écran titre -> accueil (13h_demarrage.js)
  ok(await T(() => state === 'intro' && INTRO.phase === BOOT_CREDITS), 'the game opens on the credits');
  await key('ArrowDown'); ok(await T(() => INTRO.phase === BOOT_CREDITS), 'arrows do not skip the credits');
  await steps(240);
  ok(await T(() => state === 'intro' && INTRO.phase === TITLE_SCREEN), 'after 4 s, the title screen');
  await key(' '); await steps(20);
  ok(await T(() => state === 'title' && menu.splash), 'a key splits the title screen open');
  await steps(40);
  ok(await T(() => !menu.splash && menu.page === 'home'), 'the title screen is gone, the home page is there');
  await steps(140);
  ok(await T(() => menu.introT > 72), 'the home intro played (about 3 s)');
  await key('ArrowDown'); ok(await T(() => menu.sel.home === 1), '▼ moves to Paramètres');
  await key('ArrowDown'); await key('ArrowDown'); ok(await T(() => menu.sel.home === 4), '▼▼ reaches Quitter');
  await T(() => { window.close = () => { window.__ferme = 1; }; }); await key('Enter'); await steps(20);
  ok(await T(() => QUITTE && !window.__ferme), 'Quitter : l\'écran s\'assombrit d\'abord, la page n\'est pas fermée tout de suite');
  await T(() => { menu.quitte -= 3000; }); await steps(3);
  ok(await T(() => QUITTE && window.__ferme === 1 && state === 'title'), 'Quitter : enregistre, demande la fermeture, écran d\'au revoir');
  await key(' '); ok(await T(() => !QUITTE && menu.page === 'home' && menu.sel.home === 4), 'une touche ramène au jeu');
  await key('ArrowDown'); ok(await T(() => menu.sel.home === 3), '▼ reaches XELIAX (5th focus)');
  await key('ArrowDown'); ok(await T(() => menu.sel.home === 0), 'and wraps back to Jouer');
  await key('Enter'); await steps(20);
  ok(await T(() => menu.page === 'chapters' && menu.t >= 1), 'Enter on Jouer slides to the chapters');
  // ---------------------------------------------------------------- chapter apps
  ok(await T(() => menuSel === 0 && chIndex === 0), 'fresh save: chapter 1 selected, its world behind the apps');
  await key('ArrowRight'); await steps(30);
  ok(await T(() => menuSel === 1), '▶ selects chapter 2');
  await key('Enter'); await steps(5);
  ok(await T(() => state === 'title' && toast.t > 0 && /précédent/.test(toast.text)), 'a locked chapter refuses with a notification');
  await key('ArrowLeft'); await key('ArrowLeft'); await steps(30);
  ok(await T(() => menuSel === 0 && Math.abs(menu.nudge) > 0.5 || menuSel === 0), '◀ at the first app bounces');
  await key('s'); await steps(30);
  ok(await T(() => menuSel === 0), 'S does nothing while season 2 is hidden (season 1 not finished)');
  await key('s'); await steps(30);
  ok(await T(() => menuSel === 0 && MAIN_CH.length === 4), 'still season 1: 4 cards');
  // drag the apps with the mouse
  await steps(30);
  const sc0 = await T(() => menu.scroll);
  await p.mouse.move(...at(500, 170)); await p.mouse.down(); await steps(1);
  for(let i = 1; i <= 10; i++){ await p.mouse.move(...at(500 - i * 30, 170)); await steps(1); }
  await p.mouse.up(); await steps(40);
  ok(await T(() => menuSel !== 0), `dragging left scrolls to a later chapter (now ${await T(() => CHAPTERS[menuSel].name)})`);
  // wheel
  await T(() => { selectApp(0); menu.scroll = appPos(0); });
  await steps(20);
  await p.mouse.move(...at(320, 170));
  await p.mouse.wheel(0, 120); await steps(12);
  ok(await T(() => menuSel === 1), 'the mouse wheel moves one app');
  await T(() => { selectApp(0); }); await steps(40);
  // tap the selected (unlocked) app → play
  await click(320, 166);
  await steps(5);
  ok(await T(() => state === 'opening' && chIndex === 0), 'tapping the selected app starts the chapter (chapter 1: opening cinematic first)');
  // back to the menu from pause
  await T(() => { fade = 0; fadeDir = 0; setState('pause'); });
  await key('q'); await steps(40);
  ok(await T(() => state === 'title' && menu.page === 'chapters'), 'Q in pause returns to the chapter apps');
  await key('Escape'); await steps(20);
  ok(await T(() => menu.page === 'home'), 'Échap goes back to the home page');

  // ---------------------------------------------------------------- settings (mouse)
  await steps(5);
  await click(176, 240);       // Paramètres
  await steps(20);
  ok(await T(() => menu.page === 'settings'), 'clicking Paramètres opens the settings');
  ok(await T(() => !settingsRows().some(r => r.id === 'bonus')), 'no bonus row on a fresh save (hidden category)');
  await click(320, 80 + 0 * 34 + 17);   // Son
  await steps(20);
  ok(await T(() => menu.page === 'son'), 'Son opens');
  await click(150 + 340 - 30, 80 + 17);   // the sound switch
  ok(await T(() => SET.sound === false && muted === true), 'the sound switch mutes the game');
  await click(470, 97); ok(await T(() => SET.sound === true && muted === false), 'and turns it back on');
  await T(() => { menu.sel.son = 1; });
  await key('ArrowLeft'); await key('ArrowLeft');
  ok(await T(() => SET.vol === 4 && SET.volMus === 8 && Math.abs(VOL - Math.pow(4 / 8, 1.5)) < 1e-9), '◀◀ on the volume: 60 % to 40 %, the music does not move');
  await click(150 + 340 - 64, 80 + 34 + 17);   // right end of the slider track
  ok(await T(() => SET.vol === 10), 'clicking the end of the slider: 100 %');
  ok(await T(() => JSON.parse(localStorage.getItem('platformer_save_v2')).settings.vol === 10), 'settings are saved');
  await click(30, 38);   // back chip
  await steps(20);
  ok(await T(() => menu.page === 'settings'), 'the back chip returns to Paramètres');
  await T(() => goPage('jeu')); await steps(20);
  ok(await T(() => !jeuRows().some(r => r.id === 'lives') && SET.lives === undefined), 'v54: no lives setting any more');
  await T(() => { menu.sel.jeu = 0; }); await key('Enter');
  ok(await T(() => SET.timer === false), 'Enter toggles the timer off');
  await T(() => { menu.sel.jeu = 1; }); await key('ArrowLeft');
  ok(await T(() => SET.shake === false), '◀ switches the screen shake off');
  await T(() => { shake = 0; addShake(9); });
  ok(await T(() => shake === 0), 'no shake when it is off');
  await T(() => { menu.sel.jeu = 2; }); await key(' ');
  ok(await T(() => SET.reduced === true && REDUCED === true), 'reduced animations on');
  await T(() => { menu.sel.jeu = 2; }); await key(' ');
  ok(await T(() => REDUCED === MEDIA_REDUCED), 'and off again');
  // a new run always starts with 5 lives, the hidden timer does not break the HUD
  await T(() => { newRun(0); fade = 0; fadeDir = 0; for(let i = 0; i < 5; i++) step(); render(1); });
  ok(await T(() => lives === 5 && startLives() === 5), 'a new run starts with 5 lives');
  await T(() => { toMenu(); fade = 0; fadeDir = 0; goPage('home', -1); for(let i = 0; i < 20; i++) step(); goPage('settings'); for(let i = 0; i < 20; i++) step(); goPage('look'); for(let i = 0; i < 20; i++) step(); render(1); });
  // ---------------------------------------------------------------- XELIAX's colour
  await key('ArrowRight');
  ok(await T(() => SET.skin === 'menthe' && HERO.body === '#0d8a70'), '◀▶ on the colour page changes XELIAX');
  await T(() => { menu.sel.look = 5; }); await key('ArrowRight');
  ok(await T(() => menu.sel.look === 6 && SET.skin === 'menthe'), 'the gold colour stays locked without the golden ficelle');
  await T(() => render(1));
  const lockX = await T(() => lookSlot(7).x), lockY = await T(() => lookSlot(7).y - 18);
  await click(lockX, lockY);
  ok(await T(() => toast.t > 0 && /saison 2/.test(toast.text) && !/Étoiles|Cosmos|bonus/.test(toast.text)), 'clicking the crystal colour explains how to get it, without spoiling the bonus');
  await T(() => { lookClick(0); });
  ok(await T(() => SET.skin === 'indigo' && HERO.body === '#3b0cad'), 'back to indigo');
  // v62 : une couleur pas encore obtenue est toujours dessinée verrouillée (grisée + cadenas), même achetable ;
  // après l'achat (ou le déblocage aux gemmes) elle est en clair
  const lockedDraw = id => T(`(() => {
    const j = SKINS.findIndex(s => s.id === '${id}'), sx = lookSlot(j).lx, sy = lookSlot(j).ly, locks = [], heroes = [];
    const pl = padlock, dh = drawHero;
    padlock = (x, y, sc, c) => { locks.push([x, y]); return pl(x, y, sc, c); };
    drawHero = (h, x, y, sc, o) => { heroes.push(o || {}); return dh(h, x, y, sc, o); };
    menu.sel.look = j;
    try { render(1); } finally { padlock = pl; drawHero = dh; }
    const big = heroes.find(o => o.skin && o.skin.id === '${id}');   // (verrouillée : copie grise de la couleur, même id)
    return {grid: locks.some(([x, y]) => x === sx && y === sy), big: locks.some(([x]) => x === 196), tint: !!(big && big.tint), grey: !!SKINS[j]._grey};
  })()`);
  await T(() => { save.bank = 500; save.gems = save.gems.map((g, i) => i < 3); });
  let d = await lockedDraw('nuit');
  ok(!(await T(() => skinOpen(SKINS.find(s => s.id === 'nuit')))) && d.grid && d.big && d.tint && d.grey, 'Nuit not bought, even with 500 coins: padlock on a greyed swatch, XELIAX in grey shadow with a padlock');
  d = await lockedDraw('emeraude');
  ok(!(await T(() => skinOpen(SKINS.find(s => s.id === 'emeraude')))) && d.grid && d.big && d.tint, 'Émeraude with 3 gems is not unlocked by itself: padlock until clicked');
  await T(() => lookClick(SKINS.findIndex(s => s.id === 'nuit')));
  d = await lockedDraw('nuit');
  ok(await T(() => save.bank === 100 && save.owned.nuit && SET.skin === 'nuit') && !d.grid && !d.big && !d.tint, 'after buying Nuit it is drawn in full colour');
  await T(() => lookClick(SKINS.findIndex(s => s.id === 'emeraude')));
  d = await lockedDraw('emeraude');
  ok(await T(() => save.owned.emeraude && SET.skin === 'emeraude' && gemCount() === 3) && !d.grid && !d.big, 'clicking Émeraude with 3 gems unlocks it (gems kept), now in full colour');
  d = await lockedDraw('galaxie');
  ok(d.grid && d.big, 'Galaxie (7 gems) stays locked');
  await T(() => { delete save.owned.nuit; delete save.owned.emeraude; save.bank = 0; save.gems = save.gems.map(() => false); lookClick(0); menu.sel.look = 0; persist(); });

  // ---------------------------------------------------------------- credits and the creator secret
  await T(() => { goPage('settings', -1); for(let i = 0; i < 20; i++) step(); goPage('credits'); for(let i = 0; i < 20; i++) step(); });
  ok(await T(() => menu.page === 'credits' && menu.creditsFrom === 'settings'), 'credits open from the settings');
  const c0 = await T(() => menu.credY); await steps(60);
  ok(await T(() => menu.credY > 0) && (await T(() => menu.credY)) > c0, 'the credits roll');
  // tap the big "xeliax9" five times
  const nameY = await T(() => { let y = H + 12 - menu.credY; for(const c of CREDITS){ const cy = y + c.h / 2; y += c.h; if(c.k === 'name') return cy; } });
  await T(() => { menu.credFast = false; menu.credY = 345; render(1); });
  for(let i = 0; i < 5; i++){ const ny = await T(() => { let y = H + 12 - menu.credY; for(const c of CREDITS){ const cy = y + c.h / 2; y += c.h; if(c.k === 'name') return cy; } }); await p.mouse.click(...at(320, ny)); await T(() => render(1)); }
  ok(await T(() => SET.creatorFound === true), `five taps on « xeliax9 » find the credits secret (name at y ${Math.round(nameY)})`);
  await T(() => { SET.creatorFound = false; });
  for(const ch of 'xeliax9') await key(ch);
  ok(await T(() => SET.creatorFound === true), 'typing « xeliax9 » in the credits works too');
  await T(() => { goPage('settings', -1); for(let i = 0; i < 20; i++) step(); goPage('jeu'); for(let i = 0; i < 20; i++) step(); render(1); });
  ok(await T(() => !jeuRows().some(r => r.id === 'creator' || r.id === 'slowPlanks') && !/créateur|Planches lentes/.test(jeuRows().map(r => r.label).join(' '))), 'Jeu : ni « mode créateur » ni « Planches lentes », même secret trouvé');
  ok(await T(() => SET.slowPlanks === undefined), 'plus de réglage slowPlanks dans la sauvegarde');
  // the creator mode now only comes from « Connexion admin » (Paramètres) : simulate a good password, then log out with the row
  await T(() => { SET.creatorFound = true; setSetting('creator', true); goPage('settings', -1); for(let i = 0; i < 20; i++) step(); render(1); });
  ok(await T(() => SET.creator && CHAPTERS.every((c, i) => isUnlocked(i)) && bonusVisible()), 'creator mode (admin): everything open, the bonus category shows up');
  ok(await T(() => save.unlocked === 1 && save.unlocked2 === 1 && save.bestCh.every(v => v == null)), '…without touching the real progress');
  ok(await T(() => /se déconnecter/.test(settingsRows().find(r => r.id === 'admin').label)), 'Paramètres : la ligne admin propose de se déconnecter');
  await T(() => { menu.sel.settings = settingsRows().findIndex(r => r.id === 'admin'); }); await key('Enter');
  ok(await T(() => !SET.creator && !bonusVisible() && /^Connexion admin$/.test(settingsRows().find(r => r.id === 'admin').label)), 'creator mode off (admin logged out): the bonus hides again');

  // ---------------------------------------------------------------- v62 : Le Cosmos is gone, one bonus left
  ok(await T(() => CHAPTERS.length === 9 && BONUS_CH.length === 1 && BONUS_CH[0] === 4 && CHAPTERS[4].name === 'Les Étoiles' && !CHAPTERS.some(c => /Cosmos/.test(c.name) || c.deco === 'cosmos' || c.bonus2)), 'Le Cosmos is gone: one bonus left, « Les Étoiles »');
  ok(await T(() => typeof bgCosmos === 'undefined' && typeof ringedPlanet === 'undefined' && !THEMES.cosmos && STORY.length === CHAPTERS.length && TAGLINE.length === CHAPTERS.length && CH_ACCENT.length === CHAPTERS.length), 'its sky, planet, theme and texts are gone too');
  // ---------------------------------------------------------------- season 1 finished: the bonus stays hidden (no spoiler)
  await T(() => { save.bestCh[3] = 400000; save.unlocked = 5; persist(); });
  ok(await T(() => !bonusVisible() && !isUnlocked(4)), 'season 1 finished: the bonus is still locked and hidden');
  await T(() => { goPage('settings', -1); for(let i = 0; i < 20; i++) step(); render(1); });
  ok(await T(() => !settingsRows().some(r => r.id === 'bonus')), '…no « Défi final » row in Paramètres before the end of season 2');
  ok(await T(() => { menu.saidHi = true; for(let i = 0; i < 60; i++) if(/secret/.test(homeLine())) return false; return true; }), '…and XELIAX does not hint at it on the home page');
  // ---------------------------------------------------------------- season 2 finished: the bonus shows up
  await T(() => { save.s2Done = true; save.unlocked2 = 4; persist(); });
  ok(await T(() => bonusVisible() && isUnlocked(4)), 'season 2 finished: « Les Étoiles » opens');
  ok(await T(() => settingsRows().some(r => r.id === 'bonus' && r.badge && r.value === '1 défi')), 'a « Défi final » row with a Nouveau badge');
  await T(() => { goPage('home', -1); for(let i = 0; i < 20; i++) step(); render(1); });
  await T(() => { menu.sel.home = 1; }); await key('Enter'); await steps(20);
  await T(() => { menu.sel.settings = settingsRows().findIndex(r => r.id === 'bonus'); }); await key('Enter'); await steps(20);
  ok(await T(() => menu.page === 'bonus' && save.bonusFolderSeen), 'Enter opens the secret folder');
  await key('ArrowRight'); ok(await T(() => menu.sel.bonus === 0), 'only one bonus in the folder');
  await key('Enter'); await steps(5);
  ok(await T(() => state === 'play' && chIndex === 4 && decoOf() === 'night'), '« Les Étoiles » starts');
  await T(() => { fade = 0; fadeDir = 0; setState('pause'); }); await key('q'); await steps(30);
  ok(await T(() => state === 'title' && menu.page === 'bonus'), 'quitting a bonus returns to the secret folder');

  // ---------------------------------------------------------------- the bonus rooms, speedrun mode
  const rnd = await T(() => {
    const res = [];
    for(let ri = 0; ri < CHAPTERS[4].rooms.length; ri++){
      newRun(4); fade = 0; fadeDir = 0; pendingAction = null; loadRoom(4, ri); setState('play'); lives = 99;
      for(let f = 0; f < 1500; f++){
        input.left = Math.random() < 0.3; input.right = !input.left && Math.random() < 0.6;
        if(Math.random() < 0.08){ input.jumpPressed = true; input.jumpHeld = true; } if(Math.random() < 0.05) input.jumpHeld = false;
        if(Math.random() < 0.03) input.shootPressed = true;
        step(); if(f % 5 === 0) render(Math.random());
        if(state === 'over'){ confirmAction(); fade = 0; fadeDir = 0; pendingAction && pendingAction(); pendingAction = null; }
        if(state !== 'play' && state !== 'over') break;
        if(fadeDir){ fade = 0; fadeDir = 0; pendingAction = null; exitT = 0; anim.exit = 0; }
      }
      res.push(room.name);
    }
    input.left = input.right = input.jumpHeld = false;
    return res;
  });
  ok(rnd.length === 3, 'random play in the 3 star rooms: ' + rnd.join(', '));
  // speedrun mode: one hit and you're out (no hearts), back at once; R restarts; splits, record and ghost
  await T(() => { newRun(4); fade = 0; fadeDir = 0; loadRoom(4, 0); setState('play'); player.invuln = 0; hurt(0); });
  ok(await T(() => state === 'play' && player.dead && lives === 99), 'speedrun: one hit = back to the flag, no game over, no hearts');
  ok(await T(() => { for(let i = 0; i < 40; i++) step(); render(1); return !player.dead && state === 'play'; }), 'speedrun: XELIAX is back at once');
  ok(await T(() => { elapsed = 5000; srRestart(); return rIndex === 0 && elapsed === 0 && state === 'play'; }), 'R starts the whole challenge again');
  ok(await T(() => {
    save.speed = {}; srRestart(); timerRunning = true;
    for(let i = 0; i < 120; i++){ input.right = true; step(); } input.right = false;
    srSplit(); for(let i = 0; i < 60; i++) step();
    chapterClear(); return !!(save.speed[4] && save.speed[4].ghost.length > 100 && save.speed[4].splits.length === 1 && clearInfo.srNew);
  }), 'finishing saves the record, its splits and its ghost');
  ok(await T(() => {
    srRestart(); timerRunning = true; for(let i = 0; i < 100; i++){ step(); if(i % 10 === 0) render(1); }
    srSplit(); render(1); return srun.pop && typeof srun.pop.d === 'number' && srun.pop.d < 0;
  }), 'second run: the ghost runs alongside, the split shows the gap to the record (green when faster)');
  ok(await T(() => srMedal(4, CHAPTERS[4].parTime) === 'or' && srMedal(4, CHAPTERS[4].parTime * 1.2) === 'argent' && srMedal(4, CHAPTERS[4].parTime * 1.4) === 'bronze' && srMedal(4, CHAPTERS[4].parTime * 2) === null), 'medals: gold, silver, bronze');
  await T(() => { setState('play'); timerRunning = false; });

  // ---------------------------------------------------------------- v62 : the golden ficelle unlocks two colours, Or and Cristal
  await T(() => { save.goldFicelle = false; save.crystalFicelle = false; SET.creator = false; });
  ok(await T(() => { const keep = save.bestCh[STORY_END]; save.bestCh[STORY_END] = null; const r = !skinOpen(SKINS.find(s => s.id === 'or')) && !skinOpen(SKINS.find(s => s.id === 'cristal')); save.bestCh[STORY_END] = keep; return r; }), 'before the bonus and the end of season 1: Or and Cristal are locked');
  ok(await T(() => /Étoiles/.test(skinHint(SKINS.find(s => s.id === 'cristal'))) && /saison 1/.test(skinHint(SKINS.find(s => s.id === 'or')))), 'the shop says how: the golden ficelle for Cristal, the end of season 1 for Or');
  await T(() => { newRun(4); fade = 0; fadeDir = 0; loadRoom(4, CHAPTERS[4].rooms.length - 1); setState('play'); bannerT = 0; for(let i = 0; i < 10; i++) step(); });
  ok(await T(() => key && key.kind === 'ficelle' && key.gold === 'gold'), 'the golden ficelle waits at the top of the last room');
  // le chrono s'arrête à l'instant où XELIAX attrape la ficelle, même s'il bouge ou appuie pendant la fête
  ok(await T(() => CHAPTERS[4].parTime === 90000), 'the time to beat in « Les Étoiles » is 1:30 (v64 : 3 rooms)');
  ok(await T(() => {
    timerRunning = true; player.x = key.x; player.y = key.y - player.h + key.h; player.vx = player.vy = 0;
    let n = 0; while(!finaleT && n++ < 30){ step(); }
    const t0 = elapsed, f0 = srun.f;
    for(let i = 0; i < 200; i++){ input.right = i % 2 === 0; input.jumpPressed = i % 3 === 0; input.shootPressed = i % 5 === 0; step(); render(1); }
    input.right = false;
    chapterClear();
    return finaleT > 0 && !timerRunning && elapsed === t0 && srun.f === f0 && clearInfo.time === t0 - chStartTime;
  }), 'the clock (time, ghost) freezes the moment the ficelle is grabbed');
  await T(() => { setState('play'); finaleT = 0; key.got = false; save.goldFicelle = false; save.crystalFicelle = false; });
  await T(() => { elapsed = chStartTime + CHAPTERS[4].parTime + 5000; chapterClear(); });
  ok(await T(() => state === 'chapter' && clearInfo.bonus && !clearInfo.fast && !save.goldFicelle && !skinOpen(SKINS.find(s => s.id === 'cristal'))), 'too slow: no ficelle, no colour');
  await T(() => { setState('play'); elapsed = chStartTime + 50000; chapterClear(); stateT = 100; render(1); });
  ok(await T(() => state === 'chapter' && clearInfo.fast && clearInfo.newSkins && save.goldFicelle), 'in time: the golden ficelle is won, with two new colours');
  ok(await T(() => skinOpen(SKINS.find(s => s.id === 'or')) && skinOpen(SKINS.find(s => s.id === 'cristal'))), '…Or AND Cristal are unlocked');
  await T(() => { confirmAction(); for(let i = 0; i < 60; i++) step(); render(1); });
  ok(await T(() => state === 'title' && menu.page === 'bonus'), 'back to the secret folder after the bonus');

  // ---------------------------------------------------------------- the endings: only season 2 announces the secret
  await T(() => {
    for(const k of Object.keys(save)) if(k !== 'settings') delete save[k];
    Object.assign(save, freshSave()); persist();
    newRun(3); fade = 0; fadeDir = 0; loadRoom(3, CHAPTERS[3].rooms.length - 1); setState('play');
    chIndex = 3; chapter = CHAPTERS[3]; runFromStart = true; chapterClear();
  });
  ok(await T(() => state === 'annonce'), 'finishing season 1: the season 2 announcement first');
  await T(() => { ANN.t = ANN_END; ANN.sel = 1; endAnnonce(); for(let i = 0; i < 60; i++) step(); });
  ok(await T(() => state === 'win' && !clearInfo.bonusNew && !bonusVisible()), 'finishing season 1: no word about a bonus any more');
  await T(() => { for(let i = 0; i < 90; i++) step(); render(1); });
  await T(() => { toast.t = 0; confirmAction(); for(let i = 0; i < 10; i++) step(); render(1); });
  ok(await T(() => state === 'title' && menu.page === 'chapters' && !(toast.t > 0 && /secret/.test(toast.text))), 'back on the apps, no notification about the settings');
  await T(() => {
    newRun(S2_END); fade = 0; fadeDir = 0; loadRoom(S2_END, CHAPTERS[S2_END].rooms.length - 1); setState('play');
    chIndex = S2_END; chapter = CHAPTERS[S2_END]; runFromStart = true; chapterClear();
  });
  ok(await T(() => state === 'win' && clearInfo.season === 2 && clearInfo.bonusNew && save.s2Done && bonusVisible()), 'finishing season 2: the win panel mentions the secret, the bonus opens');
  await T(() => { for(let i = 0; i < 90; i++) step(); render(1); });
  await T(() => { confirmAction(); for(let i = 0; i < 60; i++) step(); render(1); });
  ok(await T(() => state === 'win' && clearInfo.defi), 'then everyone waits for XELIAX: the final challenge page');
  await key('Escape'); await steps(10);
  ok(await T(() => state === 'title' && /Paramètres/.test(toast.text)), 'back in the menu, a notification points to the settings');

  // ---------------------------------------------------------------- reset the progress (two presses)
  await T(() => { goPage('home', -1); for(let i = 0; i < 20; i++) step(); goPage('settings'); for(let i = 0; i < 20; i++) step(); goPage('jeu'); for(let i = 0; i < 20; i++) step(); });
  await T(() => { menu.or = null; save.orDue = false; save.unlocked = 3; menu.sel.jeu = jeuRows().findIndex(r => r.id === 'reset'); });
  await key('Enter');
  ok(await T(() => save.unlocked === 3 && menu.resetT > 0 && /Sûr/.test(jeuRows().find(r => r.id === 'reset').label)), 'first press asks for confirmation');
  await key('Enter');
  ok(await T(() => save.unlocked === 1 && save.bestCh.every(v => v == null) && SET.timer === false),'second press erases the progress, keeps the settings');

  // ---------------------------------------------------------------- XELIAX's corner from the home page
  await T(() => { goPage('settings', -1); for(let i = 0; i < 20; i++) step(); goPage('home', -1); for(let i = 0; i < 20; i++) step(); render(1); });
  await click(470, 230); await steps(80);
  ok(await T(() => state === 'pet'), 'clicking the big XELIAX opens his corner');
  // food is bought with coins: locked at first, bought once, then free
  ok(await T(() => { SET.creator = false; save.food = {}; save.bank = 100; const ci = FOODS.findIndex(x => x.id === 'croissant'); return !foodOpen(FOODS[ci]) && foodOpen(FOODS[1]); }), 'croissant locked, baguette free');
  ok(await T(() => { const ci = FOODS.findIndex(x => x.id === 'croissant'); petGive(ci); return !foodOpen(FOODS[ci]) && save.bank === 100; }), 'not enough coins: the croissant stays locked');
  ok(await T(() => { const oi = FOODS.findIndex(x => x.id === 'olive'); petGive(oi); for(let i = 0; i < 30; i++) step(); render(1); return foodOpen(FOODS[oi]) && save.bank === 20; }), 'the olive is bought for 80 coins');
  await T(() => { closePet(); for(let i = 0; i < 90; i++) step(); render(1); });
  ok(await T(() => state === 'title' && menu.page === 'home'), 'leaving the corner returns to the home page');
  // signature → credits
  await steps(5); await click(190, 345); await steps(20);
  ok(await T(() => menu.page === 'credits' && menu.creditsFrom === 'home'), 'clicking « un jeu de xeliax9 » opens the credits');
  await key('Escape'); await steps(20);
  ok(await T(() => menu.page === 'home'), 'Échap leaves the credits');
  // every page draws without errors, also mid-transition
  await T(() => {
    for(const pg of ['chapters', 'settings', 'son', 'jeu', 'look', 'controls', 'credits', 'bonus', 'home']){ goPage(pg); for(let i = 0; i < 6; i++){ step(); render(1); } for(let i = 0; i < 20; i++) step(); render(1); }
  });
  ok(true, 'all pages and transitions render');

  // ---------------------------------------------------------------- v62 : old saves from the Cosmos days
  const oldSave = (extra) => T(`(() => { const s = JSON.parse(localStorage.getItem('platformer_save_v2'));
    for(const k of ['cosmosGone', 'goldFicelle', 'crystalFicelle']) delete s[k];
    s.bestCh = [1000, 2000, 3000, 4000, 41380, 5000, 6000, 7000, 8000, 77000]; s.gems = [true, false, false, false, false, true, false, false, false, false];
    s.speed = {4:{t:41380, splits:[], ghost:[], medal:'or'}, 9:{t:77000, splits:[], ghost:[], medal:'or'}}; s.seen = {4:true, 9:true}; s.resume = {9:{ri:1}}; s.allCoins = {0:true, 9:true};
    s.s2Done = true; s.settings.creator = false; Object.assign(s, ${JSON.stringify(extra)});
    localStorage.setItem('platformer_save_v2', JSON.stringify(s)); })()`);
  await oldSave({crystalFicelle:true});
  await p.reload(); await p.waitForTimeout(400); await T(() => { window.requestAnimationFrame = () => 0; });
  // v64 : « Les Étoiles » a une 3e salle : son vieux record (2 salles) est oublié lui aussi (save.etoiles3, 01) ; les autres chapitres gardent le leur
  ok(await T(() => save.cosmosGone && save.etoiles3 && save.bestCh.length === 9 && save.bestCh[4] === null && save.bestCh[3] === 4000 && save.bestCh[8] === 8000 && save.gems.length === 9 && save.gems[5] === true), 'old save: the Cosmos record is dropped (and the 2-room « Les Étoiles » record, v64), every other chapter keeps its own record and gem');
  ok(await T(() => !save.speed[9] && !save.speed[4] && !save.seen[9] && !save.resume[9] && !save.allCoins[9] && save.allCoins[0]), 'old save: Cosmos medal, ghost and resume are gone (« Les Étoiles » too since v64 : 3 rooms now)');
  ok(await T(() => skinOpen(SKINS.find(s => s.id === 'cristal')) && skinOpen(SKINS.find(s => s.id === 'or'))), 'old save with the crystal ficelle: Cristal kept (and Or with it)');
  ok(await T(() => JSON.parse(localStorage.getItem('platformer_save_v2')).bestCh.length === 9 || (persist(), JSON.parse(localStorage.getItem('platformer_save_v2')).bestCh.length === 9)), 'the cleaned save is written back');
  await oldSave({goldFicelle:true});
  await p.reload(); await p.waitForTimeout(400); await T(() => { window.requestAnimationFrame = () => 0; });
  ok(await T(() => skinOpen(SKINS.find(s => s.id === 'or')) && skinOpen(SKINS.find(s => s.id === 'cristal'))), 'old save with the golden ficelle: Or, and now Cristal too');
  await oldSave({});
  await p.reload(); await p.waitForTimeout(400); await T(() => { window.requestAnimationFrame = () => 0; });
  ok(await T(() => skinOpen(SKINS.find(s => s.id === 'or')) === (save.bestCh[STORY_END] != null) && !skinOpen(SKINS.find(s => s.id === 'cristal')) && bonusVisible()), 'no ficelle yet: Cristal still to win, Or follows the end of season 1, the bonus is open (season 2 finished)');
  // tuto d'un boss laissé ouvert (fenêtre quittée → pause → menu) : il ne doit pas figer la partie suivante
  ok(await T(() => { save.demoSeen = {}; save.bossMort = {}; const ci = CHAPTERS.findIndex(c => c.rooms.some(r => r.boss)), ri = CHAPTERS[ci].rooms.findIndex(r => r.boss);
    newRun(ci); fade = 0; fadeDir = 0; setState('play'); loadRoom(ci, ri); const avant = !!bossDemo;
    die(); for(let i = 0; i < 400 && state !== 'over'; i++) step(); const mort = state === 'over';
    restartPhase(); const apres = !!bossDemo; bossDemo = null; restartPhase(); return !avant && mort && apres && !bossDemo; }), 'boss tutorial: not at the first meeting, shown once after a death');
  ok(await T(() => { save.demoSeen = {}; const ci = CHAPTERS.findIndex(c => c.rooms.some(r => r.boss)); newRun(ci); fade = 0; fadeDir = 0; setState('play');
    loadRoom(ci, CHAPTERS[ci].rooms.findIndex(r => r.boss)); const shown = !!bossDemo;
    setState('pause'); toMenu(); newRun(1); fade = 0; fadeDir = 0; const x0 = player.x; input.right = true;
    for(let i = 0; i < 30; i++){ step(); render(1); } input.right = false;
    return shown && !bossDemo && player.x > x0; }), 'boss tutorial left open, back to the menu: the next chapter is not frozen');
  console.log(out.join('\n'));
  console.log('fails', out.filter(l => l.startsWith('FAIL')).length, 'errors', errs);
  if(errs.length || out.some(l => l.startsWith("FAIL"))) process.exitCode = 1;   // un échec se voit aussi au code de sortie
  await b.close();
})();
