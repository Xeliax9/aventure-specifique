
// =====================================================================
//  FIN DE LA SAISON 1 : XELIAX savoure sa ficelle… et la pie la lui vole
// =====================================================================
// t = finaleT (60 images/s) :
//   1-100 VICTOIRE et feux d'artifice, 100-190 petits sauts de joie,
//   200-275 il se calme et regarde sa ficelle (la caméra s'approche), 275-355 il l'approche lentement, 355-440 il la renifle
//   (yeux fermés), 440-485 il recule un peu (élan), 485-565 il ouvre grand la bouche et tremble d'envie, 565-583 il croque…
//   Demande du 25 décembre 2026 : scène plus longue, gros plan (finZoom), cœur qui bat de plus en plus vite et tension (SFX.fin…).
//   565 la pie surgit d'un coup (rien ne l'annonce avant), 583 elle arrache la ficelle (arrêt sur image),
//   583-605 elle remonte (« QUOI ?! »), 605-675 elle nargue XELIAX (« Chac-chac ! », clin d'œil), 675-775 elle s'envole,
//   730-840 il reste seul, tout triste (la caméra revient sur lui, une larme), 845 carton « À suivre… », STEAL_END : la touche Espace marche enfin (3 s après le titre).
const FIN = {calm:200, bring:275, sniff:355, wind:440, open:485, bite:567, swoop:565, snatch:583, hover:605, leave:675, seul:725, card:845, noir:875};
// 25 décembre 2026 (demande de l'utilisateur : pas deux fois la pie devant la lune) : le carton « À suivre… » n'existe plus que dans
// la démo ; ailleurs, fondu au noir (card → noir), puis l'annonce de la saison 2 (12d) raconte la suite
const finSuite = () => !!steal && !DEMO && chIndex === STORY_END;
// Espace ne marche qu'une fois le carton « À suivre… » affiché depuis 3 s (pas de passage en martelant la touche)
const STEAL_END = FIN.card + 55 + 180;
let finFeathers = [];

