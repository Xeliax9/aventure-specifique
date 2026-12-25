// Robot de la fuite finale (saison 1, L'Ascension) : il bat le Seigneur Pourpre, laisse la scène se jouer,
// puis grimpe de plateforme en plateforme dans le vrai moteur jusqu'à la ficelle aux olives, la lave aux trousses.
// usage : node outils/robot/fuite.js [vitesse de croisière de la lave (sinon celle du niveau)] [--verbose] [--trace]
// Il affiche : arrivé ou non, temps de montée, marge la plus faible entre ses pieds et la lave.
// Aussi utilisé par outils/tests/tests_fuite.js (fonction playEscape, injectée dans la page).
const path = require('path');

// le robot lui-même (s'exécute DANS la page du jeu)
function playEscape(opt){
  opt = opt || {};
  const log = [], V = !!opt.verbose;
  const clean = () => { fade = 0; fadeDir = 0; pendingAction = null; };
  const skipIntro = () => { finishCine(); if(cine && cine.kind === 'glue') finishCine(); if(cine && cine.kind === 'ready') finishCine(); };
  save.demoSeen = {slime:1, swoop:1, arena:1, ascent:1, gecko:1, yeti:1, magpie:1};
  input.left = input.right = input.jumpHeld = false;
  newRun(3); clean(); loadRoom(3, 3); setState('play'); skipIntro(); if(cine) finishCine();
  if(opt.speed) room.lava.speed = opt.speed;
  lives = 5; hasDJ = true; canShoot = true;
  // on le bat d'un coup (le combat n'est pas ce qu'on teste)
  for(let i = 0; i < 40 && boss.alive && !boss.dying; i++){ boss.inv = 0; bossDamage(); step(); }
  // la scène (gros plan, cri, lave), puis l'envol sur la corniche
  let launched = false;
  for(let i = 0; i < 600 && !(launched && !launch); i++){ step(); if(launch) launched = true; }
  if(!launched) return {ok:false, log:['pas d envol'], frames:0, margin:0, firstSec:0, lives};
  if(opt.wait) for(let i = 0; i < opt.wait; i++) step();   // un joueur qui réagit en retard
  // ---- la montée : liste des plateformes visées (indices de room.platforms)
  // v10 (salle refaite par l'utilisateur, 2300 px) : la lave s'arrête à `min` sous la grande plateforme 9 ; au-dessus, c'est
  // le casse-tête (herse, cible, dalles fragiles) sans lave : le robot s'arrête donc sur la plateforme 9.
  const drop = opt.drop || {10:true}, hop = {};
  const route = opt.route || [2, 3, 4, 5, 10, 6, 7];
  const P = player, cx = () => P.x + P.w / 2, feet = () => P.y + P.h;
  let idx = 0, phase = 'ground', dir = 0, djDone = false, f = 0, margin = 1e9, firstSec = 1e9, hit = false, reached = false, jumpF = 0, airT = 0;
  const L0 = lives, steps = [];
  for(f = 0; f < 3000; f++){
    input.jumpPressed = false; input.shootPressed = false;
    if(finaleT > 0){ log.push('FICELLE @' + f); break; }
    if(idx >= route.length && !opt.toKey){ reached = true; log.push('FIN DE LA LAVE @' + f); break; }
    if(state !== 'play'){ log.push('ÉTAT ' + state + ' @' + f); break; }
    // 8 : le ressort (x 10) la lance bien au-dessus : on vise alors la grande plateforme 9
    if(route[idx] === 6 && P.x < 80 && P.vy < -13){ steps.push(Math.round(lavaY - feet())); if(V) log.push('ressort @' + f + ', lave ' + Math.round(lavaY - feet())); idx++; phase = 'air'; djDone = false; }
    const tgt = idx < route.length ? platforms[route[idx]] : null;
    if(!tgt){
      // sur la dernière plateforme : on court vers la ficelle (et on tire devant, au cas où)
      const kx = key.x + key.w / 2; dir = Math.sign(kx - cx());
      if(f % 12 === 0) input.shootPressed = true;
      // un ennemi devant, tout près : il lui saute dessus, comme un joueur
      if(P.onGround && enemies.some(e => e.alive && Math.abs(e.y + e.h - feet()) < 12 && (e.x - P.x) * dir > 0 && Math.abs(e.x + e.w / 2 - cx()) < 62)){ input.jumpPressed = true; input.jumpHeld = true; }
    } else {
      // la herse de bois (x 151, sur la plateforme 12) : depuis la v0.10.01 les tirs de la fuite partent droit devant.
      // Le robot se pose sur la plateforme 12, se tourne vers elle et tire : 3 tirs
      const gate = solids.find(w => w.gate && !w.gone && w.x === 151);
      if(gate && route[idx] === 6 && P.onGround && P.standingOn === platforms[10]){
        const d = 190 - P.x; input.left = d < -3 || (P.facing > 0 && d <= 3); input.right = d > 3;
        if(P.facing < 0 && f % 6 === 0) input.shootPressed = true;
        if(opt.trace) log.push('herse f' + f + ' x' + Math.round(P.x) + ' pv' + gate.hp);
        step(); { const m = lavaY - feet(); margin = Math.min(margin, m); if(f < 60) firstSec = Math.min(firstSec, m); }
        continue;
      }
      if(drop[route[idx]]){
        // 7 -> 12 : des piques pendent au-dessus du vide ; on marche dans le vide, on tombe dessous et on saute en l'air
        // (fenêtre de ~9 images : le saut part 11 à 19 images après avoir quitté le bord)
        dir = -1;
        if(!P.onGround){ airT++; input.jumpPressed = airT === (opt.dropT || 12); input.jumpHeld = airT >= (opt.dropT || 12) && airT < 55; } else airT = 0;
        if(P.onGround && P.standingOn === tgt){ steps.push(Math.round(lavaY - feet())); if(V) log.push('sur ' + route[idx] + ' (chute) @' + f + ', lave ' + Math.round(lavaY - feet())); idx++; airT = 0; phase = 'ground'; }
        if(opt.trace) log.push('drop f'+f+' x'+Math.round(P.x)+' y'+Math.round(P.y)+' vy'+P.vy.toFixed(1)+' air'+airT);
        input.left = true; input.right = false;
        step(); { const m = lavaY - feet(); margin = Math.min(margin, m); if(f < 60) firstSec = Math.min(firstSec, m); }
        if(lives < L0 && !hit){ hit = true; log.push('TOUCHÉ @' + f + ' (' + Math.round(P.x) + ', ' + Math.round(P.y) + ')'); }
        continue;
      }
      const lo = tgt.x + 12, hi = tgt.x + tgt.w - 12;
      const vx = tgt.dx || 0, lead = vx * 18;   // une plateforme qui bouge : on vise où elle sera
      // v0.10 (maniement) : saut appuyé juste avant le sol = un vrai saut à l'atterrissage, double saut gardé : il est déjà reparti
      if(phase === 'ground' && !P.onGround && P.vy < -6){ phase = 'air'; djDone = false; }
      if(phase === 'ground'){
        // on marche vers la cible sans quitter la plateforme où l'on est
        const on = P.standingOn;
        let want = clamp(cx(), lo + lead, hi + lead); if(on) want = clamp(want, on.x + 8, on.x + on.w - 8);
        const d = want - cx();
        dir = Math.abs(d) > 2 ? Math.sign(d) : 0;
        // on saute quand la cible est assez proche à l'horizontale (on se dirige ensuite en l'air)
        const gap = cx() < lo + lead ? lo + lead - cx() : cx() > hi + lead ? cx() - hi - lead : 0;
        const stuck = on && Math.abs(d) <= 2 && gap > 0;   // au bord de sa plateforme : on ne peut pas s'approcher plus
        const comes = !tgt.move || (tgt.x + tgt.w / 2 - cx()) * (tgt.dx || 0) <= 0;   // une plateforme qui bouge : on saute quand elle vient vers nous
        if(P.onGround && (gap < (opt.reach || 90) || (stuck && gap < (opt.reachEdge || 175)))){ input.jumpPressed = true; input.jumpHeld = true; phase = 'air'; djDone = false; jumpF = f; }
        if(f % 10 === 0) input.shootPressed = true;
      } else {
        const d = (tgt.x + tgt.w / 2 + vx * 6 + (route[idx] === 7 ? (opt.aim9 || 0) : 0)) - cx();
        dir = Math.abs(d) > 3 ? Math.sign(d) : 0;
        // double saut si l'on n'arrive pas assez haut pour passer au-dessus de la cible
        const over = cx() > tgt.x + 3 && cx() < tgt.x + tgt.w - 3;
        // saut bas : sous les piques suspendus, un joueur lâche vite la touche (pas de double saut)
        if(hop[route[idx]]){ djDone = true; input.jumpHeld = (f - jumpF) < (opt.hopT || 5); }
        if(!djDone && P.vy > -1 && feet() > tgt.y - 8 && !(over && feet() <= tgt.y)){ input.jumpPressed = true; input.jumpHeld = true; djDone = true; }
        if(P.onGround){
          if(P.standingOn === tgt){ steps.push(Math.round(lavaY - feet())); if(V) log.push('sur ' + route[idx] + ' @' + f + ', lave ' + Math.round(lavaY - feet()) + ' px sous les pieds'); idx++; }
          phase = 'ground';
        }
      }
    }
    input.left = dir < 0; input.right = dir > 0;
    if(opt.trace && f % 4 === 0) log.push(`W${solids.filter(w=>w.gate).map(w=>w.hp)} sh${shots.length} fc${P.facing} ammo${typeof ammo!=='undefined'?ammo:''} f${f} ${phase} cible ${route[idx]} x${Math.round(P.x)} pieds ${Math.round(feet())} vy ${P.vy.toFixed(1)} sol ${P.onGround ? platforms.indexOf(P.standingOn) : '-'} dir ${dir} lave ${Math.round(lavaY)}`);
    step();
    const m = lavaY - feet();
    margin = Math.min(margin, m); if(f < 60) firstSec = Math.min(firstSec, m);
    if(lives < L0 && !hit){ hit = true; log.push('TOUCHÉ @' + f + ' (' + Math.round(P.x) + ', ' + Math.round(P.y) + ')'); }
  }
  input.left = input.right = input.jumpHeld = false;
  return {ok:finaleT > 0 || reached, frames:f, margin:Math.round(margin), firstSec:Math.round(firstSec), lives, steps, log};
}
module.exports = {playEscape};

