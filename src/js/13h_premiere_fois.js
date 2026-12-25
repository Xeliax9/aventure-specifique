// =====================================================================
//  v0.10.01 : LE DÉBUT DU JEU, à chaque lancement tant que la salle 1-1 n'est pas finie (save.salle1)
//    PREMIERE       6 s, d'un seul trait : le ciel et les crédits, la caméra descend sur les Plaines la nuit,
//                   XELIAX arrive en courant avec sa ficelle et la pose sur son coussin
//    TITLE_SCREEN   le titre s'écrit au-dessus de lui, avec le bouton « Jouer » (et Paramètres, dans le coin)
//    PREM_DEPART    « Jouer » : il s'endort à côté de sa ficelle, l'écran s'éteint, l'ouverture du chapitre 1 commence
//  Une touche, un clic ou un bouton de manette passe la scène et mène au titre. Ensuite : 13h_demarrage.js.
//  « Animations réduites » : les crédits puis le titre, en fondu, sans caméra ni course.
//  Tout est fait avec ce qui existe : le décor de l'écran titre, drawHero, la ficelle, le coussin de l'ouverture (12b).
// =====================================================================
const PREMIERE = 'PREMIERE', PREM_DEPART = 'PREM_DEPART';
const PREM_T = {pan0:128, pan1:236, court:200, fin:346};   // en pas du moteur (1/60 s)
const PREM_LANCE = 30;                    // la ficelle vole de sa main au coussin : 0,5 s
const PREM_NUIT = 74;                     // de « Jouer » au noir : 1,2 s
const PREM_X = 286, PREM_SC = 1.9;
const PREM_JOUER = {label:'Jouer', y:309, h:38, i:0}, PREM_REGL = {x:W - 112, y:H - 33, w:100, h:22};
const PREM = {t:0, x:-100, px:-100, vx:0, h:0, ph:0, vh:0, lance:0, sel:0, fondu:false, credits:0, mx:0, my:0, vu:999};

// à chaque lancement tant que la salle 1-1 n'est pas finie (demande de l'utilisateur) : save.salle1 est posé quand XELIAX en
// passe la porte (updateExit, 05) ; une sauvegarde d'avant ce champ se reconnaît à ce qui est plus loin dans le jeu
const debutNeuf = () => !save.salle1 && !(save.unlocked > 1) && !save.bestCh.some(b => b != null) && !(save.resume && save.resume[0] && save.resume[0].ri > 0);
// une sauvegarde d'avant salle1 : on l'écrit tout de suite, sinon la trace (la reprise) pouvait disparaître (game over, chapitre
// recommencé) et la scène revenait à quelqu'un qui avait passé la porte
if(!save.salle1 && !debutNeuf()) save.salle1 = true;
function premStart(){
  Object.assign(PREM, {t:0, x:-100, px:-100, vx:0, h:0, ph:0, vh:0, lance:0, sel:0, fondu:false, credits:0, mx:menu.mx, my:menu.my, vu:999});
}
const premPose = () => PREM.lance >= PREM_LANCE;   // la ficelle est sur le coussin
// préparer la suite seulement quand rien ne bouge à l'écran (introPrepare, 13h_demarrage.js)
const premCalme = () => INTRO.phase === PREMIERE ? INTRO.t > 34 && INTRO.t < PREM_T.pan0 - 8 : INTRO.phase === TITLE_SCREEN && INTRO.t > 90;
// le décor d'avance, avec le coussin vide puis plein : rien à peindre pendant la descente de la caméra ni quand la ficelle se pose
function premPrepare(){ introOffscreen(() => { for(const v of [true, false]) drawTitleDecor(INTRO.t, 0, v, () => {}); drawHero(INTRO.hero, 100, 100, PREM_SC, {ficelle:true}); }); }
// un bruit seulement si le joueur a déjà fait un geste : sinon le navigateur les garderait et les jouerait tous d'un coup
const premSon = f => { if(ac && ac.state === 'running') f(); };

