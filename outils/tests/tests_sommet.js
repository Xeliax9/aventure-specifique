// v63 : « Le Grand Sommet » (bonus Les Étoiles, salle 2) refait : une tour de 8 étages qui demande tous les pouvoirs.
// On vérifie : la salle et ses éléments, la vitre (le dash la casse, pas un tir), la porte en bois (2 tirs),
// le cadenas (un tir normal rebondit, le super tir le casse), l'orbe rose et le rideau, et un robot qui monte
// jusqu'à la porte du sommet avant la lave (outils/robot/sommet.js), assez vite pour le temps à battre.
// v64 : la ficelle dorée est passée dans la salle 3 (« La Partition des Étoiles », tests_bonus_combo.js) : le sommet a une porte.
const { chromium } = require('playwright');
const { run } = require('../robot/sommet.js');
(async()=>{
  const b = await chromium.launch(); const p = await b.newPage({viewport:{width:1280,height:800}});
  const errs=[]; p.on('pageerror',e=>errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
  await p.goto(require('url').pathToFileURL(process.env.GAME || require('path').resolve(__dirname, '../../dist/aventure.html')).href); await p.waitForTimeout(600);
  await p.evaluate(()=>{ localStorage.clear(); window.requestAnimationFrame = () => 0; });
  const o = [];
  const ok = (c, msg) => o.push((c ? 'PASS ' : 'FAIL ') + msg);
  o.push(...await p.evaluate(()=>{
    const o=[]; const ok = (c, msg) => o.push((c ? 'PASS ' : 'FAIL ') + msg);
    const ci = CHAPTERS.findIndex(c => c.bonus && c.rooms.some(r => r.name === 'Le Grand Sommet'));
    const ch = CHAPTERS[ci], ri = ch.rooms.findIndex(r => r.name === 'Le Grand Sommet'), R = ch.rooms[ri];
    ok(ci >= 0 && ch.name === 'Les Étoiles' && ri === 1, 'Le Grand Sommet est la 2e salle du bonus Les Étoiles');
    ok(ch.parTime === 90000, 'temps à battre du bonus : 1 min 30 s (3 salles)');
    ok(R.giftAll === true && !R.finale && !R.keySpot && R.door && ri < ch.rooms.length - 1, 'plus la salle finale : une porte au sommet ; tous les pouvoirs donnés à l\'entrée (giftAll)');
    ok(R.lava && R.lava.speed > 1 && R.lava.speed < 1.3, `la lave monte (${R.lava.speed} px/image)`);
    ok((R.checkpoints || []).length <= 2, `${R.checkpoints.length} drapeaux (2 au plus)`);
    ok((R.walls || []).some(w => w.glass) && R.walls.some(w => w.hp && !w.lock) && R.walls.some(w => w.lock), 'une vitre, une porte en bois, une porte au cadenas');
    ok(R.platforms.some(q => q.crumble) && R.platforms.some(q => q.move && q.move.axis === 'x') && R.platforms.some(q => q.move && q.move.axis === 'y'), 'plateformes fragiles, plateforme qui glisse, ascenseur');
    ok(R.platforms.some(q => q.slick), 'des blocs glissants (pas d\'escalade pour contourner)');
    ok((R.flips || []).length === 2, 'une orbe rose et un rideau');
    ok(R.spikes.some(s => s.down), 'un plafond piquant (couloir de dash)');
    ok((R.enemies || []).length + (R.bats || []).length >= 3, 'des ennemis à abattre');
    // la salle se charge
    newRun(ci); fade = 0; fadeDir = 0; pendingAction = null; loadRoom(ci, ri); setState('play'); bannerT = 0; if(cine) finishCine();
    hasDJ = canShoot = hasWall = hasDash = true;   // ce que giftAll donne
    lives = 99; lavaDelay = 1e9;                    // pour les essais : la lave attend
    for(const q of bats) q.alive = false; for(const e of enemies) e.alive = false;
    const run = n => { for(let i = 0; i < n; i++){ step(); if(i % 9 === 0) render(0.5); } };
    run(5);
    ok(room.name === 'Le Grand Sommet' && !key && door, 'la salle se charge, avec sa porte (plus de ficelle)');
    const place = (x, y, face) => { checkpoint = {x, y:y - player.h, g:1}; resetPlayer(); player.onGround = true; player.facing = face; player.invuln = 0; snapCamera(); run(3); };   // caméra recalée : sinon les tirs, hors champ, disparaissent
    const tap = () => { input.shootPressed = true; input.shootHeld = true; step(); input.shootHeld = false; };
    const G = solids.filter(s => s.glass)[0], D = solids.find(s => s.gate && !s.lock), L = solids.find(s => s.lock);
    // ---- la vitre : un tir rebondit, le dash la casse
    place(230, 2440, -1); tap(); run(30);
    ok(!G.gone, 'un tir ne casse pas la vitre');
    place(200, 2440, -1); input.left = true; input.dashPressed = true; step(); run(20); input.left = false; run(10);
    ok(G.gone && player.x < 160 && !player.dead, `le dash casse la vitre et passe (x ${player.x | 0})`);
    // ---- la porte en bois : 2 tirs
    place(120, 2100, 1); tap(); run(40);
    ok(!D.gone && D.hp === 1, 'la porte en bois tient au 1er tir');
    tap(); run(40);
    ok(D.gone, 'elle cède au 2e tir');
    // ---- le cadenas : un tir normal rebondit, le super tir le casse
    place(360, 1700, -1); tap(); run(30);
    ok(!L.gone && L.lock && L.tink >= 1, `un tir normal rebondit sur le cadenas (tink ${L.tink})`);
    place(360, 1700, -1); input.shootPressed = true; input.shootHeld = true; step(); input.shootPressed = false;
    run(CHARGE_FULL + 4); input.shootHeld = false; run(30);
    ok(L.gone, 'le super tir casse le cadenas et la porte');
    // ---- l'orbe rose : on tombe vers le haut, le rideau ramène sur la corniche
    place(200, 1320, 1); input.right = true; let up = false;
    for(let i = 0; i < 240; i++){ step(); if(gdir < 0) up = true; if(up && player.onGround && gdir > 0) break; }
    input.right = false; run(5);
    ok(up, 'l\'orbe rose met XELIAX tête en bas');
    ok(gdir > 0 && player.onGround && player.standingOn === platforms[22], `le rideau le remet à l'endroit, posé sur la corniche (x ${player.x | 0}, y ${player.y | 0})`);
    // ---- pas de mort cachée : le haut de la salle est libre au-dessus du sommet
    ok(R.door.y > 100 && R.platforms[30].y - R.door.y === 40 && R.door.x >= R.platforms[30].x && R.door.x + 26 <= R.platforms[30].x + R.platforms[30].w, 'la porte est posée sur le sommet');
    return o;
  }));
  // ---- le robot monte jusqu'à la ficelle avant la lave (page neuve)
  await p.reload(); await p.waitForTimeout(500);
  await p.evaluate(()=>{ window.requestAnimationFrame = () => 0; });
  const r = await run(p, {});
  ok(r.ok, `le robot atteint la porte du sommet (${(r.frames / 60).toFixed(1)} s)`);
  ok(r.frames / 60 <= 40, `en moins de 40 s (${(r.frames / 60).toFixed(1)} s) : avec ~30 s pour la salle 1 et ~20 s pour la salle 3, le temps à battre de 1 min 30 s reste jouable`);
  ok(r.minMargin >= 60, `la lave ne le rattrape jamais (avance minimale ${r.minMargin} px, au moins 60)`);
  if(!r.ok) r.log.slice(-6).forEach(l => o.push('   ' + l));
  await p.reload(); await p.waitForTimeout(500);
  await p.evaluate(()=>{ window.requestAnimationFrame = () => 0; });
  const slow = await run(p, {lent:8});
  ok(slow.ok, `un joueur plus lent (${(slow.frames / 60).toFixed(1)} s) passe encore devant la lave (avance minimale ${slow.minMargin} px)`);
  o.forEach(l => console.log(l)); errs.forEach(e => console.log('ERROR ' + e));
  const fails = o.filter(l => l.startsWith('FAIL')).length + errs.length;
  console.log(fails ? fails + ' FAIL' : 'ALL PASS');
  await b.close(); process.exit(fails ? 1 : 0);
})();
