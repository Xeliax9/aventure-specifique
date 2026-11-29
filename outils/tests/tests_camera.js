// Caméra : XELIAX reste toujours à l'écran et la vue ne bouge pas quand il ne bouge pas, quelle que soit la taille de la fenêtre.
// (Retour du 29 novembre 2026 : une vidéo semblait montrer la vue qui défile sans XELIAX en 2-1 ; c'était un enregistrement
//  d'une partie seulement de l'écran. Ce test vérifie quand même que le cadrage reste bon partout.)
// - le canvas garde le format 16:9, entier dans la fenêtre (étroite et haute, très large, petite, plein écran) ;
// - dans chaque salle des deux saisons : sans toucher à rien, XELIAX est dans la vue et la caméra s'arrête ;
// - en 2-1 : il grimpe et retombe dans la cheminée (poteau / rocher) : on le voit à chaque image ;
// - au-dessus de la salle (cachette de la gemme de 2-2) : la caméra monte avec lui.
// usage : node outils/tests/tests_camera.js   (GAME=chemin du .html pour tester un autre fichier)
const { chromium } = require('playwright');
const SIZES = [[1064, 1258, 'étroite et haute'], [2400, 600, 'très large'], [480, 300, 'petite'], [2560, 1440, 'plein écran 1440p']];
(async()=>{
  const b = await chromium.launch();
  const errs = [];
  let fails = 0, n = 0;
  for(const [vw, vh, nom] of SIZES){
    const p = await b.newPage({viewport:{width:vw, height:vh}});
    p.on('pageerror', e => errs.push(e.message));
    await p.goto(require('url').pathToFileURL(process.env.GAME || require('path').resolve(__dirname, '../../dist/aventure.html')).href);
    await p.waitForTimeout(500);
    // le canvas : 16:9, entièrement dans la fenêtre, qui la remplit dans un sens
    const box = await p.evaluate(() => { const r = canvas.getBoundingClientRect(); return {x:r.left, y:r.top, w:r.width, h:r.height, iw:innerWidth, ih:innerHeight}; });
    await p.evaluate(() => { window.requestAnimationFrame = () => 0; localStorage.clear(); save.demoSeen = {slime:1, swoop:1, arena:1, ascent:1, gecko:1, yeti:1, magpie:1}; });
    const out = await p.evaluate((box) => {
      const o = []; const ok = (c, m) => o.push((c ? 'PASS ' : 'FAIL ') + m);
      ok(box.x >= -1 && box.y >= -1 && box.x + box.w <= box.iw + 1 && box.y + box.h <= box.ih + 1, `canvas entier dans la fenêtre (${box.w.toFixed(0)}×${box.h.toFixed(0)} dans ${box.iw}×${box.ih})`);
      ok(Math.abs(box.w / box.h - 16 / 9) < 0.02, `canvas en 16:9 (${(box.w / box.h).toFixed(3)})`);
      ok(Math.abs(box.w - box.iw) < 3 || Math.abs(box.h - box.ih) < 3, 'le canvas remplit la fenêtre dans un sens');
      const clean = () => { fade = 0; fadeDir = 0; pendingAction = null; };
      const noKeys = () => Object.assign(input, {left:false, right:false, up:false, down:false, jumpHeld:false, jumpPressed:false, dashPressed:false});
      // XELIAX (son centre) dans la vue de 640 × 360
      const seen = () => { const cx = player.x + player.w / 2 - camX, cy = player.y + player.h / 2 - camY; return cx >= 0 && cx <= W && cy >= 0 && cy <= H; };
      const where = () => `XELIAX à (${(player.x - camX).toFixed(0)}, ${(player.y - camY).toFixed(0)}) dans la vue`;
      const enter = (ci, ri) => {
        newRun(ci); clean(); loadRoom(ci, ri); setState('play'); cine = null; steal = null; djOrb = null; lives = 99; noKeys();
        player.invuln = 9999;
      };
      try{
        // 1) toutes les salles : XELIAX visible dès l'entrée, puis caméra immobile s'il ne bouge pas
        let bad = [], drift = [];
        for(let ci = 0; ci < CHAPTERS.length; ci++) for(let ri = 0; ri < CHAPTERS[ci].rooms.length; ri++){
          const id = CHAPTERS[ci].season === 2 ? `S2 ${ci - 4}-${ri + 1}` : ci < 4 ? `S1 ${ci + 1}-${ri + 1}` : `bonus ${ri + 1}`;
          enter(ci, ri);
          if(!seen()) bad.push(id + ' (entrée)');
          for(let i = 0; i < 150; i++){ step(); if(cine) cine = null; noKeys(); }
          if(state !== 'play' || player.dead) continue;      // une salle d'arène peut le pousser : on ne juge que s'il est en jeu
          if(!seen()) bad.push(id + ' : ' + where());
          // immobile au sol : la caméra ne doit plus bouger (ni osciller)
          if(player.onGround && Math.abs(player.vx) < 0.05){
            const x0 = camX, y0 = camY; let mx = 0;
            for(let i = 0; i < 60; i++){ step(); if(cine) cine = null; noKeys(); mx = Math.max(mx, Math.abs(camX - x0), Math.abs(camY - y0)); }
            if(player.onGround && Math.abs(player.vx) < 0.05 && mx > 1.5) drift.push(`${id} (${mx.toFixed(1)} px)`);
          }
        }
        ok(!bad.length, 'XELIAX visible dans toutes les salles' + (bad.length ? ' — hors vue : ' + bad.join(', ') : ''));
        ok(!drift.length, 'caméra immobile quand XELIAX ne bouge pas' + (drift.length ? ' — bouge : ' + drift.join(', ') : ''));
        // 2) 2-1 (chapitre 6) : dans la cheminée entre le poteau et le rocher, il tombe du haut (y 0) jusqu'au sol,
        //    puis saute et rebondit d'un mur à l'autre : visible à chaque image
        enter(6, 0); hasWall = true; hasDJ = false;
        Object.assign(player, {x:530, y:0, vx:0, vy:0, onGround:false}); snapCamera();   // (téléporté : on recale la caméra)
        let lost = 0, ymin = 1e9, ymax = -1e9;
        for(let i = 0; i < 900; i++){
          noKeys();
          if(i > 120){
            input.left = (i >> 4) % 2 === 0; input.right = !input.left;     // va-et-vient entre les deux murs
            if(i % 30 === 0){ input.jumpPressed = true; input.jumpHeld = true; }
          }
          step(); if(cine) cine = null;
          ymin = Math.min(ymin, player.y); ymax = Math.max(ymax, player.y);
          if(!player.dead && !seen()) lost++;
        }
        ok(lost === 0 && ymin < 10 && ymax > 400, `2-1 : visible à chaque image en tombant, sautant et glissant (y de ${ymin.toFixed(0)} à ${ymax.toFixed(0)}, ${lost} image(s) hors vue)`);
        // 3) au-dessus de la salle : 2-2 (chapitre 6, salle 2), haut de la cheminée de la gemme (y -150) : la caméra monte
        //    avec lui, puis le suit pendant toute la chute jusqu'au fond
        enter(6, 1); hasWall = true;
        Object.assign(player, {x:430, y:-150, vx:0, vy:0, onGround:false}); camFocusY = player.y;
        let lost2 = 0, top = 1e9;
        for(let i = 0; i < 40; i++){ noKeys(); player.y = -150; player.vy = 0; step(); }     // il reste un moment en haut
        ok(seen() && camY < -150, `2-2, au-dessus de la salle (y ${player.y.toFixed(0)}) : la caméra est montée (camY ${camY.toFixed(0)}), ${where()}`);
        for(let i = 0; i < 200 && !player.dead; i++){ noKeys(); step(); if(cine) cine = null; top = Math.min(top, player.y); if(!seen()) lost2++; }
        ok(lost2 === 0 && player.y > 400, `2-2 : visible pendant toute la chute depuis le haut (${lost2} image(s) hors vue, arrivé à y ${player.y.toFixed(0)})`);
      }catch(e){ ok(false, 'exception : ' + e.message + '\n' + e.stack); }
      return o;
    }, box);
    console.log(`--- fenêtre ${vw}×${vh} (${nom})`);
    for(const l of out){ console.log(l); n++; if(l.startsWith('FAIL')) fails++; }
    await p.close();
  }
  if(errs.length){ console.log('FAIL erreurs de page : ' + errs.slice(0, 5).join(' | ')); fails++; }
  console.log(`\n${n - fails}/${n} réussis`);
  await b.close();
  process.exit(fails ? 1 : 0);
})();
