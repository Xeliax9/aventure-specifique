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
  // v64 (passe 2) : un chronomètre de poche accroché à une étiquette en carton (plus de cartouche à liseré coloré) :
  // le temps en gros, le temps à battre et le record écrits dessous, la médaille visée dessinée au bout de l'étiquette
  srTicket(t, best, medal);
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
    const rw = ctx.measureText('recommencer').width, bw = kw + rw + 22, bx = W - 11 - bw;
    cartouche(bx, H - 35, bw, 26, HUD_PLAQUE);
    keycap(cap, bx + 8, H - 17.5);
    txt('recommencer', bx + 8 + kw + 6, H - 18, 12, PAL.creme, 600, 'left');
  }
  ctx.restore();
}
// l'étiquette du chrono (écran, en haut au milieu) : carton kraft, coin coupé, œillet ; le chronomètre à gauche
const SR_KRAFT = '#d9b98a', SR_KRAFT_TXT = '#5a3d1a';
function srTicket(t, best, medal){
  const x = W / 2 - 76, y = 8, w = 176, h = 42, par = chapter.parTime;
  // l'étiquette : rectangle dont le bout droit est coupé en biseau (étiquette de bagage), ombre dure
  const tag = (ox, oy) => {
    ctx.beginPath(); ctx.moveTo(x + ox, y + oy); ctx.lineTo(x + w - 12 + ox, y + oy); ctx.lineTo(x + w + ox, y + 12 + oy);
    ctx.lineTo(x + w + ox, y + h - 12 + oy); ctx.lineTo(x + w - 12 + ox, y + h + oy); ctx.lineTo(x + ox, y + h + oy); ctx.closePath();
  };
  tag(3, 3); ctx.fillStyle = PAL.ombre; ctx.fill();
  tag(0, 0); ctx.fillStyle = SR_KRAFT; ctx.fill(); ctx.strokeStyle = PAL.croute; ctx.lineWidth = 1.5; ctx.stroke();
  // l'œillet (le trou renforcé de l'étiquette)
  ctx.fillStyle = PAL.croute; ctx.beginPath(); ctx.arc(x + w - 9, y + h / 2, 4.2, 0, TAU); ctx.fill();
  ctx.fillStyle = PAL.ombre; ctx.beginPath(); ctx.arc(x + w - 9, y + h / 2, 2.2, 0, TAU); ctx.fill();
  // le temps, en chiffres à largeur fixe (ils ne dansent pas)
  ctx.font = `700 20px ${FU}`; ctx.fillStyle = PAL.encre;
  const ts = fmt(t);
  monoText(ts, x + 84 + ts.length * 5, y + 22, 10);
  // dessous : le temps à battre (et le record)
  let line = (par ? 'à battre ' + fmt(par) : '') + (best ? (par ? ', ' : '') + 'record ' + fmt(best.t) : par ? '' : 'pas encore de record');
  ctx.font = `600 9.5px ${FU}`;
  if(par && ctx.measureText(line).width > 128) line = 'à battre ' + fmt(par);   // trop long : le temps à battre d'abord
  txt(line, x + 84, y + 35, 9.5, SR_KRAFT_TXT, 600, 'center');
  // la médaille visée, épinglée en haut à droite de l'étiquette (rien si plus aucune n'est possible)
  if(medal) srMedalIcon(x + w - 26, y + 2, SR_MEDAL_COL[medal]);
  // le chronomètre de poche, à cheval sur le bout gauche : boîtier crème, couronne, aiguille qui fait un tour par minute
  const cx = x - 2, cy = y + h / 2 + 1, r = 17;
  ctx.fillStyle = PAL.ombre; ctx.beginPath(); ctx.arc(cx + 3, cy + 3, r, 0, TAU); ctx.fill();
  ctx.fillStyle = PAL.encre; ctx.fillRect(cx - 3.5, cy - r - 6, 7, 5); ctx.fillRect(cx - 1.5, cy - r - 2, 3, 3);   // la couronne
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(0.75); ctx.fillRect(-2, -r - 3, 4, 4); ctx.restore();             // le poussoir
  ctx.fillStyle = PAL.creme; ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fill();
  ctx.strokeStyle = PAL.encre; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.lineWidth = 1.5; ctx.lineCap = 'round'; ctx.beginPath();
  for(let k = 0; k < 12; k++){
    const a = k * Math.PI / 6, q = k % 3 ? r - 4 : r - 6.5;
    ctx.moveTo(cx + Math.cos(a) * (r - 3), cy + Math.sin(a) * (r - 3)); ctx.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q);
  }
  ctx.stroke();
  const a = (t / 60000) * TAU - Math.PI / 2;   // un tour par minute, départ en haut
  ctx.strokeStyle = PAL.tomate; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * (r - 4), cy + Math.sin(a) * (r - 4)); ctx.stroke();
  ctx.fillStyle = PAL.encre; ctx.beginPath(); ctx.arc(cx, cy, 2.2, 0, TAU); ctx.fill();
  ctx.lineCap = 'butt';
}
// une petite médaille : deux rubans en V, le disque à la couleur du métal, un trait encre
function srMedalIcon(x, y, col){
  ctx.fillStyle = PAL.indigo;
  ctx.beginPath(); ctx.moveTo(x - 6, y - 6); ctx.lineTo(x - 2, y - 6); ctx.lineTo(x + 1.5, y + 3); ctx.lineTo(x - 2.5, y + 3); ctx.closePath(); ctx.fill();
  ctx.fillStyle = PAL.tomate;
  ctx.beginPath(); ctx.moveTo(x + 6, y - 6); ctx.lineTo(x + 2, y - 6); ctx.lineTo(x - 1.5, y + 3); ctx.lineTo(x + 2.5, y + 3); ctx.closePath(); ctx.fill();
  ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y + 8, 6, 0, TAU); ctx.fill();
  ctx.strokeStyle = PAL.encre; ctx.lineWidth = 1.3; ctx.stroke();
  ctx.fillStyle = PAL.encre; star4(x, y + 8, 3);
}
