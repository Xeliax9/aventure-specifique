// v63 : bonus « Les Étoiles », salle 2 « Le Grand Sommet » (`giftAll:true`) : en entrant, une cinématique rend
// tous les pouvoirs (double saut, super tir, escalade, dash) ; le chrono et la lave attendent le premier mouvement.
const { chromium } = require('playwright');
(async()=>{
  const b = await chromium.launch(); const p = await b.newPage({viewport:{width:1280,height:800}});
  const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto(require('url').pathToFileURL(process.env.GAME || require('path').resolve(__dirname, '../../dist/aventure.html')).href); await p.waitForTimeout(600);
  await p.evaluate(() => { window.requestAnimationFrame = () => 0; localStorage.clear(); });
  const o = [];
  const ok = (c, msg) => o.push((c ? 'PASS ' : 'FAIL ') + msg);
  const r = await p.evaluate(() => {
    const res = {};
    const ci = CHAPTERS.findIndex(c => c.bonus && c.name === 'Les Étoiles');
    res.ci = ci;
    const R2 = CHAPTERS[ci].rooms[1];
    res.flag = !!R2.giftAll && !CHAPTERS[ci].rooms[0].giftAll;
    const noInput = () => { input.left = input.right = input.jumpHeld = input.jumpPressed = input.shootPressed = input.dashPressed = input.up = input.down = false; };
    const run = n => { for(let i = 0; i < n; i++){ step(); if(i % 7 === 0) render(0.5); } };
    newRun(ci); fade = 0; fadeDir = 0; pendingAction = null; setState('play'); noInput();
    res.start = [hasDJ, canShoot, hasWall, hasDash];
    // salle 1 : on bouge, le chrono tourne
    input.right = true; run(40); noInput(); run(5);
    res.running1 = timerRunning;
    // passage en salle 2 (comme la porte : loadRoom pendant le jeu)
    const tEntry = elapsed - chStartTime;
    loadRoom(ci, 1);
    res.split = [srun.splits.length, srun.splits[0], tEntry];
    res.cine = cine ? cine.kind : null;
    res.skippable1 = cine ? cine.skippable : null;
    res.stopped = !timerRunning;
    res.powers0 = [hasWall, hasDash];
    const e0 = elapsed, lava0 = lavaY, delay0 = lavaDelay, ghost0 = srun.ghost.length;
    // pendant la cinématique : les pouvoirs arrivent un par un
    let frames = 0, mid = null;
    while(cine && frames < 400){
      step(); if(frames % 5 === 0) render(0.5); frames++;
      if(!mid && gift.got[0] && !gift.got[3]) mid = [hasDJ, hasWall, hasDash, gift.got.slice()];
    }
    res.frames = frames; res.mid = !!mid;
    res.powersEnd = [hasDJ, canShoot, hasWall, hasDash];
    res.frozenCine = elapsed === e0;
    // on ne bouge pas : chrono figé, lave immobile, rappel affiché
    run(200);
    res.frozenIdle = elapsed === e0 && !timerRunning;
    res.lavaIdle = lavaY === lava0 && lavaDelay === delay0 && lava0 === R2.lava.start;
    res.waiting = gift.waiting && giftHold();
    res.ghostIdle = srun.ghost.length === ghost0;
    // un mouvement : le chrono reprend, la lave aussi (après son délai)
    input.right = true; step(); noInput();
    res.resumed = timerRunning && !gift.waiting;
    run(R2.lava.delay + 30);
    res.ticking = elapsed > e0;
    res.lavaMoves = lavaY < lava0;
    res.splitKept = srun.splits[0] === tEntry;
    // une mort : retour au drapeau, les pouvoirs restent, pas de cinématique
    srDeath(); run(40);
    res.afterDeath = [player.dead, !!cine, hasDJ, canShoot, hasWall, hasDash, timerRunning, rIndex];
    // R : on recommence le défi depuis la salle 1, sans les pouvoirs en plus
    srRestart(); noInput(); run(5);
    res.afterR = [rIndex, hasDJ, canShoot, hasWall, hasDash, elapsed, timerRunning, !!cine];
    // deuxième fois : la cinématique est passable (Espace)
    input.right = true; run(20); noInput();
    loadRoom(ci, 1);
    res.skippable2 = cine && cine.kind === 'gift' && cine.skippable;
    run(25); input.jumpPressed = true; step(); noInput();
    let f2 = 0; while(cine && f2 < 200){ step(); f2++; }
    res.skip = [f2 < 60, hasDJ, canShoot, hasWall, hasDash, !timerRunning];
    // pause > recommencer la salle (loadRoom hors du jeu) : pouvoirs rendus d'un coup, sans cinématique
    hasWall = false; hasDash = false; timerRunning = true;
    setState('pause'); loadRoom(ci, 1); setState('play');
    res.pauseRestart = [!!cine, hasWall, hasDash, timerRunning];
    // une autre salle sans giftAll : rien ne change
    newRun(0); fade = 0; fadeDir = 0; pendingAction = null; setState('play'); noInput();
    timerRunning = true;
    loadRoom(0, 1);
    res.other = [!!(cine && cine.kind === 'gift'), timerRunning, hasWall, hasDash, gift.waiting];
    res.giftRooms = CHAPTERS.reduce((n, c) => n + c.rooms.filter(r => r.giftAll).length, 0);
    return res;
  });
  ok(r.ci >= 0 && r.flag, `le bonus Les Étoiles existe (chapitre ${r.ci}) et seule sa salle 2 a giftAll`);
  ok(r.giftRooms === 1, `une seule salle giftAll dans le jeu (${r.giftRooms})`);
  ok(r.start[0] && r.start[1] && !r.start[2] && !r.start[3], `salle 1 : double saut et tir, ni escalade ni dash (${r.start})`);
  ok(r.running1, 'salle 1 : le chrono tourne après un mouvement');
  ok(r.split[0] === 1 && r.split[1] === r.split[2], `temps intermédiaire de la salle 1 juste (${r.split})`);
  ok(r.cine === 'gift' && r.skippable1 === false, `entrée en salle 2 : la cinématique du cadeau démarre (${r.cine}, passable ${r.skippable1})`);
  ok(r.stopped, 'le chrono s\'arrête en entrant');
  ok(!r.powers0[0] && !r.powers0[1], `au début de la cinématique : pas encore escalade ni dash (${r.powers0})`);
  ok(r.mid, 'les pouvoirs arrivent un par un pendant la cinématique');
  ok(r.frames >= 120 && r.frames <= 170, `durée de la cinématique : ${r.frames} images (${(r.frames / 60).toFixed(2)} s)`);
  ok(r.powersEnd.every(Boolean), `à la fin : tous les pouvoirs (${r.powersEnd})`);
  ok(r.frozenCine, 'chrono figé pendant la cinématique');
  ok(r.frozenIdle, 'chrono figé tant qu\'on ne bouge pas (200 images)');
  ok(r.lavaIdle, 'lave immobile (et son délai intact) tant que le chrono attend');
  ok(r.waiting, 'rappel « Le chrono reprend quand tu bouges » actif');
  ok(r.ghostIdle, 'le fantôme n\'avance pas pendant la pause');
  ok(r.resumed, 'un mouvement : le chrono reprend');
  ok(r.ticking && r.lavaMoves, `ensuite le chrono tourne (${r.ticking}) et la lave monte (${r.lavaMoves})`);
  ok(r.splitKept, 'le temps intermédiaire ne bouge pas');
  ok(!r.afterDeath[0] && !r.afterDeath[1] && r.afterDeath.slice(2, 6).every(Boolean) && r.afterDeath[6] && r.afterDeath[7] === 1, `mort au drapeau : pouvoirs gardés, pas de cinématique, le chrono tourne (${r.afterDeath})`);
  ok(r.afterR[0] === 0 && r.afterR[1] && r.afterR[2] && !r.afterR[3] && !r.afterR[4] && r.afterR[5] === 0 && !r.afterR[6] && !r.afterR[7], `R : retour en salle 1, plus d'escalade ni de dash, chrono à zéro (${r.afterR})`);
  ok(r.skippable2, 'deuxième fois : la cinématique est passable');
  ok(r.skip.every(Boolean), `passée avec Espace : vite finie, tous les pouvoirs, chrono toujours en attente (${r.skip})`);
  ok(!r.pauseRestart[0] && r.pauseRestart[1] && r.pauseRestart[2] && r.pauseRestart[3], `pause > recommencer la salle : pouvoirs rendus sans cinématique, le chrono continue (${r.pauseRestart})`);
  ok(!r.other[0] && r.other[1] && !r.other[2] && !r.other[3] && !r.other[4], `autre salle (chapitre 1) : rien ne change (${r.other})`);
  // « Animations réduites » : la cinématique est plus courte et donne aussi tout
  const red = await p.evaluate(() => {
    const ci = CHAPTERS.findIndex(c => c.bonus && c.name === 'Les Étoiles');
    REDUCED = true; seenCine.clear();
    newRun(ci); fade = 0; fadeDir = 0; pendingAction = null; setState('play');
    input.right = true; for(let i = 0; i < 10; i++) step(); input.right = false;
    loadRoom(ci, 1);
    let f = 0; while(cine && f < 300){ step(); if(f % 5 === 0) render(0.5); f++; }
    REDUCED = MEDIA_REDUCED;
    return [f, hasDJ, canShoot, hasWall, hasDash];
  });
  ok(red[0] < 120 && red.slice(1).every(Boolean), `animations réduites : ${red[0]} images, tous les pouvoirs (${red.slice(1)})`);
  o.forEach(l => console.log(l)); errs.forEach(e => console.log('ERROR ' + e));
  const fails = o.filter(l => l.startsWith('FAIL')).length + errs.length;
  console.log(fails ? fails + ' FAIL' : 'ALL PASS');
  await b.close(); process.exit(fails ? 1 : 0);
})();
