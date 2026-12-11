// v0.10.01 : un ressort posé sur une plateforme qui disparaît ou bouge la suit (springRiders / rideSprings, 05_mise_a_jour.js) :
// - plateforme fragile effondrée : le ressort n'est plus dessiné et ne fait plus rebondir ; il revient avec elle ;
// - planche qui tombe : le ressort tombe avec elle ; plateforme mobile : il se déplace avec elle ;
// - ressort sur le sol fixe : inchangé.
// usage : node outils/tests/tests_ressort_fragile.js (après node outils/build.js)
const { chromium } = require('playwright');
(async()=>{
  const b = await chromium.launch(); const p = await b.newPage({viewport:{width:1280, height:720}});
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(require('url').pathToFileURL(process.env.GAME || require('path').resolve(__dirname, '../../dist/aventure.html')).href + '?skipIntro=1');
  await p.waitForTimeout(600);
  const out = await p.evaluate(async () => {
    const o = []; const ok = (c, m) => o.push((c ? 'PASS ' : 'FAIL ') + m);
    const R = {name:'Essai ressort fragile', width:1600, start:{x:30, y:300}, door:{x:1540, y:300},
      platforms:[
        {x:0, y:340, w:1600, h:20, solid:true},
        {x:300, y:220, w:100, crumble:true, back:120},
        {x:600, y:220, w:100, fall:true},
        {x:900, y:220, w:100, move:{axis:'x', min:900, max:1100, speed:1}},
      ],
      springs:[{x:340, y:220}, {x:640, y:220}, {x:940, y:220}, {x:1300, y:340}],
      coins:[]};
    CHAPTERS[2].rooms.push(R);
    const ri = CHAPTERS[2].rooms.length - 1;
    const play = () => { newRun(2); startChapter(2); loadRoom(2, ri); fade = 0; fadeDir = 0; setState('play'); };
    const idle = () => { for(const k of ['left', 'right', 'jumpHeld', 'shootHeld']) input[k] = false; };
    const run = (n, f) => { for(let i = 0; i < n; i++){ if(f) f(i); step(); } };
    // XELIAX lâché juste au-dessus d'un ressort : vitesse la plus forte vers le haut pendant les 6 images suivantes
    const drop = s => { player.x = s.x + s.w / 2 - player.w / 2; player.y = s.y - player.h - 6; player.vx = 0; player.vy = 2; player.onGround = false; player.standingOn = null;
      let up = 0; run(6, () => { up = Math.min(up, player.vy); }); return up; };
    play(); idle(); player.invuln = 999;
    const [, C, F, M] = platforms, [sC, sF, sM, sG] = springs;
    ok(sC.ride === C && sF.ride === F && sM.ride === M, 'chaque ressort est rattaché à sa plateforme');
    ok(sG.ride === platforms[0], 'le ressort du sol est rattaché au sol fixe');
    ok(drop(sC) <= SPRING_V + 1, 'plateforme fragile intacte : le ressort fait rebondir');
    // l'effondrement
    player.x = 30; player.y = 340 - player.h; player.vy = 0; run(30);
    breakPlatform(C); run(1);
    ok(C.gone && springOff(sC), 'plateforme effondrée : le ressort est éteint');
    const v = drop(sC);
    ok(v > -2, `plateforme effondrée : plus de rebond (vitesse ${v.toFixed(1)})`);
    run(60);
    ok(player.y + player.h > 300, 'XELIAX passe à travers et tombe au sol');
    // dessin : compte les ressorts dessinés
    let drawn = [];
    const realStep = step; step = () => {};
    const realSpring = drawSpring; drawSpring = s => { drawn.push(s); realSpring(s); };
    const frame2 = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    camX = 0; camY = 0; await frame2(); drawn = []; await frame2();
    ok(!drawn.some(s => Math.abs(s.x - 340) < 8 && Math.abs(s.base - 220) < 8), 'plateforme effondrée : le ressort n\'est plus dessiné');
    step = realStep;
    // le retour
    player.x = 30; player.y = 340 - player.h; player.vy = 0;
    run(130);
    ok(!C.gone && !springOff(sC), 'la plateforme revient : le ressort aussi');
    run(30);
    step = () => {}; drawn = []; await frame2(); await frame2(); step = realStep;
    ok(drawn.some(s => Math.abs(s.x - 340) < 8 && Math.abs(s.base - 220) < 8), 'le ressort revenu est de nouveau dessiné');
    ok(drop(sC) <= SPRING_V + 1, 'le ressort revenu fait rebondir');
    // planche qui tombe
    player.x = 30; player.y = 340 - player.h; player.vy = 0; run(10);
    F.fT = 1; run(90);
    ok(F.y > 222 && Math.abs(sF.base - F.y) < 0.01 && Math.abs(sF.x - (F.x + 40)) < 0.01, `planche qui tombe : le ressort descend avec elle (planche y ${F.y.toFixed(0)}, ressort ${sF.base.toFixed(0)})`);
    // plateforme mobile
    ok(Math.abs(sM.x - (M.x + 40)) < 0.01 && M.x !== 900, `plateforme mobile : le ressort suit (plateforme x ${M.x.toFixed(0)}, ressort ${sM.x.toFixed(0)})`);
    ok(sG.x === 1300 && sG.base === 340, 'ressort du sol : immobile');
    drawSpring = realSpring;
    CHAPTERS[2].rooms.pop();
    return o;
  });
  out.forEach(l => console.log(l));
  const fails = out.filter(l => l.startsWith('FAIL')).length;
  console.log(errs.length ? 'ERREURS JS : ' + errs.join(' | ') : 'aucune erreur JavaScript');
  console.log(fails || errs.length ? fails + ' échec(s)' : 'TOUT PASSE (' + out.length + ')');
  await b.close(); process.exit(fails || errs.length ? 1 : 0);
})();
