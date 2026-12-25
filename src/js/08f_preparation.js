// =====================================================================
//  PRÉPARER LES DÉCORS PAR PETITS MORCEAUX (v0.10.01) : aucune image longue en entrant dans une salle ou un monde
// =====================================================================
// Les décors (08c, 08d) sont peints dans des images gardées. Peintes toutes à la première image, elles bloquaient l'écran de
// 100 à 500 ms (plus d'une seconde sur un petit PC). Maintenant :
//   1. une grande image se peint par TRANCHES verticales (decorCuit) : une « passe » (decorPasse) joue le décor sans rien
//      afficher et ne peint que quelques tranches ; on recommence à l'image suivante jusqu'à ce que tout soit prêt ;
//   2. ce travail se fait à l'avance (la salle suivante quand la porte approche, le monde choisi dans la page des chapitres :
//      l'ancien reste affiché en attendant) et, pour ce qui reste, l'écran noir du fondu attend un peu (decorNoir : 0,3 s au
//      plus ; le jeu et le chrono attendent aussi) ;
//   3. les images d'un monde servent dans toutes ses salles ; elles sont jetées quand on le quitte ;
//   4. la qualité automatique change de finesse : l'ancien décor reste affiché tant que le nouveau n'est pas prêt.
// Un « jeu d'images » = un monde, à une finesse (k pixels par unité), avec ou sans effets légers.
const DECOR = {monde:null, M:null, N:null, prep:null, room:null, noir:null, scene:null, t0:0, calme:0, dt:16, avant:0, g:null, rw:0, ch:null, va:''};
const DECOR_TR = 420000, DECOR_TR_LITE = 110000;   // pixels par tranche, au plus
const DECOR_NOIR = 300;                            // ms : attente la plus longue, écran noir
// v0.10.01 : au LANCEMENT d'un chapitre : toujours un écran de chargement (demande de l'utilisateur), DECOR_MIN au moins. Dessous,
// tout est dessiné pour de vrai : le départ, puis les DECOR_VUES écrans d'après (blocs et décor déjà peints quand XELIAX y
// arrive), puis le départ jusqu'à DECOR_SUITE images de suite au bon rythme (tout est sur la carte graphique). DECOR_LANCE au plus
const DECOR_LANCE = 3500, DECOR_MIN = 1100, DECOR_SUITE = 24, DECOR_VUES = 2;
function decorChargement(ms){
  const a = clamp(ms / 150, 0, 1); if(a <= 0) return;
  ctx.save(); ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0); ctx.globalAlpha = a;
  heading(chapter.name, W / 2, H / 2 - 4, 26, PAL.creme);
  txt('Chargement', W / 2, H / 2 + 24, 13, PAL.texte2, 500);
  for(let i = 0; i < 3; i++){ const k = REDUCED ? 0.6 : 0.5 + 0.5 * Math.sin(ms * 0.008 - i * 0.9); ctx.globalAlpha = a * (0.3 + 0.7 * k); ctx.fillStyle = PAL.jaune; ctx.beginPath(); ctx.arc(W / 2 - 12 + i * 12, H / 2 + 42 - k * 3, 2.6, 0, TAU); ctx.fill(); }
  ctx.restore();
}
const decorMonde = () => { const d = decoOf(); return d === 'ascent' ? 'fortress' : d; };
const decorJeu = (k, lite) => ({cle:k + '|' + lite, k, lite, s1:new Map(), bandes:new Map(), s2:new Map(), pret:null, suiv:null});
function decorVide(S){   // rend la mémoire tout de suite, sans attendre le ramasse-miettes
  if(!S) return;
  for(const c of S.s1.values()) c.width = 0;
  for(const c of S.s2.values()) c.width = 0;
  for(const b of S.bandes.values()) for(const c of b.tiles) if(c) c.width = 0;
  S.s1.clear(); S.s2.clear(); S.bandes.clear(); S.pret = S.suiv = null;
}
function decorPrends(S){ DECOR.M = S; S1_SPR = S.s1; S1_BANDES = S.bandes; S2D.spr = S.s2; }
// les décors perdus : on repart d'un jeu d'images neuf (repeint tout de suite, comme en arrivant dans la salle)
toilesGardees(() => {
  decorVide(DECOR.M); decorVide(DECOR.N); DECOR.M = DECOR.N = DECOR.monde = DECOR.scene = DECOR.g = null;
  S1_SPR = new Map(); S1_BANDES = new Map(); S2D.spr = new Map();
});
// une image à peindre en tranches ; fait = tranches déjà peintes
function decorToile(w, h){
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h));
  c.tr = Math.max(1, Math.ceil(c.width * c.height / (DECOR.M && DECOR.M.lite ? DECOR_TR_LITE : DECOR_TR))); c.fait = 0; c.g = toileCtx(c);
  return c;
}
// peint ce qui manque ; paint(g, x0, x1) : la toile, et la tranche en pixels. Pendant une passe : quelques tranches, puis stop
function decorCuit(c, paint){
  const P = DECOR.prep, larg = Math.ceil(c.width / c.tr);
  while(c.fait < c.tr){
    if(P && (P.n <= 0 || performance.now() > P.t1)){ P.reste = true; return false; }
    const g = c.g, x0 = c.fait * larg, x1 = Math.min(c.width, x0 + larg), keep = ctx;
    ctx = g; DECOR.prep = null;   // une image peinte dans une autre se peint en entier
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    if(c.tr > 1){ g.beginPath(); g.rect(x0, 0, x1 - x0, c.height); g.clip(); }
    try{ if(x1 > x0) paint(g, x0, x1); } finally { g.restore(); ctx = keep; DECOR.prep = P; }
    c.fait++; if(P) P.n--;
  }
  return true;
}
// une passe : n tranches au plus, en ms millisecondes au plus ; vrai quand tout ce que montre (cx, cy) est peint
function decorPasse(S, cx, cy, n, ms){
  if(!DECOR.g){ const c = document.createElement('canvas'); c.width = c.height = 1; DECOR.g = toileCtx(c);
    // rien n'est jamais montré de cette toile : n'y poser aucune image. Firefox la garde au processeur (trop petite pour la carte
    // graphique) et relisait chaque grande image pour l'y poser (4 à 10 ms) : tout le temps de la passe y partait, rien n'avançait
    DECOR.g.drawImage = () => {}; }
  const P = {n, t1:performance.now() + ms, reste:false}, M = DECOR.M, m = S2D.m, keep = ctx, k0 = S1_K, m0 = S1_M, deco = decoOf();
  decorPrends(S); ctx = DECOR.g; ctx.setTransform(S.k, 0, 0, S.k, 0, 0); ctx.globalAlpha = 1; S2D.m = ctx.getTransform(); DECOR.prep = P;
  try{
    const by = (room.h - H - cy) * 0.35;
    if(S2_BG[deco]) S2_BG[deco](cx, cy, by, REDUCED ? 0 : frame);
    else drawDecorS1(deco, cx, cy, by, theme());
  } finally { DECOR.prep = null; ctx = keep; S2D.m = m; S1_K = k0; S1_M = m0; if(M) decorPrends(M); else DECOR.M = null; }
  return !P.reste;
}
// la finesse voulue. Effets légers, page des chapitres : déjà celle du jeu (le monde y est presque caché par le voile, et
// JOUER ne repeint alors rien). fround : une transformation du canvas arrondit ses nombres, SCALE non
function decorVoulu(sc){
  const kMax = S2_BG[decoOf()] ? S2_K : S1_BACK_K;
  if(LITE && CANVAS_UI && (state === 'title' || state === 'intro')) return [Math.min(kMax, Math.fround(canvasTaille(false)[0] / W)), true];
  return [Math.min(kMax, Math.fround(sc)), LITE && !CANVAS_UI];
}
function decorCherche(k, lite){   // le jeu d'images demandé : celui qui sert, ou celui qui se prépare
  const mo = decorMonde(), cle = k + '|' + lite;
  if(DECOR.monde !== mo){ decorVide(DECOR.M); decorVide(DECOR.N); DECOR.monde = mo; DECOR.M = DECOR.N = null; }
  if(DECOR.M && DECOR.M.cle === cle){ if(DECOR.N){ decorVide(DECOR.N); DECOR.N = null; } return DECOR.M; }
  if(!DECOR.N || DECOR.N.cle !== cle){ decorVide(DECOR.N); DECOR.N = decorJeu(k, lite); }
  return DECOR.N;
}
// avance la préparation de la salle en cours ; vrai quand elle est prête
function decorPrete(n, ms){
  if(!S2_BG[decoOf()] && !S1_DECO.has(decoOf())) return true;
  const S = decorCherche(...decorVoulu(SCALE));
  if(S.pret !== room && n > 0 && decorPasse(S, camX, camY, n, ms)) S.pret = room;
  return S.pret === room;
}
// pour le dessin (smallBack, 08d) : le jeu d'images à poser maintenant
function decorSert(sc){
  const S = decorCherche(...decorVoulu(sc)), M = DECOR.M;
  if(S !== M){
    // même salle, déjà à l'écran : l'ancienne finesse reste tant que la nouvelle n'est pas prête (PC lent : le fond est même
    // figé pendant ce temps, smallBack, 08d ; la qualité automatique attend aussi, 14)
    if(M && DECOR.room === room && fade < 0.97 && S.pret !== room){ if(decorPasse(S, viewX, viewY, S.lite ? 3 : 1, S.lite ? 12 : 4)) S.pret = room; else return M; }
    decorVide(M); DECOR.N = null; decorPrends(S); S2D.room = null;
    // la toile du fond est refaite avec chaque monde : si Firefox l'avait abandonnée au processeur, elle n'y reste pas
    if(S2D.cv){ S2D.cv.width = 0; S2D.cv = S2D.cg = S2D.demi = null; }
  }
  DECOR.room = room;
  return S;
}
// la salle d'après, pendant qu'on joue : dès que la porte est à moins d'un écran, une tranche à la fois
function decorSuivante(){
  const r = chapter.rooms[rIndex + 1], M = DECOR.M;
  if(!r || !door || !M || DECOR.N || M.suiv === r || fadeDir < 0) return;
  if(exitT <= 0 && (!onView(door.x, door.y, door.w, door.h, W) || ((frame & 1) && DECOR.dt > 14))) return;
  const r0 = room, i0 = rIndex;
  r.w = r.width || W; r.h = r.height || H;
  try{
    room = r; rIndex++;
    if(decorMonde() !== DECOR.monde || decorPasse(M, clamp(r.start.x + 10 - W / 2, 0, r.w - W), clamp(r.start.y - H * 0.56, 0, r.h - H), 1, 3)) M.suiv = r;
  } finally { room = r0; rIndex = i0; }
}
// page des chapitres : après le décor, les blocs de la salle (rien n'est affiché ; quelques cuissons par image : plFrame, 08)
function decorScene(){
  if(DECOR.scene === platforms) return true;
  const keep = ctx, vx = viewX, vy = viewY;
  ctx = DECOR.g; ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0); ctx.globalAlpha = 1; viewX = camX; viewY = camY;
  try{ ctx.translate(-camX, -camY); drawWorld(); } finally { ctx = keep; viewX = vx; viewY = vy; }
  PL_WARM = 0;   // 2 ms de cuissons par image : la page des chapitres reste fluide
  if(PL_BAKE_N === 0) DECOR.scene = platforms;
  return DECOR.scene === platforms;
}
// le monde choisi est-il prêt à remplacer l'ancien derrière les cartes ?
const decorPage = () => decorPrete(0, 0) && (LITE || DECOR.scene === platforms);
const decorEcran = () => state === 'play' || state === 'opening' || (state === 'title' && menu.page === 'chapters');
// à chaque image affichée (boucle, 14)
function decorPompe(){
  if(INTRO.file) introPrepare();   // pendant le démarrage (13h)
  if(!decorEcran()) return;
  if(state === 'title'){ if(decorPrete(1, 5) && !LITE && DECOR.g) decorScene(); }
  else decorSuivante();
}
// une nouvelle salle vient d'être chargée, écran noir : le noir reste le temps de tout peindre (DECOR_NOIR au plus), puis le
// temps que la carte graphique ait fini. Vrai : l'image est faite (noire), rien n'avance. Le reste se peint à l'image d'après, encore noire
function decorNoir(ts){
  if(DECOR.avant !== ts){ DECOR.dt = Math.min(200, ts - DECOR.avant); DECOR.avant = ts; }
  if(DECOR.noir !== platforms){   // (une liste neuve à chaque loadRoom, même pour la salle déjà vue derrière les cartes)
    DECOR.noir = platforms; DECOR.t0 = fade >= 0.9 && fadeDir < 0 && decorEcran() && !document.hidden ? performance.now() : 0; DECOR.calme = 0;
    DECOR.long = !!DECOR.t0 && !!DECOR.lance; DECOR.lance = false;   // onglet caché au lancement : pas gardé pour la salle d'après
    if(DECOR.t0){ DECOR.suite = 0; DECOR.lent = 0; DECOR.neuve = false; DECOR.vue = 0; }
  }
  if(!DECOR.t0) return false;
  const ms = performance.now() - DECOR.t0;
  if(ms > (DECOR.long ? DECOR_LANCE : DECOR_NOIR) || fade < 0.9 || !decorEcran()){ DECOR.t0 = 0; if(DECOR.long) clearPresses(); return false; }
  canvasModeSync(uiCanvas());
  if(decorPrete(6, 12)){
    // les écrans d'après le départ, un par un (pas pendant une ouverture : elle a sa propre caméra)
    const cx = camX, px = prevCamX, vx = Math.min(cx + DECOR.vue * W * 0.9, room.w - W), loin = DECOR.long && state === 'play' && DECOR.vue > 0 && vx > cx;
    if(loin) camX = prevCamX = vx;
    const f = fade; fade = 1; try{ render(1); } finally { fade = f; camX = cx; prevCamX = px; }   // toute la scène sous le noir : blocs, ennemis, lueurs…
    DECOR.calme = PL_BAKE_N === 0 ? DECOR.calme + 1 : 0;
    if(DECOR.long){
      if(DECOR.vue >= 0 && PL_BAKE_N === 0) DECOR.vue = DECOR.vue < DECOR_VUES && ms < 2000 ? DECOR.vue + 1 : -1;
      DECOR.suite = DECOR.vue < 0 && PL_BAKE_N === 0 && DECOR.dt < 21 ? DECOR.suite + 1 : 0;
      // Firefox a tout passé au processeur (images de 60 ms) : tout est refait tout de suite, sous le noir (14), même s'il y a eu une remise à neuf peu avant
      DECOR.lent = DECOR.dt > 30 ? DECOR.lent + 1 : 0;
      if(!DECOR.neuve && (DECOR.lent >= 7 || (ms > 1500 && !DECOR.suite))){ DECOR.neuve = true; toutNeuf(true); }
      if(DECOR.suite >= DECOR_SUITE && ms >= DECOR_MIN){ DECOR.t0 = 0; clearPresses(); } else decorChargement(ms);   // une touche martelée ici ne passe pas l'ouverture
    } else if(DECOR.calme >= 2 && (DECOR.dt < 22 || DECOR.calme >= 4)) DECOR.t0 = 0;
  } else { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = '#0d0820'; ctx.fillRect(0, 0, canvas.width, canvas.height); if(DECOR.long) decorChargement(ms); }
  return true;
}
