// =====================================================================
//  SEASON 2 BOSSES: the giant gecko (walls), the yeti (dash), the magpie (gravity)
// =====================================================================
const ARENA_WALL = 40;
function geckoWallX(b, side){ return side < 0 ? ARENA_WALL : W - ARENA_WALL - b.w; }

function setupS2Boss(b){
  b.t = 0; b.vx = 0; b.vy = 0; b.face = -1;
  if(b.mode === 'gecko'){ b.side = -1; b.state = 'crawl'; b.stT = 150; b.fireT = 70; b.leaps = 0; b.runT = 480; }
  if(b.mode === 'yeti'){ yetiGround(b, 160, 90); b.warn = []; b.shL = b.shR = YETI_SHIELD; b.jumpCD = 150; b.hopNext = false; b.plHist = []; }
  if(b.mode === 'magpie'){ b.state = 'hover'; b.stT = 150; b.fireT = 90; b.hx = b.x; b.shotsLeft = MAGPIE_SHOTS; }
}

const YETI_SHIELD = 3;
// v63 : le Yéti saute souvent sur les plateformes de l'arène. Un saut = accroupi (préparation) puis vol ;
// dès l'accroupi, une ombre marque l'endroit où il va retomber (plus d'une seconde pour s'écarter).
// L'atterrissage secoue l'écran et fait tomber de la neige (des stalactites annoncées par leur ombre en phase 2).
const YETI_CROUCH = [0, 30, 24], YETI_FLY = 50, YETI_ARC = 110;
const YETI_PERCH = [0, 110, 95];   // temps passé en haut (images), phase 1 / phase 2
// remet le Yéti au sol, en marche (début du combat, phase 2, après un coup, après une cinématique)
function yetiGround(b, stT, fireT){
  b.y = FLOOR - b.h; b.vy = 0; b.state = 'walk'; b.stT = stT; b.fireT = fireT;
  b.lpl = null; b.chained = false; b.ldown = false;
}
// les plateformes où il peut se poser (assez larges, pas mobiles, pas collées au plafond)
function yetiPerches(b){ return platforms.filter(q => !q.solid && !q.move && !q.gone && q.w >= b.w + 20 && q.y < FLOOR - 40 && q.y - b.h > 20); }
// au hasard, mais jamais trois fois de suite la même plateforme (ni celle où il est déjà)
function yetiPickPerch(b, avoid){
  let c = yetiPerches(b).filter(q => q !== avoid);
  const h = b.plHist || [];
  if(h.length >= 2 && h[h.length - 1] === h[h.length - 2]){ const f = c.filter(q => q.x !== h[h.length - 1]); if(f.length) c = f; }
  return c.length ? c[Math.floor(Math.random() * c.length)] : null;
}
// où redescendre au sol : à côté de la plateforme, mais loin de XELIAX (jamais sur sa tête)
function yetiFloorSpot(b){
  const pc = player.x + player.w / 2, lo = 40, hi = W - 40 - b.w;
  const spots = [b.x - 150, b.x, b.x + 150].map(x => clamp(x, lo, hi));
  const far = spots.filter(x => Math.abs(x + b.w / 2 - pc) >= 120);
  if(far.length) return far[Math.floor(Math.random() * far.length)];
  return spots.reduce((a, x) => Math.abs(x + b.w / 2 - pc) > Math.abs(a + b.w / 2 - pc) ? x : a);
}
// début d'un saut : q = la plateforme visée, ou null pour le sol (en x = tx)
function yetiHop(b, q, tx){
  b.state = 'crouch'; b.stT = YETI_CROUCH[b.phase === 2 ? 2 : 1]; b.crouchMax = b.stT; b.lt = 0;
  b.lx0 = b.x; b.ly0 = b.y; b.lpl = q || null;
  if(q){ b.lx1 = q.x + q.w / 2 - b.w / 2; b.ly1 = q.y - b.h; b.ldown = false; }
  else { b.lx1 = clamp(tx, 40, W - 40 - b.w); b.ly1 = FLOOR - b.h; b.ldown = true; }
  SFX.warn();
}
// il retombe : secousse, neige qui tombe du plafond ; en phase 2, deux stalactites (annoncées) se décrochent
function yetiLand(b){
  const p2 = b.phase === 2, cx = b.x + b.w / 2;
  b.x = b.lx1; b.y = b.ly1;
  addShake(b.ldown ? 7 : 8); SFX.thud(); dust(cx, b.y + b.h, 12);
  ring(cx, b.y + b.h - 2, '#ffffff', 6, 60, 20);
  for(let i = 0; i < 14; i++) particles.push({x:40 + Math.random() * (W - 80), y:-4 - Math.random() * 30, vx:(Math.random() - 0.5) * 0.4, vy:0.8 + Math.random() * 1.2,
    life:120, max:120, color:'#f2fbff', grav:0.01, size:2 + Math.random() * 1.6, type:'dot'});
  if(b.ldown){ yetiGround(b, p2 ? 30 : 40, 40); b.jumpCD = 280; return; }   // de retour au sol, la charge suit vite
  b.plHist = (b.plHist || []).concat(b.lpl ? b.lpl.x : -1).slice(-3);
  if(p2) for(let i = 0; i < 2; i++) b.warn.push({x:60 + Math.random() * (W - 120), t:36 + i * 16});
  b.state = 'perch'; b.stT = YETI_PERCH[p2 ? 2 : 1]; b.fireT = 24;
  if(!b.toldPerch){ b.toldPerch = true; conseil('Il grimpe sur les plateformes !', 'Il grimpe sur les plateformes : son ombre montre où il retombe.', 160); }
}
// the magpie: dash into her when she is stuck to slam her against the side, then 10 shots take one life
// (the count is kept if she comes round before the end)
const MAGPIE_SHOTS = 10, MAGPIE_DAZE = 190;   // dazed about 3 s (30 % shorter than before)
// v61 : à partir de la phase 2, elle reste sonnée bien moins longtemps (phase 2 : 2 s, phase 3 : 1,6 s) ; piqué de voleuse à 12 px/image
// v63 : phase 3 : 1 s de plus écrasée contre le bord (95 → 155 images), le temps de se placer et de tirer
const MAGPIE_DAZE_P = [0, MAGPIE_DAZE, 120, 155], MAGPIE_SWOOP = 12;
const GECKO_RUN_EVERY = 900, GECKO_ACID = 300, GECKO_STUCK_Y = 40;   // 15 s between runs, acid stays 5 s, stuck near the top of the wall
function updateS2Boss(b){
  const p2 = b.phase === 2;
  b.t++;
  if(b.mode === 'gecko'){
    // phase 2: every 15 seconds it comes down to the floor (wherever it is on the walls)
    // the clock keeps ticking all the time (15 s from one run to the next); it goes down as soon as it is back on a wall
    if(p2 && b.runT > 0) b.runT--;
    if(p2 && (b.state === 'crawl' || b.state === 'climb') && b.runT <= 0){
      b.runT = GECKO_RUN_EVERY; b.state = 'prep'; b.stT = 50; b.x = geckoWallX(b, b.side);
      SFX.warn(); popup(b.x + b.w / 2, b.y - 10, 'Il va descendre !', '#9dff5a');
    }
    if(b.state === 'prep'){
      // it shakes, hisses and its eyes turn red, then lets go of the wall
      if(b.stT % 8 === 0) burst(b.x + b.w / 2, b.y + b.h / 2, 2, '#9dff5a', 1.4, 16, 0.1, 2.5, 'goo');
      if(--b.stT <= 0){ b.state = 'runDrop'; b.vy = 0; SFX.bossFlee(); }
      return;
    }
    if(b.state === 'crawl'){
      const ty = clamp(player.y - 10, 50, FLOOR - b.h - 40);
      b.y += clamp((ty - b.y) * 0.03, -1.6, 1.6) * (p2 ? 1.5 : 1);
      b.x = geckoWallX(b, b.side);
      if(--b.fireT <= 0){ b.fireT = p2 ? 60 : 90; spitAcid(b, p2 ? 3 : b.hp <= b.enrage ? 2 : 1); }
      if(--b.stT <= 0){
        startLeap(b);
      }
    } else if(b.state === 'runDrop'){
      b.vy += 0.6; b.y += b.vy;
      if(b.y >= FLOOR - b.h){
        b.y = FLOOR - b.h; b.vy = 0; b.state = 'run'; b.rdir = -b.side; b.lastAcid = b.x;
        addShake(5); SFX.thud(); dust(b.x + b.w / 2, FLOOR, 10);
        if(!b.toldRun){ b.toldRun = true; conseil('Il court au sol et laisse de l\'acide !', 'Il court au sol et laisse de l\'acide : accroche-toi aux murs ou monte sur les plateformes.', 170); }
      }
    } else if(b.state === 'run'){
      b.x += b.rdir * 4.6; b.face = b.rdir;
      if(Math.abs(b.x - b.lastAcid) >= 34){
        b.lastAcid = b.x;
        fires.push({x:clamp(b.x + b.w / 2 - 20, ARENA_WALL, W - ARENA_WALL - 40), w:40, t:0, max:9999, seed:Math.random() * 10, acid:true});
        burst(b.x + b.w / 2, FLOOR - 4, 4, '#7ae04a', 1.6, 20, 0.1, 3, 'goo');
      }
      if(frame % 3 === 0) dust(b.x + b.w / 2 - b.rdir * 18, FLOOR, 2);
      if(b.x <= ARENA_WALL || b.x + b.w >= W - ARENA_WALL){
        b.x = clamp(b.x, ARENA_WALL, W - ARENA_WALL - b.w);
        b.side = b.rdir; b.state = 'climb'; addShake(4); SFX.thud();
        // the whole acid trail stays exactly 5 seconds from now, then dries up everywhere at once
        for(const f of fires) if(f.acid) f.max = f.t + GECKO_ACID;
        b.y = FLOOR - b.h;
      }
    } else if(b.state === 'leap'){
      b.lt++;
      const k = Math.min(1, b.lt / b.ldur);
      b.x = lerp(b.lx0, b.lx1, k); b.y = lerp(b.ly0, b.ly1, k) - Math.sin(k * Math.PI) * 80;
      if(k >= 1){
        b.side = -b.side; b.state = 'crawl'; b.leaps++;
        addShake(4); SFX.thud(); dust(b.side < 0 ? ARENA_WALL : W - ARENA_WALL, b.y + b.h / 2, 8);
        if(!p2 && b.leaps >= 2){ b.leaps = 0; b.state = 'drop'; b.vy = 0; }
        else { if(p2) b.leaps = 0; b.stT = p2 ? 70 : 110; }
      }
    } else if(b.state === 'drop'){
      b.vy += 0.5; b.y += b.vy;
      if(b.y >= FLOOR - b.h){ b.y = FLOOR - b.h; b.vy = 0; b.state = 'stun'; b.stT = 160; addShake(8); SFX.thud(); dust(b.x + b.w / 2, FLOOR, 12); popup(b.x + b.w / 2, b.y - 8, bossAide() ? 'Saute-lui dessus !' : 'Il est sonné !', '#ffe58a'); }
    } else if(b.state === 'stuckUp'){
      b.stT++; b.x = geckoWallX(b, b.side);
      b.y = lerp(b.sy0, GECKO_STUCK_Y, easeOutCubic(Math.min(1, b.stT / 30)));
      if(b.stT >= 30){ b.state = 'stuck'; b.stT = 300; }
    } else if(b.state === 'stun' || b.state === 'stuck'){
      if(--b.stT <= 0){ b.state = b.state === 'stun' ? 'climb' : 'crawl'; b.stT = 90; b.fireT = 40; }
    } else if(b.state === 'climb'){
      b.x = geckoWallX(b, b.side);
      b.y -= 2.6;
      if(b.y <= 170){ b.state = 'crawl'; b.stT = p2 ? 80 : 120; b.fireT = 40; }
    }
    return;
  }
  if(b.mode === 'yeti'){
    // falling icicles announced by a shadow on the floor
    for(const w of b.warn) if(--w.t === 0) bullets.push({x:w.x - 6, y:-30, w:12, h:26, vx:0, vy:2, grav:0.42, kind:'icicle'});
    b.warn = b.warn.filter(w => w.t > 0);
    // phase 2 : XELIAX reste sur une plateforme ? le Yéti vient l'y chercher (toujours annoncé par l'accroupi et l'ombre)
    // (jamais juste après une boule de neige : on ne doit pas avoir à fuir l'ombre droit dans une boule)
    b.snowT = (b.snowT || 0) + 1;
    if(b.state === 'walk' && p2 && --b.jumpCD <= 0 && b.snowT > 45 && player.onGround && player.y + player.h <= FLOOR - 60){
      const pc = player.x + player.w / 2, pl = yetiPerches(b).find(q => pc > q.x && pc < q.x + q.w && Math.abs(player.y + player.h - q.y) < 4);
      if(pl){ yetiHop(b, pl); popup(b.x + b.w / 2, b.y - 10, 'Il saute !', '#bfe6ff'); }
    }
    if(b.state === 'crouch'){
      // la préparation : il s'accroupit, l'ombre est déjà là où il va retomber
      b.face = Math.sign(b.lx1 - b.lx0) || b.face;
      if(b.stT % 6 === 0) burst(b.x + b.w / 2, b.y + b.h - 2, 2, '#e8f8ff', 1.2, 14, 0.05, 2.4, 'puff');
      if(--b.stT <= 0){ b.state = 'jump'; b.lt = 0; b.lx0 = b.x; b.ly0 = b.y; SFX.bossFlee(); dust(b.x + b.w / 2, b.y + b.h, 6); }
    } else if(b.state === 'jump'){
      b.lt++;
      const k = Math.min(1, b.lt / YETI_FLY);
      b.x = lerp(b.lx0, b.lx1, k); b.y = lerp(b.ly0, b.ly1, k) - Math.sin(k * Math.PI) * YETI_ARC;
      b.face = Math.sign(b.lx1 - b.lx0) || b.face;
      if(k >= 1) yetiLand(b);
    } else if(b.state === 'perch'){
      // en haut : il bombarde XELIAX de boules de neige (casse-lui les boucliers au tir pendant ce temps)
      b.face = Math.sign(player.x + player.w / 2 - (b.x + b.w / 2)) || b.face;
      if(--b.fireT <= 0){
        b.fireT = p2 ? 30 : 40;
        const cx = b.x + b.w / 2, cy = b.y + 10, dx = player.x + player.w / 2 - cx;
        bullets.push({x:cx - 7, y:cy - 7, w:14, h:14, vx:clamp(dx / 45, -5.5, 5.5), vy:-4, grav:0.2, kind:'snow'});
        b.throwT = 14; SFX.bossShot();
      }
      if(--b.stT <= 0){
        // phase 2 : une fois sur deux, il bondit directement sur une autre plateforme (une seule fois de suite)
        const next = p2 && !b.chained && Math.random() < 0.5 ? yetiPickPerch(b, b.lpl) : null;
        if(next){ b.chained = true; yetiHop(b, next); }
        else { b.chained = false; yetiHop(b, null, yetiFloorSpot(b)); }
      }
    }
    if(b.state === 'walk'){
      const dir = Math.sign(player.x + player.w / 2 - (b.x + b.w / 2)) || b.face;
      b.face = dir;
      b.x = clamp(b.x + dir * (p2 ? 1.3 : 0.9), 32, W - 32 - b.w);
      // pas de boule de neige dans les 45 dernières images de la marche (le saut ou la charge arrive)
      if(--b.fireT <= 0 && b.stT > 45){
        b.fireT = p2 ? 75 : 105; b.snowT = 0;
        const cx = b.x + b.w / 2, cy = b.y + 10, dx = player.x + player.w / 2 - cx;
        bullets.push({x:cx - 7, y:cy - 7, w:14, h:14, vx:clamp(dx / 55, -5.5, 5.5), vy:-6, grav:0.2, kind:'snow'});
        b.throwT = 14; SFX.bossShot();
      }
      if(--b.stT <= 0){
        // il alterne : une charge contre le mur, puis un saut sur une plateforme, puis une charge…
        const q = b.hopNext ? yetiPickPerch(b) : null;
        if(q){ b.hopNext = false; yetiHop(b, q); }
        else { b.hopNext = true; b.state = 'roar'; b.stT = 46; SFX.warn(); }
      }
    } else if(b.state === 'roar'){
      b.face = Math.sign(player.x + player.w / 2 - (b.x + b.w / 2)) || b.face;
      if(--b.stT <= 0){ b.state = 'charge'; b.cdir = b.face; SFX.bossFlee(); addShake(4); }
    } else if(b.state === 'charge'){
      b.x += b.cdir * (p2 ? 7.4 : 6.2);
      if(frame % 3 === 0) dust(b.x + b.w / 2 - b.cdir * 20, FLOOR, 2);
      if(b.x <= 32 || b.x + b.w >= W - 32){
        b.x = clamp(b.x, 32, W - 32 - b.w);
        b.state = 'dizzy'; b.stT = p2 ? 115 : 150;
        addShake(13); SFX.thud(); SFX.crumble();
        burst(b.cdir > 0 ? W - 32 : 32, b.y + 20, 16, '#e8f8ff', 3, 30, 0.1, 3, 'puff');
        popup(b.x + b.w / 2, b.y - 10, !bossAide() ? 'Il est sonné !' : (b.cdir > 0 ? b.shL : b.shR) > 0 ? 'Casse son bouclier au tir, puis dash !' : 'Fonce dedans : dash !', '#ffe58a');
        if(p2) for(let i = 0; i < 4; i++) b.warn.push({x:60 + Math.random() * (W - 120), t:30 + i * 14});
      }
    } else if(b.state === 'dizzy'){
      // v63 : moins d'attente après l'étourdissement (le saut sur une plateforme suit)
      if(--b.stT <= 0){ b.state = 'walk'; b.stT = p2 ? 50 : 60; b.fireT = 50; }
    }
    return;
  }
  if(b.mode === 'magpie'){
    const top = 34, bottom = FLOOR - b.h, p3 = b.phase === 3;
    if(b.stolen && !b.carry && (b.stolen === 'dash' ? hasDash : hasDJ)) b.stolen = null;
    // after each hit she shakes the nest: in phase 1 everyone falls back onto the hay, in phase 2 the world turns over
    if(b.nestT > 0){
      if(b.nestT === 50) popup(b.x + b.w / 2, b.y - 10, 'Le nid tremble !', '#ffe58a');
      if(--b.nestT === 0){
        const want = b.phase >= 2 ? -gdir : 1;
        addShake(9); SFX.thud();
        if(want !== gdir){ setGravity(want); showToast(p2 ? 'Elle retourne le nid !' : 'Elle secoue le nid : tout le monde retombe !', 110); }
        magpieRain(b);
      }
    }
    // v61 : la pluie de trésor : chaque objet scintille un instant là d'où il va tomber, puis tombe dans le sens de la gravité
    if(b.rain && b.rain.length){
      const srcY = gdir > 0 ? 40 : FLOOR - 16;
      for(const r of b.rain){
        if(r.t % 4 === 0) particles.push({x:r.x + 6 + (Math.random() - 0.5) * 10, y:srcY + (gdir > 0 ? 2 : 10), vx:(Math.random() - 0.5) * 0.6, vy:gdir * (0.4 + Math.random() * 0.6), life:18, max:18, color:r.kind === 'goldfall' ? '#ffe066' : '#dfe6f2', grav:0, size:2.4, type:'dot'});
        if(--r.t <= 0) bullets.push({x:r.x, y:srcY, w:12, h:12, vx:0, vy:gdir * 1.2, grav:gdir * 0.085, kind:r.kind, fallDie:true});
      }
      b.rain = b.rain.filter(r => r.t > 0);
    }
    if(b.state === 'hover'){
      const tx = clamp(player.x + player.w / 2 - b.w / 2 + Math.sin(b.t * 0.03) * 120, 40, W - 40 - b.w);
      b.x += clamp((tx - b.x) * 0.025, -2.6, 2.6) * (p2 ? 1.4 : 1);
      b.y += (150 + Math.sin(b.t * 0.05) * 30 - b.y) * 0.06;
      b.face = player.x + player.w / 2 > b.x + b.w / 2 ? 1 : -1;
      if(!p2 && --b.fireT <= 0){
        // phase 1: a single shiny trinket thrown at XELIAX now and then
        b.fireT = 70;
        const [cx, cy] = magpieBeak(b), a = Math.atan2(player.y + player.h / 2 - cy, player.x + player.w / 2 - cx);
        for(const s of [-0.22, 0, 0.22]) bullets.push({x:cx - 6, y:cy - 6, w:12, h:12, vx:Math.cos(a + s) * 2.8, vy:Math.sin(a + s) * 2.8, kind:'trinket', rot:0});
        b.throwT = 12;
        SFX.bossShot();
      }
      if(b.phase >= 2 && --b.fireT <= 0){
        b.fireT = p3 ? 50 : 48; b.volley = (b.volley || 0) + 1;
        const [cx, cy] = magpieBeak(b), a = Math.atan2(player.y + player.h / 2 - cy, player.x + player.w / 2 - cx);
        for(const s of (p3 || b.volley % 3 === 0 ? [-0.5, -0.25, 0, 0.25, 0.5] : [-0.3, 0, 0.3])) bullets.push({x:cx - 6, y:cy - 6, w:12, h:12, vx:Math.cos(a + s) * 3.2, vy:Math.sin(a + s) * 3.2, kind:'trinket', rot:0});
        b.throwT = 12;
        SFX.bossShot();
      }
      if(--b.stT <= 0 && magpieWantsSteal(b)){
        // v61 : le piqué de voleuse : elle vise XELIAX lui-même ; touché = un pouvoir volé (pas de cœur perdu)
        b.state = 'swoopAim'; b.stT = 32; SFX.warn();   // v61 : annonce plus courte (46 → 32 images)
        b.want = p3 ? (hasDash ? 'dash' : 'doubleJump') : (hasDJ ? 'doubleJump' : 'dash');
        popup(b.x + b.w / 2, b.y - 14, b.want === 'dash' ? 'Elle veut ton dash !' : 'Elle veut ton double saut !', '#7df9ff');
        if(!b.toldSteal){ b.toldSteal = true; conseil('Voleuse !', 'Voleuse ! Esquive son piqué, sinon elle te prend un pouvoir', 170); }
      } else if(b.stT <= 0){
        b.state = 'aim'; b.stT = p3 ? 30 : p2 ? 34 : 42; SFX.warn();
        b.tx = clamp(player.x + player.w / 2 - b.w / 2, 30, W - 30 - b.w);
        // phase 3: two dives straight at XELIAX, wherever he is, then a last one at the other side, where she gets stuck
        if(p3){ b.chain = 2; b.ty = clamp(player.y + player.h / 2 - b.h / 2, top, bottom); }
        else
        // phase 1: she dives at the side you're standing on (only the ceiling holds her);
        // phase 2: she's wary and dives at the OTHER side, so you have to flip over (orbs, edges) and dash into her
        b.ty = b.phase === 2 ? (gdir > 0 ? top : bottom) : (gdir > 0 ? bottom : top);
      }
    } else if(b.state === 'aim'){
      b.y += (b.ty > 150 ? -0.6 : 0.6);
      if(--b.stT <= 0){ b.state = 'dive'; const d = Math.hypot(b.tx - b.x, b.ty - b.y) || 1; const sp = p3 ? 10.5 : p2 ? 10 : 8.5; b.vx = (b.tx - b.x) / d * sp; b.vy = (b.ty - b.y) / d * sp; SFX.bossFlee(); }
    } else if(b.state === 'dive'){
      b.x += b.vx; b.y += b.vy;
      if((b.tx - b.x) * b.vx + (b.ty - b.y) * b.vy <= 0){
        if(p3 && b.chain > 0){
          // she brakes in mid-air, turns round and aims again
          b.x = clamp(b.tx, 30, W - 30 - b.w); b.y = b.ty; b.chain--;
          b.state = 'aim'; b.stT = 26; SFX.warn();
          b.tx = clamp(player.x + player.w / 2 - b.w / 2, 30, W - 30 - b.w);
          b.ty = b.chain > 0 ? clamp(player.y + player.h / 2 - b.h / 2, top, bottom) : (gdir > 0 ? top : bottom);
          b.face = b.tx > b.x ? 1 : -1;
          burst(b.x + b.w / 2, b.y + b.h / 2, 8, '#ffffff', 2, 20, 0, 3, 'puff');
          return;
        }
        b.x = clamp(b.x, 30, W - 30 - b.w); b.y = b.ty;
        if(b.phase === 1 && b.ty > 150){
          // phase 1: the hay is far too soft, she bounces straight back up
          b.state = 'bounce'; b.stT = 22; b.vy = -6.5; b.vx *= 0.25;
          addShake(5); SFX.spring(); dust(b.x + b.w / 2, FLOOR, 14);
          for(let i = 0; i < 10; i++) particles.push({x:b.x + Math.random() * b.w, y:FLOOR - 4, vx:(Math.random() - 0.5) * 4, vy:-2 - Math.random() * 2.5, life:40, max:40, color:i % 2 ? '#e8c26a' : '#c9973e', grav:0.15, size:3, type:'crumb', rot:Math.random() * TAU, vr:0.3});
          popup(b.x + b.w / 2, b.y - 8, 'Le foin amortit !', '#ffe58a');
          if(!b.toldHay){ b.toldHay = true; conseil('', 'Le foin est trop mou : fais-la plonger vers le plafond.', 160); }
          return;
        }
        b.state = 'stuck'; b.ceil = b.ty < 150; b.stT = p3 ? 95 : p2 ? 110 : 135;   // v61 : coincée moins longtemps en phases 2 et 3 (avant 170 / 150)
        if(b.phase === 2 && !b.toldFlip){ b.toldFlip = true; conseil('Elle se cache de l\'autre côté !', 'Elle se cache de l\'autre côté : retourne-toi et dash.', 170); }
        addShake(10); SFX.thud();
        const sy = b.ceil ? top - 4 : FLOOR;
        burst(b.x + b.w / 2, sy, 12, '#e8d8ff', 3, 30, b.ceil ? -0.1 : 0.1, 3, 'puff');
        popup(b.x + b.w / 2, b.ceil ? b.y + b.h + 18 : b.y - 8, bossAide() ? 'Coincée ! Dash dedans !' : 'Coincée !', '#ffe58a');
        if(!b.toldDash){ b.toldDash = true; conseil('', 'Fonce-lui dedans avec le dash pour l\'écraser contre le bord.', 170); }
        if(p2 && !b.ceil){
          bullets.push({x:b.x - 12, y:FLOOR - 14, w:16, h:14, vx:-3.4, vy:0, kind:'wave'});
          bullets.push({x:b.x + b.w - 4, y:FLOOR - 14, w:16, h:14, vx:3.4, vy:0, kind:'wave'});
        }
      }
    } else if(b.state === 'swoopAim'){
      // elle suit XELIAX du regard, puis verrouille sa cible un court instant avant de partir (le temps d'esquiver)
      // v61 : elle vise jusqu'au tout dernier moment (5 images avant de partir)
      if(b.stT > 5){ b.tx = clamp(player.x + player.w / 2 - b.w / 2, 30, W - 30 - b.w); b.ty = clamp(player.y + player.h / 2 - b.h / 2, top, bottom); }
      b.face = b.tx > b.x ? 1 : -1;
      if(--b.stT <= 0){ b.state = 'swoop'; const d = Math.hypot(b.tx - b.x, b.ty - b.y) || 1; b.vx = (b.tx - b.x) / d * MAGPIE_SWOOP; b.vy = (b.ty - b.y) / d * MAGPIE_SWOOP; b.swT = Math.ceil(d / MAGPIE_SWOOP) + 34; SFX.bossFlee(); }
    } else if(b.state === 'swoop'){
      // v61 : piqué très rapide, qui tourne vers XELIAX en plein vol (virage limité : un dash ou un saut au dernier moment passe encore)
      const px = player.x + player.w / 2 - b.w / 2 - b.x, py = player.y + player.h / 2 - b.h / 2 - b.y, pd = Math.hypot(px, py) || 1;
      b.vx += (px / pd * MAGPIE_SWOOP - b.vx) * 0.07; b.vy += (py / pd * MAGPIE_SWOOP - b.vy) * 0.07;
      b.face = b.vx > 0 ? 1 : -1;
      b.x = clamp(b.x + b.vx, 30, W - 30 - b.w); b.y = clamp(b.y + b.vy, top, bottom);
      if(frame % 2 === 0) burst(b.x + b.w / 2, b.y + b.h / 2, 1, '#7df9ff', 1.2, 14, 0, 3, 'puff');
      if(--b.swT <= 0){ b.state = 'rise'; popup(b.x + b.w / 2, b.y - 10, 'Raté !', '#ffe58a'); }
    } else if(b.state === 'carry'){
      // elle emporte le pouvoir de l'autre côté du nid et l'y lâche
      b.x += (b.dx - b.x) * 0.09; b.y += (b.dy - b.y) * 0.09; b.face = b.dx > b.x ? 1 : -1;
      if(--b.stT <= 0){
        powerUps.push({x:b.px2, y:b.py2, type:b.carry, id:'pie-vol-' + b.t, w:20, h:20, got:false, back:true});
        sparkle(b.px2 + 10, b.py2 + 10, 16, POWER_COLORS[b.carry]); ring(b.px2 + 10, b.py2 + 10, POWER_COLORS[b.carry], 5, 40, 22);
        tone(700, 0.3, 'sine', 0.04, 160);
        b.carry = null; b.state = 'rise';
      }
    } else if(b.state === 'bounce'){
      b.x = clamp(b.x + b.vx, 30, W - 30 - b.w); b.y += b.vy; b.vy += 0.3;
      if(--b.stT <= 0) b.state = 'rise';
    } else if(b.state === 'stuck'){
      if(frame % 10 === 0) b.shakeX = (Math.random() - 0.5) * 3;
      if(--b.stT <= 0){ b.state = 'rise'; }
    } else if(b.state === 'pushed'){
      // slammed along the floor / ceiling by the dash, until she hits the side of the nest
      b.x += b.vx; b.spin = (b.spin || 0) + 0.45;
      if(frame % 2 === 0) burst(b.x + b.w / 2, b.y + b.h / 2, 1, '#ffffff', 1.5, 14, 0, 3, 'puff');
      if(b.x <= 30 || b.x + b.w >= W - 30){
        b.x = clamp(b.x, 30, W - 30 - b.w); b.face = b.vx > 0 ? 1 : -1;
        b.state = 'dazed'; b.stT = b.dazeMax = MAGPIE_DAZE_P[b.phase] || MAGPIE_DAZE; b.spin = 0;
        addShake(12); SFX.thud(); SFX.crumble();
        burst(b.vx > 0 ? W - 30 : 30, b.y + b.h / 2, 16, '#e8d8ff', 3, 30, 0.05, 3, 'puff');
        for(let i = 0; i < 8; i++) particles.push({x:b.x + b.w / 2, y:b.y + b.h / 2, vx:(Math.random() - 0.5) * 4, vy:(Math.random() - 0.5) * 4, life:50, max:50, color:i % 2 ? '#1a1430' : '#ffffff', grav:0.05, size:3, type:'confetti', rot:Math.random() * TAU, vr:0.3, drag:0.95});
        popup(b.x + b.w / 2, b.ceil ? b.y + b.h + 18 : b.y - 10, bossAide() ? 'Sonnée ! Tire-lui dessus !' : 'Sonnée !', '#ffe58a');
        if(!b.toldShoot){ b.toldShoot = true; conseil('', 'Elle est sonnée : tire-lui dessus. ' + MAGPIE_SHOTS + ' tirs = 1 point de vie', 190); }
      }
    } else if(b.state === 'dazed'){
      if(frame % 8 === 0) b.shakeX = (Math.random() - 0.5) * 2;
      if(--b.stT <= 0){ b.state = 'rise'; popup(b.x + b.w / 2, b.y - 10, 'Elle reprend ses esprits !', '#ff9ac0'); SFX.warn(); }
    } else if(b.state === 'rise'){
      b.y += (150 - b.y) * 0.08;
      if(Math.abs(b.y - 150) < 4){ b.state = 'hover'; b.stT = p3 ? 60 : p2 ? 75 : 95; b.fireT = 45; }
    }
  }
}

