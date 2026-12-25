// =====================================================================
//  SPEEDRUN MODE (the bonus challenges): one hit and you're out (no hearts,
//  back to the last flag at once), a big timer with splits at every flag
//  (green = faster than your record, red = slower), medals, a ghost of
//  your best run, and R to start again instantly.
// =====================================================================
const SR_GHOST_STEP = 2;           // the ghost keeps one position every 2 frames
const srun = {f:0, splits:[], ghost:[], pop:null, popT:0, gAnim:null};
function isSpeedrun(){ return !!(chapter && chapter.bonus); }
function srOneHit(){ return isSpeedrun(); }   // un coup et on repart du drapeau
function srData(){ save.speed = save.speed || {}; return save.speed[chIndex] || null; }
// medals: gold = the time to beat, silver = +25 %, bronze = +50 %
function srMedal(ci, t){
  const par = CHAPTERS[ci].parTime;
  if(t == null || !par) return null;
  return t <= par ? 'or' : t <= par * 1.25 ? 'argent' : t <= par * 1.5 ? 'bronze' : null;
}
const SR_MEDAL_COL = {or:'#ffd54a', argent:'#d8e2f0', bronze:'#e09a5a'};

function srReset(){ srun.f = 0; srun.splits = []; srun.ghost = []; srun.pop = null; srun.popT = 0; srun.gAnim = makeCharAnim(); srun.gAnim.appear = 1; }
// every frame of the run: the clock, and the ghost recording
function srTick(){
  if(!isSpeedrun() || !timerRunning || state !== 'play') return;
  if(srun.f % SR_GHOST_STEP === 0) srun.ghost.push(rIndex, Math.round(player.x), Math.round(player.y), gdir < 0 ? -1 : 1);
  srun.f++;
  if(srun.popT > 0) srun.popT--;
}
// a flag reached or a new room: compare with the record
function srSplit(){
  if(!isSpeedrun()) return;
  const t = elapsed - chStartTime, i = srun.splits.length, best = srData();
  srun.splits.push(t);
  const ref = best && best.splits ? best.splits[i] : null;
  srun.pop = {t, d:ref == null ? null : t - ref}; srun.popT = 150;
}
// one hit and you're out: straight back to the last flag, the clock keeps running
function srDeath(){
  addShake(7); hud.flash = 1; heroPop(); SFX.hurt();
  player.dead = true; respawnT = 22;
}
// R: start the whole challenge again, at once
function srRestart(){
  if(!isSpeedrun() || state === 'title') return;
  if(state === 'pause' || state === 'over' || state === 'play' || state === 'chapter'){
    startChapter(chIndex, false);
    elapsed = 0; chStartTime = 0; timerRunning = false; finaleT = 0; steal = null;
    lives = 99; hud.lastLives = lives; srReset(); setState('play'); fade = 0; fadeDir = 0; bannerT = 0;
    anim.appear = 0; SFX.bloop(); showToast('C\'est reparti.', 50);
  }
}
// the run is over: keep the record, its splits and its ghost
function srFinish(t){
  const best = srData(), medal = srMedal(chIndex, t);
  clearInfo.medal = medal; clearInfo.srBest = best ? best.t : null;
  if(!best || t < best.t){
    save.speed[chIndex] = {t, splits:srun.splits.slice(), ghost:srun.ghost.slice(), medal};
    clearInfo.srNew = true;
  }
}

