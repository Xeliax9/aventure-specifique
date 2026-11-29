// Dash en diagonale (v63) : ▲ gardé = vers le haut de l'écran, ▼ gardé = vers le bas (en l'air),
// même vitesse totale que le dash droit, un seul dash en l'air, fin sur le sol pour le dash qui plonge,
// et tête en bas : « haut » reste le haut de l'écran.
// usage : node outils/tests/tests_dash_diag.js   (GAME=chemin du .html pour tester un autre fichier)
const { chromium } = require('playwright');
(async()=>{
  const b = await chromium.launch(); const p = await b.newPage({viewport:{width:1280,height:800}});
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(require('url').pathToFileURL(process.env.GAME || require('path').resolve(__dirname, '../../dist/aventure.html')).href); await p.waitForTimeout(500);
  await p.evaluate(() => { window.requestAnimationFrame = () => 0; localStorage.clear(); save.demoSeen = {slime:1, swoop:1, arena:1, ascent:1, gecko:1, yeti:1, magpie:1}; });
  const out = await p.evaluate(() => {
    const o = []; const ok = (c, m) => o.push((c ? 'PASS ' : 'FAIL ') + m);
    const clean = () => { fade = 0; fadeDir = 0; pendingAction = null; };
    try{
      // une salle d'essai toute simple : un sol, un plafond plein, rien d'autre
      const test = {name:'Essai', width:1400, height:700, start:{x:100, y:600},
        platforms:[{x:0, y:640, w:1400, h:60}, {x:0, y:0, w:1400, h:40, solid:true}], door:{x:1360, y:600}};
      CHAPTERS[7].rooms.push(test);
      const ri = CHAPTERS[7].rooms.length - 1;
      const reset = (x, y, g = 1) => {
        newRun(7); clean(); loadRoom(7, ri); setState('play'); lives = 99; hasDash = true; hasDJ = true; hasWall = true; cine = null;
        if(g !== gdir) setGravity(g);
        Object.assign(input, {left:false, right:false, up:false, down:false, jumpHeld:false, jumpPressed:false, dashPressed:false});
        Object.assign(player, {x, y, vx:0, vy:0, onGround:false, standingOn:null, coyote:0, dashT:0, dashCD:0, dashBuf:0, dashReady:true, facing:1, invuln:99, usedDJ:true});
      };
      // lance un dash et mesure le trajet pendant ses images (au départ et à la fin du dash)
      const dash = (keys) => {
        Object.assign(input, keys); input.dashPressed = true; step();
        const x0 = player.x, y0 = player.y, dy = player.dashDY;
        let n = 0; while(player.dashT > 0 && n < 30){ step(); n++; }
        return {dx:player.x - x0, dy:player.y - y0, dir:dy, n};
      };
      // 1) dash droit en l'air : comme avant
      reset(300, 300); let r = dash({right:true});
      ok(r.dir === 0 && Math.abs(r.dy) < 1 && r.dx > 85 && r.dx < 100, `dash droit : ${r.dx.toFixed(1)} px à l'horizontale, 0 en hauteur`);
      const straight = r.dx;
      // 2) ▲ gardé : diagonale vers le haut, même distance totale
      reset(300, 400); r = dash({right:true, up:true});
      const len = Math.hypot(r.dx, r.dy);
      ok(r.dir === -1 && r.dy < -55 && r.dx > 55 && Math.abs(Math.abs(r.dx) - Math.abs(r.dy)) < 8, `▲ : diagonale vers le haut (${r.dx.toFixed(1)}, ${r.dy.toFixed(1)})`);
      ok(Math.abs(len - straight) < 10, `▲ : distance totale proche du dash droit (${len.toFixed(1)} contre ${straight.toFixed(1)})`);
      ok(player.vy < 0 && player.vy > -3, `▲ : un peu d'élan vers le haut à la fin (vy ${player.vy.toFixed(2)})`);
      // 3) un seul dash en l'air : un deuxième appui ne fait rien
      for(let i = 0; i < 25; i++) step();
      input.dashPressed = true; step();
      ok(player.dashT === 0 && !player.dashReady, 'un seul dash en l\'air (le deuxième ne part pas)');
      // 4) ▼ gardé en l'air : diagonale vers le bas, vers la gauche
      reset(600, 200); player.facing = -1; r = dash({left:true, down:true});
      ok(r.dir === 1 && r.dy > 55 && r.dx < -55, `▼ en l'air : diagonale vers le bas (${r.dx.toFixed(1)}, ${r.dy.toFixed(1)})`);
      // 5) ▼ au sol : dash tout droit (on ne dashe pas dans le sol)
      reset(300, 640 - 28); player.onGround = true; step();
      r = dash({right:true, down:true});
      ok(r.dir === 0 && Math.abs(r.dy) < 0.5 && r.dx > 85, `▼ au sol : dash tout droit (${r.dx.toFixed(1)}, ${r.dy.toFixed(1)})`);
      // 6) ▲ au sol : il décolle, et ce dash compte pour celui de l'air
      reset(300, 640 - 28); player.onGround = true; step();
      r = dash({right:true, up:true});
      ok(r.dir === -1 && r.dy < -55 && !player.onGround && !player.dashReady, `▲ au sol : il décolle en diagonale (${r.dy.toFixed(1)}), plus de dash en l'air`);
      // 7) le dash qui plonge s'arrête en touchant le sol
      reset(300, 640 - 28 - 30); r = dash({right:true, down:true});
      ok(player.onGround && player.dashT === 0 && r.n < 10, `▼ : le dash s'arrête sur le sol (après ${r.n} images)`);
      ok(player.dashReady, 'au sol, le dash revient');
      // 8) saut + ▲ (la touche de saut gardée) : dash vers le haut pendant le saut
      reset(300, 640 - 28); player.onGround = true; player.coyote = COYOTE; step();
      pressJump(); input.jumpHeld = true; input.up = true; for(let i = 0; i < 8; i++) step();
      const yJ = player.y; input.right = true; input.dashPressed = true; step(); for(let i = 0; i < 12; i++) step();
      ok(player.dashDY === -1 && player.y < yJ - 60, `saut puis dash avec ▲ : il monte encore (${(yJ - player.y).toFixed(0)} px)`);
      // 9) tête en bas : ▲ = vers le haut de l'écran (vers le plafond où il a les pieds), ▼ = vers le bas de l'écran
      reset(300, 300, -1); r = dash({right:true, up:true});
      ok(gdir < 0 && r.dir === -1 && r.dy < -55, `tête en bas, ▲ : vers le haut de l'écran (${r.dy.toFixed(1)})`);
      reset(300, 300, -1); r = dash({right:true, down:true});
      ok(gdir < 0 && r.dir === 1 && r.dy > 55, `tête en bas, ▼ : vers le bas de l'écran (${r.dy.toFixed(1)})`);
      // tête en bas et debout au plafond : ▲ irait dans le plafond, donc dash tout droit
      reset(300, 40, -1); player.onGround = true; step(); step();
      r = dash({right:true, up:true});
      ok(r.dir === 0 && Math.abs(r.dy) < 0.5, `tête en bas, debout au plafond, ▲ : dash tout droit (${r.dy.toFixed(1)})`);
      // ...et ▲ gardé à l'atterrissage au plafond arrête le dash
      reset(300, 80, -1); r = dash({right:true, up:true});
      ok(player.onGround && player.dashT === 0 && r.n < 10, `tête en bas, ▲ : le dash s'arrête au plafond (après ${r.n} images)`);
      setGravity(1);
      // 10) traînée orientée
      reset(300, 400); input.right = true; input.up = true; input.dashPressed = true; for(let i = 0; i < 4; i++) step();
      ok(player.ghosts.length > 0 && player.ghosts.every(g => Math.abs(g.a + Math.PI / 4) < 0.01), 'traînée penchée à 45° pendant le dash en diagonale');
      render(1);
      // 11) clavier : ▲ / W et ▼ / S gardés
      const key = (type, k) => window.dispatchEvent(new KeyboardEvent(type, {key:k}));
      key('keydown', 'ArrowUp'); ok(input.up, 'flèche ▲ enfoncée : input.up'); key('keyup', 'ArrowUp'); ok(!input.up, 'flèche ▲ relâchée');
      key('keydown', 's'); ok(input.down, 'S enfoncée : input.down'); key('keyup', 's'); ok(!input.down, 'S relâchée');
      // 12) page Commandes et panneau de 3-1
      ok(KEY_ROWS.find(k => k.id === 'dash').label.includes('diagonale'), 'page Commandes : le dash en diagonale est cité');
      ok(CHAPTERS[7].rooms[0].signs.some(s => /diagonale/.test(s.text)), '3-1 : un panneau explique le dash en diagonale');
      CHAPTERS[7].rooms.pop();
    }catch(e){ o.push('ERROR ' + e.message + ' ' + e.stack.split('\n').slice(0, 3).join(' | ')); }
    return o;
  });
  console.log(out.join('\n')); console.log('errors', errs.slice(0, 5));
  await b.close();
  if(out.some(l => !l.startsWith('PASS')) || errs.length) process.exitCode = 1;
})();
