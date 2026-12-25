// =====================================================================
//  v63 : LA MANETTE (Gamepad API, manettes Xbox, PlayStation ou génériques
//  en disposition « standard »)
//  La manette est lue à chaque pas du moteur (padPoll, au début de step) :
//  elle « appuie » sur les mêmes touches que le clavier (événements clavier
//  simulés, voir padSend), si bien que tout ce que le clavier sait faire
//  (menus, cinématiques, pause…) marche aussi à la manette.
//  Boutons de départ (noms Xbox / PlayStation) :
//    stick gauche ou croix : bouger, choisir dans les menus (répétition si on garde)
//    A / Croix : sauter, valider          B / Rond : dash, retour dans les menus
//    X / Carré : tirer (garder : super tir)   Y / Triangle : parler
//    RB, RT / R1, R2 : dash aussi          LB, LT / L1, L2 : tir aussi (saison dans les chapitres)
//    Start / Options : pause              Select / Share : pause (bonus : recommencer)
//  Les boutons des actions de jeu (sauter, tirer, dash, parler, pause) se changent dans Paramètres > Commandes
//  (SET.padKeys, 01_couleurs_sauvegarde_son.js) ; ceux des menus restent fixes (A valide, B revient, croix et stick
//  pour choisir), pour qu'on ne puisse jamais se bloquer.
//  PAD.on = on joue à la manette en ce moment : les touches dessinées (keycap)
//  montrent alors les boutons de la manette ; le clavier ou un clic de souris
//  rendent la main au clavier.
// =====================================================================
const PAD = {on:false, kind:'xbox', ids:new Set(), held:{}, rel:{}, t:{}, sel:0, last:'', note:null, noteT:0};
const PAD_DZ = 0.3;           // zone morte du stick (on ne bouge pas en dessous)
const PAD_REP0 = 20, PAD_REP = 7;   // menus : 1re répétition après 20 pas (1/3 s), puis tous les 7 pas
const PAD_BTN = {a:0, b:1, x:2, y:3, lb:4, rb:5, lt:6, rt:7, select:8, start:9};
const PAD_DIR = {up:'ArrowUp', down:'ArrowDown', left:'ArrowLeft', right:'ArrowRight'};
const PAD_CTRL = ['up', 'down', 'left', 'right', 'a', 'b', 'x', 'y', 'lb', 'rb', 'lt', 'rt', 'select', 'start'];
const PAD_CODE = ['a', 'b', 'x', 'y', 'lb', 'rb', 'lt', 'rt', 'select', 'start'];   // numéro du bouton -> son nom ici
// v63 : boutons choisis par le joueur. padBtn('jump') = le bouton qui fait sauter ('a', 'rb'…), padCap = sa touche dessinée
const padBtn = a => PAD_CODE[SET.padKeys[a]] || PAD_CODE[PAD_DEF[a]];
const padCap = a => '@' + padBtn(a);
// en jeu : bouton appuyé -> action. Un bouton qui n'a pas d'action choisie garde son rôle d'appoint
// (LB, LT : tir ; RB, RT : dash ; Back : recommencer le bonus ; Start : pause) ; A, B, X, Y libres ne font plus rien.
const PAD_SPARE = {lb:'shoot', lt:'shoot', rb:'dash', rt:'dash', select:'select', start:'pause'};
function padAction(c){
  const i = PAD_BTN[c];
  if(i === undefined) return '';
  for(const a in PAD_DEF) if(SET.padKeys[a] === i) return a;
  return PAD_SPARE[c] || '';
}

