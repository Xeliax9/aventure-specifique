// v63 : 4-1 Les Portes : on apprend le super tir en deux temps.
//  1. une porte en bois qu'un tir normal ouvre ;
//  2. derrière, une porte au cadenas : un tir normal rebondit (« tink » + bulle), un super tir la casse.
const { chromium } = require('playwright');
(async()=>{
  const b = await chromium.launch(); const p = await b.newPage({viewport:{width:1280,height:800}});
  const errs=[]; p.on('pageerror',e=>errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
  await p.goto(require('url').pathToFileURL(process.env.GAME || require('path').resolve(__dirname, '../../dist/aventure.html')).href); await p.waitForTimeout(600);
  await p.evaluate(()=>{ localStorage.clear(); });
  await p.reload(); await p.waitForTimeout(600);
  await p.evaluate(()=>{ window.requestAnimationFrame = () => 0; }); await p.waitForTimeout(150);
  const out = await p.evaluate(()=>{
    const o=[]; const ok = (c, msg) => o.push((c ? 'PASS ' : 'FAIL ') + msg);
    const run = n => { for(let i = 0; i < n; i++){ step(); if(i % 7 === 0) render(0.5); } };
    const key = (t, k = 'j') => window.dispatchEvent(new KeyboardEvent(t, {key:k}));
    const tap = () => { key('keydown'); step(); key('keyup'); };
    const place = x => { player.x = x; player.y = 340 - player.h; player.vx = player.vy = 0; player.onGround = true; player.facing = 1; player.invuln = 0; };
    newRun(3); fade = 0; fadeDir = 0; pendingAction = null; loadRoom(3, 0); setState('play'); bannerT = 0; toast.t = 0; if(cine) finishCine();
    lives = 5; run(5);
    ok(canShoot, 'chapitre 4 : l\'arme est donnée dès le début (on ne peut pas arriver devant les portes sans elle)');
    const gates = solids.filter(s => s.gate).sort((a, b) => a.x - b.x);
    const A = gates[0], L = gates[1];
    ok(A && !A.lock && A.x === 294, 'première porte en bois, sans cadenas (x 294)');
    ok(L && L.lock && L.x === 494, 'deuxième porte, au cadenas (x 494)');
    // ---- 1. un tir normal ouvre la première porte
    place(200); run(3); tap(); run(30);
    ok(A.gone, 'un seul tir normal ouvre la première porte');
    // ---- 2. un tir normal rebondit sur le cadenas
    place(400); run(3);
    tap(); run(30);
    ok(!L.gone && L.lock && L.tink === 1, `un tir normal rebondit sur le cadenas (tink ${L.tink})`);
    ok(popups.some(q => q.text === 'tink !'), 'le petit « tink ! » s\'affiche');
    for(let i = 0; i < 6; i++){ tap(); run(20); }
    ok(!L.gone && L.lock, `même 7 tirs normaux ne cassent pas le cadenas (tink ${L.tink})`);
    // la bulle « Garde [J] » se dessine sans erreur, au clavier puis à la manette
    let bubbleOk = true;
    try { render(0.5); PAD.on = true; render(0.5); PAD.on = false; render(0.5); } catch(e){ bubbleOk = false; o.push('ERR ' + e.message); }
    ok(bubbleOk && shootCap() === keyName('shoot'), 'la bulle montre la touche de tir choisie (' + shootCap() + ')');
    PAD.on = true; const padCap = shootCap(); PAD.on = false;
    ok(padCap === '@x', 'à la manette, la bulle montre le bouton de tir');
    // ---- 3. un super tir casse le cadenas
    place(400); run(3);
    key('keydown'); run(CHARGE_FULL + 6);
    ok(player.charge >= CHARGE_FULL && chargeK() === 1, `en gardant la touche, la charge se remplit (${player.charge})`);
    render(0.5);   // anneau autour de XELIAX et du cadenas, « Lâche ! »
    key('keyup'); run(30);
    ok(L.gone, 'le super tir casse le cadenas et la porte');
    ok(popups.some(q => q.text === 'Clac !'), '« Clac ! » quand le cadenas saute');
    // ---- le chemin est libre jusqu'au bord de la lave
    place(30); input.right = true; run(140); input.right = false;
    ok(player.x > 470 && !player.dead, `XELIAX passe les deux portes à pied (x ${player.x.toFixed(0)})`);
    // ---- un super tir compte pour 3 sur une porte en bois (la dernière a 4 coups)
    const last = solids.find(s => s.gate && s.x === 1694);
    ok(last && last.hp === 4, 'dernière porte en bois : 4 coups');
    hitGate(last, {x:last.x, y:last.y + 40, w:22, h:12, vx:9, big:true});
    ok(last.hp === 1 && !last.gone, 'un super tir lui en enlève 3');
    return o;
  });
  out.forEach(l => console.log(l)); errs.forEach(e => console.log('ERROR ' + e));
  const fails = out.filter(l => l.startsWith('FAIL')).length + errs.length;
  console.log(fails ? fails + ' FAIL' : 'ALL PASS');
  await b.close(); process.exit(fails ? 1 : 0);
})();