// ---- drawing: the ghost of the best run (world coordinates)
function drawSrGhost(){
  if(!isSpeedrun() || !timerRunning && srun.f === 0) return;
  const best = srData();
  if(!best || !best.ghost) return;
  const i = Math.floor(srun.f / SR_GHOST_STEP) * 4, g = best.ghost;
  if(i + 3 >= g.length || g[i] !== rIndex) return;
  const x = g[i + 1], y = g[i + 2], up = g[i + 3] < 0, px = i >= 4 && g[i - 4] === rIndex ? g[i - 3] : x;
  stepCharAnim(srun.gAnim, {vx:x - px, vy:0, onGround:true, facing:x >= px ? 1 : -1});
  ctx.save();
  const cy = y + player.h / 2;
  if(up){ ctx.translate(0, cy); ctx.scale(1, -1); ctx.translate(0, -cy); }
  drawHero(srun.gAnim, x + player.w / 2, y + player.h, 1, {alpha:0.35});
  ctx.restore();
}
// ---- drawing: the big timer, the last split, the medal you're on track for (screen)
function drawSrHud(){
  if(!isSpeedrun() || (state !== 'play' && state !== 'pause' && state !== 'over')) return;   // v0.10 : le chrono reste aussi derrière la pause
  const t = elapsed - chStartTime, best = srData();
  const medal = srMedal(chIndex, t);
  ctx.save();
  srChrono(t, best, medal);
  if(srun.pop && srun.popT > 0){
    const p = srun.pop, a = Math.min(1, srun.popT / 20);
    ctx.globalAlpha = a;
    const s = p.d == null ? 'Drapeau ' + srun.splits.length + ' : ' + fmt(p.t) : (p.d <= 0 ? '−' : '+') + (Math.abs(p.d) / 1000).toFixed(2) + ' s';
    const col = p.d == null ? PAL.creme : p.d <= 0 ? PAL.oliveClair : PAL.tomateClair;   // v64 (passe 2, A8) : couleurs de PAL
    ctx.font = `700 16px ${FU}`; const pw = ctx.measureText(s).width + 26;
    cartouche(W / 2 - pw / 2, 58, pw, 26, HUD_PLAQUE); txt(s, W / 2, 76.5, 16, col, 700);   // v0.10 : dans une plaquette, plus de contour épais
    ctx.globalAlpha = 1;
  }
  // v0.10 : la touche (R, ou le bouton de la manette) dans une plaquette ; pas pendant une cinématique (« passer » est là)
  if(state === 'play' && !cine){
    const cap = PAD.on ? '@select' : 'R', kw = capW(cap);
    ctx.font = `600 12px ${FU}`;
    const rw = ctx.measureText('recommencer').width, bw = kw + rw + 22, bx = W / 2 + 122, by = 9;   // v0.10.01 : à droite du chrono (en bas à droite, elle cachait XELIAX au départ de B-2)
    const hx = player.x - viewX, hy = player.y - viewY;
    if(hx + player.w + 12 > bx && hx - 12 < bx + bw && hy - 12 < by + 28) ctx.globalAlpha = 0.35;   // XELIAX passe derrière : on le voit au travers
    cartouche(bx, by, bw, 26, HUD_PLAQUE);
    keycap(cap, bx + 8, by + 17.5);
    txt('recommencer', bx + 8 + kw + 6, by + 17, 12, PAL.creme, 600, 'left');
  }
  ctx.restore();
}
// v0.10.01 : le chrono, sobre : un panneau sombre accroché au bord haut, côtés en biais ; de grands chiffres, les centièmes plus
// petits ; dessous, la barre des médailles : elle se remplit avec le temps, un tronçon par médaille encore possible (or, argent,
// bronze) ; à droite, la médaille visée et son temps
const SR_PALIERS = [['or', 1], ['argent', 1.25], ['bronze', 1.5]];
function srChrono(t, best, medal){
  const w = 214, x = W / 2 - w / 2, h = 44, bi = 11, par = chapter.parTime;
  const forme = (dx, dy) => { ctx.beginPath(); ctx.moveTo(x + dx, -2); ctx.lineTo(x + w + dx, -2); ctx.lineTo(x + w - bi + dx, h + dy); ctx.lineTo(x + bi + dx, h + dy); ctx.closePath(); };
  forme(3, 3); ctx.fillStyle = 'rgba(11,7,22,0.5)'; ctx.fill();
  forme(0, 0); ctx.fillStyle = PAL.nuit; ctx.fill();
  // le temps : minutes et secondes en grand, centièmes à côté ; chiffres à largeur fixe (ils ne dansent pas)
  const ts = fmt(t), v = ts.lastIndexOf('.'), g = ts.slice(0, v), p = ts.slice(v), col = par && !medal ? PAL.texte2 : PAL.creme;
  const x0 = x + 24, adv = 13.4;
  let q = x0; ctx.textAlign = 'center'; ctx.fillStyle = col; ctx.font = `700 26px ${FU}`;
  for(const ch of g){ const a = ch === ':' ? 7 : adv; ctx.fillText(ch, q + a / 2, 28); q += a; }
  ctx.font = `600 15px ${FU}`; ctx.fillStyle = PAL.texte2;
  for(const ch of p){ const a = ch === '.' ? 4.5 : 8; ctx.fillText(ch, q + a / 2, 28); q += a; }
  // à droite : la médaille visée et son temps ; dessous, le record
  const xr = x + w - 22, vise = par && SR_PALIERS.find(m => m[0] === medal);
  if(vise){
    const tx = fmt(par * vise[1]); txt(tx, xr, best ? 17 : 24, 12, PAL.creme, 600, 'right');
    ctx.font = `600 12px ${FU}`; const mx = xr - ctx.measureText(tx).width - 9;
    ctx.fillStyle = SR_MEDAL_COL[medal]; ctx.beginPath(); ctx.arc(mx, best ? 13 : 20, 4, 0, TAU); ctx.fill();
  }
  if(best) txt('record ' + fmt(best.t), xr, vise ? 30 : 24, 10.5, PAL.texte2, 500, 'right');
  else if(!par) txt('pas de record', xr, 24, 10.5, PAL.texte2, 500, 'right');
  // la barre des médailles
  if(par){
    const bx = x + 20, bw = w - 40, max = par * 1.5; let d = 0;
    for(const [nom, k] of SR_PALIERS){
      const f = par * k, a = bx + bw * d / max, b = bx + bw * f / max - (nom === 'bronze' ? 0 : 2), r = clamp((t - d) / (f - d), 0, 1);
      ctx.fillStyle = PAL.prune2; ctx.fillRect(a, 36, b - a, 3);
      if(r > 0){ ctx.fillStyle = SR_MEDAL_COL[nom]; ctx.globalAlpha = r >= 1 ? 0.35 : 1; ctx.fillRect(a, 36, (b - a) * r, 3); ctx.globalAlpha = 1; }   // tronçon dépassé : éteint
      d = f;
    }
  }
}
// (écran des résultats, 13) une petite médaille : deux rubans en V, le disque à la couleur du métal, un trait encre
function srMedalIcon(x, y, col){
  ctx.fillStyle = PAL.indigo;
  ctx.beginPath(); ctx.moveTo(x - 6, y - 6); ctx.lineTo(x - 2, y - 6); ctx.lineTo(x + 1.5, y + 3); ctx.lineTo(x - 2.5, y + 3); ctx.closePath(); ctx.fill();
  ctx.fillStyle = PAL.tomate;
  ctx.beginPath(); ctx.moveTo(x + 6, y - 6); ctx.lineTo(x + 2, y - 6); ctx.lineTo(x - 1.5, y + 3); ctx.lineTo(x + 2.5, y + 3); ctx.closePath(); ctx.fill();
  ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y + 8, 6, 0, TAU); ctx.fill();
  ctx.strokeStyle = PAL.encre; ctx.lineWidth = 1.3; ctx.stroke();
  ctx.fillStyle = PAL.encre; star4(x, y + 8, 3);
}
