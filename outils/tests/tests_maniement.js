// Maniement (v0.10) : chaque tolérance, jouée dans le vrai moteur (src/js/05h_maniement.js, 05_mise_a_jour.js, 13e_manette.js).
// - rien n'a changé dans les grandeurs de base (saut, double saut, course, dash) ;
// - bord, saut retenu, double saut pas gâché près du sol, mur retenu, angles, dash corrigé, tir retenu, planche qui monte ;
// - manette : direction poussée pendant un menu, stick juste à la limite ; saut pendant que la salle s'éclaire ;
// - caméra : retour au drapeau, longue chute ; choc tête en bas ;
// - latence : images entre la touche (vrai événement clavier) et le mouvement affiché.
// usage : node outils/tests/tests_maniement.js   (GAME=chemin du .html pour tester un autre fichier)
const { chromium } = require('playwright');
(async()=>{
  const b = await chromium.launch(); const p = await b.newPage({viewport:{width:1280,height:800}});
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(require('url').pathToFileURL(process.env.GAME || require('path').resolve(__dirname, '../../dist/aventure.html')).href); await p.waitForTimeout(500);
  await p.evaluate(() => { window.__raf = window.requestAnimationFrame; window.requestAnimationFrame = () => 0; localStorage.clear(); save.demoSeen = {slime:1, swoop:1, arena:1, ascent:1, gecko:1, yeti:1, magpie:1}; });
  const out = await p.evaluate(() => {
    const o = []; const ok = (c, m) => o.push((c ? 'PASS ' : 'FAIL ') + m);
    const clean = () => { fade = 0; fadeDir = 0; pendingAction = null; };
    let ri = -1;
    // une salle d'essai ; le héros est posé à (x, y), sans pouvoirs sauf ceux demandés
    const room1 = (extra = {}) => Object.assign({name:'Essai', width:1600, height:900, start:{x:100, y:812},
      platforms:[{x:0, y:840, w:1600, h:60}], door:{x:1560, y:800}}, extra);
    const go = (r, x, y, pw = {}) => {
      if(ri < 0){ CHAPTERS[7].rooms.push(r); ri = CHAPTERS[7].rooms.length - 1; } else CHAPTERS[7].rooms[ri] = r;
      newRun(7); clean(); loadRoom(7, ri); setState('play'); cine = null; lives = 99;
      hasDJ = !!pw.dj; hasWall = !!pw.wall; hasDash = !!pw.dash; canShoot = !!pw.shoot;
      Object.assign(input, {left:false, right:false, up:false, down:false, jumpHeld:false, jumpPressed:false, dashPressed:false, shootPressed:false, shootHeld:false});
      if(pw.g === -1) setGravity(-1);
      Object.assign(player, {x, y, vx:0, vy:0, onGround:false, standingOn:null, coyote:0, dashT:0, dashCD:0, dashBuf:0, dashReady:true, facing:1, invuln:0, usedDJ:false, noCut:false, wallT:0}, pw.set || {});
      snapCamera();
    };
    const n = k => { for(let i = 0; i < k; i++) step(); };
    const jump = (hold = true) => { input.jumpPressed = true; input.jumpHeld = hold; };
    const SOL = 840 - 28;
    try{
      // ---- grandeurs de base : elles ne doivent jamais bouger (tous les niveaux en dépendent)
      go(room1(), 300, SOL); n(5); let y0 = player.y, top = y0; jump(); for(let i = 0; i < 60; i++){ step(); top = Math.min(top, player.y); }
      ok(Math.abs(y0 - top - 97.7) < 0.5, `saut long : ${(y0 - top).toFixed(1)} px`);
      go(room1(), 300, SOL); n(5); y0 = top = player.y; jump(false); for(let i = 0; i < 60; i++){ step(); top = Math.min(top, player.y); }
      ok(y0 - top > 30 && y0 - top < 60, `saut court (touche à peine appuyée) : ${(y0 - top).toFixed(1)} px`);
      go(room1(), 300, SOL, {dj:true}); n(5); y0 = top = player.y; jump(); n(19); jump(); for(let i = 0; i < 70; i++){ step(); top = Math.min(top, player.y); }
      ok(y0 - top > 172 && y0 - top < 174, `double saut : ${(y0 - top).toFixed(1)} px`);
      go(room1(), 300, SOL); n(5); input.right = true; n(40); ok(Math.abs(player.vx - 3.6) < 0.01, `course : ${player.vx.toFixed(2)} px/image`);
      go(room1(), 300, 500, {dash:true}); input.right = true; input.dashPressed = true; step(); let x0 = player.x; while(player.dashT > 0) step();
      ok(Math.abs(player.x - x0 - 90) < 0.5, `dash : ${(player.x - x0).toFixed(1)} px`);

      // ---- bord (coyote) : saut encore possible 5 images après avoir quitté le sol, pas 6
      const bord = room1({platforms:[{x:0, y:840, w:1600, h:60}, {x:200, y:600, w:200, h:20}]});
      const coy = k => { go(bord, 370, 572); n(3); input.right = true; let g = 0; while(player.onGround && g++ < 60) step(); n(k - 1); jump(); step(); return player.vy < -8; };
      ok(coy(1) && coy(5), 'bord : saut accepté jusqu\'à 5 images après le vide'); ok(!coy(6), 'bord : plus à la 6e (les distances de saut ne changent pas)');

      // ---- saut retenu : appuyé 5 images avant le sol
      const avant = (k, pw, hold = true) => {   // tombe, appuie k images avant l'image où il se pose
        go(room1(), 300, 700, pw); let t = 0; while(!player.onGround && t < 200){ step(); t++; }
        go(room1(), 300, 700, pw); n(t - k); jump(hold); step(); input.jumpPressed = false;
        let r = {djNow:player.usedDJ, top:1e9, landed:false};
        for(let i = 0; i < 45; i++){ step(); if(player.onGround) r.landed = true; if(r.landed) r.top = Math.min(r.top, player.y); }
        return r;
      };
      let r = avant(5, {});
      ok(r.landed && SOL - r.top > 95, `saut appuyé 5 images avant le sol : il part à l'atterrissage (${(SOL - r.top).toFixed(0)} px)`);
      // ---- double saut pas gâché quand le sol est tout près
      r = avant(3, {dj:true});
      ok(!r.djNow && r.landed && SOL - r.top > 95 && !player.usedDJ, `double saut disponible, appui 3 images avant le sol : vrai saut (${(SOL - r.top).toFixed(0)} px), double saut gardé`);
      r = avant(3, {dj:true}, false);
      ok(SOL - r.top > 95, `... et sans garder la touche : hauteur entière aussi (${(SOL - r.top).toFixed(0)} px)`);
      r = avant(8, {dj:true}); ok(r.djNow, 'appui 8 images avant le sol : double saut tout de suite');
      // au-dessus d'un pique : pas d'attente, le double saut sauve
      go(room1({spikes:[{x:280, y:840, w:80}]}), 300, 700, {dj:true}); let g = 0; while(player.y < SOL - 40 && g++ < 200) step(); jump(); step();
      ok(player.usedDJ && player.vy < 0 && !player.dead, 'piques juste dessous : le double saut part aussitôt');
      // la planche disparaît pendant l'attente : le double saut demandé part quand même
      go(bord, 300, 520, {dj:true}); g = 0; while(player.y < 572 - 20 && g++ < 200) step(); jump(); step();
      const att = player.djWait > 0; platforms[1].gone = true; for(let i = 0; i < 6; i++) step();
      ok(att && player.usedDJ && player.vy < 0, 'le sol disparaît pendant l\'attente : le double saut part quand même');

      // ---- gauche et droite ensemble : la dernière gagne
      go(room1(), 600, SOL); n(3); input.right = true; n(15); input.left = true; n(8);
      ok(player.vx < -2, `droite gardée puis gauche : il part à gauche (${player.vx.toFixed(1)})`);
      input.left = false; n(8); ok(player.vx > 2, `gauche relâchée : il repart à droite (${player.vx.toFixed(1)})`);

      // ---- mur : saut appuyé 3 images AVANT de toucher le mur, en montant
      const mur = room1({walls:[{x:700, y:300, w:40, h:400}]});
      go(mur, 700 - 22 - 12, 560, {wall:true, set:{vx:3.6, vy:-7, usedDJ:true}}); input.right = true; input.jumpHeld = true; input.jumpPressed = true; step();
      let wj = false; for(let i = 0; i < 6; i++){ step(); if(player.vx < -3) wj = true; }
      ok(wj, 'saut appuyé juste avant le mur (en montant) : saut de mur dès le contact');
      // ---- dash collé au mur : il part de l'autre côté
      go(mur, 700 - 22, 450, {wall:true, dash:true}); input.right = true; n(6); const sl = player.sliding; input.dashPressed = true; step(); x0 = player.x; n(8);
      ok(sl && player.x < x0 - 50, `dash en poussant contre un mur : il part du mur (${(player.x - x0).toFixed(0)} px)`);

      // ---- angles : pieds 4 px trop bas contre un bloc plein (des deux côtés, et tête en bas)
      const bloc = room1({platforms:[{x:0, y:840, w:1600, h:60}, {x:700, y:600, w:200, h:60, solid:true}]});
      const pieds = (dy) => { go(bloc, 700 - 22 - 11, 600 - 28 - (dy < 5 ? 2 : -dy), {set:{vx:3.6, vy:0}}); input.right = true; n(8); return player.onGround && player.y === 572; };
      ok(pieds(3), 'pieds 3 à 4 px sous le bord d\'un bloc : il monte dessus'); ok(!pieds(9), 'pieds 9 px trop bas : il tombe, comme avant');
      go(bloc, 700 - 22 - 11, 574, {set:{vx:3.6, vy:-0.4}}); input.right = true; n(10);
      ok(!player.onGround && player.y > 572, 'saut trop bas de 2 px (pieds jamais passés au-dessus du bord) : refusé, aucune marche trop haute ne s'ouvre');
      go(bloc, 900 + 11, 660 + 2, {g:-1, set:{vx:-3.6, vy:0}}); input.left = true; n(8);
      ok(gdir < 0 && player.onGround && player.y === 660, 'tête en bas : même chose sous un bloc'); setGravity(1);
      const blocP = room1({platforms:[{x:0, y:840, w:1600, h:60}, {x:700, y:600, w:200, h:60, solid:true}], spikes:[{x:700, y:600, w:200}]});
      go(blocP, 700 - 22 - 5, 575, {set:{vx:3.6, vy:0}}); input.right = true; n(4); ok(!player.dead, 'piques sur le bloc : l\'angle ne le pousse pas dedans');
      // dash : les pieds ou la tête accrochent de 4 px
      go(bloc, 640, 576, {dash:true, set:{feetTop:590}}); input.right = true; input.dashPressed = true; n(9); ok(player.x > 700 && player.dashT > 0, 'dash, pieds 4 px trop bas : il passe par-dessus l\'angle');
      go(bloc, 640, 656, {dash:true}); input.right = true; input.dashPressed = true; n(9); ok(player.x > 700 && player.dashT > 0, 'dash, tête 4 px trop haute : il passe dessous');
      // tête : saut droit sous le coin d'un bloc
      const tete = over => { go(bloc, 700 - 22 + over, 700); player.vy = -10; input.jumpHeld = true; n(8); return player.y < 640 && player.vy < 0; };
      ok(tete(4), 'la tête accroche un angle de 4 px : il glisse à côté et continue de monter'); ok(!tete(9), 'angle de 9 px : il se cogne, comme avant');

      // ---- dash : direction donnée juste après la touche
      go(room1(), 600, 500, {dash:true}); input.dashPressed = true; step(); step(); input.left = true; x0 = player.x; n(12);
      ok(player.x < x0 - 70, `dash puis ◀ une image après : il part à gauche (${(player.x - x0).toFixed(0)} px)`);
      go(room1(), 600, 500, {dash:true}); input.right = true; input.dashPressed = true; step(); step(); input.up = true; y0 = player.y; n(10);
      ok(player.dashDY === -1 && player.y < y0 - 45, `dash puis ▲ (manette) une image après : diagonale (${(player.y - y0).toFixed(0)} px)`);
      go(room1(), 600, 500, {dash:true}); input.right = true; input.dashPressed = true; n(6); input.left = true; n(4);
      ok(player.dashDir === 1, '◀ au milieu du dash : il ne se retourne pas');
      // ---- dash retenu pendant la recharge, avec sa direction
      go(room1(), 600, 300, {dash:true, set:{dashCD:5}}); input.right = input.up = true; input.dashPressed = true; step(); input.right = input.up = false; n(5);
      ok(player.dashT > 0 && player.dashDY === -1 && player.dashDir === 1, 'dash appuyé 4 images trop tôt : il part, dans la direction demandée');

      // ---- tir retenu pendant la recharge, jamais plus vite que la cadence
      go(room1(), 300, SOL, {shoot:true}); n(3); const tir = () => { input.shootPressed = true; step(); };
      tir(); const s1 = shots.length; n(8); tir(); n(5); const s2 = shots.length; n(4); const s3 = shots.length;
      ok(s1 === 1 && s2 === 1 && s3 === 2, `tir appuyé 8 images trop tôt : il part dès la fin de la recharge (${s1}, ${s2}, ${s3})`);
      n(20); ok(shots.length === 2, 'un seul tir par appui');

      // ---- planche qui monte vite : on ne passe plus à travers
      let tomb = 0;
      for(let k = 0; k < 40; k++){
        go(room1({platforms:[{x:0, y:840, w:1600, h:60}, {x:250, y:640, w:140, h:14, move:{axis:'y', min:300, max:640, speed:2.2}}]}), 300, 420 + k * 0.7);
        platforms[1].move.dir = -1; let pose = false; for(let i = 0; i < 70 && !pose; i++){ step(); pose = player.standingOn === platforms[1]; if(player.y > platforms[1].y + 20) break; }
        if(!pose) tomb++;
      }
      ok(tomb === 0, `planche qui monte (2,2 px/image) : ${tomb} chute(s) à travers sur 40`);
      // ---- ressort : un saut appuyé juste avant ne le gâche pas
      go(room1({springs:[{x:300, y:840}]}), 299, 760, {dj:true}); g = 0; while(player.vy >= 0 && player.y < 840 - 28 - 10 - 24 && g++ < 99) step(); jump(); top = 1e9; for(let i = 0; i < 70; i++){ step(); top = Math.min(top, player.y); }
      ok(SOL - top > 190, `saut appuyé juste avant un ressort : rebond entier (${(SOL - top).toFixed(0)} px)`);

      // ---- choc tête en bas : il décolle de son appui
      go(room1({platforms:[{x:0, y:840, w:1600, h:60}, {x:0, y:400, w:1600, h:40, solid:true}]}), 600, 440, {g:-1}); n(8); hurt(700);
      ok(player.vy > 0 && player.vx < 0, 'tête en bas, touché : repoussé loin du plafond'); setGravity(1);
      ok(player.invuln === 90, 'touché : 1,5 s d\'invulnérabilité');

      // ---- mort : retour en 45 images, déjà dans la vue
      go(room1({width:4000, platforms:[{x:0, y:840, w:4000, h:60}]}), 2600, SOL); n(5); lives = 5; player.invuln = 0; killPlayer(); let im = 0; while(player.dead && im < 99){ step(); im++; }
      const sx = player.x - camX, sy = player.y - camY;
      ok(im === 45 && player.invuln >= 89, `réapparition en ${im} images, invulnérable 1,5 s`);
      ok(sx > 0 && sx < W - 22 && sy > 0 && sy < H, `à la réapparition, XELIAX est dans la vue (x ${sx.toFixed(0)}, y ${sy.toFixed(0)})`);
      input.right = true; step(); step(); ok(player.vx > 0.5, 'il obéit dès la première image');

      // ---- caméra : longue chute, et saut sur place
      const haut = room1({height:2600, platforms:[{x:0, y:2540, w:1600, h:60}, {x:200, y:300, w:200, h:20}]});
      go(haut, 300, 272); n(40); const c0 = camY; let bob = 0; jump(); for(let i = 0; i < 60; i++){ step(); bob = Math.max(bob, Math.abs(camY - c0)); }
      ok(bob < 1, `saut sur place : la vue ne bouge pas (${bob.toFixed(1)} px)`);
      player.x = 600; let bas = 0; for(let i = 0; i < 120; i++){ step(); bas = Math.max(bas, player.y - camY); }
      ok(bas < 250, `longue chute : XELIAX reste au plus à ${bas.toFixed(0)} px du haut de la vue (360)`);

      // ---- saut pendant que la salle s'éclaire (fondu d'entrée)
      go(room1(), 300, SOL); n(5); fade = 0.8; fadeDir = -1; window.dispatchEvent(new KeyboardEvent('keydown', {key:' '})); step();
      ok(player.vy < -8, 'saut accepté pendant que la salle s\'éclaire'); window.dispatchEvent(new KeyboardEvent('keyup', {key:' '})); clean();

      // ---- manette
      const pad = {id:'Xbox', index:0, mapping:'standard', connected:true, axes:[0, 0, 0, 0], buttons:Array.from({length:17}, () => ({pressed:false, value:0}))};
      navigator.getGamepads = () => [pad];
      go(room1(), 300, SOL); n(3); setState('pause'); n(3); pad.axes[0] = 1; n(30); setState('play'); n(10);
      ok(input.right && player.vx > 2, 'stick poussé pendant la pause : XELIAX court dès la reprise');
      pad.axes[0] = 0; n(2); ok(!input.right, 'stick relâché : il s\'arrête');
      let ch = 0, was = null; for(let i = 0; i < 30; i++){ pad.axes[0] = i === 0 ? 0.6 : 0.4 + (i % 2 ? 0.02 : -0.02); step(); if(was !== null && was !== input.right) ch++; was = input.right; }
      ok(ch === 0 && input.right, `stick juste à la limite (0,38 / 0,42) : ${ch} coupure(s)`);
      pad.axes[0] = 0.2; n(2); ok(!input.right, 'stick presque au repos (0,2) : rien'); pad.axes[0] = 0.35; n(2); ok(!input.right, 'sous 0,4 : il ne part pas tout seul');
      pad.axes[0] = 0; n(2); navigator.getGamepads = () => []; n(2); clean();
      CHAPTERS[7].rooms.pop();
    }catch(e){ o.push('ERROR ' + e.message + ' ' + e.stack.split('\n').slice(0, 3).join(' | ')); }
    return o;
  });
  // ---- latence dans la vraie boucle du jeu : touche du clavier -> première image où il a bougé à l'écran
  const lat = await p.evaluate(async () => {
    localStorage.clear(); newRun(0); fade = 0; fadeDir = 0; setState('play'); cine = null; state = 'play';
    for(let i = 0; i < 60; i++) step();
    window.requestAnimationFrame = window.__raf; last = null; rafLoop();
    const img = () => new Promise(r => requestAnimationFrame(r));
    const key = (t, k) => window.dispatchEvent(new KeyboardEvent(t, {key:k}));
    const res = {jump:[], run:[]};
    for(let e = 0; e < 12; e++) for(const [nom, k] of [['jump', ' '], ['run', 'ArrowRight']]){
      for(let i = 0; i < 70; i++) await img();
      if(state !== 'play') setState('play');
      player.x = 120; player.vx = 0; player.px = 120;
      await img(); const f0 = frame, v = nom === 'jump' ? player.y : player.x; key('keydown', k);
      let n = 0; for(; n < 20; n++){ await img(); if(Math.abs((nom === 'jump' ? iy(player) : ix(player)) - v) > 0.3) break; }
      res[nom].push([n + 1, frame - f0]); key('keyup', k);
    }
    return res;
  });
  for(const k of ['jump', 'run']){
    const im = lat[k].map(a => a[0]), st = lat[k].map(a => a[1]), moy = im.reduce((a, c) => a + c, 0) / im.length;
    out.push((moy <= 2.6 && Math.max(...im) < 20 ? 'PASS ' : 'FAIL ') + `latence ${k === 'jump' ? 'du saut' : 'de la course'} : ${moy.toFixed(1)} image(s) affichée(s) en moyenne (${im.join(' ')}), ${Math.min(...st)} à ${Math.max(...st)} pas du moteur`);
  }
  console.log(out.join('\n')); console.log('errors', errs.slice(0, 5));
  await b.close();
  if(out.some(l => !l.startsWith('PASS')) || errs.length) process.exitCode = 1;
})();
