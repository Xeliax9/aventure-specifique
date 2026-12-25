// =====================================================================
//  LE DÉFI FINAL (v0.10.01) : après la fin de la saison 2 et ses résultats, tous les monstres et les amis attendent XELIAX pour
//  un dernier parcours, le bonus « Les Étoiles ». Une page l'annonce (drawDefi, dans l'état 'win'), puis, pendant tout le
//  parcours, ils l'encouragent depuis des tribunes accrochées dans le décor (drawTribunes, entre le fond et le monde : on
//  ne peut ni les toucher ni les prendre pour un danger).
//  Chaque personnage est peint une seule fois (DEFI_SPR), puis sautille : une image posée par personnage et par image.
// =====================================================================
const DEFI_CH = CHAPTERS.findIndex(c => c.bonus);
const DEFI_BOSS = {   // champs lus par les dessins des boss, comme dans leur démonstration (demoBoss, 13b)
  slime:{w:64, h:48}, swoop:{w:56, h:40}, arena:{w:40, h:40}, gecko:{w:40, h:40, state:'crawl'}, yeti:{w:52, h:54}, magpie:{w:48, h:40, state:'perch', lost:true},
};
const DEFI_AMIS = ['farine', 'gaston', 'olivia', 'levain'];
const DEFI_SPR = new Map(), DEFI_BOX = 120, DEFI_PIED = 96;   // côté de l'image, hauteur des pieds dedans
// l'image d'un personnage, peinte au premier besoin (une par image au plus : `budget`)
let DEFI_AT = -1;
toilesGardees(() => DEFI_SPR.clear());
function defiSpr(qui, k){
  k = Math.max(1.2, Math.ceil(k * 4) / 4);
  const id = qui + '|' + k; let c = DEFI_SPR.get(id);
  if(c !== undefined) return c;
  if(DEFI_AT === frame) return null;
  DEFI_AT = frame;
  if(DEFI_SPR.size > 40) DEFI_SPR.clear();
  c = document.createElement('canvas'); c.width = c.height = Math.ceil(DEFI_BOX * k);
  // les dessins lisent des variables du jeu et tirent parfois au hasard : tout est rendu tel quel (les robots rejouent la partie)
  const keep = {ctx, boss, hasard:Math.random}; let ok = true;
  ctx = toileCtx(c); ctx.setTransform(k, 0, 0, k, 0, 0); Math.random = () => 0.5;
  try{
    if(DEFI_BOSS[qui]){
      const b = Object.assign({mode:qui, alive:true, appear:1, phase:1, hp:3, maxHp:3, inv:0, hitT:0, t:0, face:1, state:'hover', side:-1, rdir:1, cdir:1, shotsLeft:3, shots:0,
        shL:0, shR:0, stT:120, fireT:90, hopT:60, hops:0, spin:0, squash:0, onGround:true, enrage:1, warn:[], vx:0, vy:0, lost:false, tx:0, ty:0}, DEFI_BOSS[qui]);
      b.x = DEFI_BOX / 2 - b.w / 2; b.y = DEFI_PIED - b.h;
      boss = b;
      if(qui === 'slime') drawSlime(b); else if(qui === 'swoop') drawSwoop(b); else if(qui === 'gecko') drawGecko(b);
      else if(qui === 'yeti') drawYeti(b); else if(qui === 'magpie') drawMagpie(b); else bossLeger(b);
    } else drawNpc({who:qui, t:0, blink:0, near:0}, DEFI_BOX / 2, DEFI_PIED, 1.15, true, 1);
  } catch(e){ ok = false; }
  finally { ({ctx, boss} = keep); Math.random = keep.hasard; }
  if(!ok) c = false;
  DEFI_SPR.set(id, c);
  return c;
}
// un personnage qui encourage, pieds en (x, y) ; n : son décalage, vif : 0 à 1 (il saute plus haut)
function defiPerso(qui, x, y, s, n, vif, sens = 1){
  const m = ctx.getTransform(), c = defiSpr(qui, Math.hypot(m.a, m.b) * s); if(!c) return;
  const t = REDUCED ? 0 : frame * 0.11 + n * 1.9, saut = Math.abs(Math.sin(t)), sol = 1 - clamp(saut * 3, 0, 1);
  ctx.save(); ctx.translate(x, y - saut * (5 + vif * 7) * s); ctx.rotate(Math.sin(t) * 0.07);
  ctx.scale(s * sens * (1 + sol * 0.07), s * (1 - sol * 0.09));
  ctx.drawImage(c, -DEFI_BOX / 2, -DEFI_PIED, DEFI_BOX, DEFI_BOX); ctx.restore();
}
const defiListe = [...Object.keys(DEFI_BOSS), ...DEFI_AMIS];

