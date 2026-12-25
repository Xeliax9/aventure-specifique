// =====================================================================
//  LA COULEUR OR (v0.10.01, demande de l'utilisateur) : la récompense de la saison 1. Au premier retour au menu après
//  la fin (save.orDue, posé par chapterClear), une bobine de fil d'or tombe sur la scène, son fil s'enroule autour de
//  XELIAX, et il en sort tout en or. Jouée une seule fois (save.orVu) ; Espace : porter la couleur, Échap : plus tard.
// =====================================================================
const OR_BOB = 26, OR_FIL = 62, OR_ECLAT = 172, OR_PRET = 214, OR_OUT = 22;
const OR_X = W / 2, OR_SOL = 252, OR_HERO = makeCharAnim();
const orSkin = () => SKINS.find(s => s.id === 'or');
const orDu = () => !demoOn() && !!save.orDue && !save.orVu;
const orPart = o => menu.or.parts.push(Object.assign({vx:0, vy:0, g:0, life:50, max:50, rot:0, vr:0, s:3}, o));

function updateOr(){
  const R = menu.or;
  if(!R){
    if(state === 'title' && (menu.page === 'chapters' || menu.page === 'home') && menu.t >= 1 && fadeDir <= 0 && !menu.reveal && !menu.pauseKeys && !menu.splash && orDu()){
      save.orVu = true; delete save.orDue; persist();
      menu.or = {t:0, out:-1, parts:[], toast:toast.t > 0 ? {text:toast.text, t:Math.max(toast.t, 160)} : null};
      toast.t = 0; menu.drag = null; menu.down = null;
      if(REDUCED) menu.or.t = OR_ECLAT - 1;
    }
    return;
  }
  if(state !== 'title'){ menu.or = null; return; }
  const t = ++R.t;
  if(R.out >= 0 && ++R.out >= OR_OUT){ menu.or = null; if(R.toast) showToast(R.toast.text, R.toast.t); return; }
  if(t === 8) tone(1200, 0.4, 'sine', 0.03, 420);                                    // la bobine tombe
  if(t === OR_BOB){ SFX.thud(); addShake(4); for(let i = 0; i < 10; i++) orPart({x:OR_X + 96, y:OR_SOL, vx:(fxR() - 0.5) * 3, vy:-fxR() * 1.4, g:0.05, col:'#d8c4a0', s:2.4, life:28, max:28}); }
  if(t >= OR_FIL && t < OR_ECLAT - 14 && (t - OR_FIL) % 16 === 0) tone(392 * Math.pow(1.122, (t - OR_FIL) / 16), 0.16, 'triangle', 0.045);   // le fil monte, les notes aussi
  if(t === OR_ECLAT - 12) tone(140, 0.2, 'sine', 0.06, 90);
  if(t === OR_ECLAT){
    SFX.power(); SFX.key(); addShake(7); endTune([523, 659, 784, 1047, 1319, 1568], 0.085, 'triangle', 0.05);
    for(let i = 0; i < 54; i++){ const a = fxR() * TAU, v = 1.2 + fxR() * 4.4;
      orPart({x:OR_X, y:OR_SOL - 44, vx:Math.cos(a) * v, vy:Math.sin(a) * v - 1.2, g:0.07, star:i % 3 === 0, col:['#ffd85a', '#fff3c4', '#e0a020'][i % 3], s:2 + fxR() * 2.4, rot:fxR() * TAU, vr:(fxR() - 0.5) * 0.2, life:50 + fxR() * 34, max:84}); }
    OR_HERO.hop = 1; OR_HERO.wobV += 0.9; setFace(OR_HERO, 'open', 60);
  }
  if(t > OR_ECLAT + 20 && t % 11 === 0 && R.out < 0) orPart({x:OR_X + (fxR() - 0.5) * 130, y:OR_SOL - 14 - fxR() * 92, star:true, vy:-0.12, col:'#fff3c4', s:2 + fxR() * 2, life:34, max:34});
  const serre = t > OR_FIL && t < OR_ECLAT;
  stepCharAnim(OR_HERO, {vx:0, vy:0, onGround:true, facing:1, cheer:t > OR_ECLAT + 6 && t < OR_ECLAT + 150,
    look:t < OR_FIL ? {x:0.9, y:t < OR_BOB ? -0.8 : 0.5} : serre ? {x:Math.cos(t * 0.16), y:Math.sin(t * 0.16) * 0.6} : undefined});
  if(serre && t > OR_ECLAT - 30){ OR_HERO.sx = 0.94 + Math.sin(t * 1.4) * 0.015; OR_HERO.sy = 1.05; }
  for(const p of R.parts){ p.vy += p.g; p.x += p.vx; p.y += p.vy; p.vx *= 0.975; p.rot += p.vr; p.life--; }
  R.parts = R.parts.filter(p => p.life > 0);
}
// Espace / clic sur « Porter l'or » (oui), Échap / « Plus tard » (non)
function orPress(oui){
  const R = menu.or;
  if(!R || R.out >= 0) return;
  if(R.t < OR_PRET){ if(R.t > 60 && R.t < OR_ECLAT - 1) R.t = OR_ECLAT - 1; return; }   // pressé : on saute à l'éclat, jamais la récompense
  R.out = 0;
  if(oui){ setSetting('skin', 'or'); voixDit('couleur'); SFX.key(); R.toast = R.toast || {text:'XELIAX est tout en or.', t:140}; }
  else { SFX.menu(); R.toast = R.toast || {text:'L\'or t\'attend dans Paramètres, Couleur de XELIAX.', t:200}; }
}
const OR_BTN = [{x:W / 2 - 126, w:140}, {x:W / 2 + 24, w:102}];
function orPointer(x, y){ if(menu.or.t < OR_PRET){ orPress(true); return; } if(y < 303 || y > 337) return; OR_BTN.forEach((b, i) => { if(x >= b.x && x <= b.x + b.w) orPress(i === 0); }); }

