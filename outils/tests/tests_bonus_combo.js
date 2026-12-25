// v64 : bonus « Les Étoiles », salle 3 « La Partition des Étoiles » : la nouvelle finale du bonus, une salle de vitesse
// en enchaînements (saut précis, rebond sur un petit mur, dash dans la vitre, dalle fragile, dash entre les piques,
// orbes et dashs, tir dans la cible et pont-levis, ressort, chauve-souris, dalle-bouton et herse, super tir et cadenas,
// orbe, rideau et ficelle dorée).
// On vérifie :
//  - la fin du bonus est passée de la salle 2 (porte au sommet) à la salle 3 (ficelle dorée), temps à battre 1 min 30 s ;
//  - un robot (outils/robot/combo.js) JOUE la salle entière dans le vrai moteur, sans mourir, en ~17 s (budget de la
//    salle dans le temps à battre : 20 s) ; puis la scène de fin et l'écran du bonus (ficelle dorée gagnée) ;
//  - mourir à chaque section ramène au bon drapeau, sans rien bloquer (pont-levis resté baissé, herse rouverte par la dalle,
//    pouvoirs gardés) ; R recommence tout le défi en salle 1 ; « recommencer la salle » garde tous les pouvoirs ;
//  - entrer en salle 3 par la porte du Grand Sommet : temps intermédiaire, tous les pouvoirs (allPowers) ;
//  - route_bonus.js (physique exacte) trouve un chemin jusqu'à la ficelle (SANS_ROUTE=1 pour sauter cette étape, ~2 min).
// usage : node outils/tests/tests_bonus_combo.js (après node outils/build.js)
const { chromium } = require('playwright');
const { spawnSync } = require('child_process');
const path = require('path');
const { run } = require('../robot/combo.js');
(async()=>{
  const o = [];
  const ok = (c, msg) => o.push((c ? 'PASS ' : 'FAIL ') + msg);
  const b = await chromium.launch(); const p = await b.newPage({viewport:{width:1280, height:800}});
  const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
  await p.goto(require('url').pathToFileURL(process.env.GAME || path.resolve(__dirname, '../../dist/aventure.html')).href); await p.waitForTimeout(600);
  await p.evaluate(() => { localStorage.clear(); window.requestAnimationFrame = () => 0; });

  // ---- 1. la salle et la fin du bonus
  o.push(...await p.evaluate(() => {
    const o = []; const ok = (c, msg) => o.push((c ? 'PASS ' : 'FAIL ') + msg);
    const ci = CHAPTERS.findIndex(c => c.bonus && c.name === 'Les Étoiles'), ch = CHAPTERS[ci];
    const R2 = ch.rooms[1], R = ch.rooms[2];
    ok(ci === 4 && ch.rooms.length === 3 && R.name === 'La Partition des Étoiles', 'la salle 3 du bonus Les Étoiles est « La Partition des Étoiles » (ajoutée à la fin)');
    ok(ch.parTime === 90000, 'temps à battre du bonus : 1 min 30 s');
    ok(R2.name === 'Le Grand Sommet' && !R2.finale && R2.door && R2.giftAll, 'Le Grand Sommet n\'est plus la fin : une porte au sommet (et toujours giftAll)');
    ok(R.finale && R.gold === 'gold' && R.keySpot && !R.door && R.allPowers && !R.giftAll, 'salle 3 : la finale (ficelle dorée), tous les pouvoirs sans cinématique (allPowers)');
    ok((R.checkpoints || []).length === 4, '4 drapeaux : une respiration entre les sections');
    const W = R.walls || [];
    ok(W.some(w => w.glass) && W.some(w => w.lock && w.hp) && W.some(w => w.herse), 'une vitre, une porte au cadenas, une herse');
    ok(R.platforms.some(q => q.crumble) && R.platforms.some(q => q.bridge) && (R.plates || []).length && (R.targets || []).length, 'dalles fragiles, pont-levis + cible, dalle-bouton');
    ok((R.springs || []).length && (R.bats || []).some(t => t.ax === 0), 'un ressort, une chauve-souris-ascenseur (ax 0)');
    ok(R.spikes.some(s => s.down) && R.spikes.some(s => !s.down) && (R.flips || []).filter(f => !f.w).length === 4 && R.flips.filter(f => f.w && f.set === 1).length === 2, 'couloir de piques, 4 orbes et deux rideaux');
    ok(Array.isArray(R.constellation) && R.constellation.length >= 3, 'une constellation dessine la trajectoire idéale');
    ok(!(R.enemies || []).length, 'pas d\'ennemi posé (aucun `on` à renuméroter)');
    // pas de piques sur un mur qu'on escalade : les piques du couloir et du final sont horizontales
    ok(R.spikes.every(s => !s.side), 'aucune pique sur un mur');
    return o;
  }));

  // ---- 2. le robot joue la salle entière
  const r = await run(p, {});
  ok(r.ok && r.deaths === 0, `le robot attrape la ficelle dorée sans mourir (${r.frames} images, ${(r.frames / 60).toFixed(1)} s)`);
  ok(r.frames / 60 <= 20, `en moins de 20 s (${(r.frames / 60).toFixed(1)} s) : avec ~30 s (salle 1) et ~37 s (salle 2), 1 min 30 s reste jouable`);
  ok(Object.keys(r.marks).length >= 11, 'toutes les sections jouées : ' + Object.keys(r.marks).join(', '));
  if(!r.ok) r.log.slice(-6).forEach(l => o.push('   ' + l));
  o.push(...await p.evaluate(() => {
    const o = []; const ok = (c, msg) => o.push((c ? 'PASS ' : 'FAIL ') + msg);
    ok(finaleT > 0 && key && key.got && key.gold === 'gold', 'la ficelle dorée est attrapée : la scène de fin commence');
    ok(solids.every(s => !s.glass) && !solids.some(s => s.lock), 'la vitre et la porte au cadenas ont été cassées en route');
    let n = 0; while(finaleT < finaleEnd() && n++ < 400){ step(); if(n % 9 === 0) render(0.5); }
    input.jumpPressed = true; step(); for(let i = 0; i < 80 && state === 'play'; i++){ step(); }
    if(fadeDir){ for(let i = 0; i < 60 && fadeDir; i++) step(); }
    ok(state === 'chapter' && clearInfo && clearInfo.bonus, 'Espace : l\'écran de fin du bonus (state ' + state + ')');
    return o;
  }));

  // ---- 3. morts, drapeaux, R, recommencer la salle
  await p.reload(); await p.waitForTimeout(500);
  await p.evaluate(() => { window.requestAnimationFrame = () => 0; });
  o.push(...await p.evaluate(() => {
    const o = []; const ok = (c, msg) => o.push((c ? 'PASS ' : 'FAIL ') + msg);
    const ci = CHAPTERS.findIndex(c => c.bonus && c.name === 'Les Étoiles');
    const run = n => { for(let i = 0; i < n; i++){ step(); if(i % 11 === 0) render(0.5); } };
    const idle = () => { for(const k of ['left', 'right', 'jumpHeld', 'shootHeld', 'up', 'down']) input[k] = false; };
    // entrée par la porte du Grand Sommet : pendant le jeu, comme la porte (loadRoom), chrono qui tourne
    newRun(ci); fade = 0; fadeDir = 0; pendingAction = null; setState('play');
    hasDJ = canShoot = hasWall = hasDash = true;            // ce que giftAll a donné en salle 2
    timerRunning = true; elapsed = chStartTime + 60000;
    const n0 = srun.splits.length;
    loadRoom(ci, 2); bannerT = 0; idle();
    ok(rIndex === 2 && srun.splits.length === n0 + 1, 'entrée en salle 3 : un temps intermédiaire');
    ok(hasDJ && canShoot && hasWall && hasDash && !cine, 'tous les pouvoirs, sans cinématique');
    // entrée directe (test admin, éditeur) : allPowers donne tout
    newRun(ci); fade = 0; fadeDir = 0; pendingAction = null; setState('play');
    ok(!hasWall && !hasDash, 'au début du bonus : ni escalade ni dash (grants : double saut et tir)');
    loadRoom(ci, 2); bannerT = 0; idle(); run(10);
    ok(hasDJ && canShoot && hasWall && hasDash, 'salle 3 chargée directement : tous les pouvoirs (allPowers)');
    // une mort par section : retour au bon drapeau, sans cœurs perdus ni game over
    const C = checkpoints;
    const flagAt = i => { C[i].active = false; player.x = C[i].x; player.y = C[i].y - player.h; player.vx = player.vy = 0; run(4); };
    const die = () => { player.invuln = 0; killPlayer(); run(40); };
    const res = [];
    for(let i = 0; i < C.length; i++){
      flagAt(i);
      const want = {x:C[i].x, y:C[i].y - player.h - 1};
      // un pas plus loin, puis la mort
      player.x += 40; run(2); die();
      res.push(!player.dead && state === 'play' && Math.abs(player.x - want.x) < 2 && Math.abs(player.y - want.y) < 3 && gdir === 1 && hasDash && hasWall && hasDJ && canShoot);
    }
    ok(res.every(Boolean), `une mort après chaque drapeau : retour à ce drapeau, tête en haut, pouvoirs gardés (${res})`);
    ok(lives === 99 && state === 'play', 'pas de game over en speedrun');
    // le pont-levis : abaissé par la cible, il reste baissé (lien pour toujours) même après une mort
    const B = platforms.find(q => q.bridge);
    mechTrigger('a', 0); run(40);
    ok(!B.gone, 'la cible a abaissé le pont-levis');
    flagAt(1); die(); run(30);
    ok(!B.gone, 'après une mort au drapeau 2, le pont reste baissé : rien ne bloque');
    // la herse : refermée après le minuteur, la dalle (juste après le drapeau 3) la rouvre
    const Hh = platforms.find(q => q.herse), P = MECH.plates[0];
    flagAt(2); run(400);
    ok(!linkOn('b') && Math.abs(Hh.y - Hh.oy) < 0.5, 'la herse est fermée quand le minuteur est fini');
    ok(P.x > C[2].x, 'la dalle-bouton est après le drapeau 3 (on la retrouve en repartant)');
    player.x = P.x + 8; player.y = P.y - player.h; player.vx = player.vy = 0; run(30);
    ok(linkOn('b') && Hh.y < Hh.oy - 60, 'la dalle rouvre la herse');
    // les dalles fragiles reviennent
    const cr = platforms.filter(q => q.crumble);
    for(const q of cr) breakPlatform(q);
    flagAt(3); run(260);
    ok(cr.every(q => !q.gone), 'les dalles fragiles cassées reviennent (on peut toujours refaire la section)');
    // la vitre : un tir ne la casse pas (seul le dash)
    const G = solids.find(s => s.glass);
    flagAt(0); player.x = 560; player.y = 120; player.facing = -1; player.vx = player.vy = 0; snapCamera();
    // (sans tir ici : le test de la vitre au tir est fait pour la salle 2 ; on vérifie juste qu'elle est là)
    ok(G && !G.gone, 'la vitre est toujours là tant qu\'on ne l\'a pas traversée en dash');
    // pause > recommencer la salle : tous les pouvoirs, le chrono continue
    timerRunning = true; const e0 = elapsed;
    setState('pause'); pauseRestartRoom(); setState('play'); for(let i = 0; i < 60 && (fadeDir || pendingAction); i++){ step(); if(pendingAction && fade >= 1){ const f = pendingAction; pendingAction = null; f(); } }
    if(pendingAction){ const f = pendingAction; pendingAction = null; f(); }
    fade = 0; fadeDir = 0; run(5);
    ok(rIndex === 2 && hasDJ && canShoot && hasWall && hasDash, 'recommencer la salle : salle 3, tous les pouvoirs');
    // R : tout le défi recommence, en salle 1, avec les pouvoirs du chapitre seulement
    srRestart(); run(5);
    ok(rIndex === 0 && elapsed === 0 && state === 'play' && !hasDash && !hasWall && hasDJ && canShoot, 'R : retour en salle 1, chrono à zéro, pouvoirs du chapitre');
    return o;
  }));

  // ---- 4. un vieux record (bonus à 2 salles) est oublié une fois, la ficelle dorée gagnée reste
  await p.evaluate(() => {
    localStorage.setItem(SAVE_KEY, JSON.stringify(Object.assign(freshSave(), {speed:{4:{t:62000, splits:[30000], ghost:[0, 1, 2, 1], medal:'or'}}, bestCh:[1, 2, 3, 4, 62000, null, null, null, null], goldFicelle:true, resetV1:true})));
  });
  await p.reload(); await p.waitForTimeout(500);
  const mig = await p.evaluate(() => [!(save.speed && save.speed[4]), save.bestCh[4], !!save.goldFicelle, save.bestCh[0], !!save.etoiles3]);
  ok(mig[0] && mig[1] === null && mig[2] && mig[3] === 1 && mig[4], `vieux record du bonus oublié (2 salles), ficelle dorée et autres chapitres gardés (${mig})`);

  // ---- les grands murs ne s'escaladent plus : pas de passage par-dessus (joué dans le vrai moteur)
  const mu = spawnSync(process.execPath, [path.resolve(__dirname, '../verif/combo_murs.js'), process.env.GAME || path.resolve(__dirname, '../../dist/aventure.html')], {encoding:'utf8'});
  ok(mu.status === 0, 'aucun grand mur ne se passe par-dessus : ' + (mu.stdout.split('\n').filter(l => /PASSE/.test(l)).join(' ; ') || '5 murs bloqués'));

  // ---- 5. faisabilité, physique exacte (route2 : portes et herse comptées ouvertes, pont-levis compté baissé)
  if(!process.env.SANS_ROUTE){
    const rt = spawnSync(process.execPath, [path.resolve(__dirname, '../verif/route_bonus.js'), '3'], {encoding:'utf8'});
    ok(rt.status === 0, 'route_bonus.js : ' + (rt.stdout.split('\n')[0] || rt.stderr).trim());
  }

  o.forEach(l => console.log(l)); errs.forEach(e => console.log('ERROR ' + e));
  const fails = o.filter(l => l.startsWith('FAIL')).length + errs.length;
  console.log(fails ? fails + ' FAIL' : 'ALL PASS');
  await b.close(); process.exit(fails ? 1 : 0);
})();