function premTitre(passe){
  if(passe){   // scène passée : tout est déjà en place
    PREM.fondu = true; PREM.credits = INTRO.phase === PREMIERE ? premCredits() : 0;
    INTRO.hero = makeCharAnim(); PREM.x = PREM.px = PREM_X; PREM.vx = 0; PREM.h = PREM.ph = 0; PREM.lance = PREM_LANCE;
  }
  INTRO.cam0 = PREM_T.fin;
  bakedFree('titreButteV');
  introGo(TITLE_SCREEN);
}
function updatePremiere(){
  const t = ++INTRO.t, p = INTRO.phase, h = INTRO.hero;
  PREM.px = PREM.x; PREM.ph = PREM.h;
  if(p === PREMIERE){
    if(t === 60) initAudio(true);
    if(REDUCED){ if(t >= PREM_T.pan0 + 24) premTitre(true); return; }
    if(t < PREM_T.court) return;
    // il arrive vite, court, freine devant le coussin, puis lance la ficelle dessus d'un petit saut
    const d = PREM_X - PREM.x;
    PREM.vx = PREM.x < 34 ? 7.5 : d > 26 ? Math.max(4, PREM.vx * 0.965) : d > 0.4 ? Math.max(0.35, d * 0.15) : 0;
    PREM.x = PREM.vx ? Math.min(PREM_X, PREM.x + PREM.vx) : PREM_X;
    if(PREM.vx === 0 && PREM.lance < PREM_LANCE){
      if(++PREM.lance === 1){ PREM.vh = 2.5; setFace(h, 'open', 74); }
      if(PREM.lance === PREM_LANCE){ PREM.vh = 1.9; h.wobV += 0.3; premSon(() => SFX.bloop()); }   // elle est posée : il saute de joie
    }
    if(t >= PREM_T.fin) premTitre(false);
  }
  if(PREM.vh || PREM.h > 0){ PREM.h += PREM.vh; PREM.vh -= 0.27; if(PREM.h <= 0){ PREM.h = PREM.vh = 0; } }
  if(p === PREM_DEPART){
    if(t === 1) setFace(h, 'o', 22);   // il bâille, se tasse, ferme les yeux
    const q = REDUCED ? 0 : easeInOutCubic(clamp((t - 12) / 22, 0, 1));
    h.sx = 1 + 0.1 * q; h.sy = 1 - 0.24 * q;
    if(t > 20) h.blinkP = 0.55;
    stepCharAnim(h, {vx:0, vy:0, onGround:true, facing:1, sleep:t > 12});
    if(t >= PREM_NUIT) premOuverture();
    return;
  }
  // il regarde sa ficelle ; si la souris bouge, il la suit des yeux
  if(PREM.mx !== menu.mx || PREM.my !== menu.my){ PREM.mx = menu.mx; PREM.my = menu.my; PREM.vu = 0; } else PREM.vu++;
  TITLE_LOOK.x = 0.85; TITLE_LOOK.y = 0.3;
  if(p === TITLE_SCREEN && PREM.vu < 200){ const dx = menu.mx - PREM_X, dy = menu.my - 258, l = Math.max(60, Math.hypot(dx, dy)); TITLE_LOOK.x = dx / l * 0.95; TITLE_LOOK.y = dy / l * 0.95; }
  stepCharAnim(h, {vx:PREM.vx, vy:PREM.h > 0 ? -PREM.vh * 2 : 0, onGround:PREM.h <= 0, facing:1, look:PREM.vx > 1 ? undefined : TITLE_LOOK, wave:p === TITLE_SCREEN && INTRO.t < 110});
}

