// « La Partition des Étoiles » (bonus Les Étoiles, salle 3) : un élément est-il obligatoire ?
// On l'enlève et route2 (physique exacte, tous les pouvoirs) cherche encore un chemin jusqu'à la ficelle.
// usage : node outils/verif/combo_sans.js 10 f4 w0 ...   (plateforme i, orbe fi, mur wi) ; sans argument : la salle entière
const R2 = require('./route2.js');
const CH = require('../niveaux/charger.js').charger().CHAPTERS;
const room = CH.find(c => c.bonus && c.name === 'Les Étoiles').rooms.find(r => r.name === 'La Partition des Étoiles');
const sans = process.argv.slice(2).map(x => /^[0-9]+$/.test(x) ? +x : x);
const a = R2.analyse(room, {dj:true, wall:true, dash:true}, new Set(sans));
if(a.err){ console.log('ERREUR', a.err); process.exit(2); }
const cost = R2.goalCost(room, a);
console.log(`sans [${sans.join(',')}] : ${cost === Infinity ? 'ficelle INATTEIGNABLE' : 'ficelle atteinte en ' + cost + ' étapes'}`);
// le chemin le plus court jusqu'à la ficelle (--chemin)
if(cost < Infinity && process.env.CHEMIN){
  let best = null;
  for(const [j, d] of a.dist){ const r = a.R[j]; if(r.kind === 'stand' && r.p.id === 17 && (!best || d < a.dist.get(best))) best = j; }
  const pathN = []; for(let j = best; j !== undefined; j = a.par.get(j)) pathN.unshift(j);
  console.log('chemin : ' + pathN.map(j => { const r = a.R[j]; return r.kind === 'stand' ? `p${r.p.id}${r.g < 0 ? '(tête en bas)' : ''}@${r.lo}` : `mur ${r.w.id}${r.side > 0 ? '>' : '<'}${r.y | 0}`; }).join(' → '));
}
process.exit(cost === Infinity ? 1 : 0);
