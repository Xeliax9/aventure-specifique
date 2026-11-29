// Vérifie que les ennemis qui bougent ne traversent pas les murs ni les plateformes.
// Pour toutes les salles (saison 1, saison 2, bonus), on rejoue les trajets comme le moteur :
//   - chauves-souris (`bats`, 05_mise_a_jour.js, updateBats) : x = x0 + sin(t)·ax, y = y0 + sin(2t)·ay, boîte 24 × 16 ;
//     on prend aussi les ailes dessinées (drawBat, 08_dessin_monde.js) : environ 22 px de part et d'autre du centre ;
//   - marcheurs (`enemies`, updateWalkers) : vont et viennent sur la plateforme `on`, boîte 24 × 18, posés dessus
//     (ou dessous avec `ceil`) ;
//   - tourelles (`turrets`) : immobiles, boîte 24 × 24 (signalées à part, elles peuvent être collées au mur exprès).
// Obstacles : murs (`walls`, sauf portes en bois `hp`), plateformes `solid`, plateformes ordinaires (traversables par le
// dessous mais bien visibles), plateformes fragiles. Les planches qui tombent (`fall`) sont ignorées : elles sont faites
// pour écraser les ennemis. Les plateformes qui bougent sont prises sur toute leur course.
// usage : node outils/verif/ennemis_murs.js [--tout]   (--tout : affiche aussi les tourelles et les frôlements)
// Le script relit src/niveaux/saison1.js, bonus.js et la saison 2 (src/niveaux/saison2/salles/*.js via entetes.js).
// Code de sortie : 1 s'il reste un chevauchement.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..'), SRC = path.join(ROOT, 'src');
const TOUT = process.argv.includes('--tout');

// ---- chargement des niveaux (comme le build : la saison 2 salle par salle)
const W = 640, H = 360, FLOOR = 340;
const S2 = path.join(SRC, 'niveaux', 'saison2');
const salle2 = tag => new Function('FLOOR', 'W', 'H', 'return (' + fs.readFileSync(path.join(S2, 'salles', tag + '.js'), 'utf8') + ');')(FLOOR, W, H);
delete require.cache[require.resolve(path.join(S2, 'entetes.js'))];
const chap2 = require(path.join(S2, 'entetes.js')).map(h => ({...h, rooms:h.rooms.map(t => Object.assign(salle2(t), {tag:t}))}));
// saison1.js ouvre le tableau CHAPTERS, bonus.js le ferme : on remplace le corps de la saison 2 par un vide
const s1 = fs.readFileSync(path.join(SRC, 'niveaux', 'saison1.js'), 'utf8');
const bonus = fs.readFileSync(path.join(SRC, 'niveaux', 'bonus.js'), 'utf8');
const CH = new Function('W', 'H', 'FLOOR', s1 + '\n' + bonus + '\nreturn CHAPTERS;')(W, H, FLOOR);
const all = [];
CH.forEach((c, ci) => c.rooms.forEach((r, ri) => all.push({nom:`${c.bonus ? 'bonus' : 'S1'} ch.${ci + 1} « ${c.name} » salle ${ri + 1} « ${r.name} »`, r})));
chap2.forEach((c, ci) => c.rooms.forEach(r => all.push({nom:`S2 ${r.tag} « ${r.name} »`, r, fichier:`src/niveaux/saison2/salles/${r.tag}.js`})));

// ---- outils
const ov = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const prof = (a, b) => Math.min(a.x + a.w - b.x, b.x + b.w - a.x, a.y + a.h - b.y, b.y + b.h - a.y);   // de combien ça rentre
function obstacles(r){
  const o = [];
  (r.platforms || []).forEach((p, i) => {
    if(p.fall) return;                                         // planche qui tombe : elle écrase les ennemis, c'est voulu
    const h = p.h || 14;
    const sorte = p.solid ? 'plateforme solide' : p.crumble ? 'plateforme fragile' : 'plateforme';
    if(p.move){                                                // toute la course de la plateforme
      const a = p.move.axis, lo = Math.min(p.move.min, p.move.max), hi = Math.max(p.move.min, p.move.max);
      o.push({i, sorte:sorte + ' mobile', x:a === 'x' ? lo : p.x, y:a === 'y' ? lo : p.y, w:p.w + (a === 'x' ? hi - lo : 0), h:h + (a === 'y' ? hi - lo : 0)});
    } else o.push({i, sorte, x:p.x, y:p.y, w:p.w, h});
  });
  (r.walls || []).forEach((w, k) => { if(!w.hp) o.push({i:'w' + k, sorte:w.glass ? 'vitre' : w.ice ? 'mur de glace' : 'mur', x:w.x, y:w.y, w:w.w, h:w.h}); });
  return o;
}
const nomObs = o => `${o.sorte} ${typeof o.i === 'number' ? 'platforms[' + o.i + ']' : 'walls[' + o.i.slice(1) + ']'} (x ${o.x}, y ${o.y}, ${o.w} × ${o.h})`;