// ---- le gros plan : la caméra s'approche de XELIAX jusqu'à la bouchée, puis recule quand la pie s'en va
const FIN_ZOOM = 3.1;
let finBat = 0, finBatT = 0;   // battement de cœur : sa force (retombe à chaque image) et le temps avant le suivant
function finZoom(t){
  const k = (a, b) => easeInOutCubic(clamp((t - a) / (b - a), 0, 1));
  const S = steal;
  if(t === FIN.calm){ S.cx = player.x + player.w / 2 + player.facing * 7; S.cy = player.y + player.h - 17; }   // fixe : ses sursauts se voient
  if(t < FIN.calm || S.cx === undefined) return;
  let z = 1 + 0.9 * k(FIN.calm, FIN.bring) + 0.5 * clamp((t - FIN.bring) / (FIN.wind - FIN.bring), 0, 1) + (FIN_ZOOM - 2.4) * k(FIN.wind, FIN.bite);   // un dernier élan quand il ouvre la bouche
  z += (1.5 - FIN_ZOOM) * k(FIN.snatch + 6, FIN.hover + 14);
  z += (1.12 - 1.5) * k(FIN.leave - 6, FIN.leave + 40);
  z += (2.5 - 1.12) * k(FIN.seul, FIN.card - 10);   // seul, tout triste
  if(t >= FIN.card + 34) z = 1;                       // le carton couvre tout : plus de gros plan dessous
  z += finBat * 0.025;
  const avant = camZoom.z;
  camZoom.z = REDUCED || z < 1.002 ? 1 : z; camZoom.fx = S.cx; camZoom.fy = S.cy;
  if(avant > 1 && camZoom.z === 1) zoomRendu();
}
// ---- les bruits du suspense
function finSuspense(t){
  finBat *= 0.86;
  if(t === FIN.calm){ finBatT = 40; finBat = 0; }
  if(t >= FIN.calm && t < FIN.bite - 6 && --finBatT <= 0){
    const q = clamp((t - FIN.calm) / (FIN.bite - FIN.calm), 0, 1);
    finBatT = Math.round(lerp(52, 17, q)); finBat = 0.5 + 0.5 * q; SFX.finCoeur(0.45 + 0.55 * q);
  }
  if(t === FIN.bring) SFX.finTension(0, 1.5);
  if(t === FIN.sniff + 10) SFX.finTension(1, 1.6);
  if(t === FIN.wind + 4) SFX.finTension(2, (FIN.bite - FIN.wind - 12) / 60);   // et silence net juste avant la bouchée
  if(t === FIN.open) SFX.ting();
  if(t === FIN.snatch){ SFX.finChoc(); voixDit('oiseau', 0, 0.28); }   // le choc d'abord, puis « Mais non, l'oiseau, arrête ! »
  if(t === FIN.leave + (SET.voix ? 56 : 40)) SFX.finTriste();          // (avec la voix : quand il a fini de crier)
  // il salive, bouche grande ouverte
  if(t >= FIN.open + 14 && t < FIN.bite && (t - FIN.open) % 22 === 14)
    particles.push({x:player.x + player.w / 2 + player.facing * 7, y:player.y + player.h - 12, vx:player.facing * 0.1, vy:0.1, life:26, max:26, color:'#bfe9ff', grav:0.05, size:1.5, type:'dot'});
  // seul : les yeux mi-clos vers le sol, deux larmes
  if(t >= FIN.seul && t < FIN.card + 30) anim.lid = Math.min(0.42, (anim.lid || 0) + 0.03);
  for(const [d, c] of [[52, 1], [84, -1]]) if(t === FIN.seul + d){
    particles.push({x:player.x + player.w / 2 + c * 6 * player.facing, y:player.y + player.h - 19, vx:c * 0.12, vy:0.05, life:44, max:44, color:'#9fdcff', grav:0.03, size:1.9, type:'dot'});
    tone(980, 0.09, 'sine', 0.03, 620);
  }
}
// l'habillage : bandes noires et bords qui se resserrent, au rythme du cœur
function drawFinDrame(t){
  const q = clamp((t - FIN.calm) / 40, 0, 1);
  if(q <= 0) return;
  const f = t < FIN.snatch ? clamp((t - FIN.calm) / (FIN.open - FIN.calm), 0, 1) : Math.max(Math.max(0, 1 - (t - FIN.snatch) / 40), 0.8 * clamp((t - FIN.seul) / 70, 0, 1));
  // l'arrêt sur image du vol : un éclair bref, puis des traits de choc autour d'eux
  if(t === FIN.snatch && hitStop > 0){
    if(hitStop > 18){ ctx.fillStyle = `rgba(255,255,255,${(hitStop - 18) / 8 * 0.75})`; ctx.fillRect(0, 0, W, H); }
  }
  if(t >= FIN.snatch && t < FIN.snatch + 8 && !REDUCED){
    ctx.save(); ctx.globalAlpha = 1 - (t - FIN.snatch) / 8;
    bakedBack('finTraits', 0, 0, W, H, 0, 0, 0, () => {
      let g = 7; const h = () => { g = (g * 16807) % 2147483647; return g / 2147483647; };   // toujours le même dessin
      for(let i = 0; i < 64; i++){
        const a = i / 64 * TAU + h() * 0.08, r = 0.62 + h() * 0.28, l = 0.006 + h() * 0.016, cx = W / 2 + 30, cy = H / 2;
        ctx.fillStyle = i % 5 ? 'rgba(255,255,255,0.92)' : 'rgba(255,213,74,0.95)';
        ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * W * 0.5 * r, cy + Math.sin(a) * H * 0.62 * r);
        ctx.lineTo(cx + Math.cos(a - l) * W, cy + Math.sin(a - l) * W); ctx.lineTo(cx + Math.cos(a + l) * W, cy + Math.sin(a + l) * W); ctx.fill();
      }
    });
    ctx.restore();
  }
  ctx.save(); ctx.globalAlpha = Math.min(1, q * (0.3 + 0.55 * f) + finBat * 0.12);
  bakedBack('finVignette', 0, 0, W, H, 0, 0, 0, () => {
    const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.24, W / 2, H / 2, W * 0.52);
    g.addColorStop(0, 'rgba(8,2,12,0)'); g.addColorStop(0.55, 'rgba(8,2,12,0.55)'); g.addColorStop(1, 'rgba(8,2,12,0.92)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  });
  ctx.restore();
  const h = 26 * easeInOutCubic(q);
  ctx.fillStyle = '#000000'; ctx.fillRect(0, 0, W, h); ctx.fillRect(0, H - h, W, h);
}

// l'endroit de la ficelle dans la main / devant la bouche (repère de XELIAX : pieds en 0, face vers +x)
function finEatPos(e, tip, by){
  const w = e > 0 ? easeInOutCubic(Math.min(1, e / 0.55)) : 0;
  const x1 = 25 - 19 * e, y1 = by + 4;
  return {x:tip.x + 7 + (x1 - tip.x - 7) * w, y:tip.y - 3 + (y1 - tip.y + 3) * w, rot:-0.45 * (1 - w)};
}
// la même chose dans le monde (pour que la pie vise juste)
function finFicelleWorld(){
  const S = steal, e = S ? S.eat || 0 : 0, by = HB.cy, fx = player.facing;
  const p = finEatPos(e, {x:24, y:by - 1}, by);
  return {x:player.x + player.w / 2 + fx * p.x, y:player.y + player.h + 0.5 + p.y};
}
// la pose de XELIAX pendant la scène (passée à stepCharAnim)
function stealPose(t){
  const S = steal;
  if(!S || t < FIN.calm) return null;
  if(!S.got) return {cheer:false, eat:S.eat || 0, look:t < FIN.open ? {x:0.85, y:0.5} : {x:0.55, y:0.95}};
  if(t < FIN.leave + 60 && S.on) return {cheer:false, look:{x:clamp((S.x - player.x - player.w / 2) * player.facing / 90, -1, 1), y:-0.7}};
  if(t >= FIN.seul) return {cheer:false, sad:true, look:{x:0.35, y:1}};
  return {cheer:false};
}

function updateSteal(t){
  const S = steal, sd = player.facing;
  S.pX = S.x; S.pY = S.y;
  if(t < 100 && frame % 22 === 0) confetti(player.x + player.w / 2, player.y - 6, 10);
  if(t >= 100 && t < 190 && (t - 100) % 30 === 0 && player.onGround){
    player.vy = -6; player.onGround = false; player.standingOn = null; player.sy = 0.8; player.sx = 1.2;
    tone(660 + (t - 100) * 4, 0.08, 'triangle', 0.04); confetti(player.x + player.w / 2, player.y - 6, 6);
  }
  updateFinFeathers();
  finZoom(t); finSuspense(t);
  updateFinCard(t);   // v63 : XELIAX du carton « À suivre… »

  // ---- XELIAX savoure : il approche la ficelle, la renifle, prend son élan, ouvre grand… et croque
  if(!S.got && t >= FIN.calm){
    let e = 0;
    if(t >= FIN.bring && t < FIN.sniff) e = 0.55 * easeInOutCubic((t - FIN.bring) / (FIN.sniff - FIN.bring));
    else if(t >= FIN.sniff && t < FIN.wind) e = 0.55 + Math.sin((t - FIN.sniff) * 0.25) * 0.015;
    else if(t >= FIN.wind && t < FIN.bite) e = 0.55 - 0.15 * easeInOutCubic(Math.min(1, (t - FIN.wind) / 26)) + 0.16 * clamp((t - FIN.open) / (FIN.bite - FIN.open), 0, 1);
    else if(t >= FIN.bite) e = 0.56 + 0.44 * Math.pow(Math.min(1, (t - FIN.bite) / (FIN.snatch - FIN.bite)), 2.2);
    S.eat = e;
    if(t === FIN.calm + 10){ setFace(anim, 'smile', 90); showToast('Miam… enfin ma ficelle aux olives !', 150); }
    if(t >= FIN.sniff && t < FIN.wind){
      anim.lid = Math.min(0.85, (anim.lid || 0) + 0.06);                   // les yeux se ferment de bonheur
      if(t === FIN.sniff + 4){ tone(392, 0.5, 'sine', 0.025, 330); }
      if(t === FIN.sniff + 18){ tone(330, 0.6, 'sine', 0.025, 262); }
      if(t === FIN.sniff + 48){ tone(440, 0.5, 'sine', 0.025, 349); }
      if(t % 9 === 0){ const p = finFicelleWorld(); particles.push({x:p.x + (Math.random() - 0.5) * 16, y:p.y - 4, vx:(Math.random() - 0.5) * 0.3, vy:-0.55, life:46, max:46, color:'#fff1c8', grav:-0.004, size:2.4, type:'puff', drag:0.97}); }
    } else anim.lid = Math.max(0, (anim.lid || 0) - 0.12);
    if(t >= FIN.wind && t < FIN.open){ const k = Math.min(1, (t - FIN.wind) / 12); anim.sx = 1 + 0.07 * k; anim.sy = 1 - 0.07 * k; }
    if(t === FIN.open){ setFace(anim, 'open', FIN.snatch - FIN.open + 4); tone(523, 0.12, 'triangle', 0.035); }
    if(t >= FIN.open && t < FIN.bite){ anim.sx = 1.05 + Math.sin(t * 1.3) * 0.015; anim.sy = 0.95 - Math.sin(t * 1.3) * 0.015; }
    if(t >= FIN.bite){ const k = (t - FIN.bite) / (FIN.snatch - FIN.bite); anim.sx = 0.96; anim.sy = 1.04 + 0.04 * k; }
  }

  // ---- la pie surgit d'un coup, d'en haut devant XELIAX, droit sur la ficelle
  if(t === FIN.swoop){
    const g = finFicelleWorld();
    S.on = true; S.sc = 1.15; S.trail = []; S.beak = 0; S.legs = 0; S.wink = 0; S.say = 0;
    S.gx = g.x + sd * 10; S.gy = g.y;
    S.x0 = sd > 0 ? camX + W + 80 : camX - 80; S.y0 = Math.max(camY - 50, S.gy - 170);      // du coin haut de l'écran, devant lui
    S.x = S.x0; S.y = S.y0; S.pX = S.x; S.pY = S.y; S.face = -sd; S.ang = 0.9; S.flap = 0;
    tone(1400, 0.22, 'sawtooth', 0.03, 300); tone(90, 0.25, 'triangle', 0.05, 50);      // un « fffuit ! » soudain
  }
  if(S.on && !S.got){
    const g = finFicelleWorld(); S.gx = g.x + sd * 10; S.gy = g.y;
    const q = clamp((t - FIN.swoop) / (FIN.snatch - FIN.swoop), 0, 1), e = Math.pow(q, 1.25);
    const cx = S.gx + sd * 150, cy = S.gy - 15;
    const bx = (1 - e) * (1 - e) * S.x0 + 2 * (1 - e) * e * cx + e * e * S.gx;
    const by = (1 - e) * (1 - e) * S.y0 + 2 * (1 - e) * e * cy + e * e * S.gy;
    // inclinée vers sa trajectoire, ailes collées, puis grandes ouvertes et pattes en avant juste avant d'attraper
    const dx = 2 * (1 - e) * (cx - S.x0) + 2 * e * (S.gx - cx), dy = 2 * (1 - e) * (cy - S.y0) + 2 * e * (S.gy - cy);
    S.ang = clamp(Math.atan2(dy, Math.abs(dx) + 0.001), -0.4, 1.25) * (q > 0.8 ? 1 - (q - 0.8) * 4 : 1);
    S.wing = q < 0.75 ? 'tuck' : 'flare'; S.legs = q > 0.6 ? 1 : 0; S.beak = q > 0.7 ? 1 : 0.2;
    const o = finBeakOffset(S); S.x = bx - o.x; S.y = by - o.y;
    S.trail.push({x:S.x, y:S.y}); if(S.trail.length > 7) S.trail.shift();
    if(t === FIN.snatch){
      S.got = true; S.lost = false; S.eat = 0; S.beak = 0; S.wing = 'flap'; S.flapSpd = 0.6;
      SFX.crack(); addShake(6); setFace(anim, 'o', 150); anim.lid = 0; anim.sx = anim.sy = 1;
      hitStop = REDUCED ? 0 : 26;                          // arrêt sur image : la pie, la ficelle au bec
      player.vy = -3.5; player.onGround = false; player.standingOn = null; player.sx = 0.75; player.sy = 1.3;
      tone(1250, 0.07, 'square', 0.04, 1500); tone(1250, 0.07, 'square', 0.035, 1500, 0.1); tone(110, 0.6, 'sawtooth', 0.05, 55);
      burst(S.gx, S.gy, 8, '#ffffff', 2, 26, 0.02, 3, 'puff');
      for(let i = 0; i < 7; i++) finFeather(S.x + (Math.random() - 0.5) * 24, S.y + (Math.random() - 0.5) * 16, (Math.random() - 0.5) * 3, -1 - Math.random() * 1.5);
      S.x1 = S.x; S.y1 = S.y; S.hx = S.gx + sd * 90; S.hy = Math.max(S.gy - 50, camY + 70);
    }
  } else if(S.on && S.got){
    const k = t - FIN.snatch;
    if(t === FIN.snatch + 3){ tone(150, 0.08, 'square', 0.05, 90); popup(player.x + player.w / 2 + sd * 16, player.y - 2, 'CLAC !', '#ffffff'); }  // il croque… dans le vide
    if(t === FIN.leave + 14) showToast('La pie ! Elle a volé la ficelle aux olives !', 72);   // v63 : fini avant le carton (avant : par-dessus)
    if(t < FIN.hover){
      // elle remonte en chandelle, ailes battantes, encore tournée vers lui
      const q = easeOutCubic(k / (FIN.hover - FIN.snatch));
      S.x = S.x1 + (S.hx - S.x1) * q; S.y = S.y1 + (S.hy - S.y1) * q - Math.sin(q * Math.PI) * 24;
      S.ang = -0.35 * (1 - q); S.legs = Math.max(0, 1 - k / 10); S.flapSpd = 0.6; S.wing = 'flap';
      S.trail.push({x:S.x, y:S.y}); if(S.trail.length > 7) S.trail.shift();
    } else if(t < FIN.leave){
      // sur place, elle le nargue : tête qui penche, petits cris, clin d'œil
      const h = t - FIN.hover;
      S.trail.length = 0;
      S.x = S.hx + Math.sin(h * 0.06) * 6; S.y = S.hy + Math.sin(h * 0.16) * 5;
      S.ang = Math.sin(h * 0.16) * 0.06; S.flapSpd = 0.42; S.wing = 'flap';
      S.tilt = Math.sin(h * 0.32) * 0.28; S.beak = 0;
      // (le « QUOI ?! » de XELIAX d'abord, puis son cri moqueur, puis le clin d'œil)
      if(h >= 18 && h < 42 && h % 7 < 3) S.beak = 0.6;
      if(h >= 18 && h < 42 && h % 7 === 0){ S.beak = 1; tone(1500 - h * 8, 0.06, 'square', 0.035, 1100); tone(1700 - h * 8, 0.05, 'square', 0.025, 1300, 0.07); }
      S.say = h >= 18 && h < 46 ? 1 : 0;
      S.wink = h >= 44 && h < 56 ? 1 : 0;
      if(h === 46) tone(1900, 0.05, 'sine', 0.03, 2400);
      if(h === 20) setFace(anim, 'o', 60);
    } else {
      // et elle s'en va, demi-tour et grands coups d'ailes, en semant des plumes
      const k2 = t - FIN.leave;
      S.say = 0; S.wink = 0; S.tilt = 0; S.beak = 0;
      if(k2 === 0){ S.face = sd; burst(S.x, S.y, 6, '#ffffff', 1.4, 20, 0, 3, 'puff'); finFeather(S.x, S.y, -sd, -0.5); tone(700, 0.15, 'triangle', 0.03, 1300); }
      S.x = S.hx + sd * (k2 * 1.2 + k2 * k2 * 0.045); S.y = S.hy - k2 * 1.1 - k2 * k2 * 0.012 - Math.sin(k2 * 0.25) * 4;
      S.ang = -0.25 - Math.min(0.2, k2 * 0.004); S.flapSpd = 0.55; S.wing = 'flap';
      S.trail.push({x:S.x, y:S.y}); if(S.trail.length > 6) S.trail.shift();
      if(k2 % 13 === 6 && k2 < 80) finFeather(S.x - sd * 20, S.y + 4, -sd * 0.4, 0.2);
      if(k2 % 16 === 0 && k2 < 60) tone(1300 - k2 * 5, 0.06, 'square', 0.025, 950 - k2 * 4);
      if(k2 === 10){ setFace(anim, 'hurt', 140); player.vy = -6.5; player.onGround = false; player.standingOn = null; }
      if(k2 === 34 && player.onGround){ player.vy = -6.5; player.onGround = false; player.standingOn = null; }
      if(S.x < camX - 120 || S.x > camX + W + 120 || S.y < camY - 120) S.on = false;
    }
    if(S.wing === 'flap'){ S.flap = (S.flap || 0) + S.flapSpd; if(Math.sin(S.flap) > 0.97 && Math.random() < 0.3) tone(220, 0.04, 'triangle', 0.012, 160); }
  }
}

// le bec de la pie dans le monde (pour qu'il tombe pile sur la ficelle)
const PIE_BEAK = {x:33, y:-9};
function finBeakOffset(S){
  const a = S.ang || 0, s = S.sc || 1;
  return {x:S.face * s * (PIE_BEAK.x * Math.cos(a) - PIE_BEAK.y * Math.sin(a)), y:s * (PIE_BEAK.x * Math.sin(a) + PIE_BEAK.y * Math.cos(a))};
}

function finFeather(x, y, vx, vy){
  finFeathers.push({x, y, vx, vy, rot:Math.random() * TAU, ph:Math.random() * TAU, life:170 + Math.random() * 60, white:Math.random() < 0.35, s:0.8 + Math.random() * 0.5});
}
function updateFinFeathers(){
  if(finaleT <= 1) finFeathers = [];
  for(const f of finFeathers){
    f.ph += 0.07; f.vx *= 0.96; f.vy = Math.min(f.vy + 0.05, 0.75);
    f.x += f.vx + Math.sin(f.ph) * 0.7; f.y += f.vy; f.rot = Math.sin(f.ph) * 0.9 + 1.2; f.life--;
  }
  finFeathers = finFeathers.filter(f => f.life > 0);
}
function drawFinFeather(f){
  ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.rot); ctx.scale(f.s, f.s);
  ctx.globalAlpha = Math.min(1, f.life / 40);
  ctx.beginPath(); ctx.moveTo(-8, 0); ctx.quadraticCurveTo(-1, -4.2, 8, -0.6); ctx.quadraticCurveTo(0, 3.2, -8, 0); ctx.closePath();
  ctx.fillStyle = f.white ? '#f4f2ff' : '#1a1430'; ctx.fill();
  ctx.strokeStyle = f.white ? '#9a96b8' : '#2b6f8a'; ctx.lineWidth = 0.8; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-10, 0.8); ctx.lineTo(7, -0.6); ctx.strokeStyle = f.white ? '#c8c4e0' : '#3fe0c0'; ctx.lineWidth = 0.7; ctx.stroke();
  ctx.restore();
}