// phase 2: each shot on the walls counts; at 5 it slips up to the very top of the wall and stays stuck there
const GECKO_SHOTS = 5;
function geckoShot(b, n){
  b.shots = Math.min(GECKO_SHOTS, (b.shots || 0) + n); b.hitT = 6;
  SFX.ting(); addShake(1.5);
  if(b.shots < GECKO_SHOTS){ popup(b.x + b.w / 2, b.y - 10, b.shots + ' / ' + GECKO_SHOTS, '#9dff5a'); return; }
  b.shots = 0; b.state = 'stuckUp'; b.stT = 0; b.sy0 = b.y; b.x = geckoWallX(b, b.side);
  popup(b.x + b.w / 2, b.y - 8, 'Il est sonné !', '#ffe58a'); SFX.warn(); addShake(5);
  if(!b.toldWall){ b.toldWall = true; conseil('', 'Il est collé en haut du mur : grimpe le mur et saute-lui dessus.', 190); }
}
function startLeap(b){
  b.state = 'leap'; b.lt = 0; b.ldur = b.phase === 2 ? 42 : 54;
  b.lx0 = b.x; b.ly0 = b.y; b.lx1 = geckoWallX(b, -b.side); b.ly1 = clamp(player.y - 20, 60, 230);
  SFX.flip();
}
function spitAcid(b, n){
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2, dx = player.x + player.w / 2 - cx;
  // v0.10.01 : l'acide part de sa gueule (tournée vers l'arène), plus du milieu de son ventre
  const mx = cx - b.side * 14, my = cy - 24;
  b.throwT = 10;
  for(let i = 0; i < n; i++){
    const spread = (i - (n - 1) / 2) * 1.1;
    bullets.push({x:mx - 6, y:my - 6, w:12, h:12, vx:clamp(dx / 60, -5, 5) + spread, vy:-4 - Math.random() * 0.6, grav:0.16, kind:'acid'});
  }
  SFX.bossShot();
}

