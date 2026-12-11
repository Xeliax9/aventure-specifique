// Gemmes cachées hors écran de la saison 1 : on va les chercher dans le vrai moteur, avec les pouvoirs du moment
// (double saut + tir, ni dash ni escalade). Chaque parcours est joué deux fois : double saut au sommet du premier
// saut, puis double saut 6 images trop tôt (un joueur pas parfait) : les deux doivent attraper la gemme.
const { chromium } = require('playwright');
(async()=>{
  const b = await chromium.launch(); const p = await b.newPage({viewport:{width:1280,height:800}});
  const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto(require('url').pathToFileURL(process.env.GAME || require('path').resolve(__dirname, '../../dist/aventure.html')).href); await p.waitForTimeout(600);
  await p.evaluate(() => { window.requestAnimationFrame = () => 0; });
  const out = await p.evaluate(()=>{
    const o=[]; const ok = (c, msg) => o.push((c ? 'PASS ' : 'FAIL ') + msg);
    const P = () => player;
    const run = (n, f) => { for(let i = 0; i < n; i++){ input.jumpPressed = false; input.shootPressed = false; if(f && f(i) === true) return true; step(); if(chGem) return true; } return false; };
    const stop = () => { input.left = input.right = false; };
    // se place au pixel près sous x (centre de XELIAX)
    const centre = x => { run(90, () => { const c = P().x + P().w / 2; input.left = c > x + 1; input.right = c < x - 1; }); stop(); };
    // saut + double saut ; early = nombre d'images d'avance sur le sommet du premier saut
    const bigJump = early => {
      run(1, () => { input.jumpPressed = true; input.jumpHeld = true; });
      run(30, () => { if(P().vy * gdir >= -0.55 * early) return true; });
      run(1, () => { input.jumpPressed = true; });
      run(45, i => i > 2 && P().onGround); input.jumpHeld = false;   // s'arrête dès qu'on se pose (la pierre fragile compte 40 images)
    };
    const enter = (ci, ri, x, y) => {
      startChapter(ci, false); hasDJ = true; canShoot = true; hasDash = false; hasWall = false;
      loadRoom(ci, ri); setState('play'); if(typeof finishCine === 'function' && cine) finishCine();
      fade = 0; fadeDir = 0; pendingAction = null;
      checkpoint = {x, y, g:1}; resetPlayer(); lives = 99; player.invuln = 0; chGem = false;
      stop(); input.jumpHeld = false; run(20);
    };
    for(const early of [0, 6]){
      const tag = early ? ' (double saut 6 images trop tôt)' : ' (double saut au sommet)';
      // Chapitre 4, salle 2 « Les Cachots » (v64) : la fente du plafond, bien visible : ressort, double saut jusqu'à la
      // pierre fragile dans la fente (y 90), puis saut + double saut jusqu'à la gemme.
      enter(3, 1, 1650, 311); turrets.forEach(t => t.alive = false);   // la tourelle du sol n'est pas le sujet ici
      centre(1680); run(1, () => { input.jumpPressed = true; input.jumpHeld = true; });
      run(6, () => { input.right = true; }); stop(); input.jumpHeld = false;
      run(60, () => { if(P().vy < -12) return true; });       // le ressort lance XELIAX
      run(40, () => { if(P().vy * gdir >= -0.55 * early) return true; });
      run(1, () => { input.jumpPressed = true; input.jumpHeld = true; });
      run(60, i => { const c = P().x + P().w / 2; input.left = c > 1711; input.right = c < 1709; return i > 2 && P().onGround; }); stop();
      ok(P().onGround && P().y + P().h <= 91, `4-2${tag} : posé sur la pierre fragile de la fente (pieds y ${(P().y + P().h).toFixed(0)})`);
      bigJump(early);
      ok(chGem, `4-2${tag} : gemme attrapée en haut de la fente`);
      // Chapitre 3, salle 4 « Le Chemin de Ronde » (v64) : la chauve-souris qui ne bouge qu'en hauteur ; on la prend au
      // plus haut de sa course (saut + double saut, par au-dessus), le rebond + double saut mènent à la gemme.
      enter(2, 3, 1460, 171);
      centre(1460);
      run(400, () => { const bt = bats[0]; if(bt.y > 145 && Math.cos(bt.t * 2) < 0) return true; });
      run(1, () => { input.jumpPressed = true; input.jumpHeld = true; });
      run(30, () => { if(P().vy * gdir >= -0.55 * early) return true; });
      run(1, () => { input.jumpPressed = true; });
      run(60, () => { const bt = bats[0]; if(!bt.alive) return true; const d = bt.x + bt.w / 2 - (P().x + P().w / 2), above = P().y + P().h < bt.y - 2;
        input.right = above ? d > 3 : d < 0 && d > -40; input.left = above ? d < -3 : d >= 0 && d < 40; }); stop();
      ok(!bats[0].alive, `3-4${tag} : chauve-souris écrasée au plus haut`);
      run(30, () => { if(P().vy * gdir >= -0.55 * early) return true; });
      run(1, () => { input.jumpPressed = true; });
      run(40, i => i > 2 && P().onGround); input.jumpHeld = false;
      ok(chGem, `3-4${tag} : gemme attrapée par le rebond sur la chauve-souris`);
    }
    return o;
  });
  out.forEach(l => console.log(l)); errs.forEach(e => console.log('ERROR ' + e));
  const fails = out.filter(l => l.startsWith('FAIL')).length + errs.length;
  console.log(fails ? fails + ' FAIL' : 'ALL PASS');
  await b.close(); process.exit(fails ? 1 : 0);
})();