// ---- noms et dessins des boutons
const PAD_NAMES = {
  xbox:{a:'A', b:'B', x:'X', y:'Y', lb:'LB', rb:'RB', lt:'LT', rt:'RT', start:'Start', select:'Back'},
  ps:{a:'Croix', b:'Rond', x:'Carré', y:'Triangle', lb:'L1', rb:'R1', lt:'L2', rt:'R2', start:'Options', select:'Share'},
};
const padName = c => PAD_NAMES[PAD.kind][c] || c;
// couleur de chaque bouton de façade (Xbox : lettre blanche sur fond coloré ; PlayStation : symbole coloré sur fond sombre)
const PAD_FACE = {a:['#3fae49', '#7fa8ff'], b:['#e0393e', '#ff6b7a'], x:['#2f7de1', '#e69ad6'], y:['#e8a800', '#43d6a8']};
// touche dessinée du clavier -> bouton de la manette (quand on joue à la manette)
const CAP_PAD = {'Espace':'@a', 'Entrée':'@a', 'Échap':'@b', 'Q':'@b', 'P':'@start',
  '◀':'@stickL', '▶':'@stickR', '▲':'@stickU', '▼':'@stickD'};   // v0.10 : les flèches deviennent la croix de la manette
const STICK_DIR = {stickL:[-1, 0], stickR:[1, 0], stickU:[0, -1], stickD:[0, 1]};
function capKey(label){
  if(!PAD.on || !CAP_PAD[label]) return label;
  if(label === 'P') return padCap('pause');
  // en jeu, Espace = sauter et Échap = pause (les boutons choisis) ; ailleurs, A valide et B revient
  if(state === 'play' && label === 'Espace') return padCap('jump');
  if(state === 'play' && label === 'Échap') return padCap('pause');
  return CAP_PAD[label];
}
// largeur d'une touche dessinée (clavier ou manette), comme keycap
function capW(label){
  ctx.font = `700 11px ${FU}`;
  if(label[0] !== '@') return Math.max(19, ctx.measureText(label).width + 13);
  const c = label.slice(1);
  if(PAD_FACE[c] || STICK_DIR[c]) return 19;
  ctx.font = `700 9.5px ${FU}`;
  return Math.max(24, ctx.measureText(padName(c)).width + 14);
}
// un bouton de manette, à la place d'une touche (mêmes coordonnées que keycap : y = ligne de base du texte)
function drawPadCap(label, x, y){
  const c = label.slice(1), w = capW(label), cy = y - 4.5;
  ctx.save();
  if(STICK_DIR[c]){
    // v0.10 : la croix directionnelle de la manette ; la branche de la direction est enfoncée (crème, flèche encre)
    const [dx, dy] = STICK_DIR[c], cx = x + 9.5, a = 3.6, L = 9.2;   // a = demi-largeur d'une branche, L = longueur
    const cross = oy => { ctx.beginPath();
      ctx.moveTo(cx - a, cy + oy - L); ctx.lineTo(cx + a, cy + oy - L); ctx.lineTo(cx + a, cy + oy - a); ctx.lineTo(cx + L, cy + oy - a);
      ctx.lineTo(cx + L, cy + oy + a); ctx.lineTo(cx + a, cy + oy + a); ctx.lineTo(cx + a, cy + oy + L); ctx.lineTo(cx - a, cy + oy + L);
      ctx.lineTo(cx - a, cy + oy + a); ctx.lineTo(cx - L, cy + oy + a); ctx.lineTo(cx - L, cy + oy - a); ctx.lineTo(cx - a, cy + oy - a); ctx.closePath(); };
    ctx.lineJoin = 'round';
    cross(2.5); ctx.fillStyle = KEY_OMBRE; ctx.fill();
    cross(0); ctx.fillStyle = PAL.prune; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1; ctx.stroke();
    // la branche poussée
    const bx = dx ? cx + dx * (a + (L - a) / 2) : cx, by = dy ? cy + dy * (a + (L - a) / 2) : cy;
    const bw = dx ? L - a + 0.6 : 2 * a - 1, bh = dy ? L - a + 0.6 : 2 * a - 1;
    ctx.fillStyle = PAL.creme; ctx.fillRect(bx - bw / 2, by - bh / 2, bw, bh);
    // petites flèches gravées : sombre sur la branche poussée, discrètes sur les autres
    for(const [ex, ey] of [[-1, 0], [1, 0], [0, -1], [0, 1]]){
      const on = ex === dx && ey === dy, tx = cx + ex * 6.6, ty = cy + ey * 6.6, px = -ey, py = ex;
      ctx.fillStyle = on ? PAL.encre : 'rgba(255,255,255,0.28)'; ctx.beginPath();
      ctx.moveTo(tx + ex * 1.8, ty + ey * 1.8); ctx.lineTo(tx - ex * 1.2 + px * 2, ty - ey * 1.2 + py * 2); ctx.lineTo(tx - ex * 1.2 - px * 2, ty - ey * 1.2 - py * 2); ctx.closePath(); ctx.fill();
    }
  } else if(PAD_FACE[c]){
    const cx = x + 9.5, ps = PAD.kind === 'ps', col = PAD_FACE[c][ps ? 1 : 0];
    // v64 (passe 2, A4) : ombre dure pleine, comme les touches du clavier (keycap) ; couleurs des vraies manettes gardées
    ctx.fillStyle = KEY_OMBRE; ctx.beginPath(); ctx.arc(cx, cy + 2.5, 9.5, 0, TAU); ctx.fill();
    ctx.fillStyle = ps ? PAL.prune : col; ctx.beginPath(); ctx.arc(cx, cy, 9.5, 0, TAU); ctx.fill();
    if(ps){ ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1; ctx.stroke(); }   // fond sombre : un filet le détache des panneaux
    if(!ps) txt(PAD_NAMES.xbox[c], cx, cy + 4, 11, '#ffffff', 700);
    else {
      // les symboles PlayStation, dessinés (pas de police nécessaire)
      ctx.strokeStyle = col; ctx.lineWidth = 1.8; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath();
      if(c === 'a'){ ctx.moveTo(cx - 4, cy - 4); ctx.lineTo(cx + 4, cy + 4); ctx.moveTo(cx + 4, cy - 4); ctx.lineTo(cx - 4, cy + 4); }
      else if(c === 'b') ctx.arc(cx, cy, 4.4, 0, TAU);
      else if(c === 'x') ctx.rect(cx - 4, cy - 4, 8, 8);
      else { ctx.moveTo(cx, cy - 5); ctx.lineTo(cx + 4.8, cy + 3.4); ctx.lineTo(cx - 4.8, cy + 3.4); ctx.closePath(); }
      ctx.stroke();
    }
  } else {
    // gâchettes, Start, Select : une petite pastille avec leur nom
    // v64 (passe 2, A4) : mêmes valeurs que les touches du clavier (crème, texte encre, ombre dure de 2,5 px, coins 5)
    rr(x, y - 11, w, 18, 5); ctx.fillStyle = KEY_OMBRE; ctx.fill();
    rr(x, y - 13.5, w, 18, 5); ctx.fillStyle = PAL.creme; ctx.fill();
    ctx.strokeStyle = KEY_OMBRE; ctx.lineWidth = 1; ctx.stroke();
    txt(padName(c), x + w / 2, y - 0.5, 9.5, PAL.encre, 700);
  }
  ctx.restore();
  return w;
}