let erreurs = 0, infos = 0;
for(const {nom, r, fichier} of all){
  const obs = obstacles(r), lignes = [];
  // chauves-souris : un tour complet de sin(t) (période 2π), finement échantillonné
  (r.bats || []).forEach((b, k) => {
    if(b.ghost || b.through) return;                         // un ennemi qui doit traverser exprès (aucun pour l'instant)
    const pires = new Map();
    for(let n = 0; n < 720; n++){
      const t = n / 720 * Math.PI * 2;
      const x = b.x + Math.sin(t) * b.ax, y = b.y + Math.sin(t * 2) * b.ay;
      const corps = {x, y, w:24, h:16};
      const ailes = {x:x + 12 - 22, y:y + 8 - 10, w:44, h:16};   // ailes dessinées autour du centre
      for(const o of obs){
        const dc = ov(corps, o) ? prof(corps, o) : 0, da = ov(ailes, o) ? prof(ailes, o) : 0;
        if(!dc && !da) continue;
        const p = pires.get(o) || {dc:0, da:0, x, y};
        if(dc > p.dc){ p.dc = dc; p.x = Math.round(x); p.y = Math.round(y); }
        if(da > p.da) p.da = da;
        pires.set(o, p);
      }
    }
    for(const [o, p] of pires){
      const grave = p.dc > 0;
      if(!grave && !TOUT) continue;
      if(grave) erreurs++; else infos++;
      lignes.push(`  ${grave ? 'TRAVERSE' : 'frôle   '} chauve-souris bats[${k}] {x:${b.x}, y:${b.y}, ax:${b.ax}, ay:${b.ay}} : ` +
        (grave ? `corps dans ${nomObs(o)} jusqu'à ${p.dc.toFixed(0)} px (vers x ${p.x}, y ${p.y})` : `ailes dans ${nomObs(o)} (${p.da.toFixed(0)} px)`));
    }
  });
  // marcheurs : tout le va-et-vient sur leur plateforme
  (r.enemies || []).forEach((e, k) => {
    const p = (r.platforms || [])[e.on];
    if(!p){ erreurs++; lignes.push(`  ERREUR   marcheur enemies[${k}] : plateforme ${e.on} introuvable`); return; }
    if(p.move || p.fall) return;                               // il suit la plateforme : rien à vérifier ici
    const ph = p.h || 14, maxOff = Math.min(e.to, p.w) - 24;
    const zone = {x:p.x + e.from, y:e.ceil ? p.y + ph : p.y - 18, w:Math.max(24, maxOff - e.from + 24), h:18};
    for(const o of obs){
      if(o.i === e.on || !ov(zone, o)) continue;
      erreurs++;
      lignes.push(`  TRAVERSE marcheur enemies[${k}] {on:${e.on}, from:${e.from}, to:${e.to}} (x ${zone.x} à ${zone.x + zone.w}) : dans ${nomObs(o)} (${prof(zone, o).toFixed(0)} px)`);
    }
  });
  // tourelles : immobiles (souvent collées à un mur exprès) : seulement avec --tout
  if(TOUT) (r.turrets || []).forEach((t, k) => {
    const bx = {x:t.x, y:t.y, w:24, h:24};
    for(const o of obs) if(ov(bx, o) && prof(bx, o) > 2){ infos++; lignes.push(`  info     tourelle turrets[${k}] (x ${t.x}, y ${t.y}) dans ${nomObs(o)} (${prof(bx, o).toFixed(0)} px)`); }
  });
  if(lignes.length) console.log(nom + (fichier ? '  [' + fichier + ']' : '') + '\n' + lignes.join('\n'));
}
console.log(erreurs ? `\n${erreurs} ennemi(s) traversent un mur ou une plateforme.` : '\nAucun ennemi ne traverse de mur ni de plateforme.' + (infos ? ` (${infos} remarque(s))` : ''));
process.exit(erreurs ? 1 : 0);