// ---------------------------------------------------------------- clavier, souris, manette
const premSur = (b, x, y) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
const PREM_ZONE = {x:W / 2 - HOME_BW / 2, y:PREM_JOUER.y, w:HOME_BW, h:PREM_JOUER.h + 5};
// la souris est sur un bouton du premier titre (le curseur change, 14)
function premOver(x, y){
  if(state !== 'intro' || !INTRO.prem || INTRO.phase !== TITLE_SCREEN) return false;
  const i = premSur(PREM_ZONE, x, y) ? 0 : premSur(PREM_REGL, x, y) ? 1 : -1;
  if(i >= 0 && i !== PREM.sel) PREM.sel = i;
  return i >= 0;
}
function premPress(x, y){   // sans x : une touche ou un bouton de manette
  if(INTRO.phase === PREMIERE){
    if(INTRO.t < 20) return false;
    premTitre(true); return true;
  }
  if(INTRO.phase !== TITLE_SCREEN || INTRO.t < TITLE_READY) return false;
  if(x !== undefined && !premOver(x, y)) return false;
  if(PREM.sel === 1) premReglages(); else premJouer();
  return true;
}
function premKey(k){
  if(INTRO.phase === PREMIERE) return (k.length === 1 || INTRO_ANY.has(k)) && premPress();
  if(INTRO.phase !== TITLE_SCREEN) return false;
  if(k.startsWith('arrow') || k === 'tab'){ PREM.sel = 1 - PREM.sel; SFX.menu(); return true; }
  return (k === ' ' || k === 'enter') && premPress();
}
function premJouer(){
  initAudio(); SFX.ouverture();
  canvas.style.cursor = '';
  introGo(PREM_DEPART);
}
// Paramètres : l'accueil habituel s'ouvre, déjà sur cette page
function premReglages(){
  canvas.style.cursor = '';
  introOpen();
  INTRO.prem = false; menu.page = 'settings'; menu.sel.settings = 0;
}
function premOuverture(){
  introFree(); introGo(MAIN_MENU); INTRO.prem = false; INTRO.file = null;
  menu.page = 'home'; menu.from = null; menu.t = 1; menu.splash = null;
  fade = fadeDir = 0;
  OP.titreVu = true; playChapter(0);
}