// ---- petite notification « Manette connectée » (en HTML, par-dessus tous les écrans du jeu)
function padNote(text){
  if(!PAD.note){ PAD.note = document.createElement('div'); PAD.note.id = 'padnote'; PAD.note.setAttribute('role', 'status'); document.body.appendChild(PAD.note); }
  PAD.note.textContent = text;
  PAD.note.classList.add('on');
  clearTimeout(PAD.noteT); PAD.noteT = setTimeout(() => PAD.note.classList.remove('on'), 2200);
}

// ---- on passe de la manette au clavier (ou l'inverse)
function padUse(on){ PAD.on = on; }
// le vrai clavier (pas nos touches simulées) ou un clic de souris rendent la main au clavier
window.addEventListener('keydown', e => { if(e.isTrusted) padUse(false); }, true);
window.addEventListener('pointerdown', e => { if(e.pointerType === 'mouse') padUse(false); }, true);

// une touche du clavier simulée : passe par le même code que le vrai clavier (14_cartes_controles_boucle.js)
function padSend(type, key, repeat = false){
  try{ window.dispatchEvent(new KeyboardEvent(type, {key, repeat, bubbles:true, cancelable:true})); }catch(e){}
}
const padTap = key => { padSend('keydown', key); return () => padSend('keyup', key); };   // la touche reste appuyée tant que le bouton l'est

