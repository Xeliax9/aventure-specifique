// Robot qui monte « Le Grand Sommet » (bonus Les Étoiles, salle 2) dans le vrai moteur, comme un bon joueur :
// il tire sur la tourelle, la porte, la chauve-souris et l'ennemi, casse le cadenas au super tir, grimpe la cheminée,
// dashe au-dessus du trou et dans la vitre, monte en biais, prend l'orbe rose... jusqu'à la porte du sommet
// (v64 : la ficelle dorée est passée dans la salle 3, « La Partition des Étoiles », voir outils/robot/combo.js).
// Il mesure le temps de la salle et l'avance qu'il garde sur la lave (en px et en secondes).
// usage : node outils/robot/sommet.js [--lent N]   (--lent N : attend N images de plus à chaque étape, pour voir
//         si un joueur moins rapide tient encore devant la lave)
// Exporté aussi : run(page, opts) → {ok, frames, minMargin, log}, utilisé par outils/tests/tests_sommet.js.

// les étapes. Coordonnées = bord gauche de XELIAX (player.x) ; la salle fait 640 px de large.
//  walk x        : marcher au sol jusqu'à x
//  hop {...}     : sauter (jump 'full' / 'tap'), double saut à l'image dj, dash à l'image dash (ddir, ddy : -1 = ▲),
//                  se diriger vers la plateforme `to` (ou la position tx) ; `above` : attendre que les pieds passent
//                  au-dessus de cette hauteur avant de se diriger (pour passer par un trou de dalle) ; fin = posé
//  shoot n d     : tirer n fois vers d     charge d : super tir vers d
//  dash d [dy]   : dash au sol vers d (et continuer jusqu'à se poser)
//  chimney y x   : remonter une cheminée par sauts de mur jusqu'à ce que les pieds passent y, puis aller en x
//  waitY / waitX i op v : attendre que la plateforme i (qui bouge) soit à la bonne hauteur / au bon endroit
//  dodge         : sauter les tirs de tourelle jusqu'à ce que la tourelle soit abattue
//  wait n        : attendre n images
const PROGRAM = [
  ['wait', 12],   // XELIAX apparaît en l'air : on attend qu'il soit posé
  // étage 1 : double saut
  ['hop', {dj:16, to:1}],
  ['walk', 424],
  ['waitX', 2, '>=', 235],
  ['hop', {dj:14, to:2}],
  ['waitX', 2, '<=', 200],
  ['walk', 2, {on:2, any:true}],
  ['hop', {dj:-1, to:3}],
  ['hop', {dj:12, tx:40, above:2860, after:120}],
  // étage 2 : ennemi (un tir), cheminée
  ['shoot', 1, 1],
  ['walk', 572],
  ['chimney', 2440, 470],
  // étage 3 : dash au-dessus du trou, dash dans la vitre, montée en biais
  ['walk', 322],
  ['dash', -1],
  ['walk', 200],
  ['dash', -1],
  ['walk', 30],
  ['hop', {dash:6, ddir:-1, ddy:-1, dj:16, tx:10}],
  ['hop', {dj:12, tx:30, above:2100, after:110}],
  // étage 4 : porte en bois (2 tirs), double saut, plateforme fragile, trou de la dalle 4
  ['shoot', 2, 1],
  ['walk', 340],
  ['hop', {dj:14, to:14}],
  ['walk', 432],
  ['hop', {dj:14, to:15}],
  ['hop', {dj:12, tx:580, above:1700, after:510}],
  // étage 5 : chauve-souris, cadenas (super tir), plateformes fragiles, trou de la dalle 5
  ['shoot', 2, -1],
  ['walk', 360],
  ['charge', -1],
  ['walk', 250],
  ['hop', {dj:12, to:18}],
  ['hop', {dj:12, to:19}],
  ['hop', {dj:12, tx:30, above:1320, after:110}],
  // étage 6 : orbe rose (on tombe vers le haut), rideau, corniche, trou de la dalle 6
  ['walk', 520, {any:true}],
  ['walk', 598],
  ['hop', {dj:12, tx:598, above:880, after:520}],
  // étage 7 : ennemi (tir), ascenseur, plateforme fragile, trou de la dalle 7
  ['shoot', 2, -1],
  ['walk', 50],
  ['waitY', 23, '>=', 790],
  ['hop', {dj:14, to:23}],
  ['waitY', 23, '<=', 680],
  ['walk', 46, {on:23}],
  ['hop', {dj:-1, to:24}],
  ['hop', {dj:12, tx:255, above:480, after:322}],
  // étage 8 : plateformes fragiles au-dessus des piques, rocher, sommet
  ['hop', {dj:-1, to:27}],
  ['hop', {dj:-1, to:28}],
  ['hop', {dj:14, to:29}],
  ['hop', {dj:14, tx:400}],
  ['walk', 390],
];