// ---------------------------------------------------------------- dessin
function premCredits(){   // la même apparition que les crédits habituels ; ils s'effacent quand la caméra descend
  const t = INTRO.t;
  return t < INTRO_IN ? easeOutCubic(t / INTRO_IN) : 1 - easeInCubic(clamp((t - PREM_T.pan0) / 24, 0, 1));
}
function premHero(){
  if(INTRO.phase === PREMIERE && INTRO.t < PREM_T.court) return;   // pas encore arrivé
  const gx = PREM_X, sol = x => titleGround(x), x = lerp(PREM.px, PREM.x, ALPHA), y = sol(x) - lerp(PREM.ph, PREM.h, ALPHA);
  ctx.fillStyle = 'rgba(3,5,14,0.5)'; ctx.beginPath(); ctx.ellipse(x - 13, sol(x) + 2.5, 31 - clamp(PREM.h * 0.4, 0, 9), 3.6, -0.03, 0, TAU); ctx.fill();
  drawHero(INTRO.hero, x, y, PREM_SC, {ficelle:PREM.lance === 0});
  if(INTRO.phase === PREM_DEPART && !REDUCED) for(let i = 0; i < 2; i++){   // les « z » de l'ouverture
    const q = (INTRO.t - 1 + ALPHA - 26 - i * 16) / 52;
    if(q > 0 && q < 1){ ctx.save(); ctx.globalAlpha *= Math.sin(q * Math.PI); txt('z', x + 14 + q * 16, y - 56 - q * 34, 11 + q * 9, PAL.creme, 700); ctx.restore(); }
  }
  // la ficelle en l'air, un tour sur elle-même
  if(PREM.lance > 0 && !premPose()){
    const q = clamp((PREM.lance - 1 + ALPHA) / PREM_LANCE, 0, 1), x0 = gx + 58, y0 = sol(gx) - 40, x1 = 352, y1 = sol(352) - 11.8;
    const s = lerp(1.24, 0.92, q);
    ctx.save(); ctx.translate(lerp(x0, x1, q), lerp(y0, y1, q) - Math.sin(q * Math.PI) * 30); ctx.scale(s, s);
    drawFicelle(0, 0, 40, lerp(-0.45, TAU - 0.05, q), false, 6.5); ctx.restore();
  }
}
function drawPremiere(seam = false){
  const p = INTRO.phase, t = INTRO.t;
  if(p === PREMIERE){
    const lift = REDUCED ? 1 : 1 - easeInOutCubic(clamp((t - 1 + ALPHA - PREM_T.pan0) / (PREM_T.pan1 - PREM_T.pan0), 0, 1));
    drawTitleDecor(t, lift, !premPose(), premHero);
    const a = premCredits();
    ctx.save(); ctx.translate(0, (lift - 1) * 90); drawBootText(a, t); ctx.restore();
    const nuit = REDUCED ? Math.max(1 - t / 20, (t - PREM_T.pan0) / 24) : 1 - easeOutCubic(clamp(t / 40, 0, 1));
    if(nuit > 0.003){ ctx.save(); ctx.globalAlpha = clamp(nuit, 0, 1); ctx.fillStyle = PAL.nuit; ctx.fillRect(-20, -20, W + 40, H + 40); ctx.restore(); }
    return;
  }
  const ga = ctx.globalAlpha, dep = p === PREM_DEPART, a = dep ? 1 - clamp(t / 14, 0, 1) : 1, tt = dep ? 200 : t;
  drawTitleDecor(dep ? PREM.t + t : t, 0, false, premHero);
  if(!dep) PREM.t = t;
  if(a > 0){ ctx.save(); ctx.globalAlpha = ga * a; drawTitleTexte(tt, seam); if(!seam) premBoutons(tt); ctx.restore(); }
  if(PREM.fondu && !dep){
    drawTitleNuit(t);
    if(PREM.credits > 0 && t < 12){ ctx.save(); ctx.globalAlpha = 1 - t / 12; ctx.fillStyle = PAL.nuit; ctx.fillRect(-20, -20, W + 40, H + 40); drawBootText(PREM.credits, 999); ctx.restore(); }
  }
  if(dep){ const n = easeInOutCubic(clamp((t - 1 + ALPHA - 44) / (PREM_NUIT - 48), 0, 1)); if(n > 0){ ctx.save(); ctx.globalAlpha = n; ctx.fillStyle = '#0d0820'; ctx.fillRect(-20, -20, W + 40, H + 40); ctx.restore(); } }
}
function premBoutons(t){
  const k = REDUCED ? 1 : easeOutCubic(clamp((t - 58) / 20, 0, 1));
  if(k <= 0) return;
  // le même bouton « Jouer » que l'accueil (drawHomeButton), au milieu
  const it = menu.introT, sel = menu.sel.home; menu.introT = 400; menu.sel.home = PREM.sel ? 1 : 0;
  ctx.save(); ctx.globalAlpha *= k; ctx.translate(W / 2 - HOME_X, (1 - k) * 14); drawHomeButton(PREM_JOUER, 0, false); ctx.restore();
  menu.introT = it; menu.sel.home = sel;
  ctx.save(); ctx.globalAlpha *= k;
  if(PREM.sel === 0) keycap(capKey('Espace'), W / 2 + HOME_BW / 2 + 14, PREM_JOUER.y + 24);
  const B = PREM_REGL, on = PREM.sel === 1;
  hardShadow(B.x, B.y, B.w, B.h, 6, 2.5);
  rr(B.x, B.y, B.w, B.h, 6); ctx.fillStyle = on ? PAL.prune2 : PAL.prune; ctx.fill();
  ctx.strokeStyle = on ? PAL.jaune : 'rgba(243,234,214,0.18)'; ctx.lineWidth = on ? 1.8 : 1; ctx.stroke();
  txt('Paramètres', B.x + B.w / 2, B.y + 15.5, 13, on ? PAL.jaune : PAL.creme, 600);
  if(!document.fullscreenElement && window.innerHeight < screen.height - 2) txt('F11 pour le plein écran', 12, H - 14, 11, PAL.texte2, 500, 'left');
  ctx.restore();
}
