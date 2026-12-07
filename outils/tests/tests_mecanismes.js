// v64 : les mécanismes (05g_mecanismes.js), joués dans le vrai moteur sur une salle d'essai :
// - dalle-bouton → la herse monte ; elle redescend à la fin du minuteur, mais jamais sur XELIAX ;
// - cible → le pont-levis s'abaisse (on peut s'y poser) ; minuté, il ne se relève pas sous XELIAX ;
// - contrepoids : le côté où XELIAX se pose descend, l'autre monte, puis retour à l'équilibre ; tête en bas, l'inverse ;
//   un ennemi posé dessus pèse aussi ; des piques posées dessus suivent ;
// - mâchicoulis : tue pendant la coulée, pas pendant l'alerte ni au repos ;
// - toutes les salles se dessinent sans erreur (avec les mécanismes).
// usage : node outils/tests/tests_mecanismes.js (après node outils/build.js)
const { chromium } = require('playwright');
(async()=>{
  const b = await chromium.launch(); const p = await b.newPage({viewport:{width:1280, height:720}});
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(require('url').pathToFileURL(process.env.GAME || require('path').resolve(__dirname, '../../dist/aventure.html')).href + '?skipIntro=1');
  await p.waitForTimeout(600);
  const out = await p.evaluate(async () => {
    const o = []; const ok = (c, m) => o.push((c ? 'PASS ' : 'FAIL ') + m);
    save.demoSeen = {slime:1, swoop:1, arena:1, ascent:1, gecko:1, yeti:1, magpie:1};
    const R = {name:'Essai mécanismes', width:2000, start:{x:30, y:300}, door:{x:1940, y:300},
      platforms:[
        {x:0, y:340, w:2000, h:20, solid:true},
        {x:200, y:260, w:60, pulley:'p', drop:60},
        {x:320, y:260, w:60, pulley:'p'},
        {x:600, y:300, w:80, bridge:'left', link:'b'},
        {x:1000, y:250, w:60, pulley:'q', drop:50},
        {x:1100, y:250, w:60, pulley:'q'},
      ],
      walls:[{x:900, y:200, w:20, h:140, herse:'a'}],
      plates:[{x:800, y:340, w:40, link:'a', time:120}],
      targets:[{x:1300, y:300, link:'b', time:200}],
      pours:[{x:1500, y:100, h:240, period:180, on:70}],
      spikes:[{x:330, y:260, w:30}],
      enemies:[{on:4, from:0, to:60, speed:0.0001}],
      coins:[]};
    CHAPTERS[2].rooms.push(R);
    const ri = CHAPTERS[2].rooms.length - 1;
    const play = () => { newRun(2); startChapter(2); loadRoom(2, ri); fade = 0; fadeDir = 0; setState('play'); };
    const idle = () => { for(const k of ['left', 'right', 'jumpHeld', 'shootHeld']) input[k] = false; };
    const run = (n, f) => { for(let i = 0; i < n; i++){ if(f) f(i); step(); } };
    const put = (x, y) => { player.x = x; player.y = y - player.h; player.vx = player.vy = 0; run(3); };
    play(); idle(); player.invuln = 0;
    const H = platforms.find(q => q.herse), B = platforms.find(q => q.bridge), A = platforms[1], Bq = platforms[2];
    // 1. dalle → herse
    ok(H && H.y === 200 && solids.includes(H), 'herse fermée au départ (solide)');
    put(810, 340); run(30);
    ok(MECH.plates[0].on && H.y <= 200 - 139, `debout sur la dalle : la herse est montée (y ${H.y.toFixed(0)})`);
    ok(linkOn('a') && MECH.links.a.t >= 119, 'dalle tenue : minuteur plein');
    put(700, 340); run(150);
    ok(H.y === 200, `dalle quittée : la herse s'est refermée après le minuteur (y ${H.y.toFixed(0)})`);
    put(810, 340); run(30); put(902, 340); player.x = 900; run(200);
    ok(H.y < 200 - player.h + 1 && !player.dead, `XELIAX sous la herse : elle ne se referme pas sur lui (y ${H.y.toFixed(0)})`);
    put(960, 340); run(200);
    ok(H.y === 200, 'XELIAX parti : elle se referme');
    // 2. cible → pont-levis
    ok(B.gone, 'pont-levis relevé au départ (on ne peut pas s\'y poser)');
    canShoot = true; player.facing = 1; put(1200, 340); player.y = 300 - player.h + 12 - 12; player.vy = 0;
    // tir à hauteur de la cible : on place XELIAX pour que le tir passe à y 300
    player.y = 300 - 14; player.onGround = false;
    input.shootPressed = true; run(1); input.shootPressed = false; player.y = 300 - 14; run(20, () => { player.y = 300 - 14; player.vy = 0; });
    ok(linkOn('b'), 'un tir sur la cible ouvre son lien');
    run(30);
    ok(!B.gone && B.bk === 1, 'le pont-levis s\'est abaissé');
    put(620, 300); run(260);
    ok(!B.gone && player.standingOn === B, `minuteur fini, XELIAX dessus : le pont reste baissé`);
    put(560, 340); run(60);
    ok(B.gone, 'XELIAX parti : le pont se relève');
    // 3. contrepoids
    put(215, 260); run(80);
    ok(Math.abs(A.y - 320) < 1 && Math.abs(Bq.y - 200) < 1, `XELIAX sur A : A descend de 60, B monte de 60 (A ${A.y.toFixed(0)}, B ${Bq.y.toFixed(0)})`);
    const sp = spikes[0];
    ok(sp.ride === Bq && Math.abs(sp.y - Bq.y) < 0.01, 'les piques posées sur B le suivent');
    put(150, 340); run(120);
    ok(Math.abs(A.y - 260) < 1 && Math.abs(Bq.y - 260) < 1, 'sans poids : retour à l\'équilibre');
    const Q1 = platforms[4], Q2 = platforms[5];
    ok(Q1.y > 250 + 20, `un ennemi posé sur un plateau le fait pencher (y ${Q1.y.toFixed(0)})`);
    // tête en bas : sous A, XELIAX pousse vers le haut
    setGravity(-1); player.x = 215; player.y = A.y + A.h; player.vy = 0; run(80, () => {});
    ok(player.standingOn === A && A.y < 260 - 30, `tête en bas sous A : A monte (y ${A.y.toFixed(0)})`);
    setGravity(1); put(150, 340); run(120);
    // 4. mâchicoulis
    const P = MECH.pours[0];
    const at = c => { while(pourC(P) !== c) run(1, () => { player.x = 1400; player.y = 340 - player.h; }); };
    at(10); player.x = 1500; run(5, () => { player.x = 1500; });
    ok(!player.dead, 'pendant l\'alerte (rougeoiement), le mâchicoulis ne tue pas');
    at(MECH_WARN + 20); player.invuln = 0; player.x = 1500; run(2, () => { player.x = 1500; });
    ok(player.dead, 'pendant la coulée, il tue');
    run(120);
    at(MECH_WARN + 75); player.invuln = 0; player.x = 1500; run(5, () => { player.x = 1500; });
    ok(!player.dead, 'au repos, on passe');
    // 5. dessin de la salle d'essai et de toutes les salles
    const frame2 = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    const realStep = step; step = () => {};
    play(); await frame2();
    camX = 900 - W / 2; await frame2(); camX = 1400 - W / 2; await frame2();
    let n = 0;
    for(let ci = 0; ci < CHAPTERS.length; ci++) for(let r = 0; r < CHAPTERS[ci].rooms.length; r++){ newRun(ci); loadRoom(ci, r); fade = 0; fadeDir = 0; setState('play'); await frame2(); n++; }
    step = realStep;
    CHAPTERS[2].rooms.pop();
    ok(true, n + ' salles dessinées');
    return o;
  });
  out.forEach(l => console.log(l));
  const fails = out.filter(l => l.startsWith('FAIL')).length;
  console.log(errs.length ? 'ERREURS JS : ' + errs.join(' | ') : 'aucune erreur JavaScript');
  console.log(fails || errs.length ? fails + ' échec(s)' : 'TOUT PASSE (' + out.length + ')');
  await b.close(); process.exit(fails || errs.length ? 1 : 0);
})();