// la pie, en détail : noire à reflets bleu-vert, ventre et épaules blancs, longue queue irisée, ailes qui battent
//   o.wing : 'flap' (battements, angle o.flap), 'tuck' (collées, en piqué), 'flare' (grandes ouvertes pour freiner)
//   o.beak 0-1 (bec ouvert), o.legs 0-1 (pattes sorties), o.tilt (tête penchée), o.wink, o.ficelle
//   v0.10 : c'est LA pie du jeu (boss de la saison 2, menus, révélation, écran titre : drawMagpie l'utilise) :
//   o.fl = battement direct (-1 … 1), o.hit = toute blanche (touchée), o.tint = 'p2' (rose) / 'p3' (rouge) sur les ailes,
//   o.eye = 'spiral' (étourdie) / 'red' (pupille rouge, en colère)
function drawPie(x, y, face, sc, o){
  const fl = o.fl !== undefined ? o.fl : o.wing === 'tuck' ? -0.15 : o.wing === 'flare' ? -1.35 : Math.sin(o.flap || 0);   // -1 ailes en haut, +1 en bas
  ctx.save(); ctx.translate(x, y); ctx.scale(face * sc, sc); ctx.rotate(o.ang || 0);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  // longue queue étagée, irisée vert-bleu
  const sw = Math.sin(frame * 0.12) * 0.06 + (o.wing === 'tuck' ? 0 : fl * 0.05);
  for(let i = 2; i >= 0; i--){
    ctx.save(); ctx.translate(-13, 2); ctx.rotate(0.12 + sw + (i - 1) * 0.09);
    const L = 44 - i * 6;
    const g = ctx.createLinearGradient(0, 0, -L, 0);
    g.addColorStop(0, '#16112a'); g.addColorStop(0.45, o.tint === 'p2' ? '#66204a' : o.tint === 'p3' ? '#6a1418' : '#1d5a66'); g.addColorStop(0.8, '#3a3aa8'); g.addColorStop(1, '#5b2f8a');
    ctx.beginPath(); ctx.moveTo(0, -3.5); ctx.quadraticCurveTo(-L * 0.6, -4.5, -L, -2.2); ctx.quadraticCurveTo(-L - 3, 0, -L, 2.2); ctx.quadraticCurveTo(-L * 0.6, 4.5, 0, 3.5); ctx.closePath();
    ctx.fillStyle = o.hit ? '#ffffff' : g; ctx.fill(); ctx.strokeStyle = '#07040f'; ctx.lineWidth = 1; ctx.stroke();
    ctx.strokeStyle = 'rgba(120,255,220,0.45)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(-3, -0.6); ctx.lineTo(-L + 4, -0.6); ctx.stroke();
    ctx.restore();
  }
  // aile du fond (plus sombre)
  pieWing(-1, -5, fl, true, o);
  // pattes : sorties pour attraper, repliées en vol
  if(o.legs > 0.05){
    ctx.strokeStyle = '#2a2a36'; ctx.lineWidth = 1.8;
    for(const lx of [2, 7]){
      const ex = lx + 6 * o.legs, ey = 10 + 9 * o.legs;
      ctx.beginPath(); ctx.moveTo(lx, 8); ctx.lineTo(ex, ey); ctx.stroke();
      ctx.lineWidth = 1.2;
      for(const a of [-0.6, 0, 0.6]){ ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(ex + Math.cos(a) * 4.5, ey + Math.sin(a) * 4.5 + 1); ctx.stroke(); }
      ctx.lineWidth = 1.8;
    }
  }
  // corps : dos noir à reflets, flanc et ventre blancs
  const gb = ctx.createRadialGradient(4, -6, 2, 0, 0, 20);
  gb.addColorStop(0, '#2c2a52'); gb.addColorStop(1, '#100c20');
  const contour = () => { ctx.beginPath(); ctx.ellipse(0, 0, 18, 12, -0.05, 0, TAU); };
  contour(); ctx.strokeStyle = '#05030a'; ctx.lineWidth = 1.4; ctx.stroke();
  enForme(0, 0, 20, () => { contour(); ctx.fillStyle = o.hit ? '#ffffff' : gb; ctx.fill(); }, () => {   // 08b : pas de découpe arrondie (Firefox)
    contour(); ctx.strokeStyle = '#05030a'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.fillStyle = '#f4f2ff'; ctx.beginPath(); ctx.ellipse(1, 7, 13, 7.5, -0.1, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(160,150,200,0.45)'; ctx.beginPath(); ctx.ellipse(-2, 11, 12, 3, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(80,220,200,0.18)'; ctx.beginPath(); ctx.ellipse(-4, -8, 12, 3, -0.1, 0, TAU); ctx.fill();
  if(!o.hit){   // le plumage : la bavette noire en dents de scie sur le ventre blanc, le duvet, l'épaule blanche
    ctx.fillStyle = '#17122c'; ctx.beginPath(); ctx.moveTo(19, -4); ctx.lineTo(17, 6); ctx.lineTo(12.6, 5.2); ctx.lineTo(11.6, 8); ctx.lineTo(8.6, 4.6); ctx.lineTo(6.6, 6.4); ctx.lineTo(5, 0); ctx.fill();
    ctx.strokeStyle = 'rgba(120,108,170,0.75)'; ctx.lineWidth = 0.9; ctx.beginPath(); for(const [x, y] of [[-7, 5.4], [-2.4, 7.4], [2.6, 8.8], [-5, 9], [0.4, 10.4], [6.6, 10]]){ ctx.moveTo(x - 1.6, y - 0.8); ctx.quadraticCurveTo(x - 0.4, y + 1.2, x + 1.6, y); } ctx.stroke();
    ctx.fillStyle = '#f4f2ff'; ctx.beginPath(); ctx.moveTo(-10, -4.4); ctx.quadraticCurveTo(-3, -8.6, 5, -5.4); ctx.quadraticCurveTo(-2, -3.4, -8, -1.4); ctx.fill();
  }
  });
  // aile de devant
  pieWing(1, -3, fl, false, o);
  // tête (penchée quand elle nargue)
  ctx.save(); ctx.translate(15, -6); ctx.rotate(o.tilt || 0);
  ctx.beginPath(); ctx.arc(2, -3, 9.5, 0, TAU);
  const gh = ctx.createRadialGradient(4, -7, 1, 2, -3, 11); gh.addColorStop(0, '#34306a'); gh.addColorStop(1, '#100c20');
  ctx.fillStyle = o.hit ? '#ffffff' : gh; ctx.fill(); ctx.strokeStyle = '#05030a'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.strokeStyle = 'rgba(110,240,220,0.5)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(2, -3, 7, -2.6, -1.4); ctx.stroke();
  if(!o.hit){ ctx.strokeStyle = 'rgba(96,88,170,0.7)'; ctx.lineWidth = 1; ctx.beginPath(); for(const [x, y] of [[-4.4, -1], [-2.6, 2.4], [1, 3.6], [-1.4, -0.4]]){ ctx.moveTo(x - 1.2, y - 1); ctx.quadraticCurveTo(x - 0.6, y + 0.8, x + 1, y + 0.8); } ctx.stroke(); }
  // œil : blanc, pupille, reflet ; sourcil narquois ; clin d'œil
  if(o.wink){ ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(5, -4, 3, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke(); }
  else if(o.eye === 'spiral'){
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(5, -4.5, 3.6, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#14082a'; ctx.lineWidth = 0.9; ctx.beginPath();
    for(let k = 0; k < 12; k++){ const a = k * 0.7 + frame * 0.25, r = k * 0.25; ctx.lineTo(5 + Math.cos(a) * r, -4.5 + Math.sin(a) * r); }
    ctx.stroke();
  } else {
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(5, -4.5, 3.6, 0, TAU); ctx.fill();
    ctx.fillStyle = o.eye === 'red' ? '#ff2d5a' : '#14082a'; ctx.beginPath(); ctx.arc(6.1, -4.3, 2.1, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(5.5, -5.1, 0.8, 0, TAU); ctx.fill();
    ctx.fillStyle = '#2a2550'; ctx.beginPath(); ctx.arc(5, -4.5, 3.6, Math.PI * 1.12, Math.PI * 1.98); ctx.closePath(); ctx.fill();   // la paupière, qui la rend fourbe
  }
  ctx.strokeStyle = '#000000'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0.5, -10); ctx.lineTo(9, -7.5); ctx.stroke();
  // v63 : la ficelle tenue par un bout, pincée au bout du bec et pendant un peu vers l'avant (avant : centrée sur le bec,
  // par-dessus lui et jusqu'à la tête) ; dessinée avant le bec, qui la recouvre
  if(o.ficelle) drawFicelle(17 + Math.cos(0.45) * 12, -1.5 + Math.sin(0.45) * 12, 24, 0.45, false, 4.8, false);
  // bec en deux parties, qui s'ouvre
  const bo = (o.beak || 0) * 0.32;
  ctx.fillStyle = '#4a4a5a'; ctx.strokeStyle = '#1a1a24'; ctx.lineWidth = 0.8;
  ctx.save(); ctx.translate(9, -3); ctx.rotate(-bo);
  ctx.beginPath(); ctx.moveTo(0, -3); ctx.quadraticCurveTo(7, -3, 12, -0.5); ctx.lineTo(0, 0.6); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(2, -2.4, 5, 0.8);
  ctx.restore();
  ctx.save(); ctx.translate(9, -2); ctx.rotate(bo);
  ctx.fillStyle = '#3a3a48'; ctx.beginPath(); ctx.moveTo(0, -0.2); ctx.lineTo(10, 0.3); ctx.quadraticCurveTo(5, 2.6, 0, 2.2); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.restore();
  ctx.restore();
}
// une aile : couvertures bleu nuit, rémiges blanches à bout noir (la tache blanche de la pie en vol)
function pieWing(ox, oy, fl, back, o){
  o = o || {};
  ctx.save(); ctx.translate(ox, oy);
  ctx.rotate(-fl * 0.95 - 0.15);
  ctx.scale(1, 0.55 + 0.45 * Math.abs(fl));               // vue de profil : l'aile s'aplatit au milieu du battement
  const dark = back ? 0.55 : 0;
  for(let i = 4; i >= 0; i--){
    const a = -2.55 + i * 0.16, L = 26 - i * 2.2;
    ctx.save(); ctx.rotate(a);
    ctx.beginPath(); ctx.ellipse(L * 0.55, 0, L * 0.55, 3.4, 0, 0, TAU);
    ctx.fillStyle = o.hit ? '#ffffff' : back ? '#56527a' : '#f4f2ff'; ctx.fill();
    ctx.strokeStyle = '#0a0820'; ctx.lineWidth = 0.9; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(L * 0.9, 0, L * 0.18, 2.6, 0, 0, TAU); ctx.fillStyle = '#100c20'; ctx.fill();
    ctx.restore();
  }
  ctx.beginPath(); ctx.moveTo(2, 2); ctx.quadraticCurveTo(-8, -10, -20, -10); ctx.quadraticCurveTo(-10, -2, -2, 4); ctx.closePath();
  const g = ctx.createLinearGradient(0, 0, -20, -10);
  const tc = o.tint === 'p2' ? ['#4a1030', '#b8306a', '#2a0c1e', '#7e1f49'] : o.tint === 'p3' ? ['#4a0a0e', '#e0242a', '#2a0608', '#9a1418'] : ['#1d2a6a', '#2f5ad8', '#151230', '#1f2a50'];
  g.addColorStop(0, back ? tc[2] : tc[0]); g.addColorStop(1, back ? tc[3] : tc[1]);
  ctx.fillStyle = o.hit ? '#ffffff' : g; ctx.fill(); ctx.strokeStyle = '#0a0820'; ctx.lineWidth = 1.1; ctx.stroke();
  if(!back){ ctx.strokeStyle = 'rgba(63,224,192,0.7)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-1, 0); ctx.quadraticCurveTo(-9, -7, -17, -8.5); ctx.stroke(); }
  if(dark){ ctx.fillStyle = 'rgba(8,4,20,' + dark * 0.5 + ')'; ctx.beginPath(); ctx.moveTo(2, 2); ctx.quadraticCurveTo(-8, -10, -20, -10); ctx.quadraticCurveTo(-10, -2, -2, 4); ctx.fill(); }
  ctx.restore();
}

function drawSteal(){
  drawDJOrb();
  if(!steal) return;
  for(const f of finFeathers) drawFinFeather(f);
  if(!steal.on) return;
  if(steal.sc === undefined){ drawMagpie(steal); return; }   // v61 : la pie de la cinématique de 2-1 (vol du double saut) n'était plus dessinée depuis la v60
  const S = steal, al = typeof ALPHA === 'number' ? ALPHA : 1;
  const x = S.pX === undefined ? S.x : S.pX + (S.x - S.pX) * al, y = S.pY === undefined ? S.y : S.pY + (S.y - S.pY) * al;
  const o = {wing:S.wing, flap:S.flap, ang:S.ang, beak:S.beak, legs:S.legs, tilt:S.tilt, wink:S.wink, ficelle:S.got};
  // traînée : des traits de vitesse et des « fantômes » pâles derrière elle
  const tr = S.trail || [];
  if(tr.length > 1){
    ctx.save(); ctx.lineCap = 'round';
    for(let i = 1; i < tr.length; i++){
      const a = i / tr.length;
      ctx.strokeStyle = 'rgba(200,240,255,' + (0.35 * a) + ')'; ctx.lineWidth = 2 + 5 * a;
      ctx.beginPath(); ctx.moveTo(tr[i - 1].x, tr[i - 1].y); ctx.lineTo(tr[i].x, tr[i].y); ctx.stroke();
    }
    ctx.restore();
    if(!S.got) for(let i = 0; i < tr.length - 1; i += 2){ ctx.save(); ctx.globalAlpha = 0.12 + 0.1 * i / tr.length; drawPie(tr[i].x, tr[i].y, S.face, S.sc, o); ctx.restore(); }
  }
  softGlow(x, y, 46, 34, '200,230,255', 0.18);       // pour qu'on la voie bien même dans le noir
  drawPie(x, y, S.face, S.sc, o);
  if(S.say){
    // son cri, « Chac-chac ! », dans une bulle en étoile
    const bx = x - S.face * 34, by = Math.max(y - 44, viewY + 66) + Math.sin(frame * 0.5) * 1.5;   // sous la barre du haut
    ctx.save(); ctx.translate(bx, by); ctx.rotate(Math.sin(frame * 0.4) * 0.05);
    ctx.beginPath(); for(let i = 0; i < 16; i++){ const r = i % 2 ? 15 : 21, an = i * Math.PI / 8; ctx.lineTo(Math.cos(an) * r * 2.3, Math.sin(an) * r * 0.9); }
    ctx.closePath(); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.strokeStyle = '#1a1430'; ctx.lineWidth = 2; ctx.stroke();
    outlined('Chac-chac !', 0, 5, 13, '#2f5ad8', '#ffffff', 3, FD, 400, 'center');
    ctx.restore();
  }
}

// =====================================================================
//  v63 : LE CARTON « À SUIVRE… » (refait : avant, un grand disque crème posé sur la salle assombrie)
// =====================================================================
// Un vrai carton de fin, dessiné à part (il recouvre la salle en fondu) : ciel de nuit étoilé, lune détaillée
// avec son halo, montagnes, lac de lave (couleurs de drawLavaPool), XELIAX tout triste sur son rocher à gauche
// qui regarde la pie passer devant la lune, la ficelle au bec. Au milieu : « À suivre… », « Saison 2 » (lettres
// qui montent une à une) et « La pie voleuse » dessous. Rien ne passe devant XELIAX.
// Animations réduites : fondus seulement (pas de lettres qui sautent, pas de scintillement, la pie reste en l'air).
const FC = {mx:560, my:92, mr:34, hx:118, tx:W / 2, ty:146};   // lune, XELIAX, centre et ligne de base de « Saison 2 »
let finCardHero = null;
// où en est le carton (0 → 1, fondu d'entrée)
function finCardK(t){ if(!steal || finSuite() || t < FIN.card) return 0; const k = clamp((t - FIN.card) / 30, 0, 1); return k * k * (3 - 2 * k); }
// le carton lui-même n'apparaît qu'une fois la salle passée au noir (pas de double XELIAX en fondu enchaîné)
function finCardAlpha(t){ const k = clamp((t - FIN.card - 12) / 20, 0, 1); return k * k * (3 - 2 * k); }
// pendant la scène du vol, le HUD s'efface (comme dans les cinématiques) : « QUOI ?! » et le carton respirent
function finHudFade(){ return steal && finaleT > 0 ? clamp((finaleT - FIN.calm) / 24, 0, 1) : 0; }
// la pie du carton : elle monte de la droite, passe devant la lune et sort par le haut (courbe de Bézier)
function finCardPie(t){
  const P0 = {x:W + 50, y:176}, P1 = {x:540, y:110}, P2 = {x:520, y:-60};   // v0.10 : elle passe à droite du cartouche, plus derrière lui
  const q = REDUCED ? 0.47 : clamp((t - FIN.card - 18) / 230, 0, 1);
  if(q <= 0 || q >= 1) return null;
  const u = 1 - q;
  const x = u * u * P0.x + 2 * u * q * P1.x + q * q * P2.x, y = u * u * P0.y + 2 * u * q * P1.y + q * q * P2.y;
  const dx = 2 * u * (P1.x - P0.x) + 2 * q * (P2.x - P1.x), dy = 2 * u * (P1.y - P0.y) + 2 * q * (P2.y - P1.y);
  return {x, y, ang:clamp(Math.atan2(dy, Math.abs(dx)), -0.6, 0.3) * 0.6};
}
// XELIAX du carton : triste, il suit la pie des yeux (appelé par updateSteal, une fois par image)
function updateFinCard(t){
  if(t < FIN.card - 2 || finSuite()) return;
  if(!finCardHero || t === FIN.card - 2){ finCardHero = makeCharAnim(); }
  const p = finCardPie(t) || {x:FC.mx, y:FC.my};
  const lx = clamp((p.x - FC.hx) / 260, -1, 1), ly = clamp((p.y - 250) / 160, -1, 1);
  stepCharAnim(finCardHero, {vx:0, vy:0, onGround:true, facing:1, cheer:false, sad:true, look:{x:lx, y:ly}});
}

// le décor du carton, en coordonnées d'écran
function finCardScene(t){
  const ft = REDUCED ? 0 : frame;
  // ciel : nuit violette en haut, réchauffée par la lave près de l'horizon
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#07041a'); sky.addColorStop(0.45, '#170c38'); sky.addColorStop(0.72, '#33113a'); sky.addColorStop(0.86, '#5a1a24'); sky.addColorStop(1, '#1a0810');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  // étoiles (fixes, qui scintillent doucement), une sur six en croix
  const ga = ctx.globalAlpha;
  for(let i = 0; i < 64; i++){
    const sx = hash(i * 13 + 3) * W, sy = 26 + hash(i * 7 + 11) * 190;
    if(Math.hypot(sx - FC.mx, sy - FC.my) < FC.mr + 26) continue;            // pas d'étoile sur la lune
    const tw = REDUCED ? 0.8 : 0.55 + 0.45 * Math.sin(ft * 0.05 + i * 1.7);
    const r = 0.5 + hash(i * 5 + 1) * 1.1;
    ctx.globalAlpha = ga * tw * (0.45 + 0.55 * (1 - sy / 230));
    ctx.fillStyle = i % 4 ? '#e8e2ff' : '#ffe9b8';
    ctx.beginPath(); ctx.arc(sx, sy, r, 0, TAU); ctx.fill();
    if(i % 6 === 0){ ctx.fillRect(sx - r * 3, sy - 0.35, r * 6, 0.7); ctx.fillRect(sx - 0.35, sy - r * 3, 0.7, r * 6); }
  }
  ctx.globalAlpha = ga;
  finCardMoon();
  // montagnes lointaines, ourlées de lumière orange par en dessous
  const mount = (seed, base, amp, col, step) => {
    ctx.beginPath(); ctx.moveTo(-10, H);
    for(let x = -10, i = 0; x <= W + step; x += step, i++) ctx.lineTo(x, base - hash(i * 17 + seed) * amp - Math.sin(i * 0.9 + seed) * amp * 0.25);
    ctx.lineTo(W + 10, H); ctx.closePath(); ctx.fillStyle = col; ctx.fill();
  };
  mount(4, 236, 46, '#261236', 38);
  softGlow(W / 2, 276, W * 0.72, 64, '255,110,40', 0.5);
  mount(9, 262, 30, '#1b0b26', 30);
  // le lac de lave, au fond de la vallée (mêmes couleurs que drawLavaPool)
  const lt = 272, wave = x => lt + Math.sin(x * 0.05 + ft * 0.06) * 1.4 + Math.sin(x * 0.12 - ft * 0.04) * 0.8;
  const g = ctx.createLinearGradient(0, lt - 2, 0, 304);
  g.addColorStop(0, '#fff1a8'); g.addColorStop(0.14, '#ffb03a'); g.addColorStop(0.45, '#ff5a1f'); g.addColorStop(1, '#8a1408');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 310);
  for(let x = 0; x <= W; x += 8) ctx.lineTo(x, wave(x));
  ctx.lineTo(W, 310); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,243,192,0.75)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); for(let x = 0; x <= W; x += 8){ if(x) ctx.lineTo(x, wave(x)); else ctx.moveTo(x, wave(x)); } ctx.stroke();
  lavaBubbles(7, i => { const bx = 240 + hash(i * 11 + 5) * (W - 270); return [bx, wave(bx) + 1]; }, 63);
  // braises qui montent de la lave
  if(!REDUCED) for(let i = 0; i < 14; i++){
    const ph = (ft * 0.004 + hash(i * 19)) % 1, bx = 200 + hash(i * 23) * (W - 220) + Math.sin(ph * 9 + i) * 6, by = 270 - ph * 120;
    ctx.globalAlpha = ga * (1 - ph) * 0.8; ctx.fillStyle = i % 3 ? '#ffb347' : '#ff6a2a';
    ctx.fillRect(bx, by, 1.6, 1.6);
  }
  ctx.globalAlpha = ga;
  // premier plan : la roche noire, et le rocher de XELIAX à gauche ; liseré de lumière de la lave sur le dessus
  // (le rocher de XELIAX dépasse la lave : il se découpe sur sa lueur au lieu d'avoir l'air d'être dedans)
  const ridge = x => 300 + Math.sin(x * 0.045) * 4 + Math.sin(x * 0.13) * 1.5
    - (x > -40 && x < 250 ? 42 * Math.pow(Math.sin((x + 40) / 290 * Math.PI), 0.55) : 0);
  ctx.beginPath(); ctx.moveTo(-10, H);
  for(let x = -10; x <= W + 10; x += 6) ctx.lineTo(x, ridge(x));
  ctx.lineTo(W + 10, H); ctx.closePath(); ctx.fillStyle = '#0d0614'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,150,70,0.55)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); for(let x = -10; x <= W + 10; x += 6){ if(x > -10) ctx.lineTo(x, ridge(x)); else ctx.moveTo(x, ridge(x)); } ctx.stroke();
  // XELIAX, tout seul et sans sa ficelle, avec son ombre
  const hy = ridge(FC.hx);
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.beginPath(); ctx.ellipse(FC.hx, hy + 1, 17, 3.2, 0, 0, TAU); ctx.fill();
  if(finCardHero) drawHero(finCardHero, FC.hx, hy + 0.5, 1.45, {alpha:ga});
  // la pie, devant la lune (v0.10.01 : le bec vide ; on ne lui voit la ficelle que quand elle la vole et pendant son combat)
  const p = finCardPie(t);
  if(p){
    softGlow(p.x, p.y, 40, 30, '200,230,255', 0.16);
    drawPie(p.x, p.y, -1, 0.95, {wing:'flap', flap:REDUCED ? 0.6 : t * 0.32, ang:p.ang, tilt:-0.08});
  }
}

