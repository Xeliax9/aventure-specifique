// =====================================================================
//  PEOPLE OF THE WORLD: the four steps of the ficelle aux olives
// =====================================================================
const NPCS = {
  farine:{
    name:'Mamie Farine', step:0, title:'la pâte', voice:520, accent:'#f3dfc0',
    lines:[
      'Oh, bonjour XELIAX ! Tu pars chercher la ficelle aux olives ? Alors il faut d\'abord savoir comment on la fait.',
      'Une ficelle, c\'est une baguette toute fine. Pour en faire quatre : 500 g de farine, 330 g d\'eau, 10 g de sel, 5 g de levure fraîche et 150 g d\'olives.',
      'Mélange la farine et l\'eau, puis laisse reposer 30 minutes. Ensuite seulement, ajoute le sel et la levure.',
      'La suite, c\'est Gaston qui la connaît, en bas dans les Grottes. Et couvre-toi, mon petit, il fait frais sous terre.',
    ],
  },
  gaston:{
    name:'Gaston', step:1, title:'pétrir et laisser pousser', voice:260, accent:'#ffd36b',
    lines:[
      'Salut ! Moi c\'est Gaston. Ça sent le pain jusqu\'ici, tu ne trouves pas ?',
      'Pétris ta pâte une dizaine de minutes, jusqu\'à ce qu\'elle soit lisse et qu\'elle ne colle presque plus.',
      'Égoutte bien les olives dénoyautées, coupe-les en morceaux et ajoute-les à la toute fin du pétrissage.',
      'Puis laisse lever 1 h 30 sous un torchon, en rabattant la pâte une fois à mi-chemin. Bien au chaud, pas comme dans ma grotte !',
    ],
  },
  olivia:{
    name:'Olivia', step:2, title:'façonner', voice:780, accent:'#b5d66a',
    lines:[
      'Bonjour ! Je suis une olive, alors la ficelle aux olives, c\'est un peu ma famille.',
      'Coupe la pâte en quatre morceaux égaux et laisse-les se détendre 20 minutes.',
      'Roule chaque morceau en un boudin très fin d\'environ 50 cm. C\'est cette finesse qui en fait une ficelle.',
      'Pose-les sur un torchon fariné et laisse-les lever encore 45 minutes. Tout doux avec mes cousines !',
    ],
  },
  levain:{
    name:'Maître Levain', step:3, title:'la cuisson', voice:200, accent:'#ffb36b',
    lines:[
      'Halte ! Maître Levain, boulanger. Le Seigneur Pourpre m\'a volé ma plus belle ficelle aux olives. Quarante ans de four, jamais vu ça !',
      'Préchauffe le four à 250 °C, avec un petit bol d\'eau dedans pour faire de la vapeur.',
      'Avec une lame bien coupante, fais trois ou quatre entailles en biais sur chaque ficelle.',
      'Enfourne 15 à 18 minutes, jusqu\'à ce que la croûte soit dorée. Dorée, pas brûlée ! Et maintenant, file me chercher ma ficelle.',
    ],
  },
};

// season 2: the same friends, with news about the magpie
Object.assign(NPCS, {
  farine2:{
    name:'Mamie Farine', base:'farine', step:null, title:'la pie voleuse', voice:520, accent:'#f3dfc0',
    lines:[
      'XELIAX ! Une pie voleuse t\'a chipé la ficelle aux olives, juste sous ton nez !',
      'Elle s\'est envolée vers le ciel. Là-haut, la gravité fait n\'importe quoi…',
      'Touche les orbes roses et tu marcheras au plafond, comme les mouches. Ramène-moi cette ficelle, mon petit.',
    ],
  },
  gaston2:{
    name:'Gaston', base:'gaston', step:null, title:'les ventouses', voice:260, accent:'#ffd36b',
    lines:[
      'Salut XELIAX ! La pie est passée en rase-mottes, elle a filé au fond des gorges.',
      'Elle t\'a volé ton double saut ? Je l\'ai vu tomber tout au fond de la faille. J\'irai le chercher pour toi, promis.',
      'En attendant, ici, tout se passe sur les murs.',
      'Prends ces ventouses : colle-toi aux murs, glisse, et saute d\'un mur à l\'autre pour grimper.',
      'Par contre, sur les parois lisses et brillantes, rien ne tient. Même pas moi !',
    ],
  },
  gaston3:{
    name:'Gaston', base:'gaston', step:null, title:'le double saut', voice:260, accent:'#ffd36b',
    lines:[
      'Te revoilà ! Tu grimpes aux murs comme un vrai gecko maintenant.',
      'Regarde ce que j\'ai repêché au fond de la faille : ton double saut ! Il est là, devant toi. Un peu poussiéreux, mais il marche.',
      'Plus haut, la faille s\'élargit : saut de mur, puis double saut.',
    ],
  },
  olivia2:{
    name:'Olivia', base:'olivia', step:null, title:'le dash', voice:780, accent:'#b5d66a',
    lines:[
      'Brrr ! Il fait un froid de canard sur ce glacier.',
      'Tu as pris le dash au Gecko Géant ? Il doit bouder, celui-là. Le dash marche aussi juste après ton double saut.',
      'Avec le dash, fonce droit dans les murs de glace : ils volent en éclats !',
      'Et attention au sol gelé : ça glisse, et pas qu\'un peu.',
    ],
  },
  levain2:{
    name:'Maître Levain', base:'levain', step:null, title:'le nid', voice:200, accent:'#ffb36b',
    lines:[
      'La pie a fait son nid tout en haut, en plein dans l\'orage. Drôle d\'idée.',
      'Elle y entasse tout ce qui brille : des fourchettes, des boutons… et ta ficelle.',
      'Une ficelle, ça rassit en deux jours. Alors dépêche-toi, XELIAX !',
    ],
  },
});
const npcLook = who => (NPCS[who] && NPCS[who].base) || who;

