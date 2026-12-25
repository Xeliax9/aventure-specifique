// ================================================================
//  COLONNE DE RESSORTS (v0.10.01, demande de l'utilisateur) : des ressorts empilés les uns sur les autres (COL_MIN au moins,
//  même x, serrés). Dès que XELIAX en touche un, il file vers le haut, chaque ressort se comprime à son passage, puis il est
//  lancé en cloche sur la plateforme la plus proche du sommet. Rien à régler dans la salle : la colonne se reconnaît seule.
// ================================================================
const COL_MIN = 5, COL_PAS = 24, COL_VOL = 38;   // ressorts au moins, écart le plus grand entre deux, durée du vol (images)
let colonnes = [], tube = null;

// au chargement de la salle, après les ressorts
function colonnesLoad(){
  colonnes = []; tube = null;
  const reste = springs.filter(s => !s.ride).sort((a, b) => a.x - b.x || b.base - a.base);
  let L = [];
  const clore = () => { if(L.length >= COL_MIN) colonnes.push(colonneDe(L)); L = []; };
  for(const s of reste){
    const d = L[L.length - 1];
    if(d && (d.x !== s.x || d.base - s.base > COL_PAS)) clore();
    L.push(s);
  }
  clore();
}
function colonneDe(L){
  for(const s of L) s.col = true;
  const x = L[0].x, bas = L[0].base, haut = L[L.length - 1].y, cx = x + 10;
  let but = null, best = 1e9;
  for(const p of platforms){
    if(p.move || p.mech || p.w < 60 || p.y > haut + 10 || p.y < haut - 150 || (cx > p.x && cx < p.x + p.w)) continue;
    const d = Math.max(p.x - cx, cx - p.x - p.w);
    if(d < best && d < 260){ best = d; but = p; }
  }
  return {L, x, bas, haut, but};
}

// appelé avant updatePlayer : vrai tant que la colonne ou le vol tient XELIAX
function colonneStep(){
  if(!tube){
    if(!colonnes.length || gdir < 0 || player.dead) return false;
    const c = colonnes.find(c => player.x + player.w > c.x && player.x < c.x + 20 && player.y + player.h > c.haut && player.y < c.bas);
    if(!c) return false;
    tube = {c, t:0, v:3.5, i:0, vol:0, x0:player.x};
    while(tube.i < c.L.length && c.L[tube.i].y > player.y + player.h) tube.i++;   // entré par le milieu : ceux du dessous ne bougent pas
    if(player.dashT) player.dashT = 0;
    setFace(anim, 'open', 80);
  }
  const T = tube, c = T.c;
  T.t++; player.onGround = false; player.standingOn = null; player.vx = 0; player.sliding = 0;
  if(!T.vol){
    T.v = Math.min(12.5, T.v + 0.42);
    const cible = c.x + 10 - player.w / 2;
    player.x += (cible - player.x) * 0.45; player.y -= T.v; player.vy = -T.v;
    const pieds = player.y + player.h;
    while(T.i < c.L.length && (c.L[T.i].y >= pieds - 6)){   // chacun à son tour, du bas vers le haut
      const s = c.L[T.i]; s.t = 12; s.anim = 1;
      if(T.i % 5 === 0) SFX.spring(0.75 + 0.75 * T.i / c.L.length);
      if(T.i % 2 === 0) dust(s.x + 10, s.y, 2);
      T.i++;
    }
    player.sx = 0.76; player.sy = 1.3;
    if(T.t % 2 === 0) particles.push({x:player.x + player.w * fxR(), y:pieds, vx:0, vy:2.2, life:14, max:14, color:'#ffd9e4', grav:0, size:2.2, type:'dot'});
    if(pieds <= c.haut + 4){
      // au bout de la colonne : le grand envol
      SFX.spring(1.6); addShake(5);
      burst(c.x + 10, c.haut, 16, '#ff8fab', 3.4, 32, 0.08, 3, 'star'); ring(c.x + 10, c.haut, '#ffe6a8', 5, 44, 20);
      if(!c.but){ tube = null; player.vy = SPRING_V; player.noCut = true; player.usedDJ = false; return true; }
      const p = c.but, adr = p.x > c.x;
      T.vol = 1; T.x0 = player.x; T.y0 = player.y; T.y1 = p.y - player.h;
      T.x1 = (adr ? p.x + 28 : p.x + p.w - 28) - player.w / 2; player.facing = adr ? 1 : -1;
    }
    return true;
  }
  const k = Math.min(1, T.vol++ / COL_VOL), px = player.x, py = player.y;
  player.x = lerp(T.x0, T.x1, k); player.y = lerp(T.y0, T.y1, k) - Math.sin(k * Math.PI) * 62;
  player.vx = 0; player.vy = player.y - py; anim.spin = REDUCED ? 0 : k;
  if(T.vol % 2 === 0) particles.push({x:px + player.w / 2, y:py + player.h / 2, vx:0, vy:0.2, life:22, max:22, color:T.vol % 4 ? '#ffd54a' : '#ff8fab', grav:0, size:2.8, type:'dot'});
  if(k >= 1){
    tube = null; anim.spin = 0; player.vy = 0; player.usedDJ = false; player.dashReady = true; player.noCut = false;
    player.sx = 1.3; player.sy = 0.72; anim.wobV -= 0.4;
    dust(player.x + player.w / 2, player.y + player.h, 10); SFX.thud(); addShake(3);
  }
  return true;
}
