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

// ---------------------------------------------------------------- le dessin des amis (v0.10.01, refait)
// Chacun est monté comme une marionnette : pattes, corps, coiffe, bras, yeux, bouche sont des images gardées, peintes
// une seule fois avec leur matière et la lumière du monde, puis posées en bougeant. Rien n'est retracé à chaque image (Firefox garde
// les tracés dont la transformation change et tout le jeu ralentit). Pieds en y = 0, regard vers la droite.
// Comme objSpr (08b), mais la finesse et la lumière ne sont lues qu'une fois par personnage (npcLot), pas une fois par pièce
let NPC_F = 1, NPC_L = null, NPC_K = 1, NPC_C = null;   // sens (retourné, la lumière est peinte de l'autre côté), lumière, finesse, images de ce lot
const NPC_LOTS = new Map();
toilesGardees(() => { NPC_LOTS.clear(); NPC_C = null; });
function npcLot(who, face){
  const m = ctx.getTransform(), L = lumObj(), pas = zoomVif() ? 1 : 4;
  NPC_F = face < 0 ? -1 : 1; NPC_L = L; NPC_K = Math.pow(2, Math.ceil(Math.log2(Math.max(0.25, Math.hypot(m.a, m.b))) * pas - 0.01) / pas);
  const id = who + NPC_F + L.col + L.ombre + L.x + L.y + NPC_K;
  NPC_C = NPC_LOTS.get(id);
  if(!NPC_C){ if(NPC_LOTS.size >= 10) NPC_LOTS.delete(NPC_LOTS.keys().next().value); NPC_LOTS.set(id, NPC_C = new Map()); }   // 10 personnages gardés au plus
}
function npcPiece(key, box, paint){
  let c = NPC_C.get(key);
  if(!c){
    const k = NPC_K, keep = ctx, L = NPC_F < 0 ? Object.assign({}, NPC_L, {x:-NPC_L.x}) : NPC_L;
    c = document.createElement('canvas'); c.width = Math.ceil(box[2] * k); c.height = Math.ceil(box[3] * k);
    ctx = toileCtx(c); ctx.setTransform(k, 0, 0, k, -box[0] * k, -box[1] * k); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    try{ paint(L); } finally { ctx = keep; }
    c.lw = c.width / k; c.lh = c.height / k; NPC_C.set(key, c);
  }
  ctx.drawImage(c, box[0], box[1], c.lw, c.lh);
}
// une forme en volume : couleur, matière (dedans), lumière du bon côté, ombre de l'autre, rebond du sol, contour
function npcVol(d, [cx, cy, rx, ry], col, ln, L, lw = 1.2, dedans = null, a = 1){
  const P = d instanceof Path2D ? d : new Path2D(d), n = Math.hypot(L.x, L.y) || 1, lx = L.x / n, ly = L.y / n;
  ctx.fillStyle = col; ctx.fill(P);
  ctx.save(); ctx.clip(P);
  if(dedans) dedans();
  ctx.save(); ctx.translate(cx, cy); ctx.scale(rx, ry);
  const o = ctx.createRadialGradient(lx * 0.45, ly * 0.45, 0.35, lx * 0.3, ly * 0.3, 1.5);
  o.addColorStop(0, rgba(L.ombre, 0)); o.addColorStop(0.45, rgba(L.ombre, 0.13 * a)); o.addColorStop(1, rgba(L.ombre, 0.62 * a));
  ctx.fillStyle = o; ctx.fillRect(-1.6, -1.6, 3.2, 3.2);
  const e = ctx.createRadialGradient(lx * 0.6, ly * 0.6, 0, lx * 0.6, ly * 0.6, 0.85);
  e.addColorStop(0, rgba(L.col, 0.42 * a)); e.addColorStop(1, rgba(L.col, 0));
  ctx.fillStyle = e; ctx.fillRect(-1.6, -1.6, 3.2, 3.2);
  ctx.restore();
  ctx.save(); ctx.translate(-lx * lw * 0.9, -ly * lw * 0.9); ctx.strokeStyle = rgba(L.col, 0.4 * a); ctx.lineWidth = lw * 0.8; ctx.stroke(P); ctx.restore();   // liseré du côté de la lumière
  ctx.restore();
  if(ln){ ctx.strokeStyle = ln; ctx.lineWidth = lw; ctx.stroke(P); }
}
const npcRond = (x, y, rx, ry = rx, r = 0) => { const P = new Path2D(); P.ellipse(x, y, rx, ry, r, 0, TAU); return P; };
function npcTraits(col, lw, d){ ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.stroke(new Path2D(d)); }
function npcTache(x, y, rx, ry, col, r = 0){ ctx.fillStyle = col; ctx.fill(npcRond(x, y, rx, ry, r)); }
function npcJoue(x, y, r, rgb){ const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},0.6)`); g.addColorStop(0.5, `rgba(${rgb},0.36)`); g.addColorStop(1, `rgba(${rgb},0)`); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); }
// les deux pattes et leurs chaussures, plantées au sol
function npcPattes(who, dx, jambe, soulier, semelle, ln, plus){
  npcPiece(who + 'Pattes', [-14, -14, 30, 15.5], L => {
    for(const s of [-1, 1]){
      ctx.save(); ctx.translate(s * dx, 0);
      npcVol('M-2.1,-12 L2.1,-12 L1.8,-2 L-1.7,-2Z', [0, -7, 2.4, 7], jambe, ln, L, 1);
      npcVol('M-2.7,-0.5 C-3.1,-3 -1.9,-4.3 0.2,-4.2 C1.8,-4.1 2.2,-3 3.6,-2.6 C5,-2.2 5.3,-1.2 5.1,-0.5Z', [0.8, -2.2, 4, 2.4], soulier, ln, L, 1);
      ctx.fillStyle = semelle; ctx.fillRect(-2.9, -0.9, 8, 1);
      if(plus) plus(L);
      ctx.restore();
    }
  });
}
// Une main au bout du bras (0, 8.3). p, le côté du pouce : 1 = vers +x, -1 = vers -x, entre les deux il passe devant la paume ;
// 'poing' : les doigts refermés sur un manche qui sort du côté -x, le pouce par-dessus ; 'coupe' : paume ouverte vers +x, elle porte
function npcMain(p, peau, ln, L, k = 1){
  const P = npcRond(0.05, 8.35, 1.8 * k, 2 * k), T = p === 'poing' ? [-1.45, 7.8, 1.45, 0.75, 1.75] : p === 'coupe' ? [1.6, 6.9, 1.4, 0.7, -0.35] : [p * 2.05, 7.35, 1.55, 0.75, Math.PI / 2 - p * 0.95];
  const pouce = npcRond(T[0] * k, 8.35 + (T[1] - 8.35) * k, T[2] * k, T[3] * k, T[4]), devant = p === 'poing' || Math.abs(p) < 0.7;
  if(!devant) P.addPath(pouce);
  if(p === 'coupe') P.addPath(npcRond(1.4, 9.7, 1.4, 0.7, -0.2));   // le bout des doigts, qui remonte
  ctx.strokeStyle = ln; ctx.lineWidth = 1.6; ctx.stroke(P); if(devant) ctx.stroke(pouce);
  npcVol(P, [0.1, 8.2, 3.6, 3], peau, null, L, 1);
  if(p === 'poing') npcTraits(rgba(ln, 0.42), 0.4, 'M0.25,8.3 L0,10 M1.15,8.1 L0.95,9.5');   // les doigts repliés
  if(devant) npcVol(pouce, [T[0], T[1], 2.2, 2.2], peau, rgba(ln, 0.55), L, 0.5);
}
// le côté du pouce d'un bras tourné de r : vers le corps tant que le bras est bas ; la main se retourne quand il se lève (pouce en haut)
function npcPouce(r){ const u = clamp((Math.abs(r) - 1.05) / 0.4, 0, 1); return Math.sign(r) * Math.round((1 - 2 * u * u * (3 - 2 * u)) * 3) / 3; }
// un bras qui bouge : une image gardée par côté du pouce (7 au plus)
function npcBrasLibre(key, x, y, r, peint){ const p = npcPouce(r); npcPose(x, y, r, () => npcPiece(key + Math.round(p * 3), NPC_BRAS, L => peint(L, p))); }
// un bras, épaule en (0, 0), main en bas ; p : le côté du pouce (npcMain) ; tenu : ce qu'il porte (peint avant la main)
function npcBras(p, manche, peau, ln, L, tenu){
  if(tenu) tenu(L);
  npcVol('M-1.7,0 C-1.9,3 -1.5,5 -1.2,7 L1.3,7 C1.7,5 1.9,3 1.7,0Z', [0, 4, 2, 4.4], peau, ln, L, 1);
  npcVol('M-2.4,-0.6 C-2.9,1.6 -2.8,3.6 -2.4,5.2 L2.4,5.2 C2.8,3.6 2.9,1.6 2.4,-0.6 C1.4,-2.5 -1.4,-2.5 -2.4,-0.6Z', [0, 1.8, 2.9, 3.6], manche, ln, L, 1, () => { npcTraits('rgba(40,30,60,0.35)', 0.6, 'M-2.4,3.7 L2.4,3.7 M-1.2,0.4 L-0.6,2.6'); });
  npcMain(p, peau, ln, L);
}
const NPC_BRAS = [-13, -13, 26, 26];
function npcPose(x, y, r, f){ ctx.save(); ctx.translate(x, y); ctx.rotate(r); f(); ctx.restore(); }
// une bouche : fermée (sourire), ouverte (langue)
function npcBouche(who, x, y, ouvre, ln){
  ctx.save(); ctx.translate(x, y);
  if(ouvre) npcPiece(who + 'Bouche1', [-4, -3, 8, 7], () => {
    const P = new Path2D('M-2.5,-0.9 C-1,-0.5 1,-0.5 2.5,-0.9 C2.6,1.6 1.3,2.7 0,2.7 C-1.3,2.7 -2.6,1.6 -2.5,-0.9Z');
    ctx.fillStyle = '#4a1720'; ctx.fill(P); ctx.save(); ctx.clip(P); npcTache(0, 2.6, 1.7, 1.3, '#e8707a'); ctx.fillStyle = '#fff6ea'; ctx.fillRect(-2, -1.2, 4, 0.9); ctx.restore();
    ctx.strokeStyle = ln; ctx.lineWidth = 0.8; ctx.stroke(P);
  });
  else npcPiece(who + 'Bouche0', [-4, -3, 8, 6], () => { npcTraits(ln, 0.95, 'M-2.4,-0.6 C-1.4,0.9 1.4,0.9 2.4,-0.6'); npcTraits(ln, 0.7, 'M-2.9,-0.9 L-2.1,-0.3 M2.9,-0.9 L2.1,-0.3'); });
  ctx.restore();
}
// les deux pupilles d'un coup : elles bougent ensemble
function npcPupilles(who, r, x1, x2, dx, dy, col){ ctx.save(); ctx.translate(dx, dy); npcPiece(who + 'Pup', [-8, -3, 16, 6], () => { for(const x of [x1, x2]){ npcTache(x, 0, r, r * 1.08, col); npcTache(x + r * 0.36, -r * 0.4, r * 0.36, r * 0.36, '#ffffff'); npcTache(x - r * 0.35, r * 0.45, r * 0.17, r * 0.17, 'rgba(255,255,255,0.7)'); } }); ctx.restore(); }

// Mamie Farine : chignon piqué d'une aiguille, lunettes à cordon, robe à pois, tablier fariné, cuillère en bois
function npcMamie(A){
  const ln = '#574130', peau = '#f6dfc2', robe = '#6f9fc9';
  npcPattes('mamie', 4.3, '#e9d3b8', '#a8474a', '#5b2430', ln, L => { npcTache(1.6, -3.3, 1.3, 0.8, '#f3e3d0'); });
  ctx.translate(0, A.y); ctx.scale(1, A.sy);
  // le bras de la cuillère, derrière : elle la brandit en parlant
  npcPose(-7.6, -11.2, 0.95 + 0.1 * A.attente * A.gratte + A.parle * (0.35 + 0.22 * A.geste) + 0.05 * A.souffle, () => npcPiece('mamieBrasA', NPC_BRAS, L => npcBras('poing', robe, peau, ln, L, () => {
    ctx.save(); ctx.translate(0, 8.4); ctx.rotate(-1.15);
    npcVol('M-0.8,-5 L0.8,-5 L0.9,2.8 L-0.9,2.8Z', [0, 0, 1, 5], '#b8793f', '#5f3717', L, 0.9);
    npcVol(npcRond(0, -7.4, 2.1, 2.9), [0, -7.4, 2.1, 2.9], '#c98a4c', '#5f3717', L, 0.9); npcTache(0.1, -7.2, 1.1, 1.8, 'rgba(95,55,23,0.45)');
    ctx.restore();
  })));
  npcPiece('mamieCorps', [-15, -40, 30, 38], L => {
    // la robe en cloche, son ourlet, le tablier blanc
    npcVol('M-6.5,-13.5 C-9.5,-11 -11.6,-7 -12.4,-4.2 C-8,-2.6 8,-2.6 12.4,-4.2 C11.6,-7 9.5,-11 6.5,-13.5Z', [0, -8, 12.5, 6.4], robe, ln, L, 1.2, () => {
      for(const [x, y] of [[-9.6, -6.4], [-7.6, -9.8], [9.8, -6.4], [8.2, -9.8], [-6.8, -5], [11.4, -4.6]]) npcTache(x, y, 0.65, 0.65, '#eaf3fb');
      npcTraits('rgba(38,60,92,0.35)', 0.8, 'M-9.2,-3 L-7.6,-8.6 M9.4,-3 L7.9,-8.6');
      const T = new Path2D('M-4.4,-13.5 L4.8,-13.5 L7,-3.9 C3,-2.5 -3,-2.5 -6.6,-3.9Z');
      ctx.fillStyle = '#fbf6ec'; ctx.fill(T); ctx.strokeStyle = '#a99a88'; ctx.lineWidth = 0.7; ctx.stroke(T);
      npcTraits('rgba(120,100,120,0.35)', 0.7, 'M-3.4,-11.4 L-4.6,-5 M3.8,-11.4 L5,-5');
      ctx.fillStyle = '#efe5d5'; const Q = new Path2D('M-2.3,-8.6 L2.9,-8.6 L2.7,-5.4 C1.6,-4.6 -1.2,-4.6 -2.2,-5.4Z'); ctx.fill(Q); ctx.stroke(Q); npcTraits('#d06a6a', 0.7, 'M-2.2,-7.9 L2.8,-7.9');
    });
    // col rond en dentelle
    // le visage, un peu pâteux
    npcVol('M0.3,-28 C6.6,-28 10.2,-23.6 10.2,-19 C10.2,-13.6 6.2,-10.9 0.4,-10.9 C-5.8,-10.9 -9.6,-13.8 -9.6,-19.2 C-9.6,-23.8 -6,-28 0.3,-28Z', [0.3, -19.4, 10, 8.6], peau, ln, L, 1.2, () => {
      npcJoue(-4.6, -14.6, 3, '240,120,120'); npcJoue(8.3, -14.6, 2.8, '240,120,120');
      npcTache(3, -15.5, 1.4, 1, 'rgba(226,130,104,0.85)'); npcTache(3.4, -15.9, 0.45, 0.3, 'rgba(255,255,255,0.7)');
      npcTraits('rgba(120,80,60,0.4)', 0.5, 'M-4.8,-17.6 L-6.2,-17 M-4.7,-16.7 L-5.9,-15.7');
    });
    for(let i = -2; i <= 2; i++) npcVol(npcRond(0.5 + i * 2.9, -10.9 + Math.abs(i) * -0.45, 1.75, 1.35), [i * 2.9, -11, 1.8, 1.4], '#ffffff', '#a99a88', L, 0.6);
    // le chignon, son aiguille à tricoter, puis les cheveux
    npcTraits('#5f3717', 1.7, 'M-11.6,-36.2 L3.2,-29.4'); npcTraits('#d99a58', 0.9, 'M-11.6,-36.2 L3.2,-29.4');
    npcVol(npcRond(-4.4, -32, 5.1, 4.7, -0.3), [-4.4, -32, 5.1, 4.7], '#f3f0ee', '#8d8289', L, 1.1, () => npcTraits('rgba(130,118,140,0.65)', 0.75, 'M-8.6,-31 C-7.8,-35.2 -2.6,-36 -1.2,-33 C-0.4,-30.6 -3.4,-29.2 -5,-30.6 C-6,-31.7 -4.6,-33.2 -3.6,-32.4 M-8.4,-29.6 C-6,-27.6 -2,-27.8 0,-30'));
    npcVol(npcRond(-11.9, -36.4, 1.25), [-11.9, -36.4, 1.3, 1.3], '#d0555a', '#5b2430', L, 0.7);
    npcVol('M-9.8,-15.6 C-12,-21 -10.2,-29.4 -0.4,-29.7 C6.6,-29.9 10.7,-26 10.6,-20.6 C9,-23.7 6.6,-24.6 3.6,-24.9 C-1,-25.2 -5.8,-24 -7,-19.8 C-7.5,-18.2 -8.4,-16.4 -9.8,-15.6Z', [0, -23, 11, 7.6], '#f3f0ee', '#8d8289', L, 1.1, () =>
      npcTraits('rgba(130,118,140,0.6)', 0.7, 'M-9.6,-18 C-9.4,-23.6 -6,-27.4 0,-28 M-8,-19.6 C-7,-24 -3,-26.4 3,-26.6 M2,-28.6 C6,-28 8.6,-25.8 9.6,-23'));
    // farine : une trace sur la joue, des pincées sur le tablier
    npcTache(-6.8, -13.2, 1.3, 0.6, 'rgba(255,255,255,0.85)', -0.4); npcTache(4.6, -4.8, 1.5, 0.7, 'rgba(255,255,255,0.9)', 0.3);
  });
  // les lunettes ; de temps en temps, elle fait un petit signe de la main
  const gy = -18.5;
  ctx.save(); ctx.translate(2.7, gy);
  npcPiece('mamieYeux' + (A.cligne ? 1 : 0), [-13, -6, 24, 13], () => {
    npcTraits('#c79a3e', 0.55, 'M-6.9,0.4 C-10.6,1.6 -11.8,3.6 -11.2,6.4');
    for(const x of [-3.5, 3.7]){
      npcTache(x, 0, 3.3, 3.4, '#ffffff'); if(A.cligne){ npcTache(x, 0, 3.3, 3.4, '#f0d3b4'); npcTraits('#574130', 0.9, `M${x - 1.8},0.4 C${x - 0.8},1.5 ${x + 0.8},1.5 ${x + 1.8},0.4`); }
    }
  });
  if(!A.cligne) npcPupilles('mamie', 1.35, -3.5, 3.7, A.rx * 1.2, A.ry, '#3b2a20');
  npcPiece('mamieLun', [-9, -7, 18, 12], () => {
    for(const x of [-3.5, 3.7]){ ctx.strokeStyle = '#6d3f1c'; ctx.lineWidth = 1.35; ctx.stroke(npcRond(x, 0, 3.4, 3.5)); ctx.strokeStyle = '#e0a951'; ctx.lineWidth = 0.55; ctx.stroke(npcRond(x, 0, 3.4, 3.5)); npcTraits('rgba(255,255,255,0.85)', 0.6, `M${x - 2.2},-1 C${x - 2},-1.9 ${x - 1.4},-2.3 ${x - 0.8},-2.5`); }
    npcTraits('#6d3f1c', 0.9, 'M-0.2,-0.4 C0,-0.9 0.3,-0.9 0.4,-0.4'); npcTraits('#b9b0b4', 0.9, 'M-5.4,-4.8 L-2.6,-5.4 M2.8,-5.4 L5.4,-4.8');
  });
  ctx.restore();
  ctx.save(); ctx.translate(3.1, -13.1); ctx.scale(0.8, 0.8); npcBouche('mamie', 0, 0, A.bouche, '#9a4438'); ctx.restore();
  npcBrasLibre('mamieBrasB', 7.4, -11, -0.85 - A.attente * (1 + 0.16 * A.gratte) - A.parle * (0.45 + 0.3 * A.geste2), (L, p) => npcBras(p, robe, peau, ln, L));
}

// Gaston : la taupe des Grottes, museau pointu, larges mains à griffes, casque et lampe, salopette de toile
function npcGaston(A, faisceau){
  const ln = '#2f2520', poil = '#85705f', rose = '#f2a0ae';
  // bras courts pliés : le haut du bras (épaule en 0, coude en bas), puis l'avant-bras et sa main (coude en 0, griffes vers l'avant)
  const haut = L => npcVol('M-2.5,-0.4 C-2.8,2 -2.6,4 -1.9,5.4 C-1,6.6 1,6.6 1.9,5.4 C2.6,4 2.8,2 2.5,-0.4 C1.6,-2.7 -1.6,-2.7 -2.5,-0.4Z', [0, 1.9, 2.8, 4.4], poil, ln, L, 1, () => npcTraits('rgba(47,37,32,0.4)', 0.55, 'M-1.2,0.6 l-0.3,1.3 M0.6,-0.2 l-0.2,1.4 M-0.4,2.8 l-0.3,1.3 M1.2,2.2 l-0.2,1.3'));
  const avant = L => {
    npcVol('M-0.6,-1.9 C1.4,-2.1 3,-2 4.6,-1.7 L4.6,1.9 C3,2.2 1.2,2.3 -0.4,2 C-2.4,1.4 -2.4,-1.4 -0.6,-1.9Z', [1.4, 0, 3.6, 2.2], poil, ln, L, 1);
    for(const [y, a] of [[-2, -0.28], [0.05, 0], [2.1, 0.3]]){ ctx.save(); ctx.translate(7.9, y); ctx.rotate(a); npcVol('M-0.8,-0.95 C1.3,-1 2.7,-0.5 3.4,0.3 C2.4,0.95 1,1.05 -0.8,0.95Z', [1.2, 0, 2.2, 1.1], '#fff4da', '#5a4634', L, 0.6); ctx.restore(); }
    npcVol('M4,-1.9 C5,-3.3 7.6,-3.4 8.5,-2.4 C9.3,-1.2 9.3,1.4 8.5,2.5 C7.4,3.5 4.8,3.3 4,2 C3.3,0.8 3.3,-0.8 4,-1.9Z', [6.4, 0, 2.9, 3], rose, ln, L, 1);
    npcTraits('rgba(140,50,70,0.45)', 0.55, 'M7,-1.3 L8.7,-1.4 M7.2,0.1 L8.9,0.1 M7,1.4 L8.6,1.5');
  };
  const AV = [-4, -5, 17, 10], HA = [-4, -4, 8, 12];
  npcPiece('gastonPattes', [-14, -9, 32, 10.5], L => {
    npcVol('M-11,-6 C-15,-6 -14,-2 -12.4,-1.8 C-11,-1.7 -9,-3 -8,-4Z', [-11.4, -4, 3.4, 2.4], '#b08480', ln, L, 0.9);   // le bout de queue
    for(const s of [-5.2, 4.6]){ ctx.save(); ctx.translate(s, 0);
      npcVol('M-3,-0.1 C-3.7,-3 -2.6,-5.6 0,-5.6 C2.4,-5.6 3.2,-3.8 4.4,-3 C6,-2.2 6.4,-0.9 6,-0.1Z', [0.9, -2.6, 4.6, 3], rose, ln, L, 1);
      npcTraits('rgba(140,50,70,0.5)', 0.6, 'M2.4,-0.6 L2.2,-2 M4.2,-0.6 L4,-1.8'); ctx.restore(); }
  });
  ctx.translate(0, A.y); ctx.scale(1, A.sy);
  npcPiece('gastonCorps', [-15, -28, 34, 27], L => {
    npcVol('M-1.6,-26 C5.4,-26 8.6,-21.4 9.8,-18 C12.4,-17.4 15.6,-16.2 16.5,-14.6 C17,-12.6 14,-11 10.6,-10.4 C11.8,-5.4 8.2,-2.6 -0.2,-2.6 C-9,-2.6 -12.9,-6 -12.6,-12.8 C-12.2,-20.6 -8.2,-26 -1.6,-26Z', [-0.6, -13.6, 12.6, 11.6], poil, ln, L, 1.3, () => {
      npcTache(1.6, -5.2, 7.2, 4.8, '#bda999');
      const g = ctx.createLinearGradient(5, 0, 16, 0); g.addColorStop(0, 'rgba(206,180,162,0)'); g.addColorStop(1, 'rgba(224,196,178,0.9)'); ctx.fillStyle = g; ctx.fillRect(5, -18, 13, 8);
      // le pelage : mèches courtes dans le sens du poil
      let d = ''; for(let i = 0; i < 46; i++){ const a = hash(i * 7 + 1) * TAU, r = 0.55 + 0.42 * hash(i * 3 + 2), x = -2 + Math.cos(a) * 10.4 * r, y = -13 + Math.sin(a) * 10 * r; if(x < 5.5) d += `M${x.toFixed(1)},${y.toFixed(1)} l${(-0.5 - hash(i) * 0.6).toFixed(1)},${(1.3 + hash(i * 5) * 0.7).toFixed(1)}`; }
      npcTraits('rgba(47,37,32,0.42)', 0.6, d);
      npcJoue(1.4, -14.6, 2.8, '240,130,130');
    });
    npcTraits('rgba(47,37,32,0.75)', 0.45, 'M10.6,-13 L15,-9.8 M11,-13.8 L16.8,-11.4 M10,-12.4 L12.6,-8.6');
    // la salopette de mineur, en toile usée : bavette, bretelle, bouton de laiton, pièce cousue
    npcVol('M-12.5,-9.4 C-10,-8.6 -8.4,-8.8 -7,-9.4 C-5.6,-10.6 -4.6,-12 -4.2,-13.6 C-1,-12.6 4,-12.4 7.6,-13 C8,-11.6 9,-10.2 11,-9.4 C11,-5.4 8,-2.6 -0.2,-2.6 C-8.4,-2.6 -12.4,-5 -12.5,-9.4Z', [-0.6, -7.6, 12, 5.6], '#4f6f96', ln, L, 1.1, () => {
      npcTraits('rgba(214,226,240,0.55)', 0.5, 'M-11.6,-8.2 C-9.4,-7.4 -7.4,-7.8 -6.2,-8.6 C-4.8,-9.8 -3.8,-11 -3.4,-12.4 C-0.6,-11.6 3.8,-11.4 7,-11.9'); npcTraits('rgba(20,30,52,0.4)', 0.8, 'M-0.4,-5.4 L-0.4,-2 M-8.6,-5.4 L-7.4,-3.6 M8,-6.4 L6.6,-4');
      const Q = new Path2D('M-1.4,-10.2 L4,-10.4 L3.8,-7.2 C2.6,-6.4 0,-6.4 -1.2,-7Z'); ctx.fillStyle = '#5f82ab'; ctx.fill(Q); npcTraits('rgba(20,30,52,0.6)', 0.6, 'M-1.4,-10.2 L4,-10.4 L3.8,-7.2 C2.6,-6.4 0,-6.4 -1.2,-7Z');
      ctx.save(); ctx.translate(7, -4.9); ctx.rotate(-0.2); ctx.fillStyle = '#a8674a'; ctx.fillRect(-1.6, -1.4, 3.2, 2.8); ctx.setLineDash([0.7, 0.6]); ctx.strokeStyle = '#f0d2a8'; ctx.lineWidth = 0.4; ctx.strokeRect(-1.2, -1, 2.4, 2); ctx.restore();
    });
    npcVol('M-4.6,-12.4 C-6.4,-14.6 -8.8,-16.6 -12,-17.4 L-12.4,-15.6 C-9.6,-14.8 -7.2,-13 -5.6,-11Z', [-8, -14, 4, 3.4], '#4f6f96', ln, L, 0.9);
    npcVol(npcRond(-4.3, -11.9, 1.15), [-4.3, -11.9, 1.2, 1.2], '#e3b04a', '#6d4700', L, 0.6);
  });
  // bouche et deux dents, sous le museau
  ctx.save(); ctx.translate(9.6, -11);
  npcPiece('gastonBouche' + (A.bouche ? 1 : 0), [-6, -3, 12, 8], () => {
    if(A.bouche){ const P = new Path2D('M-3.4,-0.6 C-1,0.2 2,0.2 4,-0.8 C3.8,2.4 1.8,3.6 0,3.4 C-2,3.2 -3.4,1.6 -3.4,-0.6Z'); ctx.fillStyle = '#4a1720'; ctx.fill(P); ctx.save(); ctx.clip(P); npcTache(0, 3.2, 2, 1.4, '#e8707a'); ctx.restore(); ctx.strokeStyle = ln; ctx.lineWidth = 0.9; ctx.stroke(P); }
    else npcTraits(ln, 1, 'M-4.4,-0.8 C-2.6,0.8 1.4,0.9 4,-0.6');
    ctx.fillStyle = '#fffaf0'; const D = new Path2D('M0.4,0 L3.3,-0.5 L3.2,1.5 L2,1.8 L0.7,1.9Z M1.9,-0.2 L2,1.7'); ctx.fill(D); ctx.strokeStyle = '#6b5642'; ctx.lineWidth = 0.5; ctx.stroke(D);
  });
  ctx.restore();
  // le bout du nez : il renifle
  ctx.save(); ctx.translate(16 + A.renifle * 0.6, -15.2 - A.renifle * 0.7); ctx.scale(1, 1 - A.renifle * 0.1);
  npcPiece('gastonNez', [-5, -5, 10, 10], L => { npcVol('M-2.6,-0.6 C-2.4,-2.8 1.6,-3 2.7,-0.9 C3.4,0.9 1.4,2.7 -0.4,2.5 C-2,2.3 -2.8,1 -2.6,-0.6Z', [0, 0, 3, 2.8], '#ff8fa3', '#7a2f40', L, 0.9); npcTache(0.4, -1.5, 1, 0.5, 'rgba(255,255,255,0.9)', 0.1); npcTache(1.7, 0.6, 0.5, 0.7, '#7a2f40'); npcTache(-0.4, 1, 0.45, 0.6, '#7a2f40'); });
  ctx.restore();
  // petits yeux de taupe : plissés, ils s'ouvrent à peine
  ctx.save(); ctx.translate(5.6, -17.4);
  npcPiece('gastonYeux' + (A.cligne ? 1 : 0), [-7, -4, 13, 8], () => {
    for(const x of [-2.8, 2.4]){
      if(A.cligne) npcTraits(ln, 1.1, `M${x - 1.6},0.3 L${x + 1.6},0.3`);
      else { npcTache(x, 0.2, 1.35, 1.5, '#1c1412'); npcTache(x + 0.5, -0.4, 0.5, 0.5, '#ffffff'); npcTraits(ln, 0.85, x < 0 ? 'M-4.7,-1.5 C-4,-2.4 -3,-2.8 -1.9,-2.7' : 'M1.5,-2.7 C2.6,-2.8 3.5,-2.4 4.2,-1.5'); }
    }
  });
  ctx.restore();
  if(faisceau){ ctx.save(); ctx.translate(10.5, -28.4); npcPiece('gastonFaisceau', [0, -16, 58, 38], () => { ctx.fillStyle = gradH2(0, 56, 'rgba(255,236,160,0.34)', 'rgba(255,236,160,0)'); ctx.fill(new Path2D('M0,-2.4 L56,-13 L56,20 L0,2.6Z')); }); ctx.restore(); }
  npcPose(-0.5, -22.4, -0.05 + A.parle * 0.03 * A.geste, () => npcPiece('gastonCasque', [-15, -14, 32, 18], L => {
    npcTraits('#5a3a20', 1.1, 'M-9.6,0.6 C-9.4,2 -9,2.6 -8.4,3.2');
    npcVol('M-10.6,0 C-11,-8 -6,-11.6 0,-11.6 C6.4,-11.6 10.8,-7.8 10.6,0Z', [0, -5, 10.8, 7], '#ffc62e', '#6d4700', L, 1.3, () => {
      npcTraits('rgba(140,82,0,0.55)', 0.8, 'M-3.4,0 C-4,-6 -3,-10 -1.6,-11.6 M3,0 C3.6,-6 3,-10 1.4,-11.6'); npcTache(-0.2, -6, 2.3, 6, 'rgba(255,236,150,0.55)');
      npcTraits('rgba(120,66,0,0.6)', 0.55, 'M-8.6,-3.4 L-6.6,-4.6 M-8,-2.2 L-7,-2.8 M5,-2.6 L6.8,-2'); npcTache(-6.2, -7.4, 2, 1, 'rgba(255,255,255,0.7)', -0.7);
    });
    npcVol('M-12.4,-0.6 C-6,-2.4 8,-2.4 14.2,-0.2 C15.2,0.6 14.6,1.9 13.2,1.9 C7,0.6 -6,0.6 -11.6,2 C-13.2,2 -13.6,0 -12.4,-0.6Z', [0, 0, 14, 2.4], '#ffb813', '#6d4700', L, 1.1);
    // la lampe : patte rivée, boîtier de laiton, verre
    npcVol('M3.4,-3 L4.4,-9.2 L8,-9.6 L9,-3Z', [6, -6, 3, 3.6], '#7d6a5a', '#33241c', L, 0.9); npcTache(5.1, -4, 0.45, 0.45, '#d9c9b8'); npcTache(7.8, -4, 0.45, 0.45, '#d9c9b8');
    npcVol('M4.6,-8.8 C4.8,-9.6 9.4,-10.2 10.6,-9.8 L10.8,-2.8 C9.4,-2.6 5,-3.4 4.6,-4.2Z', [7.6, -6.2, 3.4, 3.6], '#b88a3a', '#4a3010', L, 1);
    npcVol(npcRond(10.8, -6.3, 1.7, 3.6), [10.8, -6.3, 1.7, 3.6], '#fff3b8', '#4a3010', L, 0.9); npcTache(10.6, -6.6, 0.8, 2, '#ffffff');
  }));
  // le bras arrière : la main sur la hanche ; le bras avant : la main posée sur la poche (il se gratte le ventre, il la lève en parlant)
  npcPose(-10, -12.6, 0.8, () => { ctx.scale(0.82, 0.88); npcPiece('gastonHaut', HA, haut); });
  npcPose(-13.4, -9, 0.5 + 0.03 * A.souffle - A.parle * (0.16 + 0.1 * A.geste2), () => { ctx.scale(0.72, 0.8); npcPiece('gastonAvant', AV, avant); });
  npcPose(1.6, -11.4, 0.4, () => { ctx.scale(0.84, 0.86); npcPiece('gastonHaut', HA, haut); });
  npcPose(0.1, -7.6, 0.06 + A.attente * 0.13 * A.gratte - A.parle * (0.17 + 0.13 * A.geste), () => { ctx.scale(0.86, 0.86); npcPiece('gastonAvant', AV, avant); });
}

// Olivia : une vraie olive, peau luisante et lenticelles, rameau à deux feuilles et sa fleur ; elle jongle avec son noyau
function npcOlivia(A){
  const ln = '#2d3f17', vert = '#7f9c38';
  npcPattes('olivia', 3.8, '#93ad48', '#c8683f', '#6d2f1c', ln, L => npcTraits('#ffd9a8', 0.6, 'M-0.6,-2.9 L1.4,-3.3'));
  ctx.translate(0, A.y * 1.2); ctx.scale(1, A.sy);
  const bras = (L, p) => {
    npcVol('M-1.5,-0.4 C-1.6,3 -1.2,5 -0.9,7.4 L1,7.4 C1.3,5 1.6,3 1.5,-0.4 C0.8,-1.6 -0.8,-1.6 -1.5,-0.4Z', [0, 3.4, 1.8, 4.8], '#93ad48', ln, L, 1);
    npcMain(p, '#a9c25a', ln, L, 0.92);
  };
  npcBrasLibre('oliviaBras', -8.4, -12, 0.8 + A.parle * (0.5 + 0.3 * A.geste2) + 0.06 * A.souffle, bras);
  // le rameau : la tige, puis deux feuilles qui se balancent
  npcPose(0.6, -28.4, A.vent * 0.07, () => {
    npcPose(-0.4, -3.2, A.vent * 0.1, () => npcPiece('oliviaFeuilleA', [-15, -9, 17, 14], L => { npcVol('M0,0 C-3,-5.6 -9.4,-6.8 -13,-3.4 C-10.4,1.2 -4,2.6 0,0Z', [-6.4, -2, 6.8, 4.2], '#6f9a44', '#2d4a1c', L, 1, () => { npcTraits('#b9d58a', 0.7, 'M0,0 C-4,-2 -8,-3.2 -12.4,-3.4'); npcTraits('rgba(185,213,138,0.6)', 0.45, 'M-3,-1.4 L-4.4,-3.8 M-5.6,-2.2 L-7.4,-4.6 M-8.4,-2.9 L-10,-4.6 M-4,-1.8 L-6,0.2 M-7,-2.6 L-9,-0.8'); }); }));
    npcPose(0.2, -3.8, -A.vent * 0.12, () => npcPiece('oliviaFeuilleB', [-2, -8, 14, 11], L => { npcVol('M0,0 C2,-4.4 6.4,-5.8 10,-3.8 C8.4,0 3.6,1.6 0,0Z', [5, -2, 5.2, 3.4], '#8db556', '#2d4a1c', L, 1, () => npcTraits('#d0e6a4', 0.65, 'M0,0 C3,-1.8 6,-3 9.4,-3.6 M3.4,-1.8 L4,-3.6 M5.8,-2.7 L7,-1.2')); }));
    npcPiece('oliviaTige', [-4, -8, 10, 12], L => {
      npcVol('M-1.2,1.6 C-0.9,-1.6 -1.2,-3.6 -1.6,-5.6 L0.9,-6 C1,-3.6 1.1,-1.4 1.6,1.6Z', [0, -2, 1.6, 4], '#7a5530', '#38240f', L, 0.9);
      for(let i = 0; i < 4; i++){ const a = i * Math.PI / 2 + 0.5; npcVol(npcRond(2.7 + Math.cos(a) * 1.7, -1.9 + Math.sin(a) * 1.7, 1.45, 1.25), [2.7, -1.9, 3, 3], '#fffdf2', '#8f8a64', L, 0.55); } npcTache(2.7, -1.9, 1, 1, '#f0b93a');
    });
  });
  npcPiece('oliviaCorps', [-13, -31, 26, 29], L => {
    npcVol('M0.2,-29 C6.4,-29 10.2,-23 10.3,-16 C10.4,-9 6.6,-3.4 0.6,-3.2 C-5.8,-3 -10,-8.6 -10.1,-15.8 C-10.2,-23 -6.4,-29 0.2,-29Z', [0, -16, 10.4, 13], vert, ln, L, 1.3, () => {
      const g = ctx.createLinearGradient(-6, -29, 6, -3); g.addColorStop(0, 'rgba(206,226,110,0.9)'); g.addColorStop(0.45, 'rgba(160,190,74,0.35)'); g.addColorStop(1, 'rgba(70,92,28,0.55)'); ctx.fillStyle = g; ctx.fillRect(-12, -30, 24, 28);
      for(let i = 0; i < 26; i++) npcTache(-9 + hash(i * 5 + 3) * 18, -27 + hash(i * 11 + 1) * 23, 0.26 + hash(i) * 0.2, 0.3, 'rgba(232,244,170,0.55)');
      npcTraits('rgba(45,63,23,0.35)', 0.9, 'M-3.2,-28 C-1.4,-26.8 2,-26.8 3.8,-28');
      npcJoue(-5.6, -11.8, 2.8, '236,108,92'); npcJoue(7.6, -11.8, 2.6, '236,108,92');
    });
    npcTraits('rgba(255,255,240,0.75)', 1.5, 'M-7.3,-19.6 C-6.8,-22.6 -5.4,-24.8 -3.6,-26'); npcTache(-7.4, -16.8, 0.8, 1.1, 'rgba(255,255,240,0.7)', 0.1);   // reflets de la peau luisante
    npcTraits('rgba(226,240,150,0.5)', 0.9, 'M5.6,-5.6 C7.6,-7.6 8.8,-10.2 9.1,-13');
  });
  ctx.save(); ctx.translate(1.2, -17.4);
  npcPiece('oliviaYeux' + (A.cligne ? 1 : 0), [-8, -8, 17, 14], () => {
    for(const x of [-3.4, 3.4]){
      if(A.cligne) npcTraits(ln, 1.1, `M${x - 2.4},0.2 C${x - 1},1.8 ${x + 1},1.8 ${x + 2.4},0.2 M${x + Math.sign(x) * 2.2},0.8 L${x + Math.sign(x) * 3.1},1.9 M${x + Math.sign(x) * 1.2},1.4 L${x + Math.sign(x) * 1.8},2.6`);
      else { npcTache(x, 0, 2.95, 3.7, '#ffffff'); ctx.strokeStyle = ln; ctx.lineWidth = 0.8; ctx.stroke(npcRond(x, 0, 2.95, 3.7)); npcTraits(ln, 1.2, `M${x - 2.9},-1.2 C${x - 2},-4.4 ${x + 2},-4.4 ${x + 2.9},-1.2`); const s = x < 0 ? -1 : 1; npcTraits(ln, 0.8, `M${x + s * 2.6},-2.2 L${x + s * 3.9},-3.4 M${x + s * 1.7},-3.4 L${x + s * 2.5},-4.9`); }
    }
  });
  if(!A.cligne) npcPupilles('olivia', 1.75, -3.4, 3.4, 0.2 + A.rx, 0.4 + A.ry, '#20280c');
  ctx.restore();
  npcBouche('olivia', 1.4, -10.4, A.bouche, ln);
  // le noyau : posé dans sa main, lancé de temps en temps
  const r = -0.95 - A.lance * 0.25 - A.parle * (0.2 + 0.25 * A.geste), hx = 8.9 + Math.sin(-r) * 9, hy = -11.6 + Math.cos(r) * 9;
  ctx.save(); ctx.translate(hx + 1.3, hy - 3.2 - A.noyau * 11); ctx.rotate(0.5 + A.noyauR);
  npcPiece('oliviaNoyau', [-4, -5, 8, 10], L => npcVol('M0,-3.3 C1.7,-2.4 2.1,-0.6 2,0.6 C1.8,2.2 0.9,3.1 0,3.4 C-0.9,3.1 -1.8,2.2 -2,0.6 C-2.1,-0.6 -1.7,-2.4 0,-3.3Z', [0, 0, 2.1, 3.3], '#b98a55', '#54341a', L, 0.8, () => npcTraits('rgba(84,52,26,0.65)', 0.5, 'M0,-3 C0.5,-1 0.5,1 0,3 M-1.1,-2 C-0.8,-0.4 -0.9,1 -1.1,2 M1.1,-2 C1.4,-0.6 1.3,1 1.1,2')));
  ctx.restore();
  npcPose(8.9, -11.6, r, () => npcPiece('oliviaCoupe', NPC_BRAS, L => bras(L, 'coupe')));
}

// Maître Levain : toque plissée, sourcils et moustache en guidon, veste croisée, foulard, rouleau à pâtisserie sur l'épaule
function npcLevain(A){
  const ln = '#4e321c', peau = '#f0c79c', veste = '#f7f3ec';
  npcPattes('levain', 4.9, '#4b4658', '#2c2430', '#17121c', '#1e1822', L => npcTache(2.2, -2.6, 1, 0.45, 'rgba(255,255,255,0.4)', 0.4));
  ctx.translate(0, A.y); ctx.scale(1, A.sy);
  // le bras du rouleau, derrière ; il s'en tapote l'épaule
  npcPose(-9.6, -11.6, 1.05 + A.attente * 0.16 * A.gratte + A.parle * (0.3 + 0.18 * A.geste), () => npcPiece('levainBrasA', [-24, -14, 38, 38], L => npcBras('poing', veste, peau, ln, L, () => {
    ctx.save(); ctx.translate(0, 8.4); ctx.rotate(-1);
    npcVol('M-0.9,-4 L0.9,-4 L1.1,3 L-1.1,3Z', [0, 0, 1.2, 4], '#8a4f22', '#40210c', L, 0.8);
    npcVol('M-0.9,-19 C-1.3,-20.6 1.3,-20.6 0.9,-19 L0.9,-16 L-0.9,-16Z', [0, -18, 1.2, 2.4], '#8a4f22', '#40210c', L, 0.8);
    npcVol('M-2.7,-15.6 C-2.7,-16.8 2.7,-16.8 2.7,-15.6 L2.7,-4.6 C2.7,-3.4 -2.7,-3.4 -2.7,-4.6Z', [0, -10, 3, 7], '#d99c58', '#5f3717', L, 1, () => npcTraits('rgba(120,68,28,0.5)', 0.5, 'M-1.4,-16 C-1,-12 -1.7,-8 -1.3,-4 M0.9,-16 C0.6,-12 1.3,-9 0.9,-4 M2,-13 L2,-7'));
    npcTache(-0.6, -8, 1.4, 1.8, 'rgba(255,255,255,0.45)');
    ctx.restore();
  })));
  npcPiece('levainCorps', [-15, -28, 30, 26], L => {
    npcTraits('#8d8a90', 2.6, 'M-10.6,-20.4 C-12.2,-18.6 -12,-16.4 -11,-15'); npcTraits('#c9c6cc', 1.2, 'M-10.8,-20 C-11.8,-18.6 -11.6,-16.8 -11,-15.6');   // favoris
    npcVol('M0,-26 C7.4,-26 10.8,-21.4 11.7,-14.4 C12.8,-7 9.8,-2.7 0,-2.7 C-9.8,-2.7 -12.8,-7 -11.7,-14.4 C-10.8,-21.4 -7.4,-26 0,-26Z', [0, -14, 12, 11.6], peau, ln, L, 1.3, () => {
      npcJoue(-2.6, -14.6, 3, '232,104,84'); npcJoue(10.6, -14.6, 2.8, '232,104,84');
      ctx.fillStyle = veste; ctx.fill(new Path2D('M-14,-11.6 C-6,-8.4 6,-8.4 14,-11.6 L14,0 L-14,0Z'));
      npcTraits('rgba(110,98,130,0.5)', 0.8, 'M6.6,-9 L5.6,-2 M-9.6,-9 C-9.4,-6.4 -8.4,-5 -7,-3.8 M10.4,-9.6 C10,-7 9,-5.4 8,-4.6');
      for(const y of [-7, -4.6]) for(const x of [-1.2, 3.8]){ npcTache(x, y, 0.8, 0.8, '#3b3144'); npcTache(x + 0.2, y - 0.25, 0.25, 0.25, '#cfc6da'); }
    });
    // le foulard rouge, noué devant
    npcVol('M-11.4,-12.4 C-5,-8.8 5.4,-8.8 11.6,-12.4 L11.8,-10.4 C6,-7 -5,-7 -11.8,-10.4Z', [0, -10, 11.8, 2.6], '#c8433f', '#5b1b22', L, 0.9);
    npcVol('M2.6,-8.9 C0,-9.6 -1.8,-8.2 -2.2,-6 C-0.2,-6 1.4,-6.6 2.6,-7.6 C3.8,-6.4 5.4,-5.8 7,-6 C6.6,-8 5,-9.6 2.6,-8.9Z', [2.4, -7.6, 4.6, 1.9], '#d9534c', '#5b1b22', L, 0.8);
  });
  // le bras de devant, sous la moustache
  npcBrasLibre('levainBrasB', 9.2, -11.2, -0.85 + 0.05 * A.souffle - A.parle * (0.6 + 0.35 * A.geste2), (L, p) => npcBras(p, veste, peau, ln, L));
  // les yeux, sous de gros sourcils qui se lèvent quand il parle
  ctx.save(); ctx.translate(4.6, -19.4);
  npcPiece('levainYeux' + (A.cligne ? 1 : 0), [-7, -4, 14, 8], () => { for(const x of [-3, 3]){ if(A.cligne) npcTraits(ln, 1, `M${x - 1.5},0.4 C${x - 0.6},1.1 ${x + 0.6},1.1 ${x + 1.5},0.4`); else npcTache(x, 0, 1.9, 1.9, '#fffaf2'); } });
  if(!A.cligne) npcPupilles('levain', 1.25, -3, 3, A.rx * 0.6, A.ry * 0.6, '#2a1a10');
  ctx.translate(0, -2.7 - A.parle * 0.7 * (0.5 + 0.5 * A.geste));
  npcPiece('levainSourcils', [-8, -3, 16, 6], L => { for(const s of [-1, 1]){ ctx.save(); ctx.scale(s, 1); npcVol('M0.9,-0.6 C2.2,-2 4.8,-1.6 6.3,0.9 C5,0.7 4.6,0.5 4,0.4 C2.8,0 1.8,0.1 1,0.6Z', [3.4, 0, 3, 1.4], '#8d8a90', '#4d4852', L, 0.6); ctx.restore(); } });
  ctx.restore();
  if(A.bouche){ ctx.save(); ctx.translate(4.6, -11); npcPiece('levainBouche', [-3, -2, 6, 5], () => { npcTache(0, 0.4, 2, 1.6, '#4a1720'); npcTache(0, 1.3, 1.1, 0.6, '#e8707a'); }); ctx.restore(); }
  npcPose(4.6, -13.8, A.parle * 0.05 * A.geste, () => { ctx.scale(1, 1 + (A.bouche ? 0.1 : 0)); npcPiece('levainMoustache', [-11, -5, 22, 10], L => {
    npcVol('M0,-1.3 C-1.8,-2.4 -4.4,-1.4 -5.8,0.2 C-7,1.5 -8.6,1 -8.8,-0.8 C-10,1.8 -7.6,3.9 -4.8,3.3 C-2.6,2.9 -1,1.8 0,0.8 C1,1.8 2.6,2.9 4.8,3.3 C7.6,3.9 9.2,1.8 8.2,-0.8 C7.9,1 6.6,1.5 5.6,0.2 C4.2,-1.4 1.8,-2.4 0,-1.3Z', [0, 0.6, 9, 3], '#a19ea6', '#4d4852', L, 0.9, () => npcTraits('rgba(60,54,70,0.5)', 0.5, 'M-1,0 C-3,0 -4.6,1.4 -6.4,2.2 M-0.8,0.8 C-2.4,1.6 -3.6,2.4 -5,2.6 M1,0 C3,0 4.6,1.4 6.4,2.2 M0.8,0.8 C2.4,1.6 3.6,2.4 5,2.6'));
    npcVol(npcRond(0.2, -2.1, 2.7, 2.3), [0.2, -2.1, 2.7, 2.3], '#ec9b78', '#8a4a30', L, 0.8); npcTache(0.9, -3, 0.8, 0.5, 'rgba(255,255,255,0.8)', 0.3);
  }); });
  // la toque : bandeau et gros plis, elle balance un peu après lui
  npcPose(0, -25, -0.05 + A.vent * 0.025 + A.parle * 0.04 * A.geste, () => npcPiece('levainToque', [-13, -20, 26, 22], L => {
    const bl = '#fdfbf7', b = '#8f8598';
    npcVol('M-7.4,-3 C-12.4,-4.8 -12.6,-12 -7.8,-12.8 C-7.4,-17.2 -1.8,-18.6 0.4,-16 C3.4,-18.8 9,-16.6 8.8,-12.4 C13,-11 12,-4.4 7.4,-3Z', [0, -9.6, 11.6, 8], bl, b, L, 1.2, () => {
      npcTraits('rgba(120,108,140,0.55)', 0.9, 'M-5.4,-2 C-6.4,-6 -7.4,-8.4 -9.4,-9.6 M-2.6,-2 C-3,-7 -4.2,-11 -6.6,-13.2 M0.2,-2 C0.2,-7 0.4,-11 0.2,-15.4 M3,-2 C3.6,-7 4.8,-11 7,-13 M5.6,-2 C6.8,-6 8.2,-8.4 10,-9.4');
      npcTache(-5, -12.6, 2.4, 1.3, 'rgba(255,255,255,0.9)', -0.5);
    });
    npcVol('M-8.2,-4.4 C-3,-2.8 3,-2.8 8.2,-4.4 L8.4,0.6 C3.4,2.4 -3.4,2.4 -8.4,0.6Z', [0, -1.6, 8.6, 3.4], '#efe9e2', b, L, 1.1, () => npcTraits('rgba(120,108,140,0.5)', 0.6, 'M-6,-4.4 L-6.2,1.6 M-3,-3.8 L-3.2,2 M0,-3.6 L0,2.2 M3,-3.8 L3.2,2 M6,-4.4 L6.2,1.6'));
  }));
}

const NPC_A = {};   // la pose du moment (un seul objet, réutilisé)
const npcBosse = (t, per, d) => { const u = t % per; return u < d ? Math.sin(Math.PI * u / d) : 0; };   // 0, puis une bosse douce de durée d, à chaque période
function drawNpc(n, x, y, sc=1, talking=false, face=1){
  // n.t avance de 3 par seconde. La parole s'installe et retombe en douceur (_p), au lieu de faire sauter le bras
  const t = n.t, A = NPC_A, but = talking ? 1 : 0, doux = REDUCED ? 0.35 : 1;
  if(n._p === undefined) n._p = but; else if(n._pf !== frame) n._p += (but - n._p) * 0.14;
  n._pf = frame;
  A.souffle = Math.sin(t * 0.9); A.y = A.souffle * 0.25; A.sy = 1 + A.souffle * 0.014;
  A.parle = n._p * doux; A.geste = Math.sin(t * 2.6); A.geste2 = Math.sin(t * 2.1 + 1.3);
  A.vent = Math.sin(t * 0.7) + 0.4 * Math.sin(t * 1.7 + 1) + A.parle * Math.sin(t * 3);
  A.bouche = talking && Math.sin(frame * 0.55) > -0.2; A.cligne = n.blink > 0;
  const libre = (1 - n._p) * doux;
  { const u = (t + 14) % 27; A.attente = u < 7 ? clamp(Math.min(u, 7 - u) / 1.4, 0, 1) : 0; A.attente = A.attente * A.attente * (3 - 2 * A.attente) * libre; }   // le petit geste, toutes les 9 s
  A.gratte = Math.sin(t * 4.5);
  A.renifle = ((t + 5) % 13) < 3.2 ? Math.abs(Math.sin(t * 5.2)) * doux : 0;
  { const u = (t + 9) % 17, v = u < 3 ? u / 3 : 0; A.noyau = 4 * v * (1 - v) * libre; A.noyauR = v * TAU * (libre > 0.5 ? 1 : 0); A.lance = npcBosse(t + 9.5, 17, 1) * libre; }
  // le regard : vers XELIAX quand il est là, sinon il se promène
  if(n.near > 0.2 && n.x !== undefined){ A.rx = clamp((player.x - n.x) / 40, -1, 1) * face; A.ry = clamp((player.y - n.y + 20) / 60, -0.8, 0.6); }
  else { const u = t / 6.5, i = Math.floor(u), k = clamp((u - i) * 9, 0, 1), h = j => hash(j * 13 + 5); A.rx = lerp(h(i - 1), h(i), k) * 1.5 - 0.6; A.ry = (lerp(h(i + 40), h(i + 41), k) - 0.4) * 0.7; }
  const look = npcLook(n.who);
  ctx.save();
  ctx.translate(x, y); ctx.scale(sc * face, sc);
  ombreSol(0, 0, 15, 0.6, 3.2);
  npcLot(look, face);
  try{
    if(look === 'farine') npcMamie(A);
    else if(look === 'gaston') npcGaston(A, sc === 1 && n.x !== undefined);   // le faisceau : dans le jeu seulement (dans les crédits, il passait sur Olivia et le titre)
    else if(look === 'olivia') npcOlivia(A);
    else npcLevain(A);
  } finally { NPC_F = 1; ctx.restore(); }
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
      const tip = !bossAide() && (c.kind === 'phase3' || boss.mode === 'magpie') ? ''
        : c.kind === 'phase3' ? 'Elle enchaîne les plongeons : quand elle est coincée, dash dedans.'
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