// un tour de fil devant (avant = vrai) ou derrière XELIAX ; k = sa part déjà enroulée
function orTour(i, k, avant){
  const cy = OR_SOL - 16 - i * 11, rx = 43 + Math.sin(i * 2.1) * 4, ry = 8.5, a0 = avant ? 0 : Math.PI, long = clamp(k * 2 - (avant ? 0 : 1), 0, 1);
  if(long <= 0) return;
  for(const [c, w] of [['#5a3a00', 4.4], ['#f0b429', 2.8], ['#fff0b0', 0.9]]){
    ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.ellipse(OR_X, cy, rx, ry, -0.07, a0, a0 + Math.PI * long); ctx.stroke();
  }
}
function drawOr(){
  const R = menu.or; if(!R) return;
  const t = R.t, vis = 1 - (R.out >= 0 ? easeInOutCubic(R.out / OR_OUT) : 0), ea = (a, b) => clamp((t - a) / (b - a), 0, 1), fait = t >= OR_ECLAT;
  ctx.save();
  ctx.globalAlpha = vis * ea(0, 20) * 0.9; ctx.fillStyle = '#0a061c'; ctx.fillRect(-20, -20, W + 40, H + 40);
  ctx.globalAlpha = vis * ea(4, 22);
  // la scène de bois et le faisceau du projecteur (des formes nettes, gardées en image)
  bakedBack('orScene', 0, 0, W, H, 0, 0, 0, () => {
    const f = ctx.createLinearGradient(0, 40, 0, OR_SOL); f.addColorStop(0, 'rgba(255,226,150,0.02)'); f.addColorStop(1, 'rgba(255,226,150,0.17)');
    ctx.fillStyle = f; ctx.beginPath(); ctx.moveTo(OR_X - 26, -4); ctx.lineTo(OR_X + 26, -4); ctx.lineTo(OR_X + 142, OR_SOL + 4); ctx.lineTo(OR_X - 142, OR_SOL + 4); ctx.fill();
    ctx.fillStyle = PAL.ombre; ctx.beginPath(); ctx.ellipse(OR_X, OR_SOL + 17, 158, 21, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#4a2c18'; ctx.beginPath(); ctx.ellipse(OR_X, OR_SOL + 11, 154, 20, 0, 0, TAU); ctx.fill(); ctx.fillRect(OR_X - 154, OR_SOL + 3, 308, 8);
    const g = ctx.createRadialGradient(OR_X, OR_SOL, 10, OR_X, OR_SOL, 154); g.addColorStop(0, '#d09a5c'); g.addColorStop(0.6, '#9a6636'); g.addColorStop(1, '#6b4224');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(OR_X, OR_SOL + 3, 154, 20, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#2c180c'; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = 'rgba(44,24,12,0.45)'; ctx.lineWidth = 1; for(const y of [-9, -2, 5, 12]){ const l = 154 * Math.sqrt(1 - (y / 20) * (y / 20)) - 3; ctx.beginPath(); ctx.moveTo(OR_X - l, OR_SOL + 3 + y); ctx.lineTo(OR_X + l, OR_SOL + 3 + y); ctx.stroke(); }
  });
  // la bobine : elle tombe, rebondit, puis tourne en se dévidant
  const bk = t < OR_BOB ? (t / OR_BOB) * (t / OR_BOB) : 1, reb = t > OR_BOB ? Math.abs(Math.sin((t - OR_BOB) * 0.2)) * 15 * Math.max(0, 1 - (t - OR_BOB) / 32) : 0;
  const bx = OR_X + 96, by = lerp(-20, OR_SOL + 4, REDUCED ? 1 : bk) - reb, devide = t > OR_FIL && t < OR_ECLAT;
  ctx.save(); ctx.translate(bx, by); ctx.rotate(devide ? Math.sin(t * 0.7) * 0.07 : t < OR_BOB ? (1 - bk) * 1.4 : 0); ctx.scale(1.25, 1.25);
  cachedSkin('orBobine', '1', -18, -36, 36, 39, 3, () => bobbinDraw(orSkin(), true, false));
  ctx.restore();
  // le fil : de la bobine à XELIAX, puis tour après tour
  const N = 6, q = ea(OR_FIL, OR_ECLAT - 16) * N;
  ctx.lineCap = 'round';
  if(devide){ for(let i = 0; i < N; i++) orTour(i, clamp(q - i, 0, 1), false); }
  ctx.save();
  const saut = fait && !REDUCED ? Math.sin(clamp((t - OR_ECLAT) / 26, 0, 1) * Math.PI) * 24 : 0;
  drawHero(OR_HERO, OR_X, OR_SOL + 2 - saut, 2.6, fait ? {skin:orSkin()} : {});
  ctx.restore();
  if(devide){
    for(let i = 0; i < N; i++) orTour(i, clamp(q - i, 0, 1), true);
    const iy = OR_SOL - 16 - Math.min(N - 1, Math.floor(q)) * 11, k = ea(OR_FIL - 8, OR_FIL + 4);
    for(const [c, w] of [['#5a3a00', 4], ['#f0b429', 2.4]]){ ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(bx - 8, by - 24); ctx.quadraticCurveTo(lerp(bx, OR_X + 72, k), by - 8 + Math.sin(t * 0.3) * 4, lerp(bx, OR_X + 42, k), lerp(by, iy, k)); ctx.stroke(); }
  }
  for(const p of R.parts){
    ctx.globalAlpha = vis * Math.min(1, p.life / 18); ctx.fillStyle = p.col;
    if(p.star) star(p.x, p.y, p.s * Math.min(1, p.life / 12) * 1.5, p.rot); else ctx.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s);
  }
  // l'éclat
  if(fait && t < OR_ECLAT + 14 && !REDUCED){ ctx.globalAlpha = vis * 0.8 * (1 - (t - OR_ECLAT) / 14); ctx.fillStyle = '#fff6d8'; ctx.fillRect(-20, -20, W + 40, H + 40); }
  if(fait){
    const k = ea(OR_ECLAT + 8, OR_ECLAT + 28);
    ctx.save(); ctx.globalAlpha = vis * Math.min(1, k * 2); ctx.translate(OR_X, 62); const s = REDUCED ? 1 : 0.6 + 0.4 * easeOutBack(k); ctx.scale(s, s);
    outlined('Couleur Or', 3, 3, 40, CART.shadow, CART.shadow, 6); outlined('Couleur Or', 0, 0, 40, '#ffd85a', CART.ink, 6); ctx.restore();
    ctx.globalAlpha = vis * ea(OR_ECLAT + 24, OR_ECLAT + 38); txt('Ta récompense pour avoir fini la saison 1', OR_X, 92, 15, PAL.creme, 600);
    const b = ea(OR_PRET - 8, OR_PRET + 8);
    if(b > 0){
      ctx.globalAlpha = vis * b;
      cartouche(OR_BTN[0].x, 304, OR_BTN[0].w, 32, {fill:PAL.mie || PAL.jaune, d:4}); promptLineAt([{key:'Espace'}, {text:'Porter l\'or'}], OR_BTN[0].x + OR_BTN[0].w / 2, 325, '#2c180c');
      cartouche(OR_BTN[1].x, 304, OR_BTN[1].w, 32, {d:4}); promptLineAt([{key:'Échap'}, {text:'Plus tard'}], OR_BTN[1].x + OR_BTN[1].w / 2, 325, PAL.creme);
    }
  }
  ctx.restore();
}
function promptLineAt(items, x, y, col){ ctx.save(); ctx.translate(x - W / 2, 0); promptLine(items, y, col); ctx.restore(); }
