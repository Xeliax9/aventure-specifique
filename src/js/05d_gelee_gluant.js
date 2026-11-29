// =====================================================================
//  ROI GLUANT : LE DOUBLE SAUT ENGLUÉ (salle 2-4, `glueDJ:true` dans saison1.js)
//  Pendant tout le combat, XELIAX n'a plus le double saut. Juste après la présentation du boss, une courte
//  cinématique (2,5 s, passable dès la deuxième fois) : le Roi Gluant crache une boule de gelée sur XELIAX,
//  une goutte saute jusqu'à l'icône du double saut (HUD), la recouvre, puis éclate en gouttes.
//  Mort, « Prêt ? », pause > recommencer : le double saut reste englué, sans rejouer la cinématique.
//  Boss vaincu : le double saut se décolle tout seul (petit effet), sinon à la salle suivante au plus tard.
// =====================================================================
const GLUE_COL = '#4fd66b', GLUE_DARK = '#1e6b32', GLUE_LIGHT = '#b8f5c4';   // la gelée du Roi Gluant (phase 1)
const GLUE_DUR = 150, GLUE_SPIT = 24, GLUE_HIT = 50, GLUE_ICON = 78, GLUE_POP = 108;
const glue = {
  on:false,       // le double saut est englué (il sera rendu après le combat)
  scene:false,    // la cinématique est à jouer après la présentation du boss
  offT:0,         // compte à rebours avant le « décollage » (boss vaincu)
  offFx:0,        // effet « décollé » sur l'icône du HUD (1 → 0)
  bx:0, by:0,     // place de l'icône du double saut dans le HUD (mise à jour par drawHUD)
  drops:[],       // gouttes de gelée qui tombent de l'icône (coordonnées de l'écran)
};

// appelé par loadRoom, juste après le tri des pouvoirs de la salle (room.noDJ)
function glueRoom(){
  glue.scene = false; glue.drops = []; glue.offFx = 0;
  if(!room.glueDJ){
    // on a quitté la salle avant le décollage (ou pause → menu) : le double saut revient
    if(glue.on){ hasDJ = true; glue.on = false; }
    glue.offT = 0;
    return;
  }
  glue.offT = 0;
  if(hasDJ){ glue.on = true; glue.scene = state === 'play' && !isSpeedrun(); }   // première entrée (ou reprise) : la cinématique
  hasDJ = false;                                                                // mort / recommencer : il reste englué, sans cinématique
}

// la cinématique démarre à la fin de la présentation du boss (finishCine) ; renvoie vrai si elle a démarré
function glueAfterIntro(){
  if(!glue.scene || !room || !room.glueDJ || !boss || !boss.alive) return false;
  glue.scene = false;
  startCine('glue');
  cine.dur = GLUE_DUR; cine.bandY = 150;
  return true;
}
function glueEnd(){
  hasDJ = false; glue.drops = [];
  if(boss && boss.mode === 'slime'){ boss.squash = 0; boss.hopT = 50; }
}

// pendant la cinématique (updateCine)
function updateGlue(c){
  const b = boss, t = c.t;
  if(!b) return;
  const bx = b.x + b.w / 2, hx = player.x + player.w / 2, hy = player.y + player.h / 2;
  player.facing = bx > hx ? 1 : -1;
  if(t < GLUE_SPIT) b.squash = -0.06 - Math.sin(t / GLUE_SPIT * Math.PI) * 0.22 + Math.sin(t * 0.9) * 0.04;   // il se gonfle
  else b.squash += (0 - b.squash) * 0.15;
  if(t === 6) tone(140, 0.35, 'sine', 0.05, 320);                                                     // il prend son élan (glouglou)
  if(t === GLUE_SPIT){ SFX.bloop(); b.squash = 0.35; burst(bx, b.y + 8, 8, GLUE_COL, 2, 20, 0.12, 3, 'goo'); setFace(anim, 'o', 40); }
  if(t > GLUE_SPIT && t < GLUE_HIT && t % 2 === 0){
    const [gx, gy] = glueBall(c);
    particles.push({x:gx, y:gy, vx:0, vy:0.2, life:16, max:16, color:GLUE_COL, grav:0.05, size:2.6, type:'dot'});
  }
  if(t === GLUE_HIT){
    SFX.splat(); addShake(5); setFace(anim, 'hurt', 100);
    burst(hx, hy, 18, GLUE_COL, 3, 34, 0.15, 3.4, 'goo');
    player.sx = 1.3; player.sy = 0.75;
    popup(hx, player.y - 18, 'Splotch !', GLUE_LIGHT);
  }
  if(t === GLUE_ICON){ hasDJ = false; tone(220, 0.2, 'sine', 0.05, 90); }
  if(t > GLUE_ICON && t < GLUE_POP && t % 9 === 0) tone(300 + (t - GLUE_ICON) * 6, 0.05, 'sine', 0.03);   // la gelée frémit
  if(t === GLUE_POP){
    SFX.crack();
    for(let i = 0; i < 12; i++){
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.6;
      glue.drops.push({x:glue.bx, y:glue.by, vx:Math.cos(a) * (1 + Math.random() * 2.2), vy:Math.sin(a) * (1.4 + Math.random() * 2), r:1.8 + Math.random() * 2.2, life:60 + Math.random() * 20});
    }
  }
  for(const d of glue.drops){ d.vy += 0.18; d.x += d.vx; d.y += d.vy; d.life--; }
  glue.drops = glue.drops.filter(d => d.life > 0 && d.y < H + 10);
}