// ---- lecture de la manette
function padGet(){
  let list = [];
  try{ list = navigator.getGamepads ? [...(navigator.getGamepads() || [])] : []; }catch(e){ list = []; }
  return list.filter(g => g && g.connected !== false);
}
// v0.10 : direction gardée = elle tient jusqu'à 0,3 (il faut 0,4 ou 0,5 pour la prendre) : un stick juste à la limite ne clignote plus
const PAD_KEEP = 0.3;
function padState(gp){
  const btn = i => { const q = gp.buttons && gp.buttons[i]; return !!q && (q.pressed || (typeof q === 'object' ? q.value > 0.5 : q > 0.5)); };
  const ax = +(gp.axes && gp.axes[0]) || 0, ay = +(gp.axes && gp.axes[1]) || 0;
  const mag = Math.hypot(ax, ay), live = mag > PAD_DZ;
  // dans les menus, le stick ne compte que dans sa direction principale (pas deux choix d'un coup en diagonale)
  const menuLike = state === 'title' || state === 'pet' || state === 'pause';
  const sx = live && (!menuLike || Math.abs(ax) >= Math.abs(ay)) ? ax : 0, sy = live && (!menuLike || Math.abs(ay) > Math.abs(ax)) ? ay : 0;
  const s = {up:btn(12) || sy < -(PAD.held.up && !menuLike ? 0.4 : 0.5), down:btn(13) || sy > (PAD.held.down && !menuLike ? 0.4 : 0.5), left:btn(14) || sx < -(PAD.held.left && !menuLike ? PAD_KEEP : 0.4), right:btn(15) || sx > (PAD.held.right && !menuLike ? PAD_KEEP : 0.4)};
  // manette sans disposition « standard » : la croix est souvent sur les axes 6 et 7
  if(gp.mapping !== 'standard' && gp.axes && gp.axes.length >= 8){
    const hx = gp.axes[6], hy = gp.axes[7];
    if(hx < -0.5) s.left = true; if(hx > 0.5) s.right = true; if(hy < -0.5) s.up = true; if(hy > 0.5) s.down = true;
  }
  for(const c in PAD_BTN) s[c] = btn(PAD_BTN[c]);
  return s;
}
// appelé au début de chaque pas du moteur (60 fois par seconde)
function padPoll(){
  const pads = padGet();
  // branchement / débranchement à chaud
  const ids = new Set(pads.map(g => g.index + ':' + g.id));
  for(const k of ids) if(!PAD.ids.has(k)) padNote('Manette connectée');
  let lost = false;
  for(const k of PAD.ids) if(!ids.has(k)) lost = true;
  PAD.ids = ids;
  if(lost && !pads.length){
    padNote('Manette débranchée');
    padReleaseAll();
    padUse(false);
    if(state === 'play' && fadeDir === 0) setState('pause');   // comme quand la fenêtre perd la main
  }
  if(PAD.last !== state){ if(state === 'pause') PAD.sel = 0; PAD.last = state; }
  // page Commandes, en attente d'un bouton : abandon au bout de 6 s, si on quitte la page ou si la manette part
  if(menu.padWait && (state !== 'title' || menu.page !== 'controls' || !pads.length || ++menu.padWaitT > 360)) padBindCancel(pads.length ? 'Trop long : rien n\'a changé' : '');
  const gp = pads[0];
  if(!gp) return;
  // Sony (vendeur 054c, DualShock, DualSense…) : noms PlayStation ; Xbox et toutes les autres : A B X Y
  const id = gp.id || '';
  PAD.kind = !/xbox|xinput|045e/i.test(id) && /054c|playstation|dualshock|dualsense|ps[345]|wireless controller/i.test(id) ? 'ps' : 'xbox';
  const s = padState(gp);
  for(const c of PAD_CTRL){
    const was = !!PAD.held[c], now = !!s[c];
    if(now && !was){
      PAD.held[c] = true; PAD.t[c] = 0;
      if(!PAD.on) padUse(true);
      PAD.rel[c] = padDown(c) || null;
    } else if(now){
      // menus : une direction gardée se répète
      PAD.t[c]++;
      // v0.10 : direction poussée pendant un menu, la pause ou un fondu : elle compte dès qu'on joue (sans la relâcher)
      if(PAD_DIR[c] && !PAD.rel[c] && state === 'play') PAD.rel[c] = padDown(c) || null;
      if(c === 'b' && PAD.waitB && menu.padWait && PAD.t.b >= 45){ PAD.waitB = false; padBindCancel(); }   // B gardé 3/4 s : on annule
      if(PAD_DIR[c] && PAD.t[c] >= PAD_REP0 && (PAD.t[c] - PAD_REP0) % PAD_REP === 0 && (state === 'title' || state === 'pet' || state === 'pause')) padNav(c);
    } else if(was){
      PAD.held[c] = false;
      const r = PAD.rel[c]; PAD.rel[c] = null;
      if(r) r();
    }
  }
}
function padReleaseAll(){
  for(const c of PAD_CTRL){ if(PAD.held[c] && PAD.rel[c]) PAD.rel[c](); PAD.held[c] = false; PAD.rel[c] = null; }
}
// une direction dans un menu (titre, « Nourrir XELIAX », pause)
function padNav(c){
  if(state === 'pause'){
    if(c === 'up' || c === 'down'){
      const n = Math.max(1, pauseBtns.length);
      PAD.sel = ((PAD.sel + (c === 'up' ? -1 : 1)) % n + n) % n; SFX.menu();
    }
    return;
  }
  if(state === 'title' && (menu.bindWait || menu.padWait)) return;
  padSend('keydown', PAD_DIR[c]);
  padSend('keyup', PAD_DIR[c]);
}
// un bouton vient d'être appuyé : ce qu'il fait dépend de l'écran ; renvoie de quoi le relâcher (ou rien)
function padDown(c){
  initAudio();
  const st = state;
  if(adminOpen){ if(c === 'b') closeAdmin(); return null; }   // le mot de passe se tape au clavier
  if(st === 'intro'){ if(!PAD_DIR[c]) introPress(); else if(INTRO.prem) premKey(PAD_DIR[c].toLowerCase()); return null; }   // v63 : crédits (A, B, Start…) et écran titre : un bouton suffit
  if(st === 'title'){
    if(menu.padWait){   // page Commandes : le prochain bouton devient celui de l'action (B : au relâché, s'il n'a pas été gardé)
      if(PAD_DIR[c]) return null;
      if(c !== 'b'){ padBind(c); return null; }
      PAD.waitB = true;
      return () => { if(PAD.waitB && menu.padWait){ PAD.waitB = false; padBind('b'); } };
    }
    if(menu.bindWait){ if(c === 'b' || c === 'start') padSend('keydown', 'Escape'); return null; }
    if(PAD_DIR[c]){ padNav(c); return null; }
    if(c === 'a' || c === 'start') return padTap('Enter');
    if(c === 'b') return padTap('Escape');
    if(menu.page === 'chapters'){
      if(c === 'lb' || c === 'rb' || c === 'lt' || c === 'rt') return padTap('e');   // changer de saison
    }
    return null;
  }
  if(st === 'pet'){
    if(c === 'left' || c === 'right'){ padNav(c); return null; }
    if(c === 'a') return padTap(' ');
    if(c === 'y') return padTap('e');
    if(c === 'b' || c === 'start') return padTap('Escape');
    return null;
  }
  if(st === 'pause'){
    if(c === 'up' || c === 'down'){ padNav(c); return null; }
    if(c === 'a'){ const b = pauseBtns[clamp(PAD.sel, 0, pauseBtns.length - 1)]; if(b){ SFX.menu(); b.act(); } return null; }
    if(c === 'b' || c === 'start' || c === 'select' || padAction(c) === 'pause') padSend('keydown', 'Escape');   // reprendre
    return null;
  }
  // en jeu, dialogues, cinématiques, game over, résultats
  if(c === 'left') return padTap('ArrowLeft');
  if(c === 'right') return padTap('ArrowRight');
  if(c === 'up' || c === 'down'){   // haut / bas : retenus pour les pouvoirs qui en ont besoin (pas de saut au stick)
    input[c] = true;
    return () => { input[c] = false; };
  }
  if(st === 'play') return padPlay(c);
  // dialogues : les boutons choisis pour sauter et parler font aussi avancer (A reste le bouton « suite »)
  if(st === 'talk' && c !== 'a' && c !== 'b'){
    const act = padAction(c);
    if(act === 'jump') return padTap(' ');
    if(act === 'talk'){ interact(); return null; }
  }
  if(c === 'a') return padTap(' ');
  if(c === 'x' || c === 'lb' || c === 'lt'){
    if(st === 'play' && fadeDir === 0){ input.shootPressed = true; input.shootHeld = true; return () => { input.shootHeld = false; }; }
    if(st === 'talk') interact();
    return null;
  }
  if(c === 'b' || c === 'rb' || c === 'rt'){
    if(st === 'play') padSend('keydown', 'Shift');      // dash
    else if(c === 'b' && st === 'talk') padSend('keydown', 'Escape');   // fermer le dialogue
    else if(c === 'b' && st === 'over') padSend('keydown', 'q');        // retour au menu
    return null;
  }
  if(c === 'y'){
    if(st === 'play' || st === 'talk') interact();
    else if(st === 'chapter' && feedbackBtn) padSend('keydown', 'a');   // fin de la démo : donner son avis
    return null;
  }
  if(c === 'start'){
    if(st === 'play' || st === 'talk') padSend('keydown', 'Escape');    // pause (ou fin du dialogue)
    else return padTap(' ');                                              // passer, continuer
    return null;
  }
  if(c === 'select'){
    if(isSpeedrun() && st !== 'talk' && st !== 'ending' && st !== 'opening') srRestart();   // bonus : recommencer le défi
    else if(st === 'play') padSend('keydown', 'Escape');
    return null;
  }
  return null;
}
// en pleine partie : chaque bouton fait l'action que le joueur lui a donnée (SET.padKeys)
function padPlay(c){
  const act = padAction(c);
  if(act === 'jump') return padTap(' ');
  if(act === 'shoot'){
    if(fadeDir <= 0){ input.shootPressed = true; input.shootHeld = true; return () => { input.shootHeld = false; }; }
    return null;
  }
  if(act === 'dash') padSend('keydown', 'Shift');
  else if(act === 'talk') interact();
  else if(act === 'pause') padSend('keydown', 'Escape');
  else if(act === 'select'){ if(isSpeedrun()) srRestart(); else padSend('keydown', 'Escape'); }   // bonus : recommencer le défi
  else if(c === 'a') confirmAction();   // A sans action : valide quand même ce qui s'affiche par-dessus le jeu (sans sauter)
  return null;
}

