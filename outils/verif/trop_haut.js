// Cherche les endroits « trop hauts » des salles de la saison 2 : là où XELIAX peut se poser
// au-dessus du haut de la salle (y < 0, hors de l'écran) ou sur le dessus d'un mur (bloc `walls`
// ou plateforme `solid`), ce qui n'est souvent pas prévu.
// Se sert de la physique exacte de route2.js (même moteur, mêmes programmes de touches).
// usage : node outils/verif/trop_haut.js outils/cache/chapters2.js [salle] [--nodiag] [--compare] [--tous]
//   --nodiag  : sans le dash en diagonale (▲ + dash)
//   --compare : fait les deux (avec et sans diagonale) et dit ce que la diagonale ajoute
//   --tous    : liste aussi les dessus de murs dans l'écran (y >= 0), pas seulement au-dessus
const fs = require('fs');
const R2 = require('./route2.js');

const file = process.argv[2];
const filter = process.argv[3] && !process.argv[3].startsWith('--') ? process.argv[3] : null;
const TOUS = process.argv.includes('--tous');
const COMPARE = process.argv.includes('--compare');
const CH = new Function(fs.readFileSync(file, 'utf8') + '; return CHAPTERS2;')();

// liste des endroits suspects atteints dans une analyse
function suspects(room, a){
  const out = [], walls = new Map();
  for(const [j, d] of a.dist){
    const r = a.R[j];
    if(r.kind === 'stand'){
      const isWall = typeof r.p.id === 'string' || r.p.solid;
      const above = r.y < 0;
      if(above || (TOUS && isWall && r.g > 0)) out.push({key:`stand ${r.p.id} g${r.g} x${r.lo}-${r.hi} y${r.y}`, d, above, desc:`debout sur ${typeof r.p.id === 'string' ? 'le mur ' + r.p.id : 'la plateforme ' + r.p.id} (g${r.g}) x ${r.lo}–${r.hi}, y ${r.y}`});
    } else if(r.y < 0){
      // une seule ligne par face de mur : la plus haute accroche atteinte
      const key = `wall ${r.w.id} ${r.side} g${r.g}`;
      const old = walls.get(key);
      if(!old || r.y < old.y) walls.set(key, {key, d, y:r.y, above:true, desc:`accroché à ${typeof r.w.id === 'string' ? 'le mur ' + r.w.id : 'la plateforme ' + r.w.id} (XELIAX à ${r.side > 0 ? 'gauche' : 'droite'}), jusqu'à y ${r.y | 0}`});
    }
  }
  out.push(...walls.values());
  return out.sort((p, q) => p.d - q.d);
}

CH.forEach(c => {
  const abil = Object.assign({dj:false, wall:false, dash:false}, c.grants || {});
  c.rooms.forEach((room, ri) => {
    for(const n of (room.npcs || [])) if(n.gives === 'wall') abil.wall = true;
    for(const pu of (room.powerUps || [])){ if(pu.type === 'wall') abil.wall = true; if(pu.type === 'dash') abil.dash = true; if(pu.type === 'doubleJump') abil.dj = true; }
    if(room.boss && !room.checkRoute) return;
    const tag = `${c.num}-${ri + 1}`;
    if(filter && tag !== filter) return;
    const run = nodiag => { R2.OPT.nodiag = nodiag; const a = R2.analyse(room, {...abil}, new Set()); return a.err ? null : suspects(room, a); };
    if(COMPARE){
      const avec = run(false), sans = run(true);
      if(!avec){ console.log(tag, 'erreur'); return; }
      const ks = new Set(sans.map(s => s.key));
      console.log(`${tag} ${room.name} : ${avec.length} endroit(s) avec diagonale, ${sans.length} sans`);
      for(const s of avec) console.log(`   ${ks.has(s.key) ? '         ' : '[DIAG]   '}${s.desc}  (étape ${s.d})`);
    } else {
      const l = run(process.argv.includes('--nodiag'));
      if(!l){ console.log(tag, 'erreur'); return; }
      console.log(`${tag} ${room.name} : ${l.length} endroit(s)`);
      for(const s of l) console.log(`   ${s.desc}  (étape ${s.d})`);
    }
  });
});