// la lune : halo, dégradé en relief, mers et cratères, liseré clair
function finCardMoon(){
  const {mx, my, mr} = FC;
  softGlow(mx, my, mr * 4.2, mr * 4.2, '255,232,190', 0.22);
  softGlow(mx, my, mr * 2, mr * 2, '255,240,210', 0.32);
  const body = ctx.createRadialGradient(mx - mr * 0.35, my - mr * 0.4, mr * 0.1, mx, my, mr);
  body.addColorStop(0, '#fffaf0'); body.addColorStop(0.6, '#f4e6c4'); body.addColorStop(1, '#d8c29a');
  ctx.beginPath(); ctx.arc(mx, my, mr, 0, TAU); ctx.fillStyle = body; ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(mx, my, mr, 0, TAU); ctx.clip();
  ctx.fillStyle = 'rgba(176,150,112,0.3)';               // les « mers », taches plus sombres
  for(const [dx, dy, rx, ry, a] of [[-10, -8, 13, 9, 0.4], [8, 6, 11, 7, -0.3], [-4, 14, 8, 5, 0.1], [14, -12, 6, 4, 0]]){ ctx.beginPath(); ctx.ellipse(mx + dx, my + dy, rx, ry, a, 0, TAU); ctx.fill(); }
  for(const [dx, dy, r] of [[-16, 4, 4.2], [4, -16, 3], [18, 10, 3.6], [-2, 2, 2.2], [10, 20, 2.4], [-20, -14, 2]]){
    ctx.fillStyle = 'rgba(150,124,92,0.38)'; ctx.beginPath(); ctx.arc(mx + dx, my + dy, r, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,252,235,0.55)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(mx + dx + 0.5, my + dy + 0.6, r, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
  }
  // ombre douce en bas à droite : la lune a du volume
  const sh = ctx.createRadialGradient(mx - mr * 0.45, my - mr * 0.5, mr * 0.6, mx - mr * 0.2, my - mr * 0.2, mr * 1.55);
  sh.addColorStop(0, 'rgba(60,30,70,0)'); sh.addColorStop(1, 'rgba(60,30,70,0.45)');
  ctx.fillStyle = sh; ctx.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,250,232,0.7)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(mx, my, mr - 0.5, 0, TAU); ctx.stroke();
}