// when can it be hit, and when is it harmless
// the magpie can be stomped only in phase 1 (stuck in the ceiling); in phase 2 her trinket armour only gives way to a dash
function bossWeak(b){ return b.mode === 'gecko' && (b.state === 'stun' || b.state === 'stuck' || b.state === 'stuckUp'); }
function bossDashWeak(b){ return bossWeak(b) || (b.mode === 'yeti' && b.state === 'dizzy') || (b.mode === 'magpie' && b.state === 'stuck'); }
function bossHarmless(b){ return bossDashWeak(b) || (b.mode === 'magpie' && (b.state === 'pushed' || b.state === 'dazed')) || (S2_BOSS.has(b.mode) && b.inv > 0); }
// v63 : les babioles partent du bout de son bec (avant : du milieu du corps, on aurait dit un tas d'or pendu sous elle)
function magpieBeak(b){ return [b.x + b.w / 2 + (b.face || 1) * 30, b.y + b.h / 2 - 5]; }
// a shot on the dazed magpie: 10 of them take one life
function magpieShot(b, n){
  b.shotsLeft = Math.max(0, (b.shotsLeft || MAGPIE_SHOTS) - n); b.hitT = 5;
  SFX.ting(); addShake(1.2);
  if(b.shotsLeft > 0){ popup(b.x + b.w / 2, b.ceil ? b.y + b.h + 14 : b.y - 8, String(b.shotsLeft), '#ffe58a'); return; }
  b.shotsLeft = MAGPIE_SHOTS;
  bossDamage(); bossHitReact(b);
}
function bossHitReact(b){
  if(!b.alive || cine || b.dying) return;
  if(b.mode === 'gecko'){ b.state = b.state === 'stun' ? 'climb' : 'crawl'; b.stT = 90; b.fireT = 60; }
  if(b.mode === 'yeti'){ yetiGround(b, 100, 60); b.shL = b.shR = YETI_SHIELD; }   // v63 : il repart plus vite (son saut sur une plateforme suit)
  if(b.mode === 'magpie'){ b.state = 'rise'; b.nestT = 50; }   // ...then she shakes the nest
}

