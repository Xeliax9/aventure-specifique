// =====================================================================
//  v63 (perf) : AFFICHAGE DE DIAGNOSTIC (touche F3)
//  Un petit cartouche en haut à gauche, sous le HUD : images par seconde, temps d'une image, de la simulation (step)
//  et du dessin (render), qualité automatique (RES_K) et taille du canvas, nombre d'éléments en jeu, boucles
//  requestAnimationFrame vivantes (celle qui s'exécute + celles en attente : doit rester 1), tas JavaScript (Chrome seulement).
//  Éteint par défaut, pas enregistré dans la sauvegarde. Éteint, il ne coûte qu'un test par image (DIAG.on) ;
//  allumé, les chiffres sont recalculés 2 fois par seconde et le cartouche est gardé en image entre deux mises à jour.
// =====================================================================
const DIAG = {on:false, stepMs:0, stepN:0, steps:0, renMs:0, renN:0, t:0, lines:null, img:null, imgK:0};
window.addEventListener('keydown', e => {
  if(e.key !== 'F3' || e.repeat) return;
  e.preventDefault();   // F3 = « rechercher » dans le navigateur : ici, seulement le diagnostic
  DIAG.on = !DIAG.on; DIAG.lines = null; DIAG.t = 0;
  DIAG.stepMs = DIAG.stepN = DIAG.steps = DIAG.renMs = DIAG.renN = 0;
});
function diagStep(ms, n){ DIAG.stepMs += ms; DIAG.steps += n; DIAG.stepN++; }
function diagRender(ms){ DIAG.renMs += ms; DIAG.renN++; }
const dnum = (v, d) => v.toFixed(d).replace('.', ',');   // chiffres à la française
const diagAlive = a => { let n = 0; for(const e of a) if(e.alive) n++; return n; };
function diagUpdate(){
  const now = performance.now();
  if(DIAG.lines && now - DIAG.t < 500) return false;
  DIAG.t = now;
  const sMs = DIAG.steps ? DIAG.stepMs / DIAG.steps : 0, rMs = DIAG.renN ? DIAG.renMs / DIAG.renN : 0;
  let cached = 0;
  for(const p of platforms){ const c = p._spr; if(c && (c.a || (c.big && c.tiles.size))) cached++; }
  const fr = fpsShown > 0 ? 1000 / fpsShown : 0;
  const L = [
    `${fpsShown} img/s · image ${dnum(fr, 1)} ms`,
    `step ${dnum(sMs, 2)} ms · render ${dnum(rMs, 2)} ms`,
    `RES_K ${dnum(RES_K, 2)} · canvas ${canvas.width}×${canvas.height}`,
    `ennemis ${diagAlive(enemies)} · chauves-souris ${diagAlive(bats)}`,
    `balles ${bullets.length} · tirs ${shots.length} · particules ${particles.length}`,
    `pièces ${coins.reduce((n, c) => n + (c.got ? 0 : 1), 0)} · plateformes en cache ${cached}`,
    `tuiles ${dnum(PL_TILE_PX / 1e6, 1)} Mpx · boucles rAF ${RAF_LIVE + 1}`,
  ];
  if(performance.memory) L.push(`tas JS ${dnum(performance.memory.usedJSHeapSize / 1048576, 1)} Mo`);
  DIAG.lines = L;
  DIAG.stepMs = DIAG.stepN = DIAG.steps = DIAG.renMs = DIAG.renN = 0;
  return true;
}
// dessiné après render(), en coordonnées du jeu (640 × 360), à x 8, y 40 (le HUD occupe y 8 à 32)
toilesGardees(() => { DIAG.img = null; });
function drawDiag(){
  const changed = diagUpdate();
  const k = SCALE, L = DIAG.lines, lh = 12, w = 214, h = 8 + L.length * lh;
  if(changed || !DIAG.img || DIAG.imgK !== k){
    const c = DIAG.img || (DIAG.img = document.createElement('canvas'));
    c.width = Math.ceil((w + 4) * k); c.height = Math.ceil((h + 4) * k);
    const keep = ctx; ctx = toileCtx(c);
    try{
      ctx.setTransform(k, 0, 0, k, 0, 0); ctx.clearRect(0, 0, w + 4, h + 4);
      cartouche(0, 0, w, h, {r:4, d:2, fill:PAL.prune});
      L.forEach((s, i) => txt(s, 7, 14 + i * lh, 10.5, PAL.creme, 600, 'left'));
    } finally { ctx = keep; }
    DIAG.imgK = k;
  }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(DIAG.img, Math.round(8 * k), Math.round(40 * k));
  ctx.restore();
}