async function run(page, opts = {}){
  return page.evaluate(([PROG, lent, TRACE]) => {
    const ci = CHAPTERS.findIndex(c => c.bonus && c.rooms.some(r => r.name === 'Le Grand Sommet'));
    const ri = CHAPTERS[ci].rooms.findIndex(r => r.name === 'Le Grand Sommet');
    newRun(ci); fade = 0; fadeDir = 0; pendingAction = null;
    loadRoom(ci, ri); setState('play'); bannerT = 0; if(cine) finishCine();
    hasDJ = canShoot = hasWall = hasDash = true;   // giftAll : tous les pouvoirs
    lives = 99;
    if(typeof giftT !== 'undefined') giftT = 0;
    const log = []; const P = player;
    let pc = 0, t = 0, dir = 0, sub = 0, wd = 0, lastJ = -99, f = 0, minMargin = 1e9, minAt = '', deaths = 0, done = false, extra = 0;
    const traj = [];   // [image, hauteur des pieds] : pour chercher la vitesse de lave la plus tendue qui reste juste
    const inp = () => { input.jumpPressed = false; input.dashPressed = false; input.shootPressed = false; input.up = false; input.down = false; };
    const plat = i => platforms[i];
    const steerTo = x => { const d = x - P.x; return Math.abs(d) < 3 ? 0 : Math.sign(d); };
    for(f = 0; f < 6000 && pc < PROG.length && !done; f++){
      const c = PROG[pc]; let next = false;
      inp();
      if(extra > 0){ extra--; dir = 0; }
      else if(c[0] === 'walk'){
        const d = (c[2] && c[2].on !== undefined ? plat(c[2].on).x : 0) + c[1] - P.x;   // on : x compté depuis le bord de la plateforme (qui bouge)
        if(c[2] && c[2].any){ dir = Math.sign(d); if(P.onGround && Math.abs(d) < 4) next = true; if(t++ > 400) next = true; }   // any : sans s'arrêter
        else if(Math.abs(d) < 2.5 && P.onGround && Math.abs(P.vx) < 1.2){ dir = 0; next = true; }
        else dir = Math.abs(d) < 2.5 ? 0 : Math.sign(d);
      }
      else if(c[0] === 'hop'){
        const o = c[1];
        if(t === 0){ input.jumpPressed = true; }
        input.jumpHeld = (o.jump === 'tap') ? t < 2 : t < 45;
        if(o.dj >= 0 && t === o.dj){ input.jumpPressed = true; }
        if(o.dj >= 0 && t >= o.dj && t < o.dj + 45) input.jumpHeld = true;
        if(o.dash >= 0 && t >= o.dash - 1 && t <= o.dash + 1){ input.up = o.ddy < 0; input.down = o.ddy > 0; }
        if(o.dash >= 0 && t === o.dash){ input.dashPressed = true; }
        // cible : le milieu de la plateforme `to` (elle peut bouger), ou tx ; une fois les pieds au-dessus de `above`, after
        let tx = o.to !== undefined ? plat(o.to).x + plat(o.to).w / 2 - P.w / 2 : o.tx;
        if(o.above !== undefined && P.y + P.h <= o.above - 2) tx = o.after;
        dir = steerTo(tx);
        if(o.dash >= 0 && t === o.dash) dir = o.ddir;
        if(t > 2 && P.onGround){ next = true; }
        t++;
        if(t > 300){ log.push('hop trop long'); next = true; }
      }
      else if(c[0] === 'shoot'){
        dir = 0;
        if(t === 0 && P.facing !== c[2]) dir = c[2];
        if(t % 17 === 1){ input.shootPressed = true; input.shootHeld = true; } else input.shootHeld = false;
        t++;
        if(t >= c[1] * 17 + 8){ input.shootHeld = false; next = true; }
      }
      else if(c[0] === 'charge'){
        dir = t === 0 && P.facing !== c[1] ? c[1] : 0;
        if(t === 1) input.shootPressed = true;
        input.shootHeld = t >= 1 && t < 1 + 44;
        t++;
        if(t > 70) next = true;
      }
      else if(c[0] === 'dash'){
        dir = c[1];
        if(t === 0){ input.dashPressed = true; input.up = c[2] < 0; input.down = c[2] > 0; }
        t++;
        if(t > 14 && P.onGround){ dir = 0; next = true; }
        if(t > 120) next = true;
      }
      else if(c[0] === 'chimney'){
        // on tient vers le mur visé ; dès qu'on le touche en l'air : saut de mur, et on vise l'autre
        if(t === 0){ input.jumpPressed = true; input.jumpHeld = true; wd = 1; }
        else if(P.y + P.h < c[1] - 4 || P.onGround){ wd = steerTo(c[2]); if(P.onGround && t > 20 && Math.abs(P.vx) < 1.5) next = true; }
        else if(!P.onGround && P.wallT > 0 && P.wallSide === wd && t - lastJ > 4){ input.jumpPressed = true; input.jumpHeld = true; lastJ = t; wd = -wd; }
        dir = wd; t++;
        if(t > 600){ log.push('cheminée trop longue'); next = true; }
      }
      else if(c[0] === 'waitY' || c[0] === 'waitX'){
        const p = plat(c[1]), v = c[0] === 'waitY' ? p.y : p.x; dir = 0;
        if(c[2] === '>=' ? v >= c[3] : v <= c[3]) next = true;
        if(t++ > 400){ log.push('ascenseur ?'); next = true; }
      }
      else if(c[0] === 'dodge'){
        // rester sur place, sauter par-dessus les tirs de tourelle qui arrivent ; fini quand la tourelle est morte et l'air libre
        dir = 0;
        const near = bullets.some(b => !b.dead && Math.abs(b.x + b.w / 2 - (P.x + P.w / 2)) < 34 + Math.abs(b.vx) * 2 && b.y + b.h > P.y && b.y < P.y + P.h);
        if(near && P.onGround){ input.jumpPressed = true; input.jumpHeld = true; } else input.jumpHeld = !P.onGround;
        if(P.onGround && !bullets.some(b => !b.dead) && turrets.every(q => !q.alive)) next = true;
        if(t++ > 400){ log.push('esquive trop longue'); next = true; }
      }
      else if(c[0] === 'wait'){ dir = 0; if(++t >= c[1]) next = true; }
      input.left = dir < 0; input.right = dir > 0;
      if(next){ log.push(`${pc}:${c[0]}>${P.x | 0},${P.y | 0}@${f}`); pc++; t = 0; sub = 0; extra = P.standingOn && P.standingOn.move ? 0 : lent; }   // sur un ascenseur, pas de temps perdu (il partirait)
      const was = P.dead;
      if(TRACE === pc) log.push(`  t${t} x${P.x.toFixed(0)} y${P.y.toFixed(0)} vy${P.vy.toFixed(1)} sol${P.onGround ? 1 : 0} dir${dir}`);
      step();
      if(f % 5 === 0) traj.push([f, Math.round(P.y + P.h)]);
      if(room.lava){ const m = lavaY - (P.y + P.h); if(m < minMargin){ minMargin = m; minAt = `étape ${pc} (${c[0]}) image ${f}`; } }
      if(P.dead && !was){ deaths++; log.push(`MORT image ${f} étape ${pc} (${c[0]}) à ${P.x | 0},${P.y | 0} ; tourelles ${turrets.map(q => q.alive ? q.hp : 0)} ; portes ${solids.filter(s => s.gate).map(s => s.hp)} ; ennemis ${enemies.filter(e => e.alive).length} ; chauves-souris ${bats.filter(b => b.alive).length} ; tirs ennemis ${bullets.length}`); break; }
      if(exitT > 0 || finaleT > 0 || (key && key.got)){ done = true; log.push('PORTE image ' + f); }
    }
    input.left = input.right = false; input.jumpHeld = false; input.shootHeld = false;
    return {ok:done && !deaths, frames:f, minMargin:Math.round(minMargin), minAt, log, pc, at:[P.x | 0, P.y | 0], lava:Math.round(lavaY),
      traj, gates:solids.filter(s => s.gate).length, glass:solids.filter(s => s.glass).length, speed:room.lava.speed};
  }, [PROGRAM, opts.lent || 0, opts.trace === undefined ? -1 : opts.trace]);
}
module.exports = {run, PROGRAM};

