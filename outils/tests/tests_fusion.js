// v64 : blocs soudés et piques sur les plateformes mobiles.
// - des piques posées sur une plateforme mobile (dessus, dessous, face) la suivent ; les autres ne bougent pas ;
// - La Descente (S1 2-3) : le bloc et la plateforme qui entre dedans forment une seule masse (même teinte de part et
//   d'autre du bord du bloc, pas de contour au milieu) ;
// - une plateforme mobile qui passe devant une jointure n'est pas recouverte par le raccord ;
// - aucune erreur JavaScript dans toutes les salles dessinées.
// usage : node outils/tests/tests_fusion.js (après node outils/build.js)
const { chromium } = require('playwright');
(async()=>{
  const b = await chromium.launch(); const p = await b.newPage({viewport:{width:1280, height:720}});
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(require('url').pathToFileURL(process.env.GAME || require('path').resolve(__dirname, '../../dist/aventure.html')).href + '?skipIntro=1');
  await p.waitForTimeout(600);
  const out = await p.evaluate(async () => {
    const o = []; const ok = (c, m) => o.push((c ? 'PASS ' : 'FAIL ') + m);
    const frame2 = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    save.demoSeen = {slime:1, swoop:1, arena:1, ascent:1, gecko:1, yeti:1, magpie:1};
    const play = (ci, ri) => { newRun(ci); loadRoom(ci, ri); fade = 0; fadeDir = 0; setState('play'); };
    const realStep = step;
    // 1. piques sur une plateforme mobile
    play(1, 2);
    platforms.push({x:100, y:300, w:80, h:20, move:{axis:'y', min:250, max:350, speed:2, dir:1}, seed:1, appear:1});
    platforms.push({x:400, y:300, w:80, h:20, move:{axis:'x', min:350, max:450, speed:2, dir:1}, seed:2, appear:1});
    spikes.push({x:110, y:300, w:40}, {x:110, y:320, w:40, down:true}, {x:400, y:300, h:20, side:'left'}, {x:600, y:300, w:40});
    spikeRiders();
    const [a, d, s, f] = spikes.slice(-4);
    ok(a.ride === platforms[platforms.length - 2] && d.ride === a.ride && s.ride === platforms[platforms.length - 1] && !f.ride, 'piques attachées à leur plateforme mobile (dessus, dessous, face), pas les autres');
    for(let i = 0; i < 20; i++) updateDecor();
    const P = a.ride, Q = s.ride;
    ok(a.y === P.y && d.y === P.y + 20 && a.x === 110 && P.y !== 300, `piques du dessus et du dessous suivent la plateforme verticale (plateforme à y ${P.y}, piques à ${a.y} / ${d.y})`);
    ok(s.x === Q.x && Q.x !== 400, `piques de la face suivent la plateforme horizontale (x ${s.x})`);
    ok(f.x === 600 && f.y === 300, 'piques posées ailleurs : immobiles');
    // 2. La Descente : jointure bloc (5) / plateforme (6)
    play(1, 2);
    step = () => {};
    let M = null; const keep = drawPlatSeams; drawPlatSeams = () => { M = ctx.getTransform(); keep(); };
    camX = prevCamX = 400 - W / 2; camY = prevCamY = 800 - H / 2;
    await frame2(); await frame2();
    const W5 = platforms[5], L6 = platforms[6];
    ok(W5._grid && L6._grid && W5._gy === L6._gy, 'bloc et plateforme soudés : même groupe, même dégradé');
    // (v64, salle refaite dans l'éditeur : la plateforme s'arrête au bord du bloc ; avant, elle entrait dedans et était découpée)
    ok((L6._cut && L6._cut.length === 1) || ((L6._jn & 2) && (W5._jn & 1)), 'plateforme et bloc soudés à leur bord (pas de rebord au milieu)');
    const g = canvas.getContext('2d'), px = (wx, wy) => { const d = g.getImageData(Math.round(M.a * wx + M.e), Math.round(M.d * wy + M.f), 1, 1).data; return d[0] + d[1] + d[2]; };
    const left = px(352, 830), right = px(366, 830), edge = px(360, 830);
    ok(Math.abs(left - right) < 16 && Math.abs(edge - right) < 16, `pas de contour ni de marche au bord du bloc (gauche ${left}, bord ${edge}, droite ${right})`);
    // 3. une plateforme fragile devant la jointure reste entière
    const c = platforms.find(q => q.crumble); c.x = c.px = 320; c.y = c.py = 815;
    await frame2(); await frame2();
    const cr = canvas.getContext('2d').getImageData(Math.round(M.a * 375 + M.e), Math.round(M.d * 828 + M.f), 1, 1).data;
    ok(cr[0] > cr[2], `plateforme fragile dessinée devant la jointure (couleur bois ${cr[0]},${cr[1]},${cr[2]})`);
    drawPlatSeams = keep;
    // 4. toutes les salles se dessinent sans erreur
    let n = 0;
    for(let ci = 0; ci < CHAPTERS.length; ci++) for(let ri = 0; ri < CHAPTERS[ci].rooms.length; ri++){ play(ci, ri); await frame2(); n++; }
    step = realStep;
    ok(true, n + ' salles dessinées');
    return o;
  });
  out.forEach(l => console.log(l));
  const fails = out.filter(l => l.startsWith('FAIL')).length;
  console.log(errs.length ? 'ERREURS JS : ' + errs.join(' | ') : 'aucune erreur JavaScript');
  console.log(fails || errs.length ? fails + ' échec(s)' : 'TOUT PASSE (' + out.length + ')');
  await b.close(); process.exit(fails || errs.length ? 1 : 0);
})();
