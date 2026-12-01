// =====================================================================
//  v63 : LA MANETTE (Gamepad API, manettes Xbox, PlayStation ou génériques
//  en disposition « standard »)
//  La manette est lue à chaque pas du moteur (padPoll, au début de step) :
//  elle « appuie » sur les mêmes touches que le clavier (événements clavier
//  simulés, voir padSend), si bien que tout ce que le clavier sait faire
//  (menus, cinématiques, pause…) marche aussi à la manette.
//  Boutons (noms Xbox / PlayStation) :
//    stick gauche ou croix : bouger, choisir dans les menus (répétition si on garde)
//    A / Croix : sauter, valider          B / Rond : dash, retour dans les menus
//    X / Carré : tirer (garder : super tir)   Y / Triangle : parler
//    RB, RT / R1, R2 : dash aussi          LB, LT / L1, L2 : tir aussi (saison dans les chapitres)
//    Start / Options : pause              Select / Share : pause (bonus : recommencer)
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

// ---- noms et dessins des boutons
const PAD_NAMES = {
  xbox:{a:'A', b:'B', x:'X', y:'Y', lb:'LB', rb:'RB', lt:'LT', rt:'RT', start:'Start', select:'Back'},
  ps:{a:'Croix', b:'Rond', x:'Carré', y:'Triangle', lb:'L1', rb:'R1', lt:'L2', rt:'R2', start:'Options', select:'Share'},
};
const padName = c => PAD_NAMES[PAD.kind][c] || c;
// couleur de chaque bouton de façade (Xbox : lettre blanche sur fond coloré ; PlayStation : symbole coloré sur fond sombre)
const PAD_FACE = {a:['#3fae49', '#7fa8ff'], b:['#e0393e', '#ff6b7a'], x:['#2f7de1', '#e69ad6'], y:['#e8a800', '#43d6a8']};
// touche dessinée du clavier -> bouton de la manette (quand on joue à la manette)
const CAP_PAD = {'Espace':'@a', 'Entrée':'@a', 'Échap':'@b', 'Q':'@b', 'P':'@start'};
function capKey(label){ return PAD.on && CAP_PAD[label] ? CAP_PAD[label] : label; }
// largeur d'une touche dessinée (clavier ou manette), comme keycap
function capW(label){
  ctx.font = `700 11px ${FU}`;
  if(label[0] !== '@') return Math.max(19, ctx.measureText(label).width + 13);
  const c = label.slice(1);
  if(PAD_FACE[c]) return 19;
  ctx.font = `700 9.5px ${FU}`;
  return Math.max(24, ctx.measureText(padName(c)).width + 14);
}
// un bouton de manette, à la place d'une touche (mêmes coordonnées que keycap : y = ligne de base du texte)
function drawPadCap(label, x, y){
  const c = label.slice(1), w = capW(label), cy = y - 4.5;
  ctx.save();
  if(PAD_FACE[c]){
    const cx = x + 9.5, ps = PAD.kind === 'ps', col = PAD_FACE[c][ps ? 1 : 0];
    // v64 (passe 2, A4) : ombre dure pleine, comme les touches du clavier (keycap) ; couleurs des vraies manettes gardées
    ctx.fillStyle = KEY_OMBRE; ctx.beginPath(); ctx.arc(cx, cy + 2.5, 9.5, 0, TAU); ctx.fill();
    ctx.fillStyle = ps ? PAL.prune : col; ctx.beginPath(); ctx.arc(cx, cy, 9.5, 0, TAU); ctx.fill();
    ctx.strokeStyle = ps ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1; ctx.stroke();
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
function padState(gp){
  const btn = i => { const q = gp.buttons && gp.buttons[i]; return !!q && (q.pressed || (typeof q === 'object' ? q.value > 0.5 : q > 0.5)); };
  const ax = +(gp.axes && gp.axes[0]) || 0, ay = +(gp.axes && gp.axes[1]) || 0;
  const mag = Math.hypot(ax, ay), live = mag > PAD_DZ;
  // dans les menus, le stick ne compte que dans sa direction principale (pas deux choix d'un coup en diagonale)
  const menuLike = state === 'title' || state === 'pet' || state === 'pause';
  const sx = live && (!menuLike || Math.abs(ax) >= Math.abs(ay)) ? ax : 0, sy = live && (!menuLike || Math.abs(ay) > Math.abs(ax)) ? ay : 0;
  const s = {up:btn(12) || sy < -0.5, down:btn(13) || sy > 0.5, left:btn(14) || sx < -0.4, right:btn(15) || sx > 0.4};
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
  if(state === 'title' && menu.bindWait) return;
  padSend('keydown', PAD_DIR[c]);
  padSend('keyup', PAD_DIR[c]);
}
// un bouton vient d'être appuyé : ce qu'il fait dépend de l'écran ; renvoie de quoi le relâcher (ou rien)
function padDown(c){
  initAudio();
  const st = state;
  if(adminOpen){ if(c === 'b') closeAdmin(); return null; }   // le mot de passe se tape au clavier
  if(st === 'title'){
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
    if(c === 'b' || c === 'start' || c === 'select') padSend('keydown', 'Escape');   // reprendre
    return null;
  }
  // en jeu, dialogues, cinématiques, game over, résultats
  if(c === 'left') return padTap('ArrowLeft');
  if(c === 'right') return padTap('ArrowRight');
  if(c === 'up' || c === 'down'){   // haut / bas : retenus pour les pouvoirs qui en ont besoin (pas de saut au stick)
    input[c] = true;
    return () => { input[c] = false; };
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
window.addEventListener('gamepadconnected', () => padPoll());
window.addEventListener('gamepaddisconnected', () => padPoll());
