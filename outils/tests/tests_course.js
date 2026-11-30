// v63 : bonus « Les Étoiles », salle 1 « La Course des Étoiles » : on s'y sert du double saut ET du tir.
//  - fin du couloir au plafond piquant : une porte en bois qu'un tir en courant ouvre ;
//  - au bord du grand écart : une tourelle (2 PV) qu'on abat en tirant ;
//  - la dernière porte a un cadenas : un tir normal rebondit, un super tir (chargé à l'avance) la casse sans s'arrêter ;
//  - la salle est faisable (outils/verif/route_bonus.js, physique exacte), et le double saut y est obligatoire.
const { chromium } = require('playwright');
const { spawnSync } = require('child_process');
const path = require('path');
(async()=>{
  const pre = [];
  const okPre = (c, msg) => pre.push((c ? 'PASS ' : 'FAIL ') + msg);
  // ---- faisabilité : route_bonus.js (copie exacte de la physique ; portes comptées ouvertes)
  const route = f => spawnSync(process.execPath, [path.resolve(__dirname, '../verif/route_bonus.js'), '1', ...f], {encoding:'utf8'});
  const r1 = route(['--nodj']);
  okPre(r1.status === 0, 'salle faisable avec le double saut : ' + (r1.stdout.split('\n')[0] || r1.stderr).trim());
  okPre(/sans double saut : porte INATTEIGNABLE/.test(r1.stdout), 'sans double saut, la porte est inatteignable (la Tour l\'exige)');

  const b = await chromium.launch(); const p = await b.newPage({viewport:{width:1280,height:800}});
  const errs=[]; p.on('pageerror',e=>errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
  await p.goto(require('url').pathToFileURL(process.env.GAME || path.resolve(__dirname, '../../dist/aventure.html')).href); await p.waitForTimeout(600);
  await p.evaluate(()=>{ localStorage.clear(); });
  await p.reload(); await p.waitForTimeout(600);
  await p.evaluate(()=>{ window.requestAnimationFrame = () => 0; }); await p.waitForTimeout(150);
  const out = await p.evaluate(()=>{
    const o=[]; const ok = (c, msg) => o.push((c ? 'PASS ' : 'FAIL ') + msg);
    const run = n => { for(let i = 0; i < n; i++){ step(); if(i % 7 === 0) render(0.5); } };
    const key = (t, k = 'j') => window.dispatchEvent(new KeyboardEvent(t, {key:k}));
    const tap = () => { key('keydown'); step(); key('keyup'); };
    const place = (x, top) => { player.x = x; player.y = top - player.h; player.vx = player.vy = 0; player.onGround = true; player.facing = 1; player.invuln = 999; camX = Math.max(0, x - 200); };
    const ci = CHAPTERS.findIndex(c => c.bonus && c.name === 'Les Étoiles');
    newRun(ci); fade = 0; fadeDir = 0; pendingAction = null; loadRoom(ci, 0); setState('play'); bannerT = 0; toast.t = 0; if(cine) finishCine();
    run(5);
    ok(room.name === 'La Course des Étoiles', 'salle 1 du bonus : ' + room.name);
    ok(canShoot && hasDJ, 'le bonus donne le tir et le double saut');
    ok(checkpoints.length <= 2, `deux drapeaux au plus (${checkpoints.length})`);
    const gates = solids.filter(s => s.gate).sort((a, b) => a.x - b.x);
    const D = gates[0], L = gates[1];
    ok(D && !D.lock && D.x === 1990, 'porte en bois au bout du couloir (x 1990)');
    ok(L && L.lock && L.x === 6330, 'dernière porte au cadenas (x 6330)');

    // ---- 1. la porte en bois : un tir en courant (le gluant du couloir est déjà abattu)
    enemies.forEach(e => e.alive = false);
    place(1800, 340); input.right = true; run(3); tap(); run(25); input.right = false;
    ok(D.gone, 'un tir en courant ouvre la porte du couloir');
    ok(player.x > 1880 && !player.dead, `XELIAX n'a pas eu à s'arrêter (x ${player.x.toFixed(0)})`);
    run(10); place(1960, 340); input.right = true; run(30); input.right = false;
    ok(player.x > 2030, `le couloir est ouvert (x ${player.x.toFixed(0)})`);

    // ---- 2. la tourelle du grand écart : 2 tirs (ou un super tir)
    const T = turrets[0];
    ok(T && T.alive && T.x === 3052 && T.hp === 2, 'une tourelle à 2 PV au bord du grand écart');
    place(2950, 300); run(2); tap(); run(18); tap(); run(25);
    ok(!T.alive, 'deux tirs abattent la tourelle');
    loadRoom(ci, 0); run(3);
    const T2 = turrets[0];
    place(2950, 300); key('keydown'); run(CHARGE_FULL + 4); key('keyup'); run(25);
    ok(!T2.alive, 'un super tir l\'abat d\'un coup');

    // ---- 3. le cadenas : un tir normal rebondit
    loadRoom(ci, 0); run(3);
    const L2 = solids.find(s => s.gate && s.lock);
    place(6230, 340); run(3); tap(); run(30);
    ok(L2 && !L2.gone && L2.lock && L2.tink === 1, `un tir normal rebondit sur le cadenas (tink ${L2 && L2.tink})`);
    for(let i = 0; i < 4; i++){ tap(); run(20); }
    ok(!L2.gone && L2.lock, 'même 5 tirs normaux ne le cassent pas');

    // ---- 4. le super tir chargé à l'avance : on arrive en courant, on lâche, on passe sans s'arrêter
    // charge commencée sur le dernier pilier (x 6038, haut 290), saut, et on lâche en arrivant au sol
    place(6060, 290); key('keydown'); run(CHARGE_FULL + 4); player.vx = 3.6;
    ok(player.charge >= CHARGE_FULL, 'la charge est pleine avant d\'arriver');
    input.right = true; input.jumpHeld = true; input.jumpPressed = true; step(); input.jumpPressed = false; run(14); input.jumpHeld = false;
    let air = 0; while(!player.onGround && air < 90){ step(); air++; }
    ok(player.onGround && player.x > 6200 && player.x < 6304, `atterrit devant la porte au cadenas (x ${player.x.toFixed(0)})`);
    key('keyup'); run(12);
    ok(L2.gone, 'le super tir casse le cadenas et la porte');
    let stopped = 0; for(let i = 0; i < 40; i++){ step(); if(Math.abs(player.vx) < 1) stopped++; }
    input.right = false;
    ok(player.x > 6380 && stopped === 0, `XELIAX passe la porte sans s'arrêter (x ${player.x.toFixed(0)})`);
    return o;
  });
  const all = [...pre, ...out];
  all.forEach(l => console.log(l)); errs.forEach(e => console.log('ERROR ' + e));
  const fails = all.filter(l => l.startsWith('FAIL')).length + errs.length;
  console.log(fails ? fails + ' FAIL' : 'ALL PASS');
  await b.close(); process.exit(fails ? 1 : 0);
})();