// la boule crachée (coordonnées du monde), de la bouche du Roi Gluant à XELIAX
function glueBall(c){
  const b = boss, k = clamp((c.t - GLUE_SPIT) / (GLUE_HIT - GLUE_SPIT), 0, 1);
  const x0 = b.x + b.w / 2, y0 = b.y + 6, x1 = player.x + player.w / 2, y1 = player.y + player.h / 2;
  return [lerp(x0, x1, k), lerp(y0, y1, k) - Math.sin(k * Math.PI) * 70];
}

// un pâté de gelée qui tremble (coordonnées courantes du ctx)
function gooBlob(x, y, r, wob){
  ctx.save();
  ctx.beginPath();
  for(let i = 0; i <= 16; i++){
    const a = i / 16 * TAU, rr2 = r * (1 + Math.sin(a * 3 + frame * 0.25) * 0.08 * wob + (Math.sin(a) > 0 ? 0.06 : 0));
    const px = x + Math.cos(a) * rr2, py = y + Math.sin(a) * rr2 * 0.9;
    if(i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  const g = ctx.createLinearGradient(0, y - r, 0, y + r);
  g.addColorStop(0, GLUE_LIGHT); g.addColorStop(0.5, GLUE_COL); g.addColorStop(1, shade(GLUE_COL, -0.25));
  ctx.globalAlpha *= 0.92; ctx.fillStyle = g; ctx.fill();
  ctx.globalAlpha = 1; ctx.strokeStyle = GLUE_DARK; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.ellipse(x - r * 0.35, y - r * 0.4, r * 0.28, r * 0.16, -0.5, 0, TAU); ctx.fill();
  ctx.restore();
}

// le HUD montre encore le double saut au début de la cinématique (il n'est englué qu'à l'arrivée de la goutte)
function glueShowsDJ(){ return !!(cine && cine.kind === 'glue' && cine.t < GLUE_ICON); }

// sur l'icône du double saut (drawHUD) : la gelée qui la couvre, puis les traces après l'éclatement
function glueBadge(kind, bx, by){
  glue.bx = bx; glue.by = by;
  if(glue.offFx > 0){
    // décollé : un anneau clair qui s'ouvre autour de l'icône
    const k = 1 - glue.offFx;
    ctx.save(); ctx.globalAlpha = glue.offFx; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(bx, by, 6 + k * 14, 0, TAU); ctx.stroke(); ctx.restore();
  }
  if(kind !== 'djx' || !room || !room.glueDJ) return;
  const c = cine && cine.kind === 'glue' ? cine : null;
  if(c && c.t < GLUE_POP){
    const k = easeOutBack(clamp((c.t - GLUE_ICON) / 12, 0, 1));
    if(k > 0) gooBlob(bx, by, 10 * k, 1 + Math.max(0, 1 - (c.t - GLUE_ICON) / 30) * 3);
    return;
  }
  // après l'éclatement : des coulures restent collées sur l'icône (englué pour tout le combat)
  ctx.save();
  ctx.fillStyle = GLUE_COL; ctx.strokeStyle = GLUE_DARK; ctx.lineWidth = 1;
  for(const [dx, dy, r] of [[-5, -5, 3], [4, -6, 2.4], [6, 3, 2.6], [-6, 4, 2]]){
    ctx.beginPath(); ctx.arc(bx + dx, by + dy, r, 0, TAU); ctx.fill(); ctx.stroke();
  }
  const drip = 2 + (Math.sin(frame * 0.05) + 1) * 2;
  ctx.beginPath(); ctx.ellipse(bx + 6, by + 5 + drip, 1.4, 1.8 + drip * 0.2, 0, 0, TAU); ctx.fill();
  ctx.restore();
}

// la cinématique (drawCine) : pas de bandes noires, le HUD reste visible pour voir l'icône s'engluer
function drawGlue(c){
  const t = c.t, ox = viewX, oy = viewY;
  // la boule crachée
  if(t > GLUE_SPIT && t < GLUE_HIT && boss){
    const [gx, gy] = glueBall(c);
    gooBlob(gx - ox, gy - oy, 8, 2);
  }
  // une goutte saute de XELIAX jusqu'à l'icône du double saut
  if(t >= GLUE_HIT && t < GLUE_ICON){
    const k = easeInOutCubic((t - GLUE_HIT) / (GLUE_ICON - GLUE_HIT));
    const x0 = player.x + player.w / 2 - ox, y0 = player.y - oy;
    gooBlob(lerp(x0, glue.bx, k), lerp(y0, glue.by, k) - Math.sin(k * Math.PI) * 50, 6 - k * 1.5, 2);
  }
  for(const d of glue.drops){
    ctx.save(); ctx.globalAlpha = clamp(d.life / 30, 0, 1); ctx.fillStyle = GLUE_COL; ctx.strokeStyle = GLUE_DARK; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(d.x, d.y, d.r, d.r * 1.25, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore();
  }
  // le texte
  const a = clamp((t - GLUE_ICON + 4) / 14, 0, 1) * clamp((c.dur - t) / 16, 0, 1);
  if(a > 0){
    const cy = c.bandY, rise = easeOutCubic(clamp((t - GLUE_ICON + 4) / 20, 0, 1));
    ctx.save(); ctx.globalAlpha = a;
    const band = ctx.createLinearGradient(0, 0, W, 0);
    band.addColorStop(0, 'rgba(10,6,26,0)'); band.addColorStop(0.2, 'rgba(10,6,26,0.66)'); band.addColorStop(0.8, 'rgba(10,6,26,0.66)'); band.addColorStop(1, 'rgba(10,6,26,0)');
    ctx.fillStyle = band; ctx.fillRect(0, cy - 34, W, 68);
    heading('Le double saut est englué !', W / 2, cy + 6 + (1 - rise) * 8, 28, GLUE_LIGHT);
    txt('Pendant ce combat : un seul saut. Saute-lui sur la tête !', W / 2, cy + 26, 12.5, '#e9e2ff', 500);
    ctx.restore();
  }
  if(c.skippable && !c.skip && t > 20){
    ctx.save();
    ctx.font = `700 11px ${FU}`;
    const keyLabel = TOUCH ? '▲' : 'Espace';
    const kw = Math.max(19, ctx.measureText(keyLabel).width + 13);
    keycap(keyLabel, W - 70 - kw, H - 6);
    txt('passer', W - 62, H - 6.5, 12, '#bfb6f0', 500, 'left');
    ctx.restore();
  }
}

// boss vaincu (finishBoss) : le double saut se décolle peu après
function glueBossBeaten(){ if(room && room.glueDJ && glue.on) glue.offT = 100; }

// à chaque image de jeu (update)
function glueTick(){
  if(glue.offFx > 0) glue.offFx = Math.max(0, glue.offFx - 1 / 40);
  if(glue.offT > 0 && --glue.offT === 0 && glue.on){
    glue.on = false; hasDJ = true; glue.offFx = 1;
    const hx = player.x + player.w / 2, hy = player.y + player.h / 2;
    burst(hx, hy, 14, GLUE_COL, 2.6, 30, 0.15, 3, 'goo');
    burst(hx, hy, 10, POWER_COLORS.doubleJump, 2.4, 30, 0.02, 3, 'star');
    ring(hx, hy, POWER_COLORS.doubleJump, 6, 46, 26);
    SFX.power();
    showToast('Le double saut s\'est décollé !', 150);
  }
}