// les titres du carton (au milieu, entre XELIAX et la lune)
function finCardTitles(t){
  const C = FIN.card, cx = FC.tx, by = FC.ty;
  const ap = (d, n) => clamp((t - C - d) / n, 0, 1);
  // passe 2 (lot D) : un cartouche plein (celui des bandeaux, 13g) derrière le bloc, au lieu d'un voile flou
  const a0 = ap(10, 30);
  if(a0 > 0){ ctx.save(); ctx.globalAlpha = a0; cartouche(cx - 168, by - 78, 336, 132, {d:5}); ctx.restore(); }
  // « À suivre… » : sans espacement, texte secondaire de la palette
  const a1 = ap(26, 22);
  ctx.save(); ctx.globalAlpha = a1;
  txt('À suivre…', cx, by - 52 + (REDUCED ? 0 : (1 - easeOutCubic(a1)) * 6), 15, PAL.texte2, 600);
  ctx.restore();
  // « Saison 2 » : les lettres montent une à une
  // v64 : aplat mie dorée, contour encre, ombre dure (plus de dégradé or, de halo ni de reflet qui balaie)
  const word = 'Saison 2', size = 46;
  ctx.font = `400 ${size}px ${FD}`;
  const total = ctx.measureText(word).width;
  let x = cx - total / 2;
  const gold = PAL.mie;
  for(let i = 0; i < word.length; i++){
    const w = ctx.measureText(word.slice(0, i + 1)).width - ctx.measureText(word.slice(0, i)).width;
    const k = REDUCED ? ap(44, 26) : ap(44 + i * 4, 16);
    if(k > 0){
      const dy = REDUCED ? 0 : (1 - easeOutBack(k)) * 16;
      ctx.save(); ctx.globalAlpha = Math.min(1, k * 1.4);
      ctx.font = `400 ${size}px ${FD}`; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
      ctx.lineWidth = 6; ctx.strokeStyle = '#0b0620'; ctx.strokeText(word[i], x + 3, by + dy + 3);   // l'ombre dure
      ctx.fillStyle = '#0b0620'; ctx.fillText(word[i], x + 3, by + dy + 3);
      ctx.strokeStyle = '#1d1442'; ctx.strokeText(word[i], x, by + dy);
      ctx.fillStyle = gold; ctx.fillText(word[i], x, by + dy);
      ctx.restore();
    }
    x += w;
  }
  // v0.10 (passe 3, M9) : le sous-titre seul (plus de filets ni de losange, plus de lettres espacées)
  const a4 = ap(90, 24);
  ctx.save(); ctx.globalAlpha = a4;
  txt('La pie voleuse', cx, by + 33 + (REDUCED ? 0 : (1 - easeOutCubic(a4)) * 5), 18, PAL.mieClair, 700);
  ctx.restore();
}

