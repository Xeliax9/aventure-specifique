// Vérifie la salle « Le Grand Sommet » (bonus Les Étoiles, salle 2) avec la physique exacte de route2.js.
// À l'entrée de la salle (giftAll), XELIAX a tous les pouvoirs : double saut, murs, dash (et dash en biais).
// route2 ne simule ni la lave, ni les portes (`hp` : on les suppose ouvertes au tir), ni les ennemis.
// usage : node outils/verif/sommet.js [--gates] [--verbose] [--nodiag] [--nowall] [--sans=i,wi,fi] [--trace=p,g]
//   --gates   : quels éléments sont obligatoires / évitables
//   --nodiag  : sans le dash en biais (pour vérifier que la corniche de l'étage 3 le demande)
const fs = require('fs'), path = require('path');
const R2 = require('./route2.js');
const src = fs.readFileSync(path.join(__dirname, '../../src/niveaux/saison1.js'), 'utf8');
const CH = new Function(src + '\n]; return CHAPTERS;')();   // saison1.js est un morceau du tableau CHAPTERS (fermé à la fin de bonus.js)
const ch = CH.find(c => c.bonus && c.rooms.some(r => r.name === 'Le Grand Sommet'));
const room = ch.rooms.find(r => r.name === 'Le Grand Sommet');
const abil = {dj:true, wall:true, dash:true};
if(process.argv.includes('--nowall')) abil.wall = false;
if(process.argv.includes('--nodash')) abil.dash = false;
// --sans=3,w0,f0 : enlève ces éléments (plateforme i, mur wi, orbe fi) pour voir s'ils sont obligatoires
const sans = (process.argv.find(x => x.startsWith('--sans=')) || '').slice(7).split(',').filter(Boolean).map(x => /^[0-9]+$/.test(x) ? +x : x);
const t0 = Date.now();
const a = R2.analyse(room, abil, new Set(sans));
if(sans.length) console.log('sans', sans.join(','));
if(a.err){ console.log(a.err); process.exit(1); }
const cost = R2.goalCost(room, a);
const reachedP = new Set([...a.dist.keys()].map(i => a.R[i]).filter(r => r.kind === 'stand').map(r => r.p.id));
const unreached = room.platforms.map((p, i) => i).filter(i => !reachedP.has(i));
console.log(`Le Grand Sommet  étapes jusqu'à la ficelle : ${cost === Infinity ? 'INATTEIGNABLE' : cost}  jamais posé sur : [${unreached.join(',')}]  (${a.R.length} nœuds, ${a.sims} simulations, ${((Date.now() - t0) / 1000).toFixed(1)} s)`);
// le chemin le plus court (en nombre d'étapes)
if(cost < Infinity){
  let best = null;
  for(const [j, d] of a.dist){ const r = a.R[j]; if(r.kind === 'stand' && r.p.id === 30 && (!best || d < a.dist.get(best))) best = j; }
  const pathN = []; for(let j = best; j !== undefined; j = a.par.get(j)) pathN.unshift(j);
  console.log('chemin : ' + pathN.map(j => { const r = a.R[j]; return r.kind === "stand" ? `p${r.p.id}${r.g < 0 ? "(tête en bas)" : ""}@${r.lo}` : `mur ${r.w.id}${r.side > 0 ? '>' : '<'}${r.y | 0}`; }).join(' → '));
}
if(process.argv.includes('--verbose')) for(const [j, d] of [...a.dist].sort((x, y) => x[1] - y[1])){ const r = a.R[j]; console.log('   ', d, r.kind, r.kind === 'stand' ? `plat ${r.p.id} g${r.g} x${r.lo}-${r.hi} y${r.y}` : `mur ${r.w.id} côté ${r.side} y${r.y | 0}`); }
if(process.argv.includes('--gates') && cost < Infinity){
  const gates = [], longer = [], skip = [];
  room.platforms.forEach((p, i) => {
    if(i === 0 || i === 30) return;
    const c2 = R2.goalCost(room, R2.analyse(room, abil, new Set([i])));
    if(c2 === Infinity) gates.push(i); else if(c2 > cost) longer.push(`${i}(+${c2 - cost})`); else skip.push(i);
  });
  const og = [], oskip = [];
  (room.flips || []).forEach((f, i) => { const c2 = R2.goalCost(room, R2.analyse(room, abil, new Set(['f' + i]))); if(c2 === Infinity) og.push(i); else oskip.push(i); });
  const glass = [];
  (room.walls || []).forEach((w, i) => { if(w.glass){ const c2 = R2.goalCost(room, R2.analyse(room, abil, new Set(['w' + i]))); glass.push(`w${i}:${c2 <= cost ? 'inutile' : 'utile'}`); } });
  console.log(`obligatoires : [${gates.join(',')}]  détour : [${longer.join(',')}]  ÉVITABLES : [${skip.join(',')}]  orbes obligatoires : [${og.join(',')}]  évitables : [${oskip.join(',')}]  vitre : ${glass.join(' ')}`);
}
// --trace p,g : comment XELIAX arrive sur la plateforme p (g = 1 debout, -1 tête en bas)
const tr = process.argv.find(x => x.startsWith('--trace='));
if(tr){
  const [tp, tg] = tr.slice(8).split(',').map(Number);
  for(const [j] of a.dist){
    const r = a.R[j]; if(r.kind !== 'stand' || r.p.id !== tp || r.g !== tg) continue;
    const ch2 = []; for(let k = j; k !== undefined; k = a.par.get(k)) ch2.unshift(k);
    console.log('trace vers', `p${tp} g${tg} x${r.lo}-${r.hi}`);
    for(const k of ch2){ const q = a.R[k], e = a.edgeInfo.get(k); console.log('   ', q.kind === 'stand' ? `p${q.p.id} g${q.g} x${q.lo}-${q.hi} y${q.y}` : `mur ${q.w.id} côté ${q.side} y${q.y | 0}`, e ? `depuis x${e.x | 0} ${JSON.stringify(e.prog)}` : ''); }
  }
}
