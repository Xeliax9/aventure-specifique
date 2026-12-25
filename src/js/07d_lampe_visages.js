// =====================================================================
//  LA LAMPE_TIENT DES GROTTES ET LES VISAGES DE XELIAX (v0.10.01, demande de l'utilisateur : ce que montre l'annonce de la
//  saison 2 doit exister dans le jeu). Rien ici ne touche à la physique ni aux règles : que du dessin et de la lumière.
// =====================================================================
// La lampe : il la porte dans Les Grottes, tant que sa main n'est pas prise par l'arme
const lampeOn = () => !!room && !canShoot && chapter.season !== 2 && !chapter.bonus && decoOf() === 'cave' && finaleT === 0;
const LAMPE_TIENT = {a:0, v:0};
// le bras levé qui la tient (appelée après stepCharAnim) ; la lampe se balance avec son élan
function lampePose(a, vx = 0){
  const l = a.arms[1]; l.a += (-0.55 - l.a) * 0.5; l.c += (0.35 - l.c) * 0.5; l.amp = 0.05;
  if(a !== anim) return;
  LAMPE_TIENT.v += -LAMPE_TIENT.a * 0.09 - (vx - (LAMPE_TIENT.vx || 0)) * 0.05; LAMPE_TIENT.v *= 0.92; LAMPE_TIENT.a = clamp(LAMPE_TIENT.a + LAMPE_TIENT.v, -0.7, 0.7); LAMPE_TIENT.vx = vx;
}
function lampePeinte(){
  ctx.strokeStyle = '#3a2616'; ctx.lineWidth = 1.5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(0, -5.6, 3.8, Math.PI, 0); ctx.stroke();
  rr(-4.3, -5.8, 8.6, 2.6, 0.9); ctx.fillStyle = '#c98a3a'; ctx.fill(); ctx.stroke();
  const g = ctx.createRadialGradient(0, 1.6, 0.5, 0, 1.6, 6); g.addColorStop(0, '#fffbe6'); g.addColorStop(0.5, '#ffdf8a'); g.addColorStop(1, '#f0a83a');
  rr(-3.8, -3.2, 7.6, 8.6, 1.7); ctx.fillStyle = g; ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ff9a3c'; ctx.beginPath(); ctx.ellipse(0, 2, 1.7, 2.9, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#fffdf0'; ctx.beginPath(); ctx.ellipse(0, 2.8, 0.9, 1.7, 0, 0, TAU); ctx.fill();
  ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(-1.9, -3); ctx.lineTo(-1.9, 5); ctx.moveTo(1.9, -3); ctx.lineTo(1.9, 5); ctx.globalAlpha *= 0.55; ctx.stroke(); ctx.globalAlpha /= 0.55;
  ctx.lineWidth = 1.5; rr(-4.6, 5.2, 9.2, 2.6, 0.9); ctx.fillStyle = '#a86a1f'; ctx.fill(); ctx.stroke();
}
// au bout de sa main, dans le repère de drawHero ; pendue bien droite même quand il se penche
function drawLampeMain(tip, a){
  ctx.save(); ctx.translate(tip.x, tip.y);
  ctx.rotate(-(a.lean || 0) + (REDUCED ? 0 : a === anim ? LAMPE_TIENT.a * (a.fx < 0 ? -1 : 1) : Math.sin(a.t * 0.16) * 0.14));
  softGlow(0, 10, 25, 25, '255,214,130', 0.62);
  ctx.drawImage(legendPeint('lampe', 14, 22, lampePeinte, 16), -7, -2, 14, 22);
  ctx.restore();
}
const lampeX = () => player.x + player.w / 2 + 22 * player.facing, lampeY = () => player.y + (gdir > 0 ? 8 : player.h - 8);

// --------------------------------------------------------------------- les visages
// Il réagit à ce qui se passe : la peur quand la lave monte ou qu'un monstre est tout près, la joie quand il ramasse,
// la fatigue quand il ne lui reste qu'un cœur. Un visage déjà imposé (coup, pouvoir, cinématique) passe toujours avant
function heroHumeur(s){
  const sous = chCoins - (anim.sous === undefined ? chCoins : anim.sous); anim.sous = chCoins;
  if(cine || finaleT > 0 || s.hurt || s.ko || s.think) return;
  if(sous > 0 && anim.faceT <= 8) setFace(anim, 'open', 24);
  const libre = anim.faceT <= 0 || anim.humeur > 0;
  if(anim.humeur > 0) anim.humeur--;
  if(!libre || anim.face === 'open' && anim.faceT > 0) return;
  const peur = () => { setFace(anim, 'o', 10); anim.humeur = 10; };
  if(room.lava && lavaY < 1e8 && lavaY - player.y - player.h < 120){ peur(); s.look = {x:0.25, y:0.9}; return; }
  if(boss && boss.alive) return;
  const px = player.x + player.w / 2, py = player.y + player.h / 2;
  for(const l of [enemies, bats]) for(const e of l){
    if(!e.alive) continue;
    const dx = e.x + e.w / 2 - px, dy = e.y + e.h / 2 - py;
    if(Math.abs(dx) > 62 || Math.abs(dy) > 46) continue;
    s.look = {x:clamp(dx / 40, -1, 1) * player.facing, y:clamp(dy / 40, -0.9, 0.9) * gdir};
    if(s.onGround) peur();
    return;
  }
  if(lives === 1 && startLives() > 1 && s.onGround && Math.abs(s.vx) < 0.2 && anim.idleT > 50 && anim.idleT < 400){ setFace(anim, 'sad', 6); anim.humeur = 6; s.look = {x:0.3, y:0.8}; }
}
