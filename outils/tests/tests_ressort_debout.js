// Ressort (v0.10.01) : XELIAX ne peut jamais rester debout sur un ressort sans être projeté.
// Pour chaque ressort de chaque salle (vrai moteur, vraies salles) : arriver en marchant depuis la plateforme
// (par la gauche et par la droite), atterrir sur son bord (2 px), dash au ras du sol vers lui, dash en l'air à sa hauteur,
// et rester posé immobile dessus : il doit toujours rebondir (vitesse du ressort, -15 px/image).
// usage : node outils/tests/tests_ressort_debout.js   (GAME=chemin du .html pour tester un autre fichier)
const { chromium } = require('playwright');
(async()=>{
  const b = await chromium.launch(); const p = await b.newPage({viewport:{width:1280,height:800}});
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(require('url').pathToFileURL(process.env.GAME || require('path').resolve(__dirname, '../../dist/aventure.html')).href); await p.waitForTimeout(500);
  await p.evaluate(() => { window.__raf = window.requestAnimationFrame; window.requestAnimationFrame = () => 0; localStorage.clear(); save.demoSeen = {slime:1, swoop:1, arena:1, ascent:1, gecko:1, yeti:1, magpie:1}; });
  const out = await p.evaluate(() => {
    const o = []; const ok = (c, m) => o.push((c ? 'PASS ' : 'FAIL ') + m);
    const keys = {left:false, right:false, up:false, down:false, jumpHeld:false, jumpPressed:false, dashPressed:false, shootPressed:false, shootHeld:false};
    const go = (ci, ri, x, y, pw = {}) => {
      newRun(ci); fade = 0; fadeDir = 0; pendingAction = null; loadRoom(ci, ri); setState('play'); cine = null; lives = 99; if(typeof boss !== 'undefined' && boss) boss.alive = false;   // la barrière du boss renvoie XELIAX en bas tant qu'il vit : hors sujet ici
      hasDJ = true; hasWall = true; hasDash = !!pw.dash; canShoot = false;
      Object.assign(input, keys);
      if(gdir < 0) setGravity(1);
      for(const e of enemies) e.alive = false; for(const t of turrets) t.alive = false; bats.length = 0;
      Object.assign(player, {x, y, vx:0, vy:0, onGround:false, standingOn:null, coyote:0, dashT:0, dashCD:0, dashBuf:0, dashReady:true, facing:1, invuln:9999, usedDJ:false, noCut:false, wallT:0});
      snapCamera();
    };
    // le chemin jusqu'au ressort est libre (pas de bloc entre le départ et lui)
    const free = (ci, ri, x, y, dir, sx) => { go(ci, ri, x, y); for(let xx = x; dir > 0 ? xx <= sx - 22 : xx >= sx + 20; xx += dir * 4) if(!heroFits(xx, y - 1)) return false; return true; };
    // le héros a-t-il été lancé par le ressort dans les k images ?
    const launched = (k, each) => { for(let i = 0; i < k; i++){ if(each) each(i); step(); if(player.vy <= SPRING_V + 1 || tube) return true;   // tube : une colonne de ressorts (05i) l'emporte
      } return false; };
    let nSprings = 0;
    CHAPTERS.forEach((ch, ci) => ch.rooms.forEach((room, ri) => (room.springs || []).forEach((s0, si) => {
      const plat = (room.platforms || []).concat(room.walls || []).find(q => s0.x + 20 > q.x && s0.x < q.x + q.w && Math.abs(q.y - s0.y) < 2);
      const name = `${ci}:${ri} ${room.name} ressort ${si} (${s0.x},${s0.y})`;
      nSprings++;
      const top = s0.y - 10 - 28, foot = s0.y - 28;
      // 1. posé immobile dessus (dessus du ressort, puis pieds sur la plateforme au milieu du ressort)
      go(ci, ri, s0.x - 1, top - 0.5); ok(launched(20), `${name} : posé dessus, il rebondit`);
      if(plat){
        go(ci, ri, s0.x - 1, foot); ok(launched(20), `${name} : debout dans le ressort sur la plateforme, il rebondit`);
        // 2. en marchant depuis la plateforme
        for(const dir of [1, -1]){
          const x = dir > 0 ? s0.x - 22 - 30 : s0.x + 20 + 30;
          if(x < plat.x - 4 || x + 22 > plat.x + plat.w + 4 || !free(ci, ri, x, foot, dir, s0.x)) continue;
          go(ci, ri, x, foot); step(); step();
          ok(launched(60, () => { input[dir > 0 ? 'right' : 'left'] = true; }), `${name} : en marchant vers ${dir > 0 ? 'la droite' : 'la gauche'}, il rebondit`);
        }
        // 4. dash au ras de la plateforme vers lui
        for(const dir of [1, -1]){
          const x = dir > 0 ? s0.x - 22 - 40 : s0.x + 20 + 40;
          if(x < plat.x - 4 || x + 22 > plat.x + plat.w + 4 || !free(ci, ri, x, foot, dir, s0.x)) continue;
          go(ci, ri, x, foot, {dash:true}); step(); step(); input[dir > 0 ? 'right' : 'left'] = true; input.dashPressed = true;
          ok(launched(40, i => { if(i) input.dashPressed = false; }), `${name} : dash au sol vers ${dir > 0 ? 'la droite' : 'la gauche'}, il rebondit`);
        }
      }
      // 3. atterrir sur son bord (2 px de recouvrement), de chaque côté   (lâché 24 px au-dessus : plus haut, une plateforme voisine peut le rattraper avant, comme la dalle de 3-1)
      // (pas dans une colonne : on y monte par le bas, tests_tour_forteresse la joue en entier)
      if(springs.some(s => s.col && s.x === s0.x && s.base === s0.y)) return;
      go(ci, ri, s0.x - 20, top - 24); ok(launched(40), `${name} : atterrit sur son bord gauche, il rebondit`);
      go(ci, ri, s0.x + 18, top - 24); ok(launched(40), `${name} : atterrit sur son bord droit, il rebondit`);
      // 5. dash en l'air à la hauteur du ressort, qui finit dessus
      for(const dir of [1, -1]){
        const x = dir > 0 ? s0.x - 88 : s0.x + 88;
        if(!free(ci, ri, x, top - 2, dir, s0.x)) continue;
        go(ci, ri, x, top - 2, {dash:true}); input[dir > 0 ? 'right' : 'left'] = true; input.dashPressed = true;
        ok(launched(40, i => { if(i){ input.dashPressed = false; input.right = input.left = false; } }), `${name} : dash en l'air vers ${dir > 0 ? 'la droite' : 'la gauche'}, il finit dessus et rebondit`);
      }
    })));
    ok(nSprings >= 10, `${nSprings} ressorts essayés`);
    return o;
  });
  const fails = out.filter(l => l.startsWith('FAIL'));
  for(const l of (process.env.VERBOSE ? out : fails)) console.log(l);
  if(errs.length) console.log('ERREURS JS :', errs.slice(0, 5).join(' | '));
  console.log(`${out.length - fails.length}/${out.length} PASS`);
  await b.close(); process.exit(fails.length || errs.length ? 1 : 0);
})();
