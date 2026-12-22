// Roi Gluant (salle 2-4) : le double saut est englué pendant le combat, puis rendu (05d_gelee_gluant.js)
//  - cinématique après la présentation, puis « Prêt ? » ; passable la deuxième fois
//  - pas de double saut pendant le combat ; mort / pause > recommencer : toujours englué, sans cinématique
//  - boss vaincu : le double saut se décolle ; quitter la salle le rend aussi ; reprise d'un chapitre quitté
//  - un petit robot gagne le combat sans double saut (le combat reste faisable)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({viewport:{width:1280, height:800}});
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if(m.type() === 'error') errs.push('console: ' + m.text()); });
  await p.goto(require('url').pathToFileURL(process.env.GAME || require('path').resolve(__dirname, '../../dist/aventure.html')).href); await p.waitForTimeout(600);
  const out = await p.evaluate(() => {
    const o = []; const ok = (c, m) => o.push((c ? 'PASS ' : 'FAIL ') + m);
    const run = (n, r = 7) => { for(let i = 0; i < n; i++){ step(); if(i % r === 0) render(0.5); } };
    const clean = () => { fade = 0; fadeDir = 0; pendingAction = null; };
    const until = (fn, max) => { for(let i = 0; i < max; i++){ if(fn()) return true; step(); if(i % 5 === 0) render(0.5); } return fn(); };
    save.demoSeen = {slime:1, swoop:1, arena:1, ascent:1, gecko:1, yeti:1, magpie:1};
    input.left = input.right = input.jumpHeld = false;
    const GR = CHAPTERS.findIndex(c => c.rooms.some(r => r.boss && r.boss.mode === 'slime'));
    const RI = CHAPTERS[GR].rooms.findIndex(r => r.boss && r.boss.mode === 'slime');
    ok(CHAPTERS[GR].rooms[RI].glueDJ, `la salle du Roi Gluant (${GR + 1}-${RI + 1}) a glueDJ`);

    // ---- entrée dans la salle avec le double saut
    seenCine.clear();
    newRun(GR); clean(); ok(hasDJ, 'le chapitre donne le double saut');
    loadRoom(GR, RI); setState('play');
    ok(!hasDJ && glue.on, 'en entrant : double saut englué');
    ok(cine && cine.kind === 'intro', 'la présentation du boss d\'abord');
    finishCine();
    ok(cine && cine.kind === 'glue' && !cine.skippable, 'puis la cinématique du double saut englué (pas passable la première fois)');
    let sawIcon = false, maxT = 0, sawDrops = false;
    for(let i = 0; i < 220 && cine && cine.kind === 'glue'; i++){
      if(cine.t === GLUE_ICON - 2) sawIcon = glueShowsDJ();
      if(glue.drops.length) sawDrops = true;
      maxT = cine.t; step(); render(0.5);
    }
    ok(sawIcon, 'le HUD montre encore le double saut avant que la gelée arrive');
    ok(sawDrops, 'la gelée éclate en gouttes');
    ok(maxT >= 120 && maxT <= 170, `elle dure environ 2,5 s (${maxT} images)`);
    ok(cine && cine.kind === 'ready', 'puis « Prêt ? »');
    finishCine();
    ok(!cine && !hasDJ, 'le combat commence sans double saut');

    // ---- un saut en l'air ne donne pas de double saut
    player.y = FLOOR - 120; player.vy = 1; player.onGround = false; player.coyote = 0; player.usedDJ = false;
    input.jumpPressed = true; input.jumpHeld = true; step(); input.jumpHeld = false;
    ok(!player.usedDJ && player.vy > 0, 'en l\'air, sauter ne fait rien (pas de double saut)');
    run(60);

    // ---- mort : on recommence le combat, toujours englué, sans la cinématique
    restartPhase(true); clean();
    ok(!hasDJ && glue.on && cine && cine.kind === 'intro', 'après une mort : présentation, double saut toujours englué');
    finishCine();
    ok(cine && cine.kind === 'ready', 'après une mort : pas de cinématique de gelée, « Prêt ? » directement');
    finishCine();
    // ---- pause > recommencer le combat
    setState('pause'); pauseRestart(); for(let i = 0; i < 40 && fadeDir !== 0; i++) step(); clean();
    ok(!hasDJ && glue.on && state === 'play', 'pause > recommencer : double saut toujours englué');
    finishCine(); ok(cine && cine.kind === 'ready', 'pause > recommencer : pas de cinématique de gelée'); finishCine();

    // ---- reprise d'un chapitre quitté
    setState('pause'); keepResume(); toMenu(); clean();
    ok(hasDJ === true || state === 'title', 'retour au menu');
    ok(!glue.on, 'en quittant la salle, plus rien d\'englué');
    ok(resumeChapter(GR), 'reprise du chapitre');
    clean();
    ok(rIndex === RI && !hasDJ && glue.on, 'reprise : dans la salle du Roi Gluant, double saut englué');
    finishCine();
    ok(cine && cine.kind === 'glue' && cine.skippable, 'reprise : la cinématique rejoue, passable cette fois');
    run(25); input.jumpPressed = true; run(30);
    ok(cine && cine.kind === 'ready', 'Espace la passe');
    finishCine();
    ok(!hasDJ, 'cinématique passée : double saut toujours englué');

    // ---- un robot gagne le combat en saut simple
    lives = 999; hud.lastLives = lives;
    let hits = 0, lastLives = lives, won = false;
    const t0 = frame;
    for(let f = 0; f < 60 * 120; f++){
      if(!boss.alive || boss.dying){ won = true; break; }
      const bc = boss.x + boss.w / 2, pc = player.x + player.w / 2, d = bc - pc;
      input.left = input.right = false;
      const wave = bullets.some(u => u.kind === 'wave' && Math.abs(u.x + u.w / 2 - pc) < 40 && Math.sign(u.vx) === Math.sign(pc - (u.x + u.w / 2)));
      const slime = enemies.some(e => e.alive && Math.abs(e.x + e.w / 2 - pc) < 34);
      // où il va retomber (s'il est en l'air)
      let land = bc;
      if(!boss.onGround){ const g = 0.5, h = FLOOR - (boss.y + boss.h); const tl = (boss.vy + Math.sqrt(Math.max(0, boss.vy * boss.vy + 2 * g * h))) / g; land = clamp(bc + boss.vx * tl, boss.w / 2, room.w - boss.w / 2); }
      const go = dir => { if(dir > 0) input.right = true; else if(dir < 0) input.left = true; };
      if(cine){ /* rien */ }
      else if(boss.onGround && boss.inv <= 0 && !boss.warnT){
        // il est posé : on va lui sauter dessus
        if(Math.abs(d) > 30) go(Math.sign(d));
        if(player.onGround && Math.abs(d) < 70){ input.jumpPressed = true; input.jumpHeld = true; }
      } else if(!boss.onGround){
        // il saute : on s'écarte de l'endroit où il retombe (coincé contre un mur : on passe dessous)
        const dl = pc - land;
        if(Math.abs(dl) < 90){
          let away = Math.sign(dl) || 1;
          if((away < 0 && land < 120) || (away > 0 && land > room.w - 120)) away = -away;
          go(away);
        }
      } else {
        // posé mais protégé (ou il tremble) : on garde ses distances, côté du milieu
        if(Math.abs(d) < 130) go(pc < 110 ? 1 : pc > room.w - 110 ? -1 : -Math.sign(d) || 1);
      }
      if((wave || slime) && player.onGround){ input.jumpPressed = true; input.jumpHeld = true; }
      if(player.onGround && !input.jumpPressed) input.jumpHeld = false;
      if(player.usedDJ) { o.push('FAIL le robot a fait un double saut'); break; }
      step(); if(f % 9 === 0) render(0.5);
      if(state === 'over'){ break; }
      if(lives < lastLives) hits += lastLives - lives;
      lastLives = lives;
    }
    input.left = input.right = input.jumpHeld = false;
    ok(won, `le robot bat le Roi Gluant sans double saut (${((frame - t0) / 60).toFixed(1)} s, ${hits} coup(s) reçu(s))`);
    ok(!hasDJ, 'boss en train de mourir : encore englué');
    let back = until(() => hasDJ, 60 * 8);
    ok(back && !glue.on, 'boss vaincu : le double saut se décolle');
    ok(/décollé/.test(toast.text) && glue.offFx > 0, 'avec un message et un petit effet');
    run(60);

    // ---- quitter la salle avant le décollage : rendu quand même
    newRun(GR); clean(); loadRoom(GR, RI); setState('play'); finishCine(); finishCine(); finishCine();
    ok(!hasDJ && glue.on, 'à nouveau englué');
    loadRoom(GR + 1, 0);
    ok(hasDJ && !glue.on, 'salle suivante : double saut rendu');
    // ---- la salle d'avant n'est pas touchée
    newRun(GR); clean(); loadRoom(GR, RI - 1);
    ok(hasDJ && !glue.on, 'la salle d\'avant garde le double saut');
    return o;
  });
  out.forEach(l => console.log(l));
  console.log('fails', out.filter(l => l.startsWith('FAIL')).length, 'errors', JSON.stringify(errs));
  if(errs.length || out.some(l => l.startsWith("FAIL"))) process.exitCode = 1;   // un échec se voit aussi au code de sortie
  await b.close();
})();