// ---- les tribunes, pendant le parcours
const TRIB = [
  {t:'Allez XELIAX !', q:['slime', 'farine', 'gecko']},
  {t:'Plus vite !', q:['swoop', 'gaston', 'yeti']},
  {t:'Pas de miettes !', q:['magpie', 'olivia', 'arena']},
  {t:'On est tous là !', q:['yeti', 'levain', 'slime']},
];
// une tribune : le plancher et les poteaux (arriere), puis la rambarde et sa banderole (devant les personnages) ; cachée en image
function tribPiece(id, x, y, w, h, dessin){ cachedSkin('tribune' + id, '1', x, y, w, h, 6, dessin); }
function drawTribune(n, x, y, vif){
  const T = TRIB[n], L = 168;
  tribPiece('Dos', x - L / 2, y - 62, L, 92, () => {
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = '#2b2140'; ctx.beginPath(); ctx.moveTo(-L / 2 + 6, 8); ctx.lineTo(L / 2 - 6, 8); ctx.lineTo(L / 2 - 40, 26); ctx.lineTo(-L / 2 + 40, 26); ctx.closePath(); ctx.fill();   // la coque
    ctx.fillStyle = '#4a3626'; for(const s of [-1, 1]) ctx.fillRect(s * (L / 2 - 6) - 2, -58, 4, 66);
    ctx.strokeStyle = '#8f7fb0'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-L / 2 + 6, -56); ctx.quadraticCurveTo(0, -38, L / 2 - 6, -56); ctx.stroke();
    for(let i = 0; i < 9; i++){   // fanions
      const u = (i + 0.5) / 9, a = lerp(-L / 2 + 6, L / 2 - 6, u), b = -56 + 36 * u * (1 - u);
      ctx.fillStyle = [PAL.mie, PAL.tomate, PAL.oliveClair][i % 3]; ctx.beginPath(); ctx.moveTo(a - 5, b); ctx.lineTo(a + 5, b); ctx.lineTo(a, b + 9); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  });
  T.q.forEach((q, i) => defiPerso(q, x + (i - 1) * 48, y + 4, 0.78, n * 3 + i, vif, i === 2 ? -1 : 1));
  tribPiece('Devant' + n, x - L / 2, y - 8, L, 26, () => {
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = '#3a2c4e'; ctx.fillRect(-L / 2 + 2, -7, L - 4, 4); 
    ctx.fillStyle = '#a99cb4'; ctx.fillRect(-L / 2 + 10, -4, L - 20, 19); ctx.fillStyle = 'rgba(43,33,64,0.25)'; ctx.fillRect(-L / 2 + 10, 12, L - 20, 3);   // la banderole
    txt(T.t, 0, 10, 13, '#2b2140', 700);
    ctx.restore();
  });
}
function drawTribunes(cx, cy){
  if(!isSpeedrun() || !room || (state !== 'play' && state !== 'pause')) return;
  const pas = 470, f = 0.55, by = (room.h - H - cy) * 0.55, haut = 300;
  const vif = clamp((player.x / Math.max(1, room.w)) * 0.6 + (rIndex / 2) * 0.4, 0, 1);   // plus il approche de la fin, plus ils s'emballent
  for(let r = 0; r * haut <= (room.h - H) * 0.55 + haut; r++){
    const y = 232 + by - r * haut; if(y < -40 || y > H + 80) continue;
    for(let k = Math.floor((cx * f - 100) / pas); k * pas - cx * f < W + 100; k++){
      const x = k * pas - cx * f + 330 + (r & 1 ? 200 : 0) + rIndex * 60;
      if(x < -90 || x > W + 90) continue;
      ctx.save(); ctx.translate(x, y + Math.sin(frame * 0.02 + k) * 2); ctx.scale(0.84, 0.84);   // plus petites que le monde : on voit qu'elles sont loin
      drawTribune(((k + r * 2 + rIndex) % 4 + 4) % 4, 0, 0, vif); ctx.restore();
    }
  }
}

// ---- l'annonce, après les résultats de la saison 2
const defiAnnonce = () => !!(clearInfo && clearInfo.defi);
function ouvreDefi(){ clearInfo.defi = true; clearInfo.bonusNew = false; stateT = 0; SFX.power(); }
function lanceDefi(){ SFX.menu(); newRun(DEFI_CH); }
function quitteDefi(){ toMenu(); goPage('credits', 1); }
function drawDefi(){
  const t = stateT, e = d => easeOutCubic(clamp((t - d) / 22, 0, 1));
  skyFill('defi', ['#0b0a26', '#2a1c58', '#6a3a78']);
  for(let i = 0; i < 46; i++){ ctx.globalAlpha = 0.35 + 0.45 * Math.abs(Math.sin(frame * 0.02 + i * 2.1)); ctx.fillStyle = '#fff3d0'; ctx.fillRect(hash(i * 3 + 1) * W, hash(i * 7 + 2) * 190, 1.6, 1.6); }
  ctx.globalAlpha = 1;
  // tous les personnages sur deux rangs, XELIAX devant
  const L = defiListe, grands = L.slice(0, 6), amis = L.slice(6);
  ctx.fillStyle = '#1b1338'; ctx.fillRect(0, 262, W, H - 262); ctx.fillStyle = '#4b3470'; ctx.fillRect(0, 262, W, 2);
  grands.forEach((q, i) => { const k = e(14 + i * 5); if(k > 0) defiPerso(q, 70 + i * 100, 262 + (1 - k) * 90, 1.05, i, 0.5, i > 2 ? -1 : 1); });
  ctx.fillStyle = '#120c28'; ctx.fillRect(0, 306, W, H - 306); ctx.fillStyle = '#3a2860'; ctx.fillRect(0, 306, W, 2);
  amis.forEach((q, i) => { const k = e(40 + i * 5); if(k > 0) defiPerso(q, [110, 208, 432, 530][i], 306 + (1 - k) * 90, 0.95, i + 7, 0.3, i > 1 ? -1 : 1); });
  drawHero(uiHero, W / 2, 306, 1.5, {});
  const k = e(4);
  ctx.save(); ctx.globalAlpha = k; ctx.translate(0, (1 - k) * -14);
  heading('Le défi final', W / 2, 62, 40, PAL.creme);
  txt('Un dernier parcours contre la montre. Et cette fois, tout le monde est avec toi !', W / 2, 90, 14, PAL.creme, 600);
  ctx.restore();
  if(t >= 45) promptLine([{key:'Espace'}, {text:'relever le défi'}, {gap:14}, {key:'Échap'}, {text:'plus tard'}], 342, PAL.creme);
}