if(require.main === module){
  const { chromium } = require('playwright');
  (async () => {
    const b = await chromium.launch();
    const p = await b.newPage({viewport:{width:1280, height:800}});
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(require('url').pathToFileURL(process.env.GAME || require('path').resolve(__dirname, '../../dist/aventure.html')).href);
    await p.waitForTimeout(500);
    await p.evaluate(() => { localStorage.clear(); window.requestAnimationFrame = () => 0; });
    const i = process.argv.indexOf('--lent');
    const j = process.argv.indexOf('--trace');   // --trace N : position image par image pendant l'étape N
    const r = await run(p, {lent:i > 0 ? +process.argv[i + 1] : 0, trace:j > 0 ? +process.argv[j + 1] : undefined});
    r.log.forEach(l => console.log('  ' + l));
    console.log(`${r.ok ? 'PORTE ATTEINTE' : 'ÉCHEC'} en ${r.frames} images (${(r.frames / 60).toFixed(1)} s) ; avance minimale sur la lave : ${r.minMargin} px (${(r.minMargin / 60 / r.speed).toFixed(1)} s à ${r.speed} px/image), ${r.minAt}`);
    if(!r.ok) console.log('arrêt à l\'étape', r.pc, 'position', r.at, 'lave', r.lava);
    // avec la même montée, l'avance minimale qu'aurait le robot pour d'autres vitesses de lave
    const L = await p.evaluate(() => CHAPTERS.flatMap(c => c.rooms).find(q => q.name === 'Le Grand Sommet').lava);
    for(const v of [1.0, 1.1, 1.15, 1.2, 1.3, 1.4]){
      let m = 1e9, at = 0;
      for(const [fr, feet] of r.traj){ const ly = Math.max(L.min, L.start - v * Math.max(0, fr - L.delay)); if(ly - feet < m){ m = ly - feet; at = fr; } }
      console.log(`  lave à ${v} px/image : avance minimale ${Math.round(m)} px (${(m / 60 / v).toFixed(1)} s) vers l'image ${at}`);
    }
    errs.forEach(e => console.log('ERREUR ' + e));
    await b.close();
    process.exit(r.ok ? 0 : 1);
  })();
}
