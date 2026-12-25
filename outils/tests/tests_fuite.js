// v63 : la fuite finale (saison 1, L'Ascension) : la lave part tout de suite (poussée du départ), reste
// faisable (le robot outils/robot/fuite.js la finit), et la musique passe à « Ascension (la fuite) ».
const { chromium } = require('playwright');
const { playEscape } = require('../robot/fuite.js');
(async()=>{
  const b = await chromium.launch(); const p = await b.newPage({viewport:{width:1280,height:800}});
  const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto(require('url').pathToFileURL(process.env.GAME || require('path').resolve(__dirname, '../../dist/aventure.html')).href); await p.waitForTimeout(600);
  await p.evaluate(() => { window.requestAnimationFrame = () => 0; localStorage.clear(); SET.music = true; });
  const o = [];
  const ok = (c, msg) => o.push((c ? 'PASS ' : 'FAIL ') + msg);
  // ---- 1) le robot finit la fuite, avec de la marge, et la lave est loin dans la première seconde
  const r = await p.evaluate(`(${playEscape.toString()})({})`);
  ok(r.ok, `le robot monte jusqu'à la grande plateforme sous laquelle la lave s'arrête (${r.frames} images, ${(r.frames / 60).toFixed(1)} s)`);
  ok(r.margin >= 55, `marge la plus faible entre ses pieds et la lave : ${r.margin} px (au moins 55)`);
  ok(r.firstSec >= 100, `première seconde : la lave reste à ${r.firstSec} px sous ses pieds au plus près (au moins 100)`);
  ok(r.lives >= 4, `au plus un cœur perdu : l'ennemi du bord gauche de la grande plateforme (${r.lives} cœurs)`);
  const late = await p.evaluate(`(${playEscape.toString()})({wait:30})`);
  ok(late.ok, `en partant une demi-seconde en retard, ça passe encore (marge ${late.margin} px)`);
  // ---- 2) la lave : pas de calme au départ, croisière inchangée, et immobile sur la corniche on tient > 2 s
  const lv = await p.evaluate(() => {
    const L = CHAPTERS[3].rooms[3].lava, res = {delay:L.delay, v0:lavaSpeed(L, 0), v60:lavaSpeed(L, 60), v180:lavaSpeed(L, 180), cruise:L.speed};
    save.demoSeen = {slime:1, swoop:1, arena:1, ascent:1, gecko:1, yeti:1, magpie:1};
    newRun(3); fade = 0; fadeDir = 0; pendingAction = null; loadRoom(3, 3); setState('play');
    finishCine(); if(cine) finishCine(); if(cine) finishCine();
    lives = 5;
    for(let i = 0; i < 40 && boss.alive && !boss.dying; i++){ boss.inv = 0; bossDamage(); step(); }
    let l = false; for(let i = 0; i < 600 && !(l && !launch); i++){ step(); if(launch) l = true; }
    const y0 = lavaY; for(let i = 0; i < 30; i++) step(); res.rise30 = y0 - lavaY;
    for(let i = 30; i < 600 && lives === 5 && state === 'play'; i++){ step(); res.alive = i + 1; }
    return res;
  });
  ok(lv.delay === 0, `la lave n'attend plus après l'envol (délai ${lv.delay})`);
  ok(lv.v0 > 2 * lv.cruise && lv.v60 < 1.7 && lv.v180 - lv.cruise < 0.2, `poussée du départ : ${lv.v0.toFixed(2)} px/image, puis ${lv.v60.toFixed(2)} à 1 s et ${lv.v180.toFixed(2)} à 3 s (croisière ${lv.cruise})`);
  ok(lv.cruise <= 1.5, `vitesse de croisière ${lv.cruise} px/image (le robot ne tient plus vers 1,5 avec la poussée)`);
  ok(lv.rise30 > 60, `la lave monte de ${lv.rise30.toFixed(0)} px dans la première demi-seconde`);
  ok(lv.alive >= 420 && lv.alive < 720, `sans bouger sur la première corniche (la salle fait 2300 px, la corniche est à 530 px de la lave) : touché au bout de ${(lv.alive / 60).toFixed(1)} s`);
  // ---- 2 bis) mourir pendant la fuite avec des cœurs : jamais réapparaître dans la lave, à toutes les hauteurs
  const rs = await p.evaluate(() => {
    const res = [];
    const depart = () => {
      newRun(3); fade = 0; fadeDir = 0; pendingAction = null; loadRoom(3, 3); setState('play');
      finishCine(); if(cine) finishCine(); if(cine) finishCine();
      lives = 5;
      for(let i = 0; i < 40 && boss.alive && !boss.dying; i++){ boss.inv = 0; bossDamage(); step(); }
      let l = false; for(let i = 0; i < 600 && !(l && !launch); i++){ step(); if(launch) l = true; }
    };
    for(const n of [2, 5, 7, 11, 12, 27, 33, 14]){
      depart();
      const q = platforms[n];
      if(n !== 2){ player.x = q.x + Math.max(4, q.w / 2 - 12); if(player.x < 4) player.x = 4; player.y = q.y - player.h; player.vx = player.vy = 0; lavaY = q.y + 90; player.invuln = 9; for(let i = 0; i < 5; i++) step(); }
      else for(let i = 0; i < 40; i++) step();
      lavaY = Math.min(lavaY, player.y + player.h + 40); player.invuln = 0; lives = 3; killPlayer();
      let k = 0; while(player.dead && k++ < 200) step();
      const pieds = player.y + player.h, marge = lavaY - pieds;
      for(let i = 0; i < 100 && state === 'play'; i++) step();
      res.push({n, marge:Math.round(marge), etat:state, vies:lives, sous:player.y + player.h > lavaY, bas:Math.round(pieds)});
    }
    return res;
  });
  for(const r of rs) ok(r.marge >= 200 && r.bas <= 1750 && r.etat === 'play' && r.vies === 2 && !r.sous, `mort près de la plateforme ${r.n} : reprise à ${r.marge} px au-dessus de la lave, puis 1,6 s sans danger (${JSON.stringify(r)})`);
  // ---- 3) la musique : combat → silence pendant son cri → fuite (dès que la lave monte) → reprise après une mort → fin
  const mu = await p.evaluate(() => {
    const res = {};
    newRun(3); fade = 0; fadeDir = 0; pendingAction = null; loadRoom(3, 3); setState('play');
    finishCine(); if(cine) finishCine(); if(cine) finishCine();
    lives = 5; res.fight = musWant();
    for(let i = 0; i < 40 && boss.alive && !boss.dying; i++){ boss.inv = 0; bossDamage(); step(); }
    for(let i = 0; i < 40; i++) step(); res.shout = musWant();
    while(boss.dying && boss.dying < ASCENT_LAVA - 1) step();
    res.before = musWant(); step(); res.at = [boss.dying, musWant(), ASCENT_LAVA];
    let l = false; for(let i = 0; i < 600 && !(l && !launch); i++){ step(); if(launch) l = true; }
    res.run = musWant();
    setState('pause'); res.pause = musWant(); setState('play');
    player.invuln = 0; player.y = lavaY + 20; player.vy = 0; step(); res.over = [state, musWant()];
    confirmAction(); for(let i = 0; i < 30; i++) step(); res.retry = musWant();
    while(boss.dying && boss.dying < ASCENT_LAVA + 5) step(); res.retry2 = musWant();
    l = false; for(let i = 0; i < 600 && !(l && !launch); i++){ step(); if(launch) l = true; }
    player.x = key.x + 6; player.y = key.y - 10; player.vy = 0; for(let i = 0; i < 3; i++) step();
    res.finale = [finaleT > 0, musWant()];
    // le thème lui-même : on fait jouer le lecteur sur 30 s (dans un contexte audio muet) sans erreur
    try{
      const ctx = new (window.OfflineAudioContext)(2, 44100, 44100);
      const saved = ac; ac = ctx; const savedMus = AU.mus, savedNoise = AU.noise;
      AU.mus = ctx.createGain(); AU.mus.connect(ctx.destination);
      const n = 44100 * 2; AU.noise = ctx.createBuffer(1, n, 44100);
      const pl = musStart('escape'); res.stingLead = pl.t; let steps = 0;
      for(let t = 0; t < 30; t += 0.05){ const s0 = pl.step; musSchedule(pl, t); steps += pl.step - s0; }
      res.steps = steps; ac = saved; AU.mus = savedMus; AU.noise = savedNoise;
    }catch(e){ res.audioErr = e.message; }
    return res;
  });
  ok(mu.fight === 'ascent', `pendant le combat : ${mu.fight}`);
  ok(mu.shout === null && mu.before === null, `pendant son cri : silence (${mu.shout}, ${mu.before})`);
  ok(mu.at[0] === mu.at[2] && mu.at[1] === 'escape', `la lave se met à monter (image ${mu.at[0]}) : musique de fuite (${mu.at[1]})`);
  ok(mu.run === 'escape' && mu.pause === 'escape', `pendant la fuite et en pause : ${mu.run}, ${mu.pause}`);
  ok(mu.over[0] === 'over' && mu.over[1] === null, `mort dans la lave : silence (${mu.over})`);
  ok(mu.retry === null && mu.retry2 === 'escape', `on reprend : silence pendant son cri, puis la fuite repart (${mu.retry}, ${mu.retry2})`);
  ok(mu.finale[0] && mu.finale[1] === null, `la ficelle attrapée : la musique de fuite s'arrête (${mu.finale})`);
  ok(!mu.audioErr && mu.steps > 30 / (60 / 176 / 4) * 0.9 && mu.stingLead > 0.8, `le thème de fuite se joue (${mu.steps} doubles croches en 30 s, entrée après ${(mu.stingLead || 0).toFixed(2)} s)${mu.audioErr ? ' ' + mu.audioErr : ''}`);
  o.forEach(l => console.log(l)); errs.forEach(e => console.log('ERROR ' + e));
  const fails = o.filter(l => l.startsWith('FAIL')).length + errs.length;
  console.log(fails ? fails + ' FAIL' : 'ALL PASS');
  await b.close(); process.exit(fails ? 1 : 0);
})();