// ---- page Commandes : changer le bouton d'une action (menu.padWait = l'action qui attend son bouton)
function padBind(c){
  const a = menu.padWait; menu.padWait = null; PAD.waitB = false;
  const i = PAD_BTN[c];
  if(!a || i === undefined) return;
  const rows = keyRows(), name = id => (rows.find(r => r.id === id) || KEY_ROWS.find(r => r.id === id) || {}).label;
  const other = Object.keys(SET.padKeys).find(o => o !== a && SET.padKeys[o] === i);
  if(other) SET.padKeys[other] = SET.padKeys[a];
  SET.padKeys[a] = i; persist(); SFX.coin();
  showToast(other ? `${name(a)} : ${padName(c)} (échangé avec « ${name(other)} »)` : `${name(a)} : bouton ${padName(c)}`, 130);
}
function padBindCancel(msg){
  menu.padWait = null; PAD.waitB = false;
  if(msg) showToast(msg, 90);
  SFX.menu();
}
function padKeysReset(){
  SET.padKeys = Object.assign({}, PAD_DEF); persist(); menu.padWait = null;
  showToast('Boutons de départ remis', 90); SFX.menu();
}
window.addEventListener('gamepadconnected', () => padPoll());
window.addEventListener('gamepaddisconnected', () => padPoll());
