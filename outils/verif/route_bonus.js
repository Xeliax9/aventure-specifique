// Vérifie qu'une salle du bonus « Les Étoiles » (levels/bonus-etoiles/) est faisable,
// avec la même physique exacte que route2.js (qui ne lit que la saison 2).
// usage : node outils/verif/route_bonus.js [numéro de salle, 1 par défaut] [--gates] [--verbose]
// Les portes en bois et au cadenas (`hp`) sont comptées comme ouvertes (le tir n'est pas simulé :
// tests_course.js les teste dans le vrai moteur). Les ennemis et tourelles ne sont pas simulés non plus.
const fs = require('fs'), path = require('path');
const R2 = require('./route2.js');
const CH = require('../niveaux/charger.js').charger().CHAPTERS;   // niveaux de levels/ (même LevelLoader que le jeu)
const ci = CH.findIndex(c => c.bonus && c.name === 'Les Étoiles');
const c = CH[ci];
const arg = process.argv.slice(2).find(a => !a.startsWith('--'));
const ri = (arg ? +arg : 1) - 1, room = c.rooms[ri];
const abil = Object.assign({dj:false, wall:false, dash:false}, c.grants || {});
// v64 : à partir de la salle `giftAll` (Le Grand Sommet), XELIAX a tous les pouvoirs (la salle 3 `allPowers` aussi)
if(c.rooms.slice(0, ri + 1).some(r => r.giftAll || r.allPowers)) Object.assign(abil, {dj:true, wall:true, dash:true});
const t0 = Date.now();
const a = R2.analyse(room, abil, new Set());
if(a.err){ console.log('ERREUR', a.err); process.exit(1); }
const cost = R2.goalCost(room, a);
const reached = new Set([...a.dist.keys()].map(i => a.R[i]).filter(r => r.kind === 'stand').map(r => r.p.id));
const never = room.platforms.map((p, i) => i).filter(i => !reached.has(i));
console.log(`salle ${ri + 1} « ${room.name} » : étapes jusqu'à la porte : ${cost === Infinity ? 'INATTEIGNABLE' : cost}` +
  (never.length ? `  jamais posé sur : ${never.join(',')}` : '') + `  [${((Date.now() - t0) / 1000).toFixed(1)} s]`);
if(process.argv.includes('--verbose')) for(const [j, d] of [...a.dist].sort((x, y) => x[1] - y[1])){
  const r = a.R[j]; console.log('   ', d, r.kind === 'stand' ? `plateforme ${r.p.id} x${r.lo}-${r.hi} y${r.y}` : `mur ${r.w.id} côté ${r.side} y${r.y | 0}`);
}
// sans le double saut : quelles plateformes ne sont plus atteintes ?
if(process.argv.includes('--nodj')){
  const b = R2.analyse(room, {...abil, dj:false}, new Set());
  const rb = new Set([...b.dist.keys()].map(i => b.R[i]).filter(r => r.kind === 'stand').map(r => r.p.id));
  console.log(`sans double saut : porte ${R2.goalCost(room, b) === Infinity ? 'INATTEIGNABLE' : 'atteinte'} ; plateformes perdues : ${[...reached].filter(i => !rb.has(i)).join(',')}`);
}
if(process.argv.includes('--gates') && cost < Infinity){
  const gates = [], longer = [], skip = [];
  room.platforms.forEach((p, i) => {
    if(i === 0) return;
    const c2 = R2.goalCost(room, R2.analyse(room, abil, new Set([i])));
    if(c2 === Infinity) gates.push(i); else if(c2 > cost) longer.push(`${i}(+${c2 - cost})`); else skip.push(i);
  });
  console.log(`   obligatoires : [${gates.join(',')}]  détour : [${longer.join(',')}]  évitables : [${skip.join(',')}]`);
}
process.exit(cost === Infinity ? 1 : 0);