// tout le carton : fondu d'entrée par-dessus la salle, cadre fin et bandes noires
function drawFinCard(t){
  if(finSuite()){   // tout devient noir (la couleur du début de l'annonce)
    const n = easeInOutCubic(clamp((t - FIN.card) / (FIN.noir - FIN.card - 2), 0, 1)); if(n > 0){ ctx.fillStyle = 'rgba(5,3,12,' + n + ')'; ctx.fillRect(0, 0, W, H); }
    return;
  }
  const e = finCardK(t), c = finCardAlpha(t);
  if(e <= 0) return;
  // la salle s'éteint d'abord (fondu au noir), puis le carton s'allume
  ctx.fillStyle = 'rgba(5,3,12,' + clamp((t - FIN.card) / 12, 0, 1) + ')'; ctx.fillRect(0, 0, W, H);
  // (le décor est peint opaque puis éclairci par un voile noir qui s'efface : pas de couches qui transparaissent)
  if(c > 0){ ctx.save(); finCardScene(t); ctx.restore(); if(c < 1){ ctx.fillStyle = 'rgba(5,3,12,' + (1 - c) + ')'; ctx.fillRect(0, 0, W, H); } }
  ctx.save();
  finCardTitles(t);
  const bh = 22 * e;
  // v64 : plus de liseré doré autour du carton, les bandes noires suffisent
  ctx.fillStyle = '#000000'; ctx.fillRect(0, 0, W, bh); ctx.fillRect(0, H - bh, W, bh);
  ctx.restore();
}