// touching a season 2 boss: stomp it (gecko, magpie), dash into it (all three, when dazed), or get hurt
function bossContact2(prevBottom, prevTop){
  const b = boss;
  if(!overlap(player, b)) return false;
  const G = gdir;
  const onTop = G > 0 ? (player.vy > 0 && prevBottom <= b.y + 16) : (player.vy < 0 && prevTop >= b.y + b.h - 16);
  if(player.dashT > 0 && b.mode === 'magpie' && b.state === 'stuck'){
    // the dash slams her along the floor / ceiling towards the side of the nest
    b.state = 'pushed'; b.vx = player.dashDir * 9; b.face = player.dashDir;
    addShake(6); SFX.stomp(); burst(b.x + b.w / 2, b.y + b.h / 2, 10, '#ffffff', 3, 20, 0, 3, 'star');
    player.dashT = 0; player.vx = -player.dashDir * 3.5; player.vy = -5 * G; player.noCut = true;
    return false;
  }
  if(player.dashT > 0 && bossDashWeak(b) && b.mode !== 'magpie'){
    const fromLeft = player.x + player.w / 2 < b.x + b.w / 2;
    if(b.mode === 'yeti' && (fromLeft ? b.shL : b.shR) > 0){
      SFX.ting(); burst(fromLeft ? b.x : b.x + b.w, b.y + b.h / 2, 8, '#bfe6ff', 2.4, 20, 0.05, 3, 'star');
      if(toast.t <= 0) conseil('Son bouclier de glace tient bon !', 'Son bouclier de glace tient bon : tire dessus d\'abord.', 120);
    }
    else if(b.inv <= 0){ bossDamage(); bossHitReact(b); }
    player.dashT = 0; player.vx = -player.dashDir * 3.5; player.vy = -5 * G; player.noCut = true;
    return false;
  }
  if(onTop){
    if(bossWeak(b) && b.inv <= 0){ bossDamage(); bossHitReact(b); }
    else if(b.mode === 'yeti'){ SFX.ting(); if(toast.t <= 0) conseil('Son casque de glace protège sa tête !', 'Son casque de glace protège sa tête : utilise le dash.', 110); }
    else if(b.mode === 'magpie'){ SFX.ting(); if(toast.t <= 0) conseil('Lui sauter dessus ne sert à rien !', 'Lui sauter dessus ne sert à rien : dash dedans quand elle est coincée, puis tire.', 140); }
    player.y = G > 0 ? b.y - player.h : b.y + b.h;
    player.vy = -10.5 * G; player.noCut = true; player.usedDJ = false; player.dashReady = true;
    player.sx = 0.75; player.sy = 1.3;
    anim.wobV -= 0.4; setFace(anim, 'open', 30);
    return false;
  }
  if(b.mode === 'magpie' && b.state === 'swoop' && (hasDJ || hasDash)){ if(player.invuln <= 0 && !player.dead) magpieSteal(b); return false; }
  if(b.mode === 'magpie' && b.state === 'carry') return false;
  if(bossHarmless(b)) return false;
  hurt(b.x + b.w / 2);
  return state !== 'play';
}

// v61 : après chaque coup, le nid secoué fait pleuvoir le trésor de la pie : des fourchettes (elles piquent) et
// 2 pièces d'or (à attraper : +1 pièce chacune). 9 colonnes possibles, il reste toujours des couloirs libres.
function magpieRain(b){
  const cols = [0, 1, 2, 3, 4, 5, 6, 7, 8].sort(() => Math.random() - 0.5), forks = b.phase === 1 ? 3 : b.phase === 2 ? 4 : 5;
  b.rain = cols.slice(0, forks + 2).map((c, i) => ({x:54 + c * 65, kind:i < forks ? 'fork' : 'goldfall', t:34 + i * 7}));
  if(!b.toldRain){ b.toldRain = true; conseil('Son trésor dégringole !', 'Son trésor dégringole ! Évite les fourchettes, attrape les pièces', 170); }
}
// v61 : la pie vole un pouvoir en plein combat (phases 2 et 3, un plongeon sur trois, jamais deux pouvoirs à la fois).
// Phase 2 : le double saut ; phase 3 : le dash (sans lui, impossible de l'écraser contre le bord). Le pouvoir est lâché
// de l'autre côté du nid (au plafond si XELIAX est au sol, et l'inverse) : il faut retourner la gravité pour le reprendre.
function magpieWantsSteal(b){
  b.cyc = (b.cyc || 0) + 1;
  return b.phase >= 2 && !b.stolen && b.cyc % 3 === 2 && (hasDJ || hasDash);
}
function magpieSteal(b){
  const t = b.want === 'dash' && hasDash ? 'dash' : hasDJ ? 'doubleJump' : 'dash';
  if(t === 'dash'){ hasDash = false; player.dashT = 0; } else hasDJ = false;
  b.stolen = t; b.carry = t; b.state = 'carry'; b.stT = 50;
  b.px2 = player.x + player.w / 2 < W / 2 ? 500 : 120; b.py2 = gdir > 0 ? 42 : FLOOR - 28;
  b.dx = b.px2 - 14; b.dy = gdir > 0 ? 70 : 250;
  player.invuln = 70; player.vy = -5 * gdir; player.vx = (player.x + player.w / 2 < b.x + b.w / 2 ? -1 : 1) * 4; player.noCut = true;
  setFace(anim, 'hurt', 60); SFX.crack(); addShake(7);
  burst(player.x + player.w / 2, player.y + player.h / 2, 14, '#7df9ff', 2.4, 30, 0.04, 3, 'star');
  showToast(t === 'dash' ? 'La pie t\'a volé ton dash ! Il brille de l\'autre côté du nid : retourne la gravité' : 'La pie t\'a volé ton double saut ! Il brille de l\'autre côté du nid : retourne la gravité', 200);
}
// le combat recommence ou se termine : elle rend ce qu'elle a pris
function magpieGiveBack(b){
  if(!b || b.mode !== 'magpie' || !b.stolen) return;
  if(b.stolen === 'dash') hasDash = true; else hasDJ = true;
  b.stolen = null; b.carry = null;
}

// the magpie lets go of the ficelle: it tumbles down, XELIAX has to catch it
function dropFicelle(b){
  key = {x:b.x + b.w / 2 - 17, y:b.y + b.h / 2, w:34, h:16, got:false, kind:'ficelle', fall:true, vy:-5, rot:0};
  sparkle(b.x + b.w / 2, b.y + b.h / 2, 20, '#ffe066');
  for(let i = 0; i < 16; i++) particles.push({x:b.x + b.w / 2, y:b.y + b.h / 2, vx:(Math.random() - 0.5) * 5, vy:-2 - Math.random() * 3, life:90, max:90, color:i % 2 ? '#1a1430' : '#ffffff', grav:0.08, size:3, type:'confetti', rot:Math.random() * TAU, vr:0.3, drag:0.97});
  showToast('La pie lâche la ficelle aux olives : attrape-la !', 170);
  SFX.key();
}

