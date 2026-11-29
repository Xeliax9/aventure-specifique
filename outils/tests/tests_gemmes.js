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
      // Chapitre 4, salle 2 « Les Cachots » : du drapeau, double saut dans la fente du plafond jusqu'à la pierre
      // fragile, 1 tir dans la porte en bois, le couloir, puis double saut dans la cheminée.
      enter(3, 1, 1030, 196);
      centre(1030); bigJump(early);
      ok(P().onGround && P().y + P().h <= 81, `4-2${tag} : posé sur la pierre fragile de la fente (pieds y ${(P().y + P().h).toFixed(0)})`);
      run(4, () => { input.right = true; }); stop();   // se tourner vers la porte (4 images de réaction)
      run(1, () => { input.shootPressed = true; }); run(6);
      const gate = platforms.find(q => q.gate);
      ok(gate && gate.gone, `4-2${tag} : porte en bois détruite d'un tir`);
      run(40, () => { input.right = true; }); stop();
      centre(1210);
      ok(P().onGround && P().y + P().h <= 81, `4-2${tag} : dans le couloir caché, sous la cheminée`);
      bigJump(early);
      ok(chGem, `4-2${tag} : gemme attrapée en haut de la cheminée`);
      // Chapitre 3, salle 4 « Le Chemin de Ronde » : double saut tout droit depuis la 3e pierre fragile
      enter(2, 3, 679, 121);
      bigJump(early);
      ok(chGem, `3-4${tag} : gemme attrapée au-dessus de la 3e pierre`);
    }
    return o;
  });
  out.forEach(l => console.log(l)); errs.forEach(e => console.log('ERROR ' + e));
  const fails = out.filter(l => l.startsWith('FAIL')).length + errs.length;
  console.log(fails ? fails + ' FAIL' : 'ALL PASS');
  await b.close(); process.exit(fails ? 1 : 0);
})();
