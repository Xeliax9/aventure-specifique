// Validateur de l'éditeur : tourne à chaque modification et avant chaque export.
// Niveaux : 'error' (✖, à corriger : le jeu plante ou la salle est injouable), 'warn' (▲, à vérifier), 'info' (ⓘ, rappel).
// Chaque alerte peut porter `ref` (l'élément) ou `at` ({x, y}) : un clic dans la console centre la caméra dessus.
// Les listes de valeurs permises (types d'objets, personnages, décors, modes de boss) viennent du moteur (describe).
'use strict';
(function(){
const num = v => typeof v === 'number' && isFinite(v);
const ov = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const inside = (a, b) => a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h;

ED.valider = function(){
  const out = [], r = ED.doc.room, C = ED.cat, S = ED.S;
  const add = (lvl, msg, ref, at) => out.push({lvl, msg, ref, at});
  const W = r.width || ED.W, H = r.height || ED.H;
  const plat = r.platforms || [];
  const ph = p => p.h || (p.fall ? S.fallH : S.platformH);
  // les solides fixes (murs, sols, blocs) : ce dans quoi rien ne doit être coincé
  const solids = [];
  plat.forEach((p, i) => { if(p.solid && !p.move && !p.fall && !p.crumble && !p.p2crumble) solids.push({x:p.x, y:p.y, w:p.w, h:ph(p), ref:{l:'platforms', i}}); });
  (r.walls || []).forEach((w, i) => { if(!w.hp && !w.glass) solids.push({x:w.x, y:w.y, w:w.w, h:w.h, ref:{l:'walls', i}}); });
  const inSolid = b => solids.find(s => inside({x:b.x + 2, y:b.y + 2, w:Math.max(1, b.w - 4), h:Math.max(1, b.h - 4)}, s));
  const hitSolid = b => solids.find(s => ov({x:b.x + 2, y:b.y + 2, w:Math.max(1, b.w - 4), h:Math.max(1, b.h - 4)}, s));

  // ---- structure de la salle
  if(typeof r.name !== 'string' || !r.name.trim()) add('error', 'La salle n\'a pas de nom (`name`).');
  if(r.width !== undefined && (!Number.isInteger(r.width) || r.width < 640)) add('error', 'Largeur invalide : au moins 640 (`width`).');
  if(r.height !== undefined && (!Number.isInteger(r.height) || r.height < 360)) add('error', 'Hauteur invalide : au moins 360 (`height`).');
  if(C && r.deco && !C.themes[r.deco]) add('error', `Décor inconnu du moteur : « ${r.deco} ».`);

  // ---- départ
  if(!r.start || !num(r.start.x) || !num(r.start.y)) add('error', 'Pas de départ (`start`) : XELIAX n\'a nulle part où apparaître.');
  else {
    const b = ED.box({l:'start'});
    if(b.x < 0 || b.x + b.w > W || b.y < 0 || b.y + b.h > H) add('error', 'Le départ est hors de la salle.', {l:'start'});
    else if(hitSolid(b)) add('error', 'Le départ est dans un bloc plein : XELIAX serait coincé.', {l:'start'});
    // quelque chose sous les pieds (ou au-dessus, tête en bas)
    const g = r.startG || 1;
    const below = plat.some(p => p.x < b.x + b.w && p.x + p.w > b.x && (g > 0 ? p.y >= b.y + b.h - 2 : p.y + ph(p) <= b.y + 2))
      || (r.walls || []).some(w => w.x < b.x + b.w && w.x + w.w > b.x && (g > 0 ? w.y >= b.y + b.h - 2 : w.y + w.h <= b.y + 2));
    if(!below) add('error', 'Rien sous le départ : XELIAX tombe dans le vide dès le début.', {l:'start'});
  }

  // ---- sortie
  const hasExit = !!r.door || !!r.boss || !!(r.finale && r.keySpot);
  if(!hasExit) add('error', 'Aucune sortie : il faut une porte, un boss ou la ficelle (finale + keySpot).');
  if(r.finale && !r.keySpot && !r.boss) add('error', 'Salle finale sans ficelle (`keySpot`).');
  if(r.keySpot && !r.finale) add('warn', 'La ficelle (`keySpot`) n\'apparaît que dans une salle finale (`finale`).', {l:'keySpot'});
  if(r.needsBoss && !r.boss) add('warn', '`needsBoss` sans boss : la porte ne s\'ouvrira jamais.', r.door ? {l:'door'} : null);
  if(r.door){
    const b = ED.box({l:'door'});
    if(!num(r.door.x) || !num(r.door.y)) add('error', 'Porte : x et y manquants.', {l:'door'});
    else if(b.x < 0 || b.x + b.w > W || b.y < 0 || b.y + b.h > H) add('error', 'La porte est hors de la salle.', {l:'door'});
    else if(hitSolid(b)) add('error', 'La porte est dans un bloc plein.', {l:'door'});
  }
  if(r.boss){
    const b = r.boss, ref = {l:'boss'};
    if(C && !C.bossModes.includes(b.mode)) add('error', `Mode de boss inconnu du moteur : « ${b.mode} ».`, ref);
    if(!(b.hp >= 1)) add('error', 'Boss : PV (`hp`) manquants ou nuls.', ref);
    if(b.mode === 'arena' && ![b.minX, b.maxX, b.minY, b.maxY].every(num)) add('error', 'Boss « arena » : il faut minX, maxX, minY et maxY.', ref);
    if(b.mode === 'magpie' && !(b.hp2 >= 1 && b.hp3 >= 1)) add('error', 'La pie a trois phases : il faut hp2 et hp3.', ref);
    if(!num(b.x) || !num(b.y) || !(b.w > 0) || !(b.h > 0)) add('error', 'Boss : x, y, w, h attendus.', ref);
  }
  if(r.lava){
    const l = r.lava;
    if(![l.start, l.speed, l.min, l.delay].every(num)) add('error', 'Lave montante : start, speed, min et delay attendus.', {l:'lava'});
    else if(l.speed <= 0) add('warn', 'Lave montante : vitesse nulle ou négative.', {l:'lava'});
  }

  // ---- plateformes
  plat.forEach((p, i) => {
    const ref = {l:'platforms', i};
    if(![p.x, p.y, p.w].every(num)) return add('error', `Plateforme #${i} : x, y, w attendus.`, ref);
    if(p.w <= 0 || (p.h !== undefined && p.h <= 0)) add('error', `Plateforme #${i} : largeur ou hauteur nulle ou négative.`, ref);
    if(p.x + p.w <= 0 || p.x >= W || p.y >= H + 40 || p.y + ph(p) < -400) add('error', `Plateforme #${i} hors de la salle.`, ref);
    if((p.again || p.lift || p.free) && !p.fall) add('error', `Plateforme #${i} : again / lift / free ne marchent qu'avec fall.`, ref);
    if(p.back !== undefined && !p.crumble && !p.p2crumble) add('warn', `Plateforme #${i} : back (retour) ne sert qu'aux plateformes fragiles.`, ref);
    if(p.move){
      const m = p.move, v = m.axis === 'x' ? p.x : p.y;
      if(!['x', 'y'].includes(m.axis) || ![m.min, m.max, m.speed].every(num)) add('error', `Plateforme mobile #${i} : axis (x ou y), min, max et speed attendus.`, ref);
      else {
        if(m.min > m.max) add('error', `Plateforme mobile #${i} : min est plus grand que max.`, ref);
        if(v < m.min || v > m.max) add('error', `Plateforme mobile #${i} : sa position de départ (${v}) n'est pas entre min (${m.min}) et max (${m.max}).`, ref);
        if(m.speed <= 0) add('error', `Plateforme mobile #${i} : vitesse nulle ou négative.`, ref);
        const path = m.axis === 'x' ? {x:m.min, y:p.y, w:m.max - m.min + p.w, h:ph(p)} : {x:p.x, y:m.min, w:p.w, h:m.max - m.min + ph(p)};
        const s = solids.find(s => ov({x:path.x + 1, y:path.y + 1, w:path.w - 2, h:path.h - 2}, s));
        if(s) add('warn', `Plateforme mobile #${i} : son trajet traverse ${ED.nom(s.ref)}.`, ref);
      }
    }
  });
  (r.walls || []).forEach((w, i) => {
    const ref = {l:'walls', i};
    if(![w.x, w.y, w.w, w.h].every(num) || w.w <= 0 || w.h <= 0) add('error', `Mur #${i} : x, y, w, h positifs attendus.`, ref);
    if(w.lock && !w.hp) add('error', `Cadenas #${i} : il faut aussi hp (porte en bois).`, ref);
    if(w.hp !== undefined && !(Number.isInteger(w.hp) && w.hp >= 1)) add('error', `Porte en bois #${i} : hp doit être un entier ≥ 1.`, ref);
  });

  // ---- ennemis : le lien vers la plateforme (le bug classique : un index décalé)
  (r.enemies || []).forEach((e, i) => {
    const ref = {l:'enemies', i}, p = plat[e.on];
    if(!Number.isInteger(e.on) || !p) return add('error', `Ennemi #${i} : « on » (${e.on}) ne désigne aucune plateforme.`, ref);
    if(p.move) add('error', `Ennemi #${i} : posé sur une plateforme mobile (#${e.on}).`, ref);
    if(p.crumble || p.p2crumble) add('error', `Ennemi #${i} : posé sur une plateforme fragile (#${e.on}).`, ref);
    if(p.fall) add('error', `Ennemi #${i} : posé sur une planche qui tombe (#${e.on}).`, ref);
    if(!num(e.from) || !num(e.to) || !num(e.speed)) add('error', `Ennemi #${i} : from, to et speed attendus.`, ref);
    else {
      if(e.speed <= 0) add('error', `Ennemi #${i} : vitesse nulle ou négative.`, ref);
      if(e.from < 0) add('error', `Ennemi #${i} : from négatif.`, ref);
      if(Math.min(e.to, p.w) - S.enemy.w < e.from) add('error', `Ennemi #${i} : course vide (la plateforme #${e.on} fait ${p.w} px, from ${e.from}, to ${e.to}).`, ref);
      else if(p.w < 48) add('warn', `Ennemi #${i} : sa plateforme (#${e.on}) fait moins de 48 px de large.`, ref);
      // il ne doit pas traverser un mur pendant sa marche
      const y = e.ceil ? p.y + ph(p) : p.y - S.enemy.h;
      const run = {x:p.x + e.from, y, w:Math.min(e.to, p.w) - e.from, h:S.enemy.h};
      const s = solids.find(s => s.ref.i !== e.on || s.ref.l !== 'platforms' ? ov({x:run.x + 1, y:run.y + 1, w:run.w - 2, h:run.h - 2}, s) : false);
      if(s) add('warn', `Ennemi #${i} : sa marche traverse ${ED.nom(s.ref)}.`, ref);
    }
    if(e.spiky){
      const b = ED.box(ref);
      const plank = plat.some(q => q.fall && q.x < b.x + 200 && q.x + q.w > b.x - 200 && (e.ceil ? q.y > b.y : q.y < b.y));
      if(!plank) add('info', `Hérisson #${i} : aucune planche qui tombe près de lui (il ne peut qu'être évité).`, ref);
    }
  });

  // ---- autres éléments
  (r.bats || []).forEach((b, i) => {
    if(![b.x, b.y, b.ax, b.ay, b.speed].every(num)) add('error', `Chauve-souris #${i} : x, y, ax, ay, speed attendus.`, {l:'bats', i});
    else if(b.speed <= 0) add('error', `Chauve-souris #${i} : vitesse nulle ou négative.`, {l:'bats', i});
  });
  (r.turrets || []).forEach((t, i) => {
    const ref = {l:'turrets', i};
    if(!num(t.x) || !num(t.y)) add('error', `Tourelle #${i} : x, y attendus.`, ref);
    if(!(Number.isInteger(t.rate) && t.rate >= 1)) add('error', `Tourelle #${i} : rate (images entre deux tirs) doit être un entier ≥ 1.`, ref);
    if(t.hp !== undefined && !(t.hp >= 1)) add('error', `Tourelle #${i} : hp doit être ≥ 1.`, ref);
    if(inSolid(ED.box(ref))) add('error', `Tourelle #${i} cachée dans un bloc plein (piège invisible).`, ref);
  });
  (r.spikes || []).forEach((s, i) => {
    const ref = {l:'spikes', i};
    if(!num(s.x) || !num(s.y)) return add('error', `Piques #${i} : x, y attendus.`, ref);
    if(s.side && !(s.h > 0)) add('error', `Piques de côté #${i} : il faut une hauteur h.`, ref);
    if(!s.side && !(s.w > 0)) add('error', `Piques #${i} : il faut une largeur w.`, ref);
    const b = ED.box(ref);
    if(b && inSolid(b)) add('error', `Piques #${i} cachées dans un bloc plein (piège invisible).`, ref);
    // CLAUDE.md : pas de piques sur un mur qu'on doit escalader
    if(s.side){
      const face = solids.find(q => !(plat[q.ref.i] && plat[q.ref.i].slick && q.ref.l === 'platforms') && !((r.walls || [])[q.ref.i] && r.walls[q.ref.i].slick && q.ref.l === 'walls')
        && (Math.abs(q.x - s.x) <= 2 || Math.abs(q.x + q.w - s.x) <= 2) && s.y < q.y + q.h && s.y + (s.h || 0) > q.y);
      if(face) add('info', `Piques #${i} sur la face d'un mur où l'on peut s'accrocher (${ED.nom(face.ref)}) : vérifier qu'on n'a pas à l'escalader de ce côté (CLAUDE.md).`, ref);
    }
    // v0.10.01 : presque collées à un bord (1 à 8 px) : un écart sans doute involontaire (l'aimant les recolle si on les glisse)
    const st = !s.lava && ED.vue && ED.vue.spikeStick ? ED.vue.spikeStick(s, null, true) : null;
    if(st && (st.gx || st.gy)) add('warn', `Piques #${i} à ${Math.abs(st.gx || st.gy)} px de ${ED.nom(st.ref)} : presque collées. Glisse-les un peu, l'aimant les recolle (Alt = garder l'écart).`, ref);
  });
  (r.flips || []).forEach((f, i) => {
    if(!num(f.x) || !num(f.y)) add('error', `Orbe / rideau #${i} : x, y attendus.`, {l:'flips', i});
    if((f.w !== undefined) !== (f.h !== undefined)) add('error', `Rideau #${i} : il faut w ET h (sans les deux : une orbe).`, {l:'flips', i});
  });
  (r.signs || []).forEach((s, i) => {
    const ref = {l:'signs', i};
    if(typeof s.text !== 'string' || !s.text.trim()) return add('error', `Panneau #${i} sans texte.`, ref);
    if(s.text.length > 90) add('warn', `Panneau #${i} : texte long (${s.text.length} caractères) pour une bulle.`, ref);
    if(/[^\s:;!?«»({  ][:;!?]/.test(s.text.replace(/\{\w+\}/g, ''))) add('warn', `Panneau #${i} : typographie, une espace avant « : ; ! ? ».`, ref);
  });
  (r.npcs || []).forEach((n, i) => { if(C && !C.npcs[n.who]) add('error', `Personnage #${i} inconnu du moteur : « ${n.who} ».`, {l:'npcs', i}); });
  let gems = 0;
  (r.powerUps || []).forEach((p, i) => {
    const ref = {l:'powerUps', i};
    if(C && !C.powerTypes.includes(p.type)) add('error', `Objet #${i} : type inconnu du moteur (« ${p.type} »).`, ref);
    if(p.type === 'gem') gems++;
    const b = ED.box(ref);
    if(b && hitSolid(b)) add('error', `${ED.nom(ref)} dans un bloc plein : impossible à ramasser.`, ref);
  });
  (r.coins || []).forEach((c, i) => {
    const ref = {l:'coins', i};
    if(!Array.isArray(c) || !num(c[0]) || !num(c[1])) return add('error', `Pièce #${i} : [x, y] attendu.`, ref);
    if(inSolid(ED.box(ref))) add('error', `Pièce #${i} dans un bloc plein : impossible à ramasser.`, ref);
  });
  (r.checkpoints || []).forEach((c, i) => { const b = ED.box({l:'checkpoints', i}); if(b && hitSolid({x:c.x, y:c.ceil ? c.y : c.y - 28, w:20, h:28})) add('error', `Drapeau #${i} dans un bloc plein.`, {l:'checkpoints', i}); });

  // ---- v64 : mécanismes (05g_mecanismes.js)
  const links = ED.links();
  for(const [k, L] of Object.entries(links)){
    if(!L.rc.length) L.sw.forEach(ref => add('warn', `${ED.nom(ref)} : son lien « ${k} » n'ouvre rien (aucune herse ni pont-levis de ce nom).`, ref));
    if(!L.sw.length) L.rc.forEach(ref => add('error', `${ED.nom(ref)} : aucun interrupteur (dalle-bouton ou cible) ne porte le lien « ${k} » : ${ref.l === 'walls' ? 'elle reste fermée' : 'il reste relevé'}.`, ref));
  }
  (r.plates || []).forEach((o, i) => {
    const ref = {l:'plates', i};
    if(!num(o.x) || !num(o.y)) return add('error', `Dalle-bouton #${i} : x, y attendus.`, ref);
    if(typeof o.link !== 'string' || !o.link) add('error', `Dalle-bouton #${i} sans lien (\`link\`) : elle n'ouvre rien.`, ref);
    const w = o.w || 40;
    const on = plat.some(p => !p.move && !p.fall && p.x < o.x + w && p.x + p.w > o.x && Math.abs((o.ceil ? p.y + ph(p) : p.y) - o.y) <= 2)
      || (r.walls || []).some(q => !q.herse && q.x < o.x + w && q.x + q.w > o.x && Math.abs((o.ceil ? q.y + q.h : q.y) - o.y) <= 2);
    if(!on) add('warn', `Dalle-bouton #${i} : ne repose sur aucun ${o.ceil ? 'plafond' : 'sol'} (y = la surface où l'on se pose).`, ref);
  });
  (r.targets || []).forEach((o, i) => {
    const ref = {l:'targets', i};
    if(!num(o.x) || !num(o.y)) return add('error', `Cible #${i} : x, y attendus.`, ref);
    if(typeof o.link !== 'string' || !o.link) add('error', `Cible #${i} sans lien (\`link\`) : elle n'ouvre rien.`, ref);
  });
  (r.walls || []).forEach((w, i) => {
    if(!w.herse) return;
    const ref = {l:'walls', i};
    // elle monte de toute sa hauteur et rentre dans la maçonnerie : sans rien au-dessus, on la voit flotter
    const above = solids.some(s => !(s.ref.l === 'walls' && s.ref.i === i) && Math.abs(s.y + s.h - w.y) <= 4 && s.x < w.x + w.w && s.x + s.w > w.x);
    if(!above) add('info', `Herse « ${w.herse} » (#${i}) : pas de maçonnerie juste au-dessus d'elle (elle monte de ${w.h} px et devrait y rentrer).`, ref);
    if(w.hp || w.glass) add('warn', `Herse #${i} : aussi porte en bois ou vitre, à éviter.`, ref);
  });
  const pul = {};
  plat.forEach((p, i) => {
    const ref = {l:'platforms', i};
    if(p.pulley){ (pul[p.pulley] = pul[p.pulley] || []).push(i); if(p.move || p.fall || p.bridge) add('error', `Contrepoids #${i} : ne peut pas être aussi mobile, planche qui tombe ou pont-levis.`, ref); }
    if(p.bridge){
      if(!['left', 'right'].includes(p.bridge)) add('error', `Pont-levis #${i} : bridge vaut « left » ou « right ».`, ref);
      if(!p.link) add('error', `Pont-levis #${i} sans lien (\`link\`) : il reste relevé.`, ref);
      if(p.move || p.fall || p.crumble) add('error', `Pont-levis #${i} : ne peut pas être aussi mobile, fragile ou planche qui tombe.`, ref);
    } else if(p.link) add('warn', `Plateforme #${i} : « link » ne sert qu'aux ponts-levis (bridge).`, ref);
    if((p.drop !== undefined || p.top !== undefined) && !p.pulley) add('warn', `Plateforme #${i} : drop / top ne servent qu'aux contrepoids (pulley).`, ref);
  });
  for(const [k, ids] of Object.entries(pul)) if(ids.length !== 2)
    ids.forEach(i => add('error', `Contrepoids « ${k} » : ${ids.length} plateforme${ids.length > 1 ? 's' : ''} de ce nom, il en faut exactement 2.`, {l:'platforms', i}));
  (r.pours || []).forEach((o, i) => {
    const ref = {l:'pours', i};
    if(![o.x, o.y, o.h].every(num) || o.h <= 0) return add('error', `Mâchicoulis #${i} : x, y et une longueur h positive attendus.`, ref);
    const w = o.w || 26, end = o.y + o.h;
    const floor = plat.some(p => !p.move && !p.fall && p.x < o.x + w && p.x + p.w > o.x && p.y >= end - 4 && p.y <= end + 6)
      || (r.walls || []).some(q => q.x < o.x + w && q.x + q.w > o.x && q.y >= end - 4 && q.y <= end + 6)
      || (r.spikes || []).some(s => s.lava && s.x < o.x + w && s.x + (s.w || 20) > o.x && s.y >= end - 4 && s.y <= end + 6);
    if(!floor) add('warn', `Mâchicoulis #${i} : la coulée (jusqu'à y ${end}) ne touche aucun sol : elle s'arrête dans le vide.`, ref);
    const period = o.period || 180, on = o.on || 70;
    if(on + 50 > period) add('warn', `Mâchicoulis #${i} : coulée (${on}) + alerte (50) plus longues que le cycle (${period}) : elle ne s'arrête jamais.`, ref);
  });

  // ---- hors de la salle (au-dessus de l'écran : permis pour une gemme cachée, d'où un simple avertissement)
  for(const l of ['coins', 'powerUps', 'checkpoints', 'signs', 'turrets', 'bats', 'springs', 'npcs', 'flips', 'plates', 'targets', 'pours']) (r[l] || []).forEach((_, i) => {
    const b = ED.box({l, i});
    if(!b) return;
    if(b.x + b.w < 0 || b.x > W || b.y > H) add('error', `${ED.nom({l, i})} hors de la salle.`, {l, i});
    else if(b.y + b.h < 0) add('info', `${ED.nom({l, i})} au-dessus de la salle : visible seulement une fois monté (gemme cachée ?).`, {l, i});
  });

  // ---- le chapitre : une seule gemme (règle v60)
  if(gems > 1) add('warn', `${gems} gemmes dans la salle : une seule par chapitre.`);
  else if(gems === 1 && ED.levels && ED.file){
    const ch = ED.levels.chapters[ED.file.chapter];
    if(ch){
      const other = Object.entries(ch.rooms).filter(([f]) => f !== ED.file.name).some(([, d]) => (d.room.powerUps || []).some(p => p.type === 'gem'));
      if(other) add('warn', 'Une autre salle du chapitre a déjà une gemme : une seule par chapitre.');
    }
  }
  // ---- identifiants sauvegardés : pièces et objets retirés d'une salle existante
  if(ED.orig){
    const o = ED.orig.room;
    for(const [l, nm] of [['coins', 'pièces'], ['powerUps', 'objets']]){
      const a = (o[l] || []).length, b = (r[l] || []).length;
      if(b < a) add('warn', `Moins de ${nm} qu'au chargement (${b} au lieu de ${a}) : leurs numéros servent aux sauvegardes des joueurs (ajouter à la fin, ne pas retirer au milieu).`);
    }
  }
  return out;
};

// ---------------------------------------------------------------- faisabilité : outils/verif/route2.js dans un Worker
// Le texte de route2.js arrive du moteur (describe) : on lui fournit require/process vides et on appelle analyse().
ED.route2 = function(done){
  const C = ED.cat;
  if(!C || !C.route2) return done({err:'route2 indisponible (reconstruire avec node outils/build.js --editeur)'});
  const r = ED.clone(ED.doc.room);
  // v64 : route2 ne connaît pas les mécanismes. On lui donne la salle « tout ouvert » : herses retirées, ponts-levis
  // baissés (de simples plateformes), contrepoids immobiles ; dalles, cibles et coulées ignorées. Le message le dit.
  const mech = [];
  const nh = (r.walls || []).filter(w => w.herse).length; if(nh) mech.push(nh + ' herse' + (nh > 1 ? 's' : ''));
  if(r.walls) r.walls = r.walls.filter(w => !w.herse);
  let nb = 0, np = 0;
  for(const p of r.platforms || []){ if(p.bridge) nb++; if(p.pulley) np++; for(const k of ['bridge', 'link', 'pulley', 'drop', 'top']) delete p[k]; }
  if(nb) mech.push(nb + ' pont' + (nb > 1 ? 's' : '') + '-levis');
  if(np) mech.push(Math.ceil(np / 2) + ' contrepoids');
  for(const [k, n] of [['plates', 'dalle'], ['targets', 'cible'], ['pours', 'mâchicoulis']]){ const c = (r[k] || []).length; if(c) mech.push(c + ' ' + n + (c > 1 && n !== 'mâchicoulis' ? 's' : '')); delete r[k]; }
  // pouvoirs au moment de cette salle : ceux du chapitre, des salles d'avant et de celle-ci (comme route2.js en ligne de commande)
  const abil = Object.assign({dj:false, wall:false, dash:false}, ED.powersHere ? ED.powersHere(true) : {});
  const nolone = document.getElementById('cNolone').checked;
  const src = 'var require = function(){ return {}; }; var process = {argv:[], env:' + (nolone ? '{NOLONE:"1"}' : '{}') + '}; var module = {exports:{}};\n'
    + C.route2 + '\n;self.onmessage = function(e){ try{ var M = module.exports, a = M.analyse(e.data.room, e.data.abil, new Set());'
    + ' if(a.err){ postMessage({err:String(a.err)}); return; } var cost = M.goalCost(e.data.room, a);'
    + ' postMessage({cost: cost === Infinity ? -1 : cost, nodes:a.R.length, sims:a.sims, gem:a.reach.gem === Infinity ? -1 : a.reach.gem}); }catch(x){ postMessage({err:String(x && x.message || x)}); } };';
  let w;
  try{ w = new Worker(URL.createObjectURL(new Blob([src], {type:'text/javascript'}))); }
  catch(e){ return done({err:'Worker impossible ici (' + e.message + ')'}); }
  // les grandes salles peuvent demander plusieurs minutes (comme en ligne de commande) : 5 min au plus, et on peut arrêter
  const t = setTimeout(() => { w.terminate(); done({err:'trop long (plus de 5 min), arrêté'}); }, 300000);
  w.onmessage = e => { clearTimeout(t); w.terminate(); done(Object.assign({abil, mech:mech.join(', ')}, e.data)); };
  w.onerror = e => { clearTimeout(t); w.terminate(); done({err:e.message || 'erreur dans le Worker'}); };
  w.postMessage({room:r, abil});
  return {stop(){ clearTimeout(t); w.terminate(); done({err:'arrêté'}); }};
};
})();
