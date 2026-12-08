// v64 : le grand final du Nid de la Pie (saison 2, monde 4 : L'Orage et Le Grand Arbre), joué dans le vrai moteur.
// Un robot appuie sur les touches (input.*, step()), de drapeau en drapeau jusqu'à la porte, avec les mécanismes
// (contrepoids, dalles, herses, cibles, ponts-levis, mâchicoulis) et les planches qui tombent, que route2 ne simule pas.
// Pour chaque salle :
//  1. le parcours entier d'une traite (sans recharger la salle) : aucune mort, porte atteinte ;
//  2. pour chaque tronçon : XELIAX meurt au milieu, réapparaît au drapeau, et le tronçon se rejoue (pas de blocage :
//     herse refermée, pont relevé, planches revenues, dalles fragiles reformées…) ;
//  3. quelques raccourcis interdits sont essayés (ils doivent échouer) ;
//  4. avec CAPTURES=1 : une image de chaque partie de salle dans perso/captures_nid_final/.
// usage : node outils/tests/tests_nid_final.js (après node outils/build.js) ; SALLE=1 ou SALLE=2 pour une seule salle.
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '../..');
const PARCOURS = require('./donnees/nid_final_parcours.js');

// le robot, exécuté dans la page : une liste de commandes, une par une, une image après l'autre
function robot([cmds, maxF]){
  const P = player, cx = () => P.x + P.w / 2;
  const log = []; let pc = 0, t = 0, dir = 0, deaths = 0, hits = 0;
  // hasard rejouable (tourelles) : la même partie à chaque lancement
  let seed = 12345; Math.random = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x80000000);
  input.jumpHeld = false; input.shootHeld = false; input.up = input.down = false;
  for(let f = 0; f < maxF && pc < cmds.length; f++){
    const c = cmds[pc]; let next = false;
    if(c[0] !== 'dash' && pc > 0 && cmds[pc - 1][0] === 'dash' && t === 0) input.up = input.down = false;
    input.jumpPressed = false; input.dashPressed = false; input.shootPressed = false;
    const k = c[0];
    if(k === 'walk'){ const d = c[1] - cx(); if(Math.abs(d) < 3 && P.onGround){ dir = 0; next = true; } else dir = Math.abs(d) < 3 ? 0 : Math.sign(d); }
    else if(k === 'go'){ dir = Math.sign(c[1] - cx()); if(Math.abs(c[1] - cx()) < 4) next = true; }
    else if(k === 'hold'){ dir = c[1]; if(++t >= c[2]) next = true; }
    else if(k === 'wait'){ dir = 0; if(++t >= c[1]) next = true; }
    else if(k === 'jump'){ input.jumpPressed = true; input.jumpHeld = true; next = true; }
    else if(k === 'release'){ input.jumpHeld = false; next = true; }
    else if(k === 'dj'){ input.jumpPressed = true; input.jumpHeld = true; next = true; }
    else if(k === 'dir'){ dir = c[1]; next = true; }
    else if(k === 'dash'){ dir = c[1]; input.up = c[2] < 0; input.down = c[2] > 0; input.dashPressed = true; next = true; }
    else if(k === 'updown'){ input.up = c[1] < 0; input.down = c[1] > 0; next = true; }
    else if(k === 'shoot'){ input.shootPressed = true; next = true; }
    else if(k === 'face'){ P.facing = c[1]; next = true; }
    else if(k === 'charge'){ dir = 0; input.shootHeld = ++t < c[1]; if(t >= c[1] + 1) next = true; }
    else if(k === 'land'){ dir = c[1]; if(P.onGround && t++ > 1) next = true; }
    else if(k === 'apex'){ dir = c[1]; if(P.vy * gdir >= -(c[2] || 0)) next = true; }
    else if(k === 'until'){ dir = c[2] || 0; if(eval(c[1])) next = true; else if(++t > (c[3] || 600)){ log.push('TIMEOUT until ' + c[1]); break; } }
    else if(k === 'kill'){ killPlayer(); next = true; }
    else { log.push('commande inconnue ' + k); break; }
    input.left = dir < 0; input.right = dir > 0;
    if(next){ if(window.ROBOT_DEBUG) log.push(f + ' ' + k + ' @' + (P.x | 0) + ',' + (P.y | 0) + ' sol ' + P.onGround + ' t ' + (MECH.pairs[0] ? MECH.pairs[0].t.toFixed(0) : '') + ' L ' + JSON.stringify(MECH.links) + ' cam ' + (camY | 0) + ' sh ' + shots.length + ' cd ' + player.shotCD + ' br ' + platforms.filter(q => q.bridge).map(q => q.bk.toFixed(2)).join()); pc++; t = 0; if(k !== 'dir' && k !== 'updown' && k !== 'dash') input.up = input.down = false; }
    const lv = lives, was = P.dead; step();
    if(lives < lv && !P.dead) hits++;
    if(P.dead && !was){ deaths++; log.push('MORT image ' + f + ' commande ' + pc + ' (' + JSON.stringify(cmds[Math.min(pc, cmds.length - 1)]) + ') à ' + (P.x | 0) + ',' + (P.y | 0) + ' g' + gdir); break; }
    if(exitT > 0){ log.push('PORTE image ' + f); pc = cmds.length; break; }
  }
  input.left = input.right = input.jumpHeld = input.shootHeld = input.up = input.down = false;
  return {log, pc, n:cmds.length, deaths, hits, x:P.x, y:P.y, g:gdir, ground:P.onGround, door:exitT > 0};
}

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({viewport:{width:1280, height:720}});
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(require('url').pathToFileURL(process.env.GAME || path.join(ROOT, 'dist/aventure.html')).href + '?skipIntro=1');
  await p.waitForTimeout(500);
  await p.evaluate(d => { window.ROBOT_DEBUG = d; window.requestAnimationFrame = () => 0; save.demoSeen = {slime:1, swoop:1, arena:1, ascent:1, gecko:1, yeti:1, magpie:1}; }, !!process.env.ROBOT_DEBUG);
  const out = []; const ok = (c, m) => { out.push((c ? 'PASS ' : 'FAIL ') + m); console.log((c ? 'PASS ' : 'FAIL ') + m); };
  const enter = (ri, cp) => p.evaluate(([ri, cp]) => {
    const ci = CHAPTERS.findIndex(c => c.season === 2 && c.num === 4);
    newRun(ci); startChapter(ci, false); loadRoom(ci, ri); fade = 0; fadeDir = 0; setState('play');
    if(cine && typeof finishCine === 'function') finishCine();
    if(cp) { checkpoint = {x:cp[0], y:cp[1], g:cp[2] || 1}; resetPlayer(); snapCamera(); }
    lives = 99; player.invuln = 0; for(let i = 0; i < 3; i++) step();
    return {x:player.x, y:player.y};
  }, [ri, cp]);
  const run = (cmds, maxF = 4000) => p.evaluate(robot, [cmds, maxF]);
  const only = process.env.SALLE ? +process.env.SALLE : 0;
  for(const salle of PARCOURS){
    if(only && only !== salle.ri + 1) continue;
    // 1. d'une traite
    await enter(salle.ri);
    let all = true;
    for(const [k, seg] of salle.segments.entries()){
      const r = await run(seg.cmds, seg.max || 4000);
      const want = await p.evaluate(e => !!eval(e), seg.expect);
      const good = r.deaths === 0 && r.pc >= r.n && want;
      ok(good, `${salle.nom}, tronçon ${k + 1} « ${seg.nom} » d'une traite` + (good ? '' : ` : ${r.log.join(' | ')} ; fin à ${r.x | 0},${r.y | 0} g${r.g} (${r.pc}/${r.n}) ; attendu ${seg.expect}`));
      if(!good){ all = false; break; }
    }
    ok(all && await p.evaluate(() => exitT > 0), `${salle.nom} : la porte est atteinte sans mourir`);
    // 2. mort au milieu de chaque tronçon, puis reprise au drapeau
    for(const [k, seg] of salle.segments.entries()){
      if(!seg.cp) continue;
      await enter(salle.ri);
      // on rejoue le parcours jusqu'au tronçon k (l'état des mécanismes est celui d'une vraie partie)
      let fine = true;
      for(let j = 0; j < k; j++){ const r = await run(salle.segments[j].cmds, salle.segments[j].max || 4000); if(r.deaths || r.pc < r.n){ fine = false; break; } }
      if(!fine){ ok(false, `${salle.nom}, tronçon ${k + 1} : préparation impossible`); continue; }
      const half = seg.cmds.slice(0, Math.max(1, Math.floor(seg.cmds.length * (seg.killAt || 0.6))));
      await run(half, 1500);
      await run([['kill'], ['wait', 150]]);
      const back = await p.evaluate(() => [checkpoint.x, checkpoint.y, checkpoint.g, player.dead]);
      const r = await run(seg.cmds, seg.max || 4000);
      const want = await p.evaluate(e => !!eval(e), seg.expect);
      const good = r.deaths === 0 && r.pc >= r.n && want;
      ok(good, `${salle.nom}, tronçon ${k + 1} : mort au milieu, reprise au drapeau (${back[0]},${back[1] | 0}, g${back[2]}) puis réussi` + (good ? '' : ` : ${r.log.join(' | ')} ; fin à ${r.x | 0},${r.y | 0} g${r.g}`));
    }
    // 3. raccourcis qui doivent échouer
    for(const tr of salle.triches || []){
      await enter(salle.ri, tr.cp);
      if(tr.setup) await p.evaluate(s => eval(s), tr.setup);
      const r = await run(tr.cmds, tr.max || 2000);
      const reached = await p.evaluate(e => !!eval(e), tr.interdit);
      ok(!reached, `${salle.nom} : raccourci impossible : ${tr.nom}` + (reached ? ` (atteint : ${r.log.join(' | ')} fin ${r.x | 0},${r.y | 0})` : ''));
    }
    // 4. captures
    if(process.env.CAPTURES){
      const dir = path.join(ROOT, 'perso/captures_nid_final');
      require('fs').mkdirSync(dir, {recursive:true});
      for(const [i, c] of (salle.captures || []).entries()){
        await enter(salle.ri, [c[0], c[1], c[2] || 1]);
        if(c[3]) await p.evaluate(s => eval(s), c[3]);
        await p.evaluate(() => { bannerT = 0; toast.t = 0; });
        await p.evaluate(() => { for(let k = 0; k < 30; k++) step(); render(1); });
        await p.locator('#game').screenshot({path:path.join(dir, `salle${salle.ri + 1}_${String(i + 1).padStart(2, '0')}.png`)});
      }
    }
  }
  console.log(errs.length ? 'ERREURS JS : ' + errs.join(' | ') : 'aucune erreur JavaScript');
  const fails = out.filter(l => l.startsWith('FAIL')).length;
  console.log(fails || errs.length ? fails + ' échec(s)' : 'TOUT PASSE (' + out.length + ')');
  await b.close(); process.exit(fails || errs.length ? 1 : 0);
})();