if(require.main === module){
  const { chromium } = require('playwright');
  (async () => {
    const a = process.argv.slice(2), speed = a[0] && !a[0].startsWith('--') ? +a[0] : 0;
    const b = await chromium.launch(); const p = await b.newPage({viewport:{width:1280, height:800}});
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(require('url').pathToFileURL(process.env.GAME || path.resolve(__dirname, '../../dist/aventure.html')).href); await p.waitForTimeout(500);
    await p.evaluate(() => { window.requestAnimationFrame = () => 0; localStorage.clear(); });
    const wait = a.includes('--wait') ? +a[a.indexOf('--wait') + 1] : 0;
    const r = await p.evaluate(`(${playEscape.toString()})(${JSON.stringify({speed, wait, verbose:a.includes('--verbose'), trace:a.includes('--trace')})})`);
    console.log((r.ok ? 'ARRIVÉ' : 'ÉCHEC') + ` en ${r.frames} images (${(r.frames / 60).toFixed(1)} s), marge mini ${r.margin} px, 1re seconde ${r.firstSec} px, vies ${r.lives}`);
    console.log('  lave sous les pieds à chaque plateforme : ' + r.steps.join(', '));
    r.log.forEach(l => console.log('  ' + l)); errs.forEach(e => console.log('ERREUR ' + e));
    await b.close();
  })();
}