function npcLegs(col){
  ctx.strokeStyle = col; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-4, -7); ctx.lineTo(-5, -0.5); ctx.moveTo(4, -7); ctx.lineTo(5, -0.5); ctx.stroke();
}
function npcMouth(x, y, open, col){
  ctx.strokeStyle = col; ctx.lineWidth = 1;
  if(open){ ctx.fillStyle = '#4a1f26'; ctx.beginPath(); ctx.ellipse(x, y + 0.6, 2, 1.6, 0, 0, TAU); ctx.fill(); }
  else { ctx.beginPath(); ctx.arc(x, y - 1, 2.4, 0.25 * Math.PI, 0.75 * Math.PI); ctx.stroke(); }
}
function npcMamie(bob, blink, mouth){
  const ln = '#5a4632', cy = -15 + bob;
  npcLegs(ln);
  enForme(0, cy, 12, () => { ctx.beginPath(); ctx.ellipse(0, cy, 11, 10, 0, 0, TAU); ctx.fillStyle = '#f3e7d3'; ctx.fill(); }, () => {
  ctx.fillStyle = '#8fb8d8'; ctx.fillRect(-12, cy + 1, 24, 12);
  ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(-3, cy + 4, 6, 4);
  });
  formShade(0, cy, 10.8, 9.8);   // v0.10.01 : volume, lumière du monde (08b)
  ctx.beginPath(); ctx.ellipse(0, cy, 11, 10, 0, 0, TAU); ctx.strokeStyle = ln; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#b9b0a6'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(-2, cy - 10, 5, 0, TAU); ctx.fill(); ctx.stroke(); formShade(-2, cy - 10, 4.6, 4.6, 0.7);
  ctx.beginPath(); ctx.arc(-5.5, cy - 13.5, 3, 0, TAU); ctx.fill(); ctx.stroke(); formShade(-5.5, cy - 13.5, 2.7, 2.7, 0.7);
  for(const ex of [-1.5, 5]){
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(ex, cy - 3, 3, 0, TAU); ctx.fill();
    ctx.strokeStyle = ln; ctx.lineWidth = 0.9; ctx.stroke();
    ctx.fillStyle = ln;
    if(blink) ctx.fillRect(ex - 1.4, cy - 3.2, 2.8, 0.7);
    else { ctx.beginPath(); ctx.arc(ex + 0.6, cy - 3, 1, 0, TAU); ctx.fill(); }
  }
  ctx.beginPath(); ctx.moveTo(1.5, cy - 3); ctx.lineTo(2, cy - 3); ctx.stroke();
  ctx.fillStyle = 'rgba(255,140,150,0.45)'; ctx.beginPath(); ctx.arc(-4.5, cy + 1.5, 1.8, 0, TAU); ctx.arc(8, cy + 1.5, 1.8, 0, TAU); ctx.fill();
  npcMouth(2.5, cy + 4, mouth, ln);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for(const [fx, fy] of [[-7, cy + 6], [6, cy - 7], [-3, cy + 8]]){ ctx.beginPath(); ctx.arc(fx, fy, 0.7, 0, TAU); ctx.fill(); }
}
function npcGaston(bob, blink, mouth){
  const ln = '#3b2f27', cy = -14 + bob;
  npcLegs(ln);
  ctx.fillStyle = gradGarde('gaston', () => gradH2(8, 64, 'rgba(255,236,160,0.32)', 'rgba(255,236,160,0)')); ctx.beginPath(); ctx.moveTo(7, cy - 12); ctx.lineTo(64, cy - 28); ctx.lineTo(64, cy + 6); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, cy, 12, 11, 0, 0, TAU); ctx.fillStyle = '#8a7768'; ctx.fill();
  ctx.fillStyle = '#b5a497'; ctx.beginPath(); ctx.ellipse(0, cy + 4.5, 7, 5, 0, 0, TAU); ctx.fill();
  formShade(0, cy, 11.8, 10.8);
  ctx.beginPath(); ctx.ellipse(0, cy, 12, 11, 0, 0, TAU); ctx.strokeStyle = ln; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = '#f4a3b4'; ctx.beginPath(); ctx.ellipse(10, cy + 0.5, 4, 3, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = ln; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = ln; ctx.beginPath(); ctx.arc(12.5, cy - 0.2, 0.7, 0, TAU); ctx.fill();
  ctx.strokeStyle = ln; ctx.lineWidth = 1.2;
  for(const ex of [1, 6]){
    ctx.beginPath();
    if(blink){ ctx.moveTo(ex - 1.5, cy - 4); ctx.lineTo(ex + 1.5, cy - 4); }
    else ctx.arc(ex, cy - 3.5, 1.5, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  }
  npcMouth(6, cy + 5, mouth, ln);
  ctx.fillStyle = '#ffcc33'; ctx.strokeStyle = '#7a5600'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(0, cy - 7, 10, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(140,82,0,0.28)'; ctx.beginPath(); ctx.ellipse(0, cy - 9, 9, 1.6, 0, 0, TAU); ctx.fill();   // le casque : arête et reflet
  ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.ellipse(-3.6, cy - 13.4, 3.2, 1.2, -0.5, 0, TAU); ctx.fill(); ctx.fillStyle = '#ffcc33';
  rr(-11.5, cy - 8, 23, 2.6, 1.3); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff6c8'; ctx.beginPath(); ctx.arc(6, cy - 12, 2.4, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#efe6d8'; ctx.lineWidth = 1;
  for(const k of [-1, 0, 1]){ ctx.beginPath(); ctx.moveTo(-11 + k, cy + 4); ctx.lineTo(-13 + k, cy + 7); ctx.stroke(); }
}
function npcOlivia(bob, blink, mouth){
  const ln = '#33461a', cy = -16 + bob;
  npcLegs(ln);
  ctx.beginPath(); ctx.ellipse(0, cy, 9.5, 12, 0, 0, TAU); ctx.fillStyle = gradGarde('olivia', () => gradV(-28, -4, '#b3cf5c', '#94b244', '#76952f')); ctx.fill();
  formShade(0, cy, 9.3, 11.8);
  ctx.beginPath(); ctx.ellipse(0, cy, 9.5, 12, 0, 0, TAU); ctx.strokeStyle = ln; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.strokeStyle = '#5a4020'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(0, cy - 12); ctx.quadraticCurveTo(1, cy - 15, 0.5, cy - 17); ctx.stroke();
  ctx.fillStyle = '#7fae4a'; ctx.strokeStyle = '#3d5a1e'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.ellipse(4.5, cy - 17, 4.5, 2, -0.4, 0, TAU); ctx.fill(); ctx.stroke();
  for(const ex of [-2.5, 3.5]){
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(ex, cy - 2, 2.6, blink ? 0.5 : 3.2, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = ln; ctx.lineWidth = 0.8; ctx.stroke();
    if(!blink){ ctx.fillStyle = '#1a2008'; ctx.beginPath(); ctx.arc(ex + 0.6, cy - 1.6, 1.3, 0, TAU); ctx.fill(); }
    ctx.beginPath(); ctx.moveTo(ex + 1.6, cy - 5); ctx.lineTo(ex + 2.6, cy - 6.2); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,120,140,0.5)'; ctx.beginPath(); ctx.arc(-5.5, cy + 3, 1.6, 0, TAU); ctx.arc(6.5, cy + 3, 1.6, 0, TAU); ctx.fill();
  npcMouth(1, cy + 5.5, mouth, ln);
}
function npcLevain(bob, blink, mouth){
  const ln = '#5a3a1e', cy = -14 + bob;
  npcLegs('#3a2a20');
  ctx.save(); ctx.translate(-9, cy + 4); ctx.rotate(-0.6);
  rr(-2, -11, 4, 18, 2); ctx.fillStyle = '#d99a52'; ctx.fill(); ctx.strokeStyle = '#6a3a14'; ctx.lineWidth = 0.9; ctx.stroke();
  ctx.restore();
  enForme(0, cy, 12, () => { ctx.beginPath(); ctx.ellipse(0, cy, 11, 10.5, 0, 0, TAU); ctx.fillStyle = '#efd2a8'; ctx.fill(); }, () => {
  ctx.fillStyle = '#ffffff'; ctx.fillRect(-12, cy + 1.5, 24, 12);
  ctx.fillStyle = 'rgba(200,190,170,0.5)'; ctx.beginPath(); ctx.arc(-3, cy + 6, 2, 0, TAU); ctx.fill();
  });
  formShade(0, cy, 10.8, 10.3);
  ctx.beginPath(); ctx.ellipse(0, cy, 11, 10.5, 0, 0, TAU); ctx.strokeStyle = ln; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#c9c2b8'; ctx.lineWidth = 1;
  rr(-6, cy - 17, 12, 8, 1.5); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(-4.5, cy - 19, 4.5, 0, TAU); ctx.moveTo(5.5, cy - 21.5); ctx.arc(0.5, cy - 21.5, 5, 0, TAU); ctx.moveTo(9.5, cy - 19); ctx.arc(5, cy - 19, 4.5, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.fillRect(-5.5, cy - 18, 11, 6);
  ctx.strokeStyle = 'rgba(150,140,160,0.45)'; ctx.lineWidth = 0.9; ctx.beginPath(); for(const px of [-3, 0, 3]){ ctx.moveTo(px, cy - 10); ctx.lineTo(px * 1.2, cy - 17); } ctx.stroke();   // plis de la toque
  ctx.fillStyle = '#2a1a10';
  for(const ex of [1, 6]){
    if(blink) ctx.fillRect(ex - 1.3, cy - 4, 2.6, 0.7);
    else { ctx.beginPath(); ctx.arc(ex, cy - 4, 1.1, 0, TAU); ctx.fill(); }
  }
  ctx.strokeStyle = '#8a8a8a'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(-0.5, cy - 7); ctx.lineTo(2.5, cy - 7.5); ctx.moveTo(4.5, cy - 7.5); ctx.lineTo(7.5, cy - 7); ctx.stroke();
  ctx.fillStyle = '#e7a87e'; ctx.beginPath(); ctx.arc(4, cy - 0.5, 2.2, 0, TAU); ctx.fill();
  ctx.fillStyle = '#8a8a8a';
  ctx.beginPath(); ctx.ellipse(1.5, cy + 2.6, 3.6, 1.6, 0.35, 0, TAU); ctx.moveTo(10.1, cy + 2.6); ctx.ellipse(6.5, cy + 2.6, 3.6, 1.6, -0.35, 0, TAU); ctx.fill();
  if(mouth){ ctx.fillStyle = '#4a1f26'; ctx.beginPath(); ctx.ellipse(4, cy + 5.2, 1.8, 1.3, 0, 0, TAU); ctx.fill(); }
}

function drawNpc(n, x, y, sc=1, talking=false, face=1){
  const bob = Math.sin(n.t * 2) * 0.7, blink = n.blink > 0;
  const mouth = talking && Math.sin(frame * 0.55) > -0.2;
  ctx.save();
  ctx.translate(x, y); ctx.scale(sc * face, sc);
  ombreSol(0, 0, 15, 0.55, 3.2);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const look = npcLook(n.who);
  if(look === 'farine') npcMamie(bob, blink, mouth);
  else if(look === 'gaston') npcGaston(bob, blink, mouth);
  else if(look === 'olivia') npcOlivia(bob, blink, mouth);
  else npcLevain(bob, blink, mouth);
  ctx.restore();
}

// "E Parler" bubble above someone you can talk to
function drawNpcPrompt(n){
  if(n.near <= 0.01 || state !== 'play' || idle.phase) return;
  const s = Math.max(0.01, easeOutBack(n.near));
  const D = NPCS[n.who], learned = D.step == null ? !!(save.talked && save.talked[n.who]) : save.recipe[D.step];
  const label = learned ? 'Reparler' : 'Parler', keyLabel = PAD.on ? padCap('talk') : keyName('talk');
  ctx.font = `700 11px ${FU}`;
  const kw = capW(keyLabel);
  ctx.font = `600 11px ${FU}`;
  const tw = kw + 6 + ctx.measureText(label).width + 16;
  ctx.save();
  ctx.globalAlpha = Math.min(1, n.near * 1.5);
  ctx.translate(n.x + 13, n.y - 48); ctx.scale(s, s);
  // v64 : cartouche plein, coins 6, ombre dure ; le bord à la couleur du personnage
  cartouche(-tw / 2, -18, tw, 28, {d:3, edge:D.accent, lw:1.5});
  ctx.beginPath(); ctx.moveTo(-5, 9.2); ctx.lineTo(0, 15); ctx.lineTo(5, 9.2); ctx.closePath(); ctx.fillStyle = D.accent; ctx.fill();
  keycap(keyLabel, -tw / 2 + 8, -0.75);   // v0.10.01 : la touche au milieu de la bulle (elle débordait sur le bord du bas)
  txt(label, -tw / 2 + 8 + kw + 6, -0.75, 11, PAL.creme, 600, 'left');
  ctx.restore();
}

function wrapLines(text, maxW){
  const words = text.split(' '), lines = [];
  let cur = '';
  for(const w of words){
    const test = cur ? cur + ' ' + w : w;
    if(ctx.measureText(test).width > maxW && cur){ lines.push(cur); cur = w; }
    else cur = test;
  }
  if(cur) lines.push(cur);
  return lines;
}

function drawTalk(){
  if(state !== 'talk' || !talk) return;
  const D = talk.data, n = talk.npc, full = D.lines[talk.line];
  const inP = easeOutCubic(clamp(stateT / 12, 0, 1));
  const top = n.y - viewY > H * 0.45;          // keep the speakers visible
  const bx = 20, bw = W - 40, bh = 122;
  const by = top ? 42 - (1 - inP) * 18 : H - 12 - bh + (1 - inP) * 18;
  ctx.save();
  ctx.globalAlpha = inP;
  cartouche(bx, by, bw, bh, {r:8, d:5, edge:D.accent, lw:2});   // v64 : coins 8, ombre dure
  // portrait (passe 2) : un cadre carré à coins 6, aplat prune, bord plein couleur d'accent, ombre dure
  // (plus de disque translucide ni d'anneau fin d'« avatar » d'appli)
  const pcx = bx + 56, pcy = by + 60, pf = 40;
  cartouche(pcx - pf, pcy - pf, pf * 2, pf * 2, {r:6, d:3, fill:PAL.prune2});
  ctx.save();
  rr(pcx - pf, pcy - pf, pf * 2, pf * 2, 6); ctx.clip();
  drawNpc(n, pcx, pcy + 41, 1.8, talk.chars < full.length, 1);
  ctx.restore();
  rr(pcx - pf, pcy - pf, pf * 2, pf * 2, 6); ctx.strokeStyle = D.accent; ctx.lineWidth = 2; ctx.stroke();
  // name and the recipe step this person teaches
  const tx = bx + 112;
  heading(D.name, tx, by + 29, 18, PAL.creme, 'left', false);
  ctx.font = `400 18px ${FD}`;
  const nameW = ctx.measureText(D.name).width;
  const chip = D.step == null ? `Saison 2 : ${D.title}` : `Recette, étape ${D.step + 1} sur 4 : ${D.title}`;
  cartTab(chip, tx + nameW + 12, by + 12, D.accent);   // passe 2 : onglet plein (texte encre), plus de puce translucide
  // the line being said, typed out letter by letter
  ctx.font = `500 14.5px ${FU}`;
  const lines = wrapLines(full, bx + bw - 22 - tx);
  let shown = Math.floor(talk.chars);
  lines.forEach((ln, i) => {
    const part = ln.slice(0, Math.max(0, shown));
    shown -= ln.length + 1;
    if(part) txt(part, tx, by + 54 + i * 17, 14.5, PAL.creme, 500, 'left');
  });
  // où on en est (« 2/4 », plus de points de pagination), et la touche à presser (fixe : elle ne sautille plus)
  const fy = by + bh - 12, last = talk.line === D.lines.length - 1;
  const keyLabel = capKey('Espace'), label = last ? 'fermer' : 'suite';
  ctx.font = `500 12px ${FU}`;
  const lw = ctx.measureText(label).width;
  ctx.font = `700 11px ${FU}`;
  const kw = capW(keyLabel);
  const hx = bx + bw - 16 - lw - 6 - kw;
  txt((talk.line + 1) + '/' + D.lines.length, hx - 10, fy - 0.5, 12, PAL.texte2, 600, 'right');
  if(talk.chars >= full.length){
    keycap(keyLabel, hx, fy);
    txt(label, hx + kw + 6, fy - 0.5, 12, PAL.texte2, 500, 'left');
  }
  ctx.restore();
}

// v55 : « Prêt ? » pendant que les cœurs se remplissent (le texte arrive en rebondissant, puis s'efface
// juste avant « Combat ! »), avec une petite ligne sous le titre
function drawReady(c){
  const tIn = easeOutBack(clamp(c.t / 14, 0, 1)), a = clamp(c.t / 8, 0, 1) * clamp((c.dur - c.t) / 10, 0, 1);
  if(a <= 0) return;
  // v64 : un cartouche plein (plus de bande en dégradé), le rebond court est gardé
  const n = Math.min(8, lives), filled = heartFill === null ? n : Math.min(heartFill, n);
  ctx.save(); ctx.globalAlpha = a;
  titleCard({cx:W / 2, cy:172, title:'Prêt ?', size:34, minW:180, scale:REDUCED ? 1 : Math.max(0.01, tIn),
    sub:filled >= n ? 'Cœurs pleins' : 'Tes cœurs se remplissent…', subCol:filled >= n ? CART.boss : CART.soft});
  ctx.restore();
}

// letterbox bars, the boss's name card, and "Combat !" when it starts
function drawCine(){
  if(!cine){
    drawGiftHint();   // « Le chrono reprend quand tu bouges » (salle giftAll)
    if(fightPop > 0 && state === 'play'){
      const t = 60 - fightPop;
      const s = easeOutBack(clamp(t / 12, 0, 1)), a = clamp(fightPop / 15, 0, 1);
      // v64 : un tampon jaune penché, texte encre, ombre dure
      ctx.save(); ctx.globalAlpha = a; ctx.translate(W / 2, 166); ctx.scale(s, s);
      stamp('Combat !', 0, 0, 36);
      ctx.restore();
    }
    return;
  }
  if(cine.kind === 'ready'){ drawReady(cine); return; }
  if(cine.kind === 'glue'){ drawGlue(cine); return; }   // Roi Gluant : le double saut englué (05d_gelee_gluant.js)
  if(cine.kind === 'gift'){ drawGift(cine); return; }   // tous les pouvoirs rendus (05f_cadeau_pouvoirs.js)
  const c = cine, k = cineBars(), bar = 22 * k;
  ctx.fillStyle = '#07040f';
  ctx.fillRect(0, 0, W, bar); ctx.fillRect(0, H - bar, W, bar);
  const a = clamp((c.t - 40) / 20, 0, 1) * clamp((c.dur - 20 - c.t) / 20, 0, 1);
  if(a > 0 && boss){
    const cy = c.bandY;
    ctx.save();
    ctx.globalAlpha = a;
    // v64 : un cartouche plein ; l'onglet rose est le seul accent, la consigne en mie dorée
    const rise = REDUCED ? 0 : (1 - easeOutCubic(clamp((c.t - 40) / 26, 0, 1))) * 6;
    if(c.kind === 'intro'){
      titleCard({cx:W / 2, cy, title:boss.name, size:32, rise, kicker:room.label || 'Combat de boss', kickerCol:CART.boss,
        sub:BOSS_EPITHET[boss.mode] || '', subCol:CART.soft, minW:260});
    } else {
      const tip = c.kind === 'phase3' ? 'Elle enchaîne les plongeons : quand elle est coincée, dash dedans.'
        : boss.mode === 'magpie' ? 'Armure de babioles : un dash la sonne, puis tire.'
        : boss.mode === 'swoop' ? 'Attention : les plateformes des côtés deviennent fragiles'
        : room.phase2Spikes ? 'Attention : des pics vont sortir du sol' : '';
      titleCard({cx:W / 2, cy, size:28, rise, kicker:c.kind === 'phase3' ? 'Phase 3, la dernière' : 'Phase 2', kickerCol:CART.boss,
        title:c.kind === 'phase3' ? `${boss.name} est hors d’elle !` : `${boss.name} est ${boss.fem ? 'furieuse' : 'furieux'} !`,
        sub:tip, subCol:CART.crumb, minW:260});
    }
    ctx.restore();
  }
  if(c.skippable && !c.skip && c.t > 20 && k > 0.9) drawSkipHint(H - 6);   // consigne commune (12_fin_saison2.js)
}

