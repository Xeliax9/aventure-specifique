// ==== Niveaux : chargés depuis levels/*.json ====
// Les niveaux sont rangés dans levels/ (un fichier JSON par salle, voir levels/index.json). outils/build.js les lit et
// les embarque ici (marque @LEVELS ci-dessous) : le jeu reste un seul fichier HTML, jouable hors ligne, sans fetch.
//   LEVEL_DATA = {index:<levels/index.json>, chapters:{<id>:{chapter:<chapitre.json>, rooms:{<fichier>:<salle.json>}}}}
// Le LevelLoader reconstruit CHAPTERS exactement comme avant (mêmes objets, mêmes clés, même ordre) :
//   - il migre chaque fichier vers la version courante (v1 : rien à faire) ;
//   - il enlève les commentaires de conception (`note` sur un élément, `notes` d'une salle) ;
//   - LevelLoader.fromJSON(obj) : une salle fournie de l'extérieur (mode test de l'éditeur, plus tard), vérifiée au minimum.
// RÈGLES : ne jamais réordonner les chapitres (l'index sert aux sauvegardes et au code : STORY_END, S2_FIRST, S2_END,
// COSMOS_OLD, save.gems[ch], pièces c<ch>-<salle>-<i>, objets p<ch>-<salle>-<i>) ; les ennemis `on` = index de plateforme.
const LEVEL_DATA = /*@LEVELS*/null;
const LevelLoader = {
  VERSION:1,
  // migrations de format : un fichier version N est amené à la version courante (v1 = identité)
  migrate(doc){
    if(!doc || typeof doc !== 'object') throw new Error('niveau : ce n\'est pas un objet JSON');
    if(doc.version === 1) return doc;
    throw new Error('niveau : version de format inconnue (' + doc.version + ')');
  },
  // copie sans les commentaires (`note`, `notes`), en gardant l'ordre des clés
  clean(v){
    if(Array.isArray(v)) return v.map(x => LevelLoader.clean(x));
    if(!v || typeof v !== 'object') return v;
    const o = {};
    for(const k of Object.keys(v)) if(k !== 'note' && k !== 'notes') o[k] = LevelLoader.clean(v[k]);
    return o;
  },
  // une salle venue de l'extérieur (texte ou objet) -> l'objet salle du moteur ; lève une erreur lisible si c'est cassé
  fromJSON(obj){
    if(typeof obj === 'string') obj = JSON.parse(obj);
    const doc = LevelLoader.migrate(obj);
    const r = doc.room, bad = m => { throw new Error('salle ' + (doc.id || '?') + ' : ' + m); };
    const num = x => typeof x === 'number' && isFinite(x);
    const pt = p => p && num(p.x) && num(p.y);
    if(!r || typeof r !== 'object' || Array.isArray(r)) bad('champ `room` manquant');
    if(typeof r.name !== 'string') bad('`name` manquant');
    if(!pt(r.start)) bad('`start` {x, y} manquant');
    if(!Array.isArray(r.platforms)) bad('`platforms` doit être une liste');
    r.platforms.forEach((p, i) => { if(!pt(p) || !num(p.w)) bad('plateforme ' + i + ' : x, y, w attendus'); });
    if(!('door' in r) || (r.door !== null && !pt(r.door))) bad('`door` : {x, y} ou null');
    for(const k of ['walls', 'flips', 'springs', 'spikes', 'turrets', 'enemies', 'bats', 'signs', 'powerUps', 'checkpoints', 'npcs', 'coins'])
      if(k in r && !Array.isArray(r[k])) bad('`' + k + '` doit être une liste');
    (r.enemies || []).forEach((e, i) => { if(!Number.isInteger(e.on) || !r.platforms[e.on]) bad('ennemi ' + i + ' : `on` ne désigne aucune plateforme'); });
    return LevelLoader.clean(r);
  },
  // toutes les données embarquées -> CHAPTERS
  chapters(data){
    if(!data || !data.index) throw new Error('niveaux absents (le build n\'a pas embarqué levels/)');
    const idx = LevelLoader.migrate(data.index);
    return idx.chapters.map((e, i) => {
      if(e.index !== undefined && e.index !== i) throw new Error('levels/index.json : « ' + e.id + ' » est à la place ' + i + ' au lieu de ' + e.index + ' (ne jamais réordonner les chapitres)');
      const c = data.chapters[e.id];
      if(!c) throw new Error('levels/' + e.id + '/chapitre.json manquant');
      const head = LevelLoader.migrate(c.chapter).chapter, ch = {};
      for(const k of Object.keys(head)){
        if(k === 'note' || k === 'notes') continue;
        ch[k] = k === 'rooms' ? head.rooms.map(f => {
          if(!c.rooms[f]) throw new Error('levels/' + e.id + '/' + f + '.json manquant');
          return LevelLoader.clean(LevelLoader.migrate(c.rooms[f]).room);
        }) : LevelLoader.clean(head[k]);
      }
      return ch;
    });
  },
};
const CHAPTERS = LevelLoader.chapters(LEVEL_DATA);
const S2_FIRST = 5, S2_END = 8;        // season 2: chapters 5 to 8 (after the bonus)
const COSMOS_OLD = 9;                  // v62 : l'ancienne place du Cosmos (les sauvegardes y gardent peut-être des restes)
const seasonOf = i => (CHAPTERS[i] && CHAPTERS[i].season) || 1;
const chNum = i => CHAPTERS[i].num || i + 1;
