// La fiche « Comment battre … » et les conseils de combat : rien avant la première mort contre un boss, puis une seule fois.
// Vrai moteur, sauvegarde neuve, entrée par la porte de la salle d'avant. Saison 1 sur dist/saison1.html, le reste sur
// dist/aventure.html. usage : node outils/tests/tests_fiche_boss.js [dossier-captures]
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const G = f => require('url').pathToFileURL(path.resolve(__dirname, '../../dist', f)).href + '?skipIntro=1';
const CAP = process.argv[2]; if(CAP) fs.mkdirSync(CAP, {recursive:true});
// une façon de battre le boss (les messages d'après la mort)
const CONSEIL = /saute-lui|saute lui|sauter dessus.*:|tire-lui|monte sur|grimpe sur une|grimpe le|dash dedans|: dash !|puis dash|fonce|esquive|évite|trouve le trou|regarde en haut|tourne avec|reste sur|attends qu|où il retombe|tire dessus|utilise le dash|puis tire|casse s|comment battre/i;
let pass = 0, fail = 0; const errs = [];
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); c ? pass++ : fail++; };
(async () => {
  const b = await chromium.launch();
  const open = async (f, store = {}) => {
    const ctx = await b.newContext({viewport:{width:1280, height:720}}), p = await ctx.newPage();
    p.on('pageerror', e => errs.push(f + ' : ' + e.message));
    await p.addInitScript(s => {
      const btn = () => ({pressed:false, touched:false, value:0});
      window.__pad = {id:'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)', index:0, connected:true, mapping:'standard', timestamp:0, axes:[0, 0, 0, 0], buttons:Array.from({length:17}, btn)};
      window.__padOn = false;
      Object.defineProperty(navigator, 'getGamepads', {configurable:true, value:() => [window.__padOn ? window.__pad : null, null, null, null]});
      if(!sessionStorage.getItem('mis')){ localStorage.setItem('platformer_save_v2', s); sessionStorage.setItem('mis', '1'); }
    }, JSON.stringify({salle1:true, resetV1:true, unlocked:4, unlocked2:4, s2Done:false, ...store}));
    await p.goto(G(f)); await p.waitForTimeout(500);
    await p.evaluate(() => {
      window.requestAnimationFrame = () => 0;
      window.dits = [];
      const t0 = showToast, p0 = popup, h0 = hitMark, c0 = titleCard;
      window.showToast = (s, t) => { dits.push(s); t0(s, t); };
      window.popup = (x, y, s, c) => { dits.push(String(s)); p0(x, y, s, c); };
      window.fleches = 0; window.hitMark = (...a) => { fleches++; h0(...a); };
      window.titleCard = o => { dits.push([o.title, o.sub].join(' / ')); c0(o); };
      window.pas = n => { for(let i = 0; i < n; i++){ step(); if(i % 6 === 0) render(1); } render(1); };
      window.jusqua = (f, n) => { for(let i = 0; i < n && !f(); i++){ step(); if(i % 6 === 0) render(1); } render(1); return !!f(); };
      window.salle = m => { const ci = CHAPTERS.findIndex(c => c.rooms.some(r => r.boss && r.boss.mode === m)); return [ci, CHAPTERS[ci].rooms.findIndex(r => r.boss && r.boss.mode === m)]; };
      // la salle d'avant, puis sa vraie porte (l'arène du Seigneur Pourpre : sa porte s'ouvre quand il s'enfuit)
      window.parLaPorte = m => {
        const [ci, ri] = salle(m); newRun(ci); loadRoom(ci, ri - 1); fade = 0; fadeDir = 0; pendingAction = null; cine = null; toast.t = 0;
        hasDJ = canShoot = true; if(ci > 4) hasWall = true; if(ci > 5) hasDash = true;
        if(m !== 'ascent' && boss) boss.alive = false; hasKey = true; enemies = []; bats = []; dits.length = 0; fleches = 0;
        if(m === 'ascent') bossDefeated(); else startExit();   // l'arène n'a pas de porte : il s'enfuit, on le poursuit
        jusqua(() => room.boss && room.boss.mode === m && fadeDir === 0, 600);
        return !!(boss && boss.mode === m);
      };
      window.meurs = () => { die(); jusqua(() => state === 'over', 300); pas(60); };
    });
    p.T = (f, a) => p.evaluate(f, a);
    p.cap = async n => { if(CAP) await p.screenshot({path:path.join(CAP, n + '.png')}); };
    return p;
  };
  const touche = async (p, k) => { await p.keyboard.press(k); await p.T(() => pas(20)); };
  const bouton = async (p, i) => { for(const v of [true, false]){ await p.T(([i, v]) => { __pad.buttons[i].pressed = v; __pad.buttons[i].value = v ? 1 : 0; pas(2); }, [i, v]); } await p.T(() => pas(20)); };

  const S1 = await open('saison1.html'), S2 = await open('aventure.html');
  await Promise.all([[S1, ['slime', 'swoop', 'arena', 'ascent']], [S2, ['gecko', 'yeti', 'magpie']]].map(async ([p, modes]) => { for(const m of modes){
    ok(await p.T(m => parLaPorte(m), m), `${m} : entré par la porte`);
    ok(await p.T(() => !bossDemo && !save.bossMort?.[room.boss.mode]), `${m} : pas de fiche à la première rencontre`);
    ok(await p.T(m => m === 'magpie' ? signs.length === 1 : signs.length === 0, m), `${m} : pas de panneau « comment le battre »`);
    await p.T(() => pas(90)); await p.cap(m + '-1-entree');
    ok(await p.T(() => jusqua(() => !cine, 1500)), `${m} : le combat commence`);
    await p.T(() => pas(70)); await p.cap(m + '-2-combat');
    // une minute de combat en vrai : il court, saute, tire, est touché, ne meurt pas ; phase 2, puis phase 3
    const r = await p.T(() => { const m = room.boss.mode, b = boss; let ph = b.phase, mort = false;
      const h0 = lives;
      for(let i = 0; i < 3600 && room.boss && room.boss.mode === m && boss && !boss.dying && !boss.fleeing; i++){
        lives = 99; input.right = i % 160 < 80; input.left = !input.right; if(i % 45 === 0) input.jumpPressed = input.jumpHeld = true; if(i % 45 === 20) input.jumpHeld = false;
        if(i % 25 === 0) input.shootPressed = true; if(i % 170 === 90) input.dashPressed = true;
        if(i === 1500 && room.boss.hp2 && boss.phase === 1) enterPhase2(true);
        if(i === 2600 && room.boss.hp3 && boss.phase === 2) enterPhase3(true);
        if(m === 'ascent') lavaY = 1e9;
        step(); if(i % 6 === 0) render(1); if(state !== 'play'){ mort = true; break; }
      }
      input.left = input.right = input.jumpHeld = false; lives = h0;
      // les moments où il est vulnérable : pas de flèche « frappe ici »
      boss.dying = 0; boss.inv = 0; cine = null; const E = {swoop:'stunned', gecko:'stuck', yeti:'dizzy', magpie:'stuck'}[m];
      if(E){ boss.phase = 1; boss.state = E; boss.stT = 100; boss.shL = boss.shR = 0; render(1); }
      return {dits:[...new Set(dits)], fleches, mort}; });
    const mauvais = r.dits.filter(s => CONSEIL.test(s));
    ok(!r.mort && !mauvais.length, `${m} : aucun conseil avant la première mort` + (mauvais.length ? ' : ' + mauvais.join(' | ') : ''));
    if(CAP) console.log('     vu : ' + r.dits.filter(s => !/^(\d|\+)/.test(s)).join(' | '));
    ok(r.fleches === 0, `${m} : pas de flèche « frappe ici »`);

    // une mort : la fiche au nouvel essai (l'Ascension : le combat reprend à l'arène, la fiche attend l'Ascension)
    await p.T(m => { parLaPorte(m); jusqua(() => !cine, 1500); meurs(); }, m);
    ok(await p.T(m => state === 'over' && save.bossMort[m] === true && JSON.parse(localStorage.getItem('platformer_save_v2')).bossMort[m] === true, m), `${m} : la mort est retenue`);
    await touche(p, 'Space'); await p.T(() => jusqua(() => state === 'play' && fadeDir === 0, 300));
    if(m === 'ascent'){
      ok(await p.T(() => room.boss.mode === 'arena' && bossDemo?.mode !== 'ascent'), 'ascent : on reprend à l\'arène');
      await p.T(m => parLaPorte(m), m);
    }
    ok(await p.T(m => bossDemo && bossDemo.mode === m, m), `${m} : la fiche s'affiche après la mort`);
    ok(await p.T(m => m === 'arena' || m === 'ascent' || signs.length === 1, m), `${m} : son panneau est revenu`);
    await p.T(() => pas(40)); await p.cap(m + '-3-fiche');
    // passée au clavier, à la souris ou à la manette (chacune sa fois)
    const n = await p.T(() => bossDemo.steps.length), how = {slime:'clavier', swoop:'souris', arena:'manette', ascent:'clavier', gecko:'souris', yeti:'manette', magpie:'clavier'}[m];
    let vus = 1;
    for(let i = 0; i < n; i++){
      if(how === 'clavier') await touche(p, 'Space');
      else if(how === 'souris'){ await p.mouse.click(640, 360); await p.T(() => pas(20)); }
      else { await p.T(() => { __padOn = true; pas(2); }); await bouton(p, 0); }
      if(await p.T(() => !!bossDemo)) vus++;
    }
    if(how === 'manette') await p.T(() => { __padOn = false; pas(2); if(state === 'pause') setState('play'); });   // débranchée : le jeu se met en pause, on reprend
    ok(vus === n && await p.T(() => !bossDemo && state === 'play'), `${m} : ${n} pages passées (${how}), une à la fois (vues : ${vus})`);
    if({swoop:1, gecko:1, yeti:1, magpie:1}[m]) ok(await p.T(m => { jusqua(() => !cine, 1500); fleches = 0; boss.inv = 0; boss.phase = 1; boss.shL = boss.shR = 0; boss.state = {swoop:'stunned', gecko:'stuck', yeti:'dizzy', magpie:'stuck'}[m]; boss.stT = 100; render(1); return fleches > 0; }, m), `${m} : la flèche est là maintenant`);
    ok(await p.T(m => { parLaPorte(m); meurs(); restartPhase(); return !bossDemo && (parLaPorte(m), !bossDemo); }, m), `${m} : une seule fois`);
  } }));

  // mort, retour au menu (page rechargée), puis JOUER : la fiche au combat suivant
  { const p = await open('saison1.html');
    await p.T(() => { parLaPorte('slime'); jusqua(() => !cine, 1500); meurs(); backToMenu(); jusqua(() => fadeDir === 0, 200); });
    ok(await p.T(() => state === 'title' && !bossDemo), 'game over → menu : pas de fiche au menu');
    await p.reload(); await p.waitForTimeout(500);
    await p.T(() => playChapter(CHAPTERS.findIndex(c => c.rooms.some(r => r.boss && r.boss.mode === 'slime'))));
    await p.waitForTimeout(5500);   // vraie boucle du jeu, écran de chargement compris
    ok(await p.T(() => state === 'play' && fadeDir === 0 && room.boss?.mode === 'slime' && bossDemo?.mode === 'slime' && bossDemo.i === 0), 'page rechargée, JOUER : la fiche s\'affiche au combat repris, à la page 1');
    await p.cap('menu-reprise');
  }
  // mort pendant la fuite ; sauvegarde ancienne ; Effacer la progression ; page admin
  { const p = await open('aventure.html');
    ok(await p.T(() => { parLaPorte('ascent'); jusqua(() => !cine, 1500); boss.hp = 0; boss.dying = 1; const f = currentPhase(); meurs(); const rien = !save.bossMort?.ascent; restartPhase(); return f === 'escape' && rien && !bossDemo; }), 'mort pendant la fuite : pas de fiche');
    ok(await p.T(() => { testRoom(...salle('gecko'), true); return bossDemo?.mode === 'gecko'; }), 'page admin : la fiche, sans être mort');
    ok(await p.T(() => { save.demoSeen = {slime:true}; save.bossMort = {slime:true}; persist(); menu.resetT = 100; setState('title'); resetProgress(); return !save.demoSeen?.slime && !save.bossMort?.slime; }), '« Effacer la progression » oublie les morts et les fiches');
    ok(await p.T(() => { fade = 0; fadeDir = 0; parLaPorte('slime'); const a = !bossDemo; meurs(); restartPhase(); return a && bossDemo?.mode === 'slime'; }), 'ensuite : comme une partie neuve');
    const q = await open('aventure.html', {demoSeen:{slime:true}});
    ok(await q.T(() => { parLaPorte('slime'); const a = !bossDemo && !signs.length; meurs(); restartPhase(); return a && !bossDemo && signs.length === 1; }), 'sauvegarde ancienne (fiche déjà vue) : pas de nouvelle fiche, le panneau revient après une mort');
  }
  ok(!errs.length, 'aucune erreur' + (errs.length ? ' : ' + errs.slice(0, 4).join(' | ') : ''));
  console.log(`\n${pass} réussis, ${fail} ratés`);
  await b.close(); process.exit(fail ? 1 : 0);
})();