// ---------------------------------------------------------------- drawing
function drawGecko(b){
  const x = ix(b), y = iy(b), cx = x + b.w / 2, cy = y + b.h / 2;
  const p2 = b.phase === 2, hit = b.hitT > 0 || (b.inv > 0 && Math.floor(b.inv / 4) % 2 === 0);
  const body = hit ? '#ffffff' : p2 ? '#ef7a3c' : '#5fd36a', dark = p2 ? '#6a2410' : '#1f6a2c', belly = p2 ? '#ffd2a0' : '#e8f59a';
  const dazed = b.state === 'stun' || b.state === 'stuck' || b.state === 'stuckUp';
  const prep = b.state === 'prep', run = b.state === 'run', angryEyes = prep || run || b.state === 'runDrop';
  // v0.10.01 : avant de cracher il tourne la tête vers l'arène et sa gorge se gonfle ; avant de bondir il se plaque au mur
  // et fixe l'autre côté ; touché, il grimace ; à son entrée il siffle, gueule ouverte
  const pain = bossPain(b), ko = pain > 0 || b.dying > 0, crawl = b.state === 'crawl' && !ko;
  const spit = crawl ? windUp(b.fireT, 26) : 0, coil = crawl ? windUp(b.stT, 22) : 0, spat = crawl && b.throwT > 0 ? b.throwT / 10 : 0;
  const hiss = (bossEntrance() && cine.t > 148 && cine.t < 205) || raging();
  ctx.save(); ctx.translate(cx, cy);
  // wind-up before the run: it trembles harder and harder
  if(prep){ const k = 1 - b.stT / 50; ctx.translate((Math.random() - 0.5) * 5 * k, (Math.random() - 0.5) * 3 * k); }
  // orientation: along the wall (head up, feet on the wall), on the floor, or following the leap
  if(b.state === 'leap'){
    const vx = (b.lx1 - b.lx0) / b.ldur, k = b.lt / b.ldur, vy = (b.ly1 - b.ly0) / b.ldur - Math.cos(k * Math.PI) * Math.PI * 80 / b.ldur;
    ctx.rotate(Math.atan2(vy, vx)); if(vx < 0) ctx.scale(1, -1);
  } else if(b.state === 'run' || b.state === 'runDrop'){ if((b.state === 'run' ? b.rdir : -b.side) < 0) ctx.scale(-1, 1); }
  else if(b.state === 'stun' || b.state === 'drop'){ if(b.side > 0) ctx.scale(-1, 1); }
  else { ctx.rotate(-Math.PI / 2); if(b.side < 0) ctx.scale(1, -1); }
  const wig = run ? Math.sin(b.t * 0.9) * 1.7 : Math.sin(b.t * 0.3) * (b.state === 'crawl' || b.state === 'climb' ? 1 : prep ? 0.6 : 0.2);
  // breathing, stretched in the air, squashed against the wall when dazed
  const breath = 1 + Math.sin(b.t * 0.08) * 0.04;
  let gx = breath, gy = 1 / breath;
  if(b.state === 'leap' || b.state === 'runDrop'){ gx = 1.2; gy = 0.84; }
  else if(dazed){ gx = 0.94; gy = 1.1; }
  else if(coil > 0){ const q = easeOutCubic(coil); ctx.translate(shiver(0.8 * q), 5 * q); gx = 1 + 0.14 * q; gy = 1 - 0.3 * q; }
  else if(pain > 0){ gx = 1 + 0.3 * pain * pain; gy = 1 - 0.34 * pain * pain; }
  else if(run){ const f = Math.sin(b.t * 0.9) * 0.05; gx = 1.06 + f; gy = 0.96 - f; }   // il s'allonge et se ramasse en galopant
  ctx.scale(souple(b, 'gx', gx, 0.4, 0.68), souple(b, 'gy', gy, 0.4, 0.68));
  const lash = coil > 0 ? Math.sin(b.t * 0.9) * 9 * coil : run ? Math.sin(b.t * 0.7) * 10 : prep ? Math.sin(b.t * 1.2) * 6 : 0;
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const loin = hit ? '#ffffff' : shade(body, -0.28), raie = hit ? '#ffffff' : p2 ? '#b8431c' : '#2f9a55';
  // la queue : épaisse à la base, fine au bout, annelée ; elle ondule avec un temps de retard sur le corps
  const Q = [], n = 16; for(let i = 0; i <= n; i++){ const u = i / n, v = 1 - u, ax = -30, ay = 4 + wig * 6 + lash, ex = -31 - Math.sin(b.t * 0.08) * 0.8, ey = -15 + wig * 4 + lash * 0.6; Q.push([v * v * -12 + 2 * u * v * (ax - 8) + u * u * ex, v * v * 3 + 2 * u * v * ay + u * u * ey, 5.6 * Math.pow(v, 0.8) + 0.5]); }
  const queue = (i0, i1) => { ctx.beginPath(); for(const s of [1, -1]) for(let k = i0; k <= i1; k++){ const i = s > 0 ? k : i1 + i0 - k, q = Q[i], a = Q[Math.max(0, i - 1)], c = Q[Math.min(n, i + 1)], dx = c[0] - a[0], dy = c[1] - a[1], l = Math.hypot(dx, dy) || 1; ctx.lineTo(q[0] - dy / l * q[2] * s * 0.9, q[1] + dx / l * q[2] * s * 0.9); } ctx.closePath(); };
  queue(0, n); ctx.strokeStyle = dark; ctx.lineWidth = 3.2; ctx.stroke(); ctx.fillStyle = body; ctx.fill();
  if(!hit){ ctx.fillStyle = raie; for(const i of [3, 6, 9, 12, 15]){ queue(i, Math.min(n, i + 1)); ctx.fill(); } }
  // les pattes : celles du fond plus sombres, un coude, trois doigts à ventouse qui s'écartent en se posant
  for(const side of [-1, 1]) for(const [lx, s] of [[-9, 1], [9, -1]]){
    const sw = side * wig * s * 3, fx = lx + 6 * side + sw, haut = run ? Math.max(0, Math.sin(b.t * 0.9 + (side * s > 0 ? 0 : Math.PI))) * 2.6 : 0, fy = 15.4 - haut, kx = lx + 7.5 * side + sw * 0.4;
    ctx.beginPath(); ctx.moveTo(lx, 6); ctx.quadraticCurveTo(kx, 8.5, fx, fy); ctx.strokeStyle = dark; ctx.lineWidth = 6; ctx.stroke(); ctx.strokeStyle = side < 0 ? loin : body; ctx.lineWidth = 3.4; ctx.stroke();
    ctx.fillStyle = belly; ctx.strokeStyle = dark; ctx.lineWidth = 0.9; ctx.beginPath();
    for(const d of [-1, 0, 1]){ const ox = fx + d * 3.3, oy = fy + 1.7 - Math.abs(d) * 0.7; ctx.moveTo(ox + 1.9, oy); ctx.arc(ox, oy, 1.9, 0, TAU); } ctx.fill(); ctx.stroke();
  }
  // la crête : elle se hérisse quand il est en colère
  const cr = angryEyes || hiss ? 5.4 : spit > 0 || coil > 0 ? 4.6 : 3.2;
  ctx.fillStyle = hit ? '#ffffff' : p2 ? '#ffd23f' : '#ffb03d'; ctx.strokeStyle = dark; ctx.lineWidth = 1.2; ctx.beginPath();
  for(let i = 0; i < 6; i++){ const x = -12.5 + i * 4.4, y = 2 - 10.6 * Math.sqrt(Math.max(0, 1 - x * x / 330)), h = cr * (1 - Math.abs(i - 2.6) * 0.13); ctx.moveTo(x - 2.4, y + 1.6); ctx.lineTo(x - 1.8 + Math.sin(b.t * 0.3 - i * 0.6) * 0.5, y - h); ctx.lineTo(x + 2.4, y + 1.4); } ctx.fill(); ctx.stroke();
  // le corps, gardé en image : ventre annelé, rayures en selle, écailles
  objSpr('gecko' + (hit ? 'h' : p2 ? '2' : ''), 0, 2, [-21, -13, 42, 26], () => {
    ctx.save(); ctx.beginPath(); ctx.ellipse(0, 0, 18, 11, 0, 0, TAU); ctx.fillStyle = body; ctx.fill(); ctx.clip();
    if(!hit){
      ctx.fillStyle = raie; for(const [x, w, h] of [[-11.5, 2.6, 4], [-4, 3, 6.4], [4, 2.8, 5.6], [11.5, 2.4, 3.6]]){ ctx.beginPath(); ctx.moveTo(x - w, -13); ctx.lineTo(x + w, -13); ctx.quadraticCurveTo(x + w * 0.9, h - 6, x + 0.6, h - 3.4); ctx.quadraticCurveTo(x - w * 1.1, h - 6, x - w, -13); ctx.fill(); }
      ctx.fillStyle = belly; ctx.beginPath(); ctx.moveTo(-19, 4.6); ctx.quadraticCurveTo(0, 1.4, 19, 4); ctx.lineTo(19, 13); ctx.lineTo(-19, 13); ctx.fill();
      ctx.strokeStyle = rgba(dark, 0.4); ctx.lineWidth = 0.9; ctx.beginPath(); for(let i = 0; i < 7; i++){ const x = -12 + i * 4; ctx.moveTo(x, 3.6); ctx.quadraticCurveTo(x - 1.2, 7, x + 0.4, 11); } ctx.stroke();
      ctx.fillStyle = shade(body, 0.3); for(let i = 0; i < 9; i++){ ctx.beginPath(); ctx.arc(-14 + i * 3.5, -1.5 + hash(i + 3) * 3.6 - (i % 2) * 3.4, 0.75, 0, TAU); ctx.fill(); }
    }
    ctx.restore(); ctx.beginPath(); ctx.ellipse(0, 0, 18, 11, 0, 0, TAU); ctx.strokeStyle = dark; ctx.lineWidth = 1.9; ctx.stroke();
  });
  if(!hit) formShade(0, 2, 17.2, 10.2, 0.7);   // v0.10.01 : volume, lumière du canyon (08b)
  // head
  ctx.save();
  const turn = Math.max(easeOutCubic(spit), spat, coil * 0.8, hiss ? 0.7 : 0);
  if(turn > 0){ ctx.translate(10, 0); ctx.rotate(-0.9 * turn); ctx.translate(-10, 0); }
  ctx.fillStyle = body; ctx.strokeStyle = dark; ctx.lineWidth = 1.8;
  if(spit > 0){   // la gorge pleine d'acide
    const r = 4 + 6 * easeOutCubic(spit);
    ctx.fillStyle = '#9dff5a'; ctx.beginPath(); ctx.ellipse(17, 8, r * 1.15, r, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = body;
  }
  // la tête de profil : front bombé, museau, mâchoire qui s'ouvre ; un gros œil devant, l'autre qui dépasse derrière
  const crie = angryEyes || hiss || ko || spat > 0, gl = spat * 3, ma = crie ? 0.34 + (hiss || prep ? Math.sin(frame * 0.7) * 0.05 : 0) : 0;
  const blink = !dazed && !angryEyes && !ko && b.t % 170 < 6;
  const oeil = (ex, ey, r) => {
    ctx.fillStyle = body; ctx.strokeStyle = dark; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(ex, ey, r + 1.5, 0, TAU); ctx.fill(); ctx.stroke();   // l'orbite saillante
    if(blink){ ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(ex - r + 0.6, ey + 0.4); ctx.quadraticCurveTo(ex, ey + 2, ex + r - 0.6, ey + 0.4); ctx.stroke(); return; }
    ctx.fillStyle = angryEyes ? '#ff5a3c' : '#ffe14d'; ctx.beginPath(); ctx.arc(ex, ey, r, 0, TAU); ctx.fill(); ctx.lineWidth = 1; ctx.stroke();
    if(ko && !dazed || b.dying){ ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(ex - 2.4, ey - 2.4); ctx.lineTo(ex + 2.4, ey + 2.4); ctx.moveTo(ex + 2.4, ey - 2.4); ctx.lineTo(ex - 2.4, ey + 2.4); ctx.stroke(); }
    else if(dazed){ ctx.lineWidth = 1; ctx.beginPath(); for(let k = 0; k < 14; k++){ const a = k * 0.7 + frame * 0.25, q = k * 0.07 * r; ctx.lineTo(ex + Math.cos(a) * q, ey + Math.sin(a) * q); } ctx.stroke(); }
    else {
      ctx.fillStyle = '#14082a'; ctx.beginPath(); ctx.ellipse(ex + 0.9, ey, angryEyes ? 0.9 : 1.35, r * 0.82, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(ex - 0.9, ey - r * 0.4, 0.95, 0, TAU); ctx.fill();
      const lo = angryEyes ? 0.42 : -0.1, pa = Math.PI * (angryEyes ? 0.12 : 0.24); ctx.fillStyle = hit ? '#ffffff' : shade(body, -0.14); ctx.beginPath(); ctx.arc(ex, ey, r, Math.PI + pa + lo, TAU - pa + lo); ctx.closePath(); ctx.fill(); ctx.lineWidth = 1.2; ctx.stroke();
    }
  };
  oeil(15, -9.2, 3.5);
  if(crie){   // la mâchoire du bas, et le fond de la gueule
    ctx.fillStyle = '#7a1630'; ctx.beginPath(); ctx.moveTo(13, 1); ctx.lineTo(29 + gl, 1.5); ctx.lineTo(26 + gl, 8.4); ctx.lineTo(14, 6.6); ctx.fill();
    ctx.save(); ctx.translate(13, 2.5); ctx.rotate(ma); ctx.fillStyle = hit ? '#ffffff' : belly; ctx.beginPath(); ctx.moveTo(-2, 0.4); ctx.quadraticCurveTo(8, 3.2, 15.6 + gl, 0.8); ctx.quadraticCurveTo(17 + gl, 3.6, 13, 5.4); ctx.quadraticCurveTo(4, 7.4, -2, 4); ctx.closePath(); ctx.fill(); ctx.strokeStyle = dark; ctx.lineWidth = 1.7; ctx.stroke(); ctx.restore();
  }
  const crane = () => { ctx.beginPath(); ctx.moveTo(9.4, 1.5); ctx.bezierCurveTo(8, -7, 14, -10.4, 20.4, -9.8); ctx.bezierCurveTo(26 + gl, -9, 28 + gl, -4.6, 31.4 + gl, -2.6); ctx.bezierCurveTo(33 + gl, -0.6, 32 + gl, 2, 29.6 + gl, 2.8); if(crie) ctx.quadraticCurveTo(20, 4.6, 12, 4.4); else ctx.bezierCurveTo(27, 8.2, 16, 9.6, 11.6, 6); ctx.closePath(); };
  crane(); ctx.fillStyle = body; ctx.fill(); ctx.strokeStyle = dark; ctx.lineWidth = 1.9; ctx.stroke();
  if(!hit){
    if(!crie){ ctx.fillStyle = belly; ctx.beginPath(); ctx.moveTo(30.4, 2.9); ctx.quadraticCurveTo(22, 6, 13.4, 4.6); ctx.quadraticCurveTo(20, 9.4, 26.6, 6.2); ctx.fill(); }
    ctx.fillStyle = raie; ctx.beginPath(); ctx.moveTo(10, -3.6); ctx.quadraticCurveTo(13.6, -2.4, 15.4, -4.6); ctx.quadraticCurveTo(13, -7, 11.4, -7); ctx.fill();
    formShade(20.5 + gl * 0.5, -1.4, 10.2 + spat * 3, 7.8, 0.65);
  }
  ctx.strokeStyle = dark; ctx.lineWidth = 1.5;
  if(crie){ ctx.fillStyle = '#ffffff'; ctx.lineWidth = 0.7; ctx.beginPath(); for(const x of [17.5, 21.5, 25.5]){ ctx.moveTo(x + gl * 0.8 - 1.2, 3.6); ctx.lineTo(x + gl * 0.8, 6.4); ctx.lineTo(x + gl * 0.8 + 1.2, 3.4); } ctx.fill(); ctx.stroke(); }
  else { ctx.beginPath(); ctx.moveTo(31, 2); ctx.quadraticCurveTo(22, 5.8, 14.4, 4); ctx.lineTo(13.2, 2.6); ctx.stroke(); }
  ctx.fillStyle = dark; ctx.beginPath(); ctx.arc(29.4 + gl, -2, 0.75, 0, TAU); ctx.fill();   // la narine
  oeil(21.6 + gl * 0.4, -5.4, 4.2);
  // tongue: a quick flick now and then, hanging out when dazed
  const flick = b.t % 130, tl = spit > 0 || spat > 0 ? 0 : dazed || ko ? 7 + Math.sin(frame * 0.1) * 1.5 : flick < 14 ? Math.sin(flick / 14 * Math.PI) * 14 : 0;
  if(tl > 0.5){
    ctx.strokeStyle = '#ff6b9a'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(30, 3); ctx.lineTo(30 + tl, 3 + (dazed || ko ? tl * 0.6 : 0)); ctx.stroke();
    if(!dazed && !ko){ ctx.beginPath(); ctx.moveTo(30 + tl, 3); ctx.lineTo(32 + tl, 1); ctx.moveTo(30 + tl, 3); ctx.lineTo(32 + tl, 5); ctx.stroke(); }
  }
  if(spit > 0.45){ ctx.fillStyle = '#9dff5a'; ctx.beginPath(); ctx.arc(31, 2, (spit - 0.45) * 11, 0, TAU); ctx.fill(); ctx.strokeStyle = '#2a6a10'; ctx.lineWidth = 1; ctx.stroke(); }
  ctx.restore();
  ctx.restore();
  if(dazed && !b.dying){
    for(let i = 0; i < 3; i++){ const a = frame * 0.12 + i * TAU / 3; ctx.fillStyle = '#ffe066'; star(cx + Math.cos(a) * 22, y - 8 + Math.sin(a) * 5, 3.4, frame * 0.1); }
    // sweat drops
    for(let i = 0; i < 2; i++){ const k = ((frame + i * 25) % 50) / 50; ctx.fillStyle = 'rgba(140,200,255,' + (1 - k) + ')'; ctx.beginPath(); ctx.arc(cx + (i ? 16 : -16), y + 4 + k * 14, 2.4, 0, TAU); ctx.fill(); }
  }
  // phase 2: how many shots it has taken (5 = dazed)
  if(p2 && b.shots > 0 && !dazed){
    for(let i = 0; i < GECKO_SHOTS; i++){
      ctx.fillStyle = i < b.shots ? '#9dff5a' : 'rgba(30,40,30,0.45)';
      ctx.beginPath(); ctx.arc(cx - 16 + i * 8, y - 12, 3, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#1f3a1f'; ctx.lineWidth = 1; ctx.stroke();
    }
  }
}

function drawYeti(b){
  const x = ix(b), y = iy(b), cx = x + b.w / 2, base = y + b.h;
  // ice shields on both sides: shoot them to pieces
  for(const [side, hp] of [[-1, b.shL], [1, b.shR]]){
    if(!(hp > 0) || b.dying) continue;
    const sx = side < 0 ? x - 12 : x + b.w + 2, a = 0.45 + 0.18 * hp;
    ctx.fillStyle = 'rgba(190,235,255,' + a + ')'; rr(sx, y + 4, 10, b.h - 8, 4); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.moveTo(sx + 1.5, y + 22); ctx.lineTo(sx + 8.5, y + 11); ctx.lineTo(sx + 8.5, y + 18); ctx.lineTo(sx + 1.5, y + 30); ctx.fill();
    ctx.strokeStyle = '#2f6a9a'; ctx.lineWidth = 2.6; rr(sx, y + 4, 10, b.h - 8, 4); ctx.stroke(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.strokeStyle = 'rgba(40,110,170,0.7)'; ctx.lineWidth = 1;
    for(let c = 0; c < YETI_SHIELD - hp; c++){ ctx.beginPath(); ctx.moveTo(sx + 1, y + 12 + c * 12); ctx.lineTo(sx + 9, y + 18 + c * 12); ctx.stroke(); }
  }
  const p2 = b.phase === 2, hit = b.hitT > 0 || (b.inv > 0 && Math.floor(b.inv / 4) % 2 === 0);
  const fur = hit ? '#ffffff' : '#eef6ff', shadeC = '#a8c4e6', face = p2 ? '#7a8ad8' : '#6aa6e0';
  const charging = b.state === 'charge', roar = b.state === 'roar' || raging(), dizzy = b.state === 'dizzy';
  const crouch = b.state === 'crouch', flying = b.state === 'jump';
  ctx.save(); ctx.translate(cx, base); ctx.lineJoin = 'round';
  // v63 : accroupi avant de sauter (il s'écrase), étiré en montant, tassé en retombant
  let yx = 1, yy = 1;
  if(crouch){ const q = 1 - b.stT / (b.crouchMax || 30); ctx.translate((Math.random() - 0.5) * 2 * q, 0); yx = 1 + 0.16 * q; yy = 1 - 0.24 * q; }
  else if(flying){ const q = b.lt / YETI_FLY; yx = q < 0.5 ? 0.88 : 1.06; yy = q < 0.5 ? 1.14 : 0.94; }
  else { const r = b.state === 'charge' ? Math.abs(Math.sin(b.t * 0.6)) * 0.05 : b.state === 'walk' ? Math.abs(Math.sin(b.t * 0.15)) * 0.03 : Math.sin(b.t * 0.07) * 0.015; yx = 1 - r; yy = 1 + r; }   // il respire, et rebondit sur ses pas
  if(b._vol && !flying){ secoue(b, 'yx', 0.13); secoue(b, 'yy', -0.17); }   // la masse retombe : il s'écrase puis se redresse
  if(fxTick) b._vol = flying;
  if(!b.dying) ctx.scale(souple(b, 'yx', yx, 0.32, 0.7), souple(b, 'yy', yy, 0.32, 0.7));
  ctx.scale(b.face || 1, 1);
  if(charging) ctx.rotate(0.18);
  if(roar) ctx.translate((Math.random() - 0.5) * 3, 0);
  // v0.10.01 : les bras disent ce qu'il va faire : boule de neige levée au-dessus de la tête puis jetée, poings en l'air et pied
  // qui gratte avant la charge (penché en arrière), bras qui battent l'air quand il est touché
  const pain = bossPain(b), ko = pain > 0 || b.dying > 0, throws = (b.state === 'walk' && b.stT - b.fireT > 45) || b.state === 'perch';
  const load = throws && !ko ? windUp(b.fireT, 24) : 0, swing = b.throwT > 0 && !ko ? b.throwT / 14 : 0;
  if(roar && !ko) ctx.rotate(-0.16 * (b.stT <= 46 ? Math.min(1, (46 - b.stT) / 12) : 1));
  if(load > 0) ctx.rotate(-0.1 * load); else if(swing > 0) ctx.rotate(0.14 * swing);
  if(dizzy && !b.dying && !ko) ctx.rotate(REDUCED ? 0 : Math.sin(frame * 0.09) * 0.07);
  if(pain > 0){ ctx.rotate(-0.28 * pain); ctx.scale(1 + 0.12 * pain, 1 - 0.14 * pain); }
  const step = b.state === 'walk' ? Math.sin(b.t * 0.15) : charging ? Math.sin(b.t * 0.6) : 0;
  if(!flying && !b.dying){ ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(0, 0, 30, 5, 0, 0, TAU); ctx.fill(); }   // en vol : l'ombre est sur la zone d'arrivée
  // feet
  ctx.strokeStyle = '#3a5a86'; ctx.lineWidth = 1.7;
  for(const s of [-1, 1]){   // gros pieds poilus : l'un se lève quand l'autre porte, trois orteils
    const fx = s * 12 + step * s * 3 + (roar && s > 0 ? shiver(5) : 0), lv = Math.max(0, step * s) * 3, fy = -5 - lv;
    ctx.fillStyle = hit ? '#ffffff' : shadeC; ctx.beginPath(); ctx.ellipse(fx, fy, 10.4, 5.6, -lv * 0.05, 0, TAU); ctx.fill(); ctx.stroke();
    if(!hit){ ctx.fillStyle = face; ctx.beginPath(); for(const d of [1, 4.6, 8]){ ctx.moveTo(fx + d + 1.7, fy + 2.4); ctx.arc(fx + d, fy + 2.4, 1.7, 0, TAU); } ctx.fill(); ctx.lineWidth = 0.8; ctx.stroke(); ctx.lineWidth = 1.7; }
  }
  // body: a big furry blob
  ctx.fillStyle = hit ? '#ffffff' : gradGarde('yeti' + b.h, () => gradV(-b.h, 0, '#eef6ff', '#c8dcf4')); ctx.strokeStyle = '#3a5a86'; ctx.lineWidth = 2;
  const vent = charging ? -3.5 : flying ? 2.5 : Math.sin(b.t * 0.06) * 0.7;
  const corps = () => {
  ctx.beginPath();
  // une masse de poils : des mèches sur les flancs (elles flottent quand il court), une frange inégale en bas
  const F = [[-27, -8], [-30.5, -20], [-30.5, -32], [-27.5, -44], [-20, -55]];
  ctx.moveTo(-25, -4);
  for(let i = 0; i < 4; i++){ const [x, y] = F[i], [X, Y] = F[i + 1]; ctx.quadraticCurveTo(x - 1, y - 2, x - 3.4 + vent * 0.5, y + 1 + (flying ? -3 : 0)); ctx.quadraticCurveTo(x - 0.4, y - 6, X, Y); }
  ctx.quadraticCurveTo(-11, -62.5, 0, -62.5); ctx.quadraticCurveTo(11, -62.5, 20, -55);
  for(let i = 4; i > 0; i--){ const [x, y] = F[i], [X, Y] = F[i - 1]; ctx.quadraticCurveTo(-X - 0.4, y + 4, -X + 3.4 + vent * 0.5, Y + 1 + (flying ? -3 : 0)); ctx.quadraticCurveTo(-X + 1, Y - 2, -X, Y); }
  ctx.lineTo(25, -4);
  for(let i = 0; i < 7; i++){ const x = 25 - i * 50 / 7, h = 1.5 + hash(i + 2) * 3; ctx.quadraticCurveTo(x - 1.5, -3 + h, x - 4.4 + vent * 0.4, -1.4 + h * 0.6); ctx.lineTo(x - 50 / 7, -6); }
  ctx.closePath();
  }, poil = ctx.fillStyle;
  enForme(0, -31, 46, () => { corps(); ctx.fillStyle = poil; ctx.fill(); }, () => { if(hit) return; formShade(0, -31, 40, 40, 0.8, true);
    // le pelage en écailles de mèches : ombre bleue dessous, reflet dessus ; le ventre plus clair
    ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.ellipse(4, -17, 13, 13, 0, 0, TAU); ctx.fill();
    ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(84,124,180,0.6)'; ctx.lineWidth = 1.3; ctx.beginPath();
    for(let r = 0; r < 4; r++) for(let i = 0; i < 6 - (r & 1); i++){ const x = -23 + (r & 1) * 4.6 + i * 9.2 + (hash(r * 7 + i) - 0.5) * 2.4, y = -9 - r * 8.4 + hash(i * 3 + r) * 2; ctx.moveTo(x - 3.2, y - 3.4); ctx.quadraticCurveTo(x - 1.4, y + 0.4, x + vent * 0.3, y + 2.4); ctx.quadraticCurveTo(x + 0.6, y - 0.6, x + 2.8, y - 3); } ctx.stroke(); }); corps();   // v0.10.01 : volume, ciel froid (08b)
  ctx.stroke();
  // arms
  // angles : 0 = bras le long du corps, positif = levé vers l'extérieur (avant : un bras levé passait devant le visage)
  const armF = ko ? 2 + Math.sin(frame * 0.7) * 0.5 : load > 0 ? 2.75 * easeOutCubic(load) : swing > 0 ? 0.5 + 2.1 * swing : charging ? 1.5 : roar ? 2.5 + shiver(0.14) : flying ? 2.4 : crouch ? 0.9 : dizzy ? 0.15 : 0.3 + step * 0.2;
  const armB = ko ? 2 + Math.cos(frame * 0.7) * 0.5 : load > 0 ? 0.6 : charging ? 0.9 : roar ? 2.5 - shiver(0.14) : flying ? 2.4 : crouch ? 0.9 : dizzy ? 0.15 : (0.3 + step * 0.2) * 0.7;
  for(const s of [-1, 1]){
    ctx.save(); ctx.translate(s * 22, -38); ctx.rotate(s > 0 ? -armF : armB);
    ctx.fillStyle = fur; ctx.strokeStyle = '#3a5a86'; ctx.lineWidth = 1.8;
    // la main griffue d'abord, puis le bras dont le poil retombe dessus
    const mx = s * 4, ouv = roar || charging || flying || ko ? 1 : 0.45;
    if(!hit) ctx.fillStyle = face; ctx.beginPath(); ctx.ellipse(mx, 27.5, 5.4, 4.6, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f4fbff'; ctx.lineWidth = 0.9; ctx.beginPath(); for(const d of [-1, 0, 1]){ const gx = mx + d * (2.4 + ouv), gy = 30.6 - Math.abs(d) * 0.8; ctx.moveTo(gx - 1.3, gy - 0.6); ctx.lineTo(gx + d * ouv * 1.4, gy + 3.6); ctx.lineTo(gx + 1.3, gy - 0.6); } ctx.fill(); ctx.stroke();
    ctx.fillStyle = fur; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(mx - 6, 5); ctx.quadraticCurveTo(mx - 5, -2, mx, -1.4); ctx.quadraticCurveTo(mx + 5, -2, mx + 6, 5); ctx.quadraticCurveTo(mx + 8, 14, mx + 7.4, 24.6); ctx.lineTo(mx + 4, 22.6); ctx.lineTo(mx + 2, 27); ctx.lineTo(mx - 0.8, 23.4); ctx.lineTo(mx - 3.6, 26.6); ctx.lineTo(mx - 4.6, 22.6); ctx.lineTo(mx - 7.6, 24); ctx.quadraticCurveTo(mx - 8, 14, mx - 6, 5); ctx.closePath(); ctx.fill(); ctx.stroke();
    if(!hit){ formShade(mx, 12, 6.4, 12.6, 0.7); ctx.strokeStyle = 'rgba(84,124,180,0.6)'; ctx.lineWidth = 1.2; ctx.beginPath(); for(const [x, y] of [[-2.6, 7], [2.2, 10.5], [-2, 15], [2.6, 18]]){ ctx.moveTo(mx + x - 1.6, y - 2); ctx.quadraticCurveTo(mx + x - 0.4, y + 0.6, mx + x + 0.6, y + 1.8); } ctx.stroke(); }
    if(s > 0 && load > 0.1){   // la boule de neige grossit dans sa main
      const r = 9 * easeOutCubic(load);
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(5, 32, r, 0, TAU); ctx.fill(); ctx.strokeStyle = '#7a9ac8'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = '#c4dcf4'; ctx.beginPath(); ctx.arc(5, 32, r * 0.82, Math.PI + 0.5, Math.PI + 2.5); ctx.quadraticCurveTo(5 - r * 0.1, 32 - r * 0.4, 5 - r * 0.72, 32 - r * 0.39); ctx.fill();
    }
    ctx.restore();
  }
  // face
  ctx.fillStyle = face; ctx.strokeStyle = '#2a3a6a'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(-9, -43); ctx.bezierCurveTo(-9, -52, 1, -53, 6, -50); ctx.bezierCurveTo(12, -53, 21.4, -51, 21, -42); ctx.bezierCurveTo(21, -32, 14, -27.4, 6, -27.6); ctx.bezierCurveTo(-3, -27.6, -9, -34, -9, -43); ctx.closePath(); ctx.fill(); ctx.stroke();
  if(!hit){   // mufle clair, joues, naseaux ; le bord du pelage mord sur le visage
    ctx.fillStyle = p2 ? '#a3aeee' : '#9cc8f0'; ctx.beginPath(); ctx.ellipse(7, -33.4, 9.6, 5.4, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#2a3a6a'; ctx.beginPath(); ctx.ellipse(5, -37.8, 1.2, 0.8, 0.3, 0, TAU); ctx.ellipse(9, -37.8, 1.2, 0.8, -0.3, 0, TAU); ctx.fill();
    ctx.fillStyle = fur; ctx.strokeStyle = '#3a5a86'; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(-4, -29); for(let i = 0; i < 5; i++){ const x = -2.6 + i * 4.2, y = -27.6 + Math.abs(i - 2) * -0.5; ctx.lineTo(x, y - 1.8); ctx.lineTo(x + 2.1, y + 3.4 + (i === 2 ? 1.6 : 0)); } ctx.lineTo(17, -29); ctx.stroke(); ctx.fill();   // la barbe
  }
  if(ko) painEyes(0, 12, -43, 3.4, '#14082a', 2.2);
  else for(const ex of [0, 12]){
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(ex, -43, 3.7, 4.1, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#2a3a6a'; ctx.lineWidth = 1; ctx.stroke();
    if(dizzy){ ctx.strokeStyle = '#14082a'; ctx.lineWidth = 0.9; ctx.beginPath(); for(let k = 0; k < 12; k++){ const a = k * 0.7 + frame * 0.25, r = k * 0.28; ctx.lineTo(ex + Math.cos(a) * r, -43 + Math.sin(a) * r); } ctx.stroke(); }
    else { ctx.fillStyle = p2 || charging || roar ? '#ff3d3d' : '#14082a'; ctx.beginPath(); ctx.arc(ex + 1, -42.5, 2, 0, TAU); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(ex + 0.3, -43.4, 0.7, 0, TAU); ctx.fill(); }
  }
  // de gros sourcils de givre
  ctx.fillStyle = fur; ctx.strokeStyle = '#1a2450'; ctx.lineWidth = 1.3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-6, -51); ctx.lineTo(4.4, -48.4); ctx.lineTo(4.2, -45.6); ctx.lineTo(0.4, -46.8); ctx.lineTo(-1, -45.8); ctx.lineTo(-3, -47.8); ctx.lineTo(-6.4, -47.4); ctx.closePath(); ctx.moveTo(18.4, -51); ctx.lineTo(8.4, -48.4); ctx.lineTo(8.6, -45.6); ctx.lineTo(12, -46.8); ctx.lineTo(13.4, -45.8); ctx.lineTo(15.4, -47.8); ctx.lineTo(18.8, -47.4); ctx.closePath(); ctx.fill(); ctx.stroke();
  if(roar || charging || ko){ ctx.fillStyle = '#2a0a1a'; ctx.beginPath(); ctx.ellipse(7, -32, 7, roar ? 5.5 : 4.5, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#ffffff'; for(const tx of [2, 7, 12]){ ctx.beginPath(); ctx.moveTo(tx - 1.6, -35.5); ctx.lineTo(tx, -32.5); ctx.lineTo(tx + 1.6, -35.5); ctx.fill(); } }
  else { ctx.strokeStyle = '#1a2450'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(1, -33); ctx.quadraticCurveTo(7, -30.6, 13, -33); ctx.stroke(); ctx.fillStyle = '#ffffff'; ctx.lineWidth = 0.9; ctx.beginPath(); for(const tx of [2.8, 11.2]){ ctx.moveTo(tx - 1.5, -31.8); ctx.lineTo(tx, -36); ctx.lineTo(tx + 1.5, -31.8); } ctx.fill(); ctx.stroke(); }   // deux crocs qui dépassent
  // the ice helmet with its spikes (that's why stomping does nothing)
  ctx.fillStyle = 'rgba(170,226,255,0.88)'; ctx.strokeStyle = '#2f6a9a'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.ellipse(2, -56, 22, 10, 0, Math.PI, TAU); ctx.closePath(); ctx.fill(); ctx.stroke();
  for(const sx of [-12, 2, 16]){ ctx.beginPath(); ctx.moveTo(sx - 4, -62); ctx.lineTo(sx, -76); ctx.lineTo(sx + 4, -62); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  // la glace taillée : une facette claire, une sombre, et des glaçons au bord
  ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.beginPath(); for(const sx of [-12, 2, 16]){ ctx.moveTo(sx - 2.8, -62.4); ctx.lineTo(sx - 0.2, -73.6); ctx.lineTo(sx - 0.4, -62.4); } ctx.moveTo(-16, -58); ctx.lineTo(-9, -63.6); ctx.lineTo(-3, -64.6); ctx.lineTo(-8, -58); ctx.fill();
  ctx.fillStyle = 'rgba(70,140,200,0.45)'; ctx.beginPath(); for(const sx of [-12, 2, 16]){ ctx.moveTo(sx + 0.6, -62.4); ctx.lineTo(sx + 0.3, -73); ctx.lineTo(sx + 3, -62.4); } ctx.moveTo(10, -57); ctx.lineTo(13, -63.4); ctx.lineTo(20, -60); ctx.lineTo(22, -57); ctx.fill();
  ctx.fillStyle = '#d6f3ff'; ctx.lineWidth = 1; ctx.beginPath(); for(const [x, h] of [[-17, 5], [-12.6, 3], [20.6, 4.6]]){ ctx.moveTo(x - 1.8, -56); ctx.lineTo(x, -56 + h); ctx.lineTo(x + 1.8, -56); } ctx.fill(); ctx.stroke();
  if(p2){   // phase 2 : le casque est fendu
    ctx.strokeStyle = '#1f4a74'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(8, -65); ctx.lineTo(5, -61); ctx.lineTo(10, -59); ctx.lineTo(7, -56); ctx.moveTo(-14, -61); ctx.lineTo(-10, -59); ctx.lineTo(-12, -56); ctx.stroke();
  }
  ctx.restore();
  if(charging){   // le vent de la charge
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.beginPath();
    for(let i = 0; i < 4; i++){ const lx = cx - b.cdir * (46 + (frame * 5 + i * 13) % 26), ly = y + 6 + i * 13; ctx.moveTo(lx, ly); ctx.lineTo(lx - b.cdir * 20, ly); }
    ctx.stroke();
  }
  if(b.state === 'roar') outlined('!', cx, y - 26, 20, '#ff3d3d', '#ffffff', 4, FD, 400, 'center');
  if(dizzy && !b.dying) for(let i = 0; i < 3; i++){ const a = frame * 0.12 + i * TAU / 3; ctx.fillStyle = '#ffe066'; star(cx + Math.cos(a) * 24, y - 22 + Math.sin(a) * 5, 3.6, frame * 0.1); }
  if(p2 && frame % 8 === 0 && fxTick) particles.push({x:cx + (Math.random() - 0.5) * 30, y:y - 10, vx:0, vy:-0.6, life:30, max:30, color:'#ffffff', grav:-0.01, size:3, type:'puff', drag:0.95});
}

function drawMagpie(b){
  const x = ix(b) + (b.state === 'stuck' || b.state === 'dazed' ? (b.shakeX || 0) : 0), y = iy(b), cx = x + b.w / 2, cy = y + b.h / 2;
  const p2 = b.phase === 2, hit = b.hitT > 0 || (b.inv > 0 && Math.floor(b.inv / 4) % 2 === 0);
  const p3 = b.phase === 3, black = hit ? '#ffffff' : '#1a1430', blue = hit ? '#ffffff' : p3 ? '#e0242a' : p2 ? '#b8306a' : '#2f5ad8';
  if(p3){ softGlow(cx, cy, 44, 34, '255,60,60', 0.25 + 0.1 * Math.sin(frame * 0.2)); if(frame % 5 === 0) particles.push({x:cx + (Math.random() - 0.5) * 36, y:cy + (Math.random() - 0.5) * 24, vx:(Math.random() - 0.5) * 1.2, vy:-0.8, life:26, max:26, color:Math.random() < 0.5 ? '#ff3d3d' : '#ffb03d', grav:-0.02, size:2.6, type:'dot'}); }
  const stuck = b.state === 'stuck' || b.state === 'dazed', dive = b.state === 'dive' || b.state === 'swoop', grab = b.state === 'swoopAim', aim = b.state === 'aim' || grab, pushed = b.state === 'pushed';
  if(aim){
    // a dotted line to where she's about to dive (cyan : le piqué de voleuse, qui vise XELIAX lui-même)
    ctx.strokeStyle = `rgba(${grab ? '125,249,255' : '255,80,80'},${0.5 + 0.4 * Math.sin(frame * 0.5)})`; ctx.lineWidth = 2; ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(b.tx + b.w / 2, b.ty + b.h / 2); ctx.stroke(); ctx.setLineDash([]);
    const my = b.ty > 150 ? FLOOR : 34;
    if(grab) softGlow(b.tx + b.w / 2, b.ty + b.h / 2, 26, 26, '125,249,255', 0.45);
    else softGlow(b.tx + b.w / 2, my, 30, 10, '255,60,60', 0.5);
    outlined('!', cx, y - 12, 20, grab ? '#19b8d8' : '#ff3d3d', '#ffffff', 4, FD, 400, 'center');
  }
  // v0.10.01 (phases 1 et 2 ; la phase 3 ne change pas) : avant un plongeon elle se cabre, ailes grandes ouvertes ; avant le vol
  // d'un pouvoir elle sort les serres ; avant de lancer ses babioles elle lève le bec, où ça scintille ; touchée, elle tournoie
  const calm = !p3 && !b.perch && !b.carry && !b.dying, pain = calm ? bossPain(b) : 0;
  const cab = calm && aim ? easeOutCubic(clamp(1 - b.stT / (grab ? 32 : p2 ? 34 : 42), 0, 1)) : 0;
  const toss = calm && b.state === 'hover' && b.stT > b.fireT ? windUp(b.fireT, 18) : 0, flick = calm && b.throwT > 0 ? b.throwT / 12 : 0;
  ctx.save(); ctx.translate(cx, cy);
  let ang = 0;
  // v63 : en piqué, elle regarde toujours dans le sens où elle file (avant, vers la gauche, elle piquait la tête en l'air)
  const face = dive && Math.abs(b.vx) > 0.3 ? Math.sign(b.vx) : (b.face || 1);
  if(dive) ang = Math.atan2(b.vy, Math.abs(b.vx) + 0.001);
  if(stuck) ang = b.ceil ? -1.25 : 1.25;
  if(pushed) ang = b.spin || 0;
  if(b.state === 'dazed'){ ang = b.ceil ? -0.5 : 0.5; ctx.scale(0.85, 1.12); }   // squashed against the side
  if(cab > 0) ang = (b.ty > 150 ? -0.5 : 0.4) * cab;
  if(pain > 0) ang = Math.sin(pain * 9) * 0.7 * pain;
  ctx.scale(face, 1);
  ctx.rotate(ang);
  if(cab > 0) ctx.translate(-5 * cab + shiver(0.8 * cab), 0);
  const flap = stuck ? Math.sin(frame * 0.8) * 0.9 : Math.sin(frame * 0.3) * 0.8;
  if(b.perch){   // posée (révélation de la saison 2) : ailes repliées, deux petites pattes
    ctx.strokeStyle = '#ffb03d'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    for(const lx of [-3, 5]){ ctx.beginPath(); ctx.moveTo(lx, 10); ctx.lineTo(lx, 17); ctx.moveTo(lx - 2.5, 17); ctx.lineTo(lx + 3, 17); ctx.stroke(); }
  }
  // v0.10 : une seule pie dans tout le jeu (boss, menus, révélation, écran titre, fin de la saison 1) : celle de drawPie
  // (05c_fin_saison1.js), longue queue irisée, épaules blanches ; ici aux couleurs de la phase, blanche quand elle est touchée
  const flare = cab > 0.25 || pain > 0.3 || (calm && raging());
  drawPie(0, 0, 1, 1, {fl:b.perch || dive || flare ? undefined : flap, wing:b.perch || dive ? 'tuck' : flare ? 'flare' : 'flap', hit,
    legs:grab && cab > 0 ? cab : 0, tilt:toss > 0 ? -0.5 * easeOutCubic(toss) : flick > 0 ? 0.3 * flick : pain > 0 ? -0.3 * pain : 0, tint:p3 ? 'p3' : p2 ? 'p2' : '',
    eye:stuck || pain > 0 ? 'spiral' : p2 ? 'red' : '', ficelle:!b.lost});
  if(toss > 0.1){ ctx.fillStyle = '#ffe066'; star(27, -13 - 5 * toss, 2 + 7 * toss, frame * 0.12); ctx.fillStyle = '#ffffff'; star(27, -13 - 5 * toss, 1 + 3 * toss, frame * 0.12); }
  if(p2){
    // phase 2: an armour of stolen trinkets (stomping only goes ting, a dash breaks through)
    const cols = ['#ffd54a', '#7df9ff', '#ff6aa0', '#c8ff6a', '#ffd54a'];
    for(let i = 0; i < 5; i++){
      const a = -2.55 + i * 0.42, px = Math.cos(a) * 17, py = Math.sin(a) * 12.5, s = 4.2;
      ctx.save(); ctx.translate(px, py); ctx.rotate(a + Math.PI / 2);
      ctx.fillStyle = hit ? '#ffffff' : cols[i];
      ctx.beginPath(); ctx.moveTo(0, -s * 1.5); ctx.lineTo(s, 0); ctx.lineTo(0, s * 0.6); ctx.lineTo(-s, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#2a1a40'; ctx.lineWidth = 1; ctx.stroke();
      ctx.restore();
    }
    if(Math.floor(frame / 6 + b.t) % 9 === 0){ ctx.fillStyle = '#ffffff'; star(Math.cos(-1.7) * 17, Math.sin(-1.7) * 12.5 - 4, 2.6, frame * 0.2); }
  }
  if(b.carry){
    // v63 : le pouvoir volé, dans une bulle serrée dans ses pattes, sous le ventre (avant : une bulle posée sur la
    // ficelle, devant le bec, qui ne tournait pas avec elle)
    const col = POWER_COLORS[b.carry] || '#7df9ff';
    ctx.strokeStyle = '#ffb03d'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    for(const lx of [-2, 6]){ ctx.beginPath(); ctx.moveTo(lx, 10); ctx.lineTo(lx, 16); ctx.stroke(); }
    softGlow(2, 23, 20, 20, '125,249,255', 0.45);
    ctx.beginPath(); ctx.arc(2, 23, 8.5, 0, TAU); ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.arc(-1, 20, 2.4, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#ffb03d'; ctx.lineWidth = 1.8;
    for(const lx of [-2, 6]){ ctx.beginPath(); ctx.moveTo(lx - 3, 17.5); ctx.quadraticCurveTo(lx, 14, lx + 3, 17.5); ctx.stroke(); }
  }
  ctx.restore();
  if(stuck) for(let i = 0; i < 3; i++){ const a = frame * 0.12 + i * TAU / 3; ctx.fillStyle = '#ffe066'; star(cx + Math.cos(a) * 22, (b.ceil ? y + b.h + 10 : y - 8) + Math.sin(a) * 5, 3.4, frame * 0.1); }
  // how many shots are still needed for the next life (kept from one daze to the next)
  if((b.state === 'dazed' || b.state === 'stuck' || pushed) && !b.dying){
    const py = b.ceil ? y + b.h + 24 : y - 22, n = MAGPIE_SHOTS, left = b.shotsLeft || n;
    for(let i = 0; i < n; i++){
      ctx.fillStyle = i < left ? '#ffd54a' : 'rgba(40,30,60,0.4)';
      ctx.beginPath(); ctx.arc(cx - (n - 1) * 3.5 + i * 7, py, 2.6, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#3a2a10'; ctx.lineWidth = 0.8; ctx.stroke();
    }
    if(b.state === 'dazed'){ const k = b.stT / (b.dazeMax || MAGPIE_DAZE); ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fillRect(cx - 18, py + (b.ceil ? 6 : -9), 36 * k, 3); }
  }
}


// a wooden gate takes a few shots, then bursts into planks
function hitGate(g, s){
  if(g.lock && !s.big){ lockTink(g, s); return; }   // v63 : le cadenas ne cède qu'à un super tir (05e_cadenas.js)
  if(g.lock) lockBreak(g);
  g.hp -= s.big ? 3 : 1; g.flash = 8;   // v63 : un super tir compte pour 3, comme sur les tourelles
  SFX.stomp(); addShake(2);
  crumbs(s.x + s.w / 2, s.y + s.h / 2, 4, '#c9874a');
  if(g.hp > 0) return;
  g.gone = true;
  solids = solids.filter(w => w !== g);
  for(let i = 0; i < 14; i++) particles.push({x:g.x + Math.random() * g.w, y:g.y + Math.random() * g.h, vx:(Math.random() - 0.5) * 4, vy:-2 - Math.random() * 3,
    life:50, max:50, color:i % 3 ? '#a8692e' : '#5e3517', grav:0.25, size:3 + Math.random() * 3, type:'crumb', rot:Math.random() * TAU, vr:(Math.random() - 0.5) * 0.5});
  burst(g.x + g.w / 2, g.y + g.h / 2, 10, '#ffffff', 2, 26, -0.01, 4, 'puff');
  fxBreak(g, Math.sign(s.vx || 1));   // v0.10.01 : les vrais morceaux de la porte (07c_effets.js)
  addShake(7); SFX.crumble(); SFX.door();
  score += 50; popup(g.x + g.w / 2, g.y + 10, '+50', '#ffd54a');
  if(player.standingOn === g){ player.standingOn = null; player.onGround = false; }
}

// flat : écrasé (XELIAX dessus, une planche) ; sinon il s'envole (tir, dash) : corpseFx, 07b_animations.js
function killFx(e, flat = false){
  const bat = e.ax !== undefined;
  const col = bat ? '#6b44a8' : (CRITTER[chIndex] || '#ff8a3d');
  burst(e.x + e.w/2, e.y + e.h/2, 7, col, 3, 28, 0.18, 2.6, 'goo');
  burst(e.x + e.w/2, e.y + e.h/2, 5, '#ffffff', 2.4, 20, 0.05, 2.5, 'star');
  corpseFx(e, flat); voixCoup();
  popup(e.x + e.w/2, e.y - 4, '+25', '#ffffff');
}

function doJump(){
  player.vy = JUMP_V * gdir;
  player.coyote = 0; player.buffer = 0; player.djWait = 0; player.dashT = 0;
  player.onGround = false; player.standingOn = null; player.noCut = false;
  player.sx = 0.75; player.sy = 1.25;
  anim.wobV -= 0.35;
  const fy = gdir > 0 ? player.y + player.h : player.y;   // v62 : nuage au décollage, en éventail sur les deux côtés
  dust(player.x + player.w/2, fy, 4, gdir); dust(player.x + player.w/2 - 7, fy, 2, gdir, -1.3); dust(player.x + player.w/2 + 7, fy, 2, gdir, 1.3);
  sonSaut('jump');
}

function updateParticles(){
  for(const p of particles){
    p.x += p.vx; p.y += p.vy; p.vy += p.grav;
    p.vx *= p.drag || 0.97;
    if(p.vr) p.rot += p.vr;
    if(p.y > p.fl && p.vy > 0){   // v0.10.01 : un morceau de bloc se pose (petit rebond, puis il reste là)
      p.y = p.fl; p.vx *= 0.55; p.vr *= 0.35;
      if(p.vy > 1.4) p.vy *= -0.32; else { p.vy = p.grav = p.vr = 0; }
    }
    p.life--;
  }
  // v63 (perf) : sur place, sans nouveau tableau à chaque étape ; v0.10.01 : les particules finies resservent (07c_effets.js)
  // plafond (des morts à répétition en crachaient jusqu'à 1 300) : au-delà, les plus vieilles s'en vont
  let n = 0, trop = -PART_MAX;
  for(const p of particles) if(p.life > 0) trop++;
  for(let i = 0; i < particles.length; i++){
    const p = particles[i];
    if(p.life > 0 && trop-- <= 0) particles[n++] = p; else fxFree(p);
  }
  particles.length = n;
  fxAlive();
}
const PART_MAX = 600;

// floating pollen, spores or embers drawn over the scene
function makeAmbient(){
  ambient = [];
  const deco = decoOf();
  if(S2_BG[deco]){ s2MakeAmbient(deco); return; }   // v0.10 : 08d_decors_s2.js
  const n = deco === 'cave' ? 26 : deco === 'hills' ? 12 : deco === 'night' ? 22 : (deco === 'fortress' || deco === 'ascent') ? 34
          : deco === 'sky' ? 18 : deco === 'canyon' ? 16 : deco === 'ice' ? 46 : deco === 'nest' ? 40 : 0;
  for(let i = 0; i < n; i++) ambient.push({x:Math.random()*W, y:Math.random()*H, ph:Math.random()*6, s:0.5 + Math.random(), z:0.3 + Math.random()*0.7});
}
function updateAmbient(){
  if(!room) return;
  const deco = decoOf();
  if(S2_BG[deco]){ s2StepAmbient(deco); return; }   // v0.10 : 08d_decors_s2.js
  for(const p of ambient){
    p.ph += 0.03;
    if(deco === 'hills'){ p.x += 0.35 * p.z + Math.sin(p.ph) * 0.3; p.y += 0.3 * p.z; }
    else if(deco === 'cave'){ p.x += Math.sin(p.ph) * 0.15; p.y -= 0.15 * p.z; }
    else if(deco === 'night'){ p.x += Math.sin(p.ph) * 0.2; p.y -= 0.12 * p.z; }
    else if(deco === 'sky'){ p.x += Math.sin(p.ph) * 0.3; p.y -= 0.25 * p.z * (gdir > 0 ? 1 : -1); }
    else if(deco === 'canyon'){ p.x += 0.5 + 0.6 * p.z; p.y += Math.sin(p.ph) * 0.2; }
    else if(deco === 'ice'){ p.x += Math.sin(p.ph) * 0.35 - 0.1; p.y += 0.45 + 0.5 * p.z; }
    else if(deco === 'nest'){ p.x -= 1.2 + p.z; p.y += 4 + 3 * p.z; }
    else { p.x += Math.sin(p.ph * 1.3) * 0.4; p.y -= (0.6 + p.z) * 0.8; }
    if(p.y < -10){ p.y = H + 10; p.x = Math.random() * W; }
    if(p.y > H + 10){ p.y = -10; p.x = Math.random() * W; }
    if(p.x > W + 10) p.x = -10;
    if(p.x < -10) p.x = W + 10;
  }
}

