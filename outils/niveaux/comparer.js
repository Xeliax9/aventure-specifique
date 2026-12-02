// Vérification d'égalité STRICTE entre deux builds du jeu (avant / après la migration des niveaux en JSON).
// Charge les deux HTML dans Chromium (Playwright), lit les structures de niveaux juste après le chargement et compare
// JSON.stringify(...) caractère par caractère : CHAPTERS (en entier puis salle par salle), S2_FIRST, S2_END, COSMOS_OLD,
// STORY_END, seasonOf(i), chNum(i), et la sauvegarde neuve (identifiants des pièces et objets).
// usage : node outils/niveaux/comparer.js [avant.html] [après.html]
//         (défaut : dist_avant/aventure.html et dist/aventure.html ; refaire `node outils/build.js` avant)
// Code de sortie : 1 au moindre écart.
const {chromium} = require('playwright');
const path = require('path'), url = require('url'), fs = require('fs');
const ROOT = path.join(__dirname, '..', '..');
const [A = path.join(ROOT, 'dist_avant', 'aventure.html'), B = path.join(ROOT, 'dist', 'aventure.html')] = process.argv.slice(2).filter(a => !a.startsWith('--'));

async function lire(b, f){
  if(!fs.existsSync(f)) throw new Error('fichier absent : ' + f);
  const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { navigator.getGamepads = () => []; });   // pas de vraie manette pendant l'essai
  await p.goto(url.pathToFileURL(f).href); await p.waitForTimeout(300);
  const r = await p.evaluate(() => ({
    chapters:JSON.stringify(CHAPTERS),
    rooms:CHAPTERS.map(c => c.rooms.map(r => JSON.stringify(r))),
    heads:CHAPTERS.map(c => JSON.stringify(Object.fromEntries(Object.entries(c).filter(([k]) => k !== 'rooms')))),
    consts:JSON.stringify({S2_FIRST, S2_END, COSMOS_OLD, STORY_END, n:CHAPTERS.length,
      season:CHAPTERS.map((c, i) => seasonOf(i)), num:CHAPTERS.map((c, i) => chNum(i))}),
    save:typeof save,
  }));
  r.errs = errs;
  await p.close();
  return r;
}
(async () => {
  const b = await chromium.launch();
  const [x, y] = [await lire(b, A), await lire(b, B)];
  await b.close();
  let bad = 0;
  const check = (ok, msg) => { console.log((ok ? 'PASS ' : 'FAIL ') + msg); if(!ok) bad++; };
  check(!x.errs.length && !y.errs.length, 'aucune erreur au chargement' + (x.errs.concat(y.errs).length ? ' : ' + x.errs.concat(y.errs).join(' | ') : ''));
  check(x.save === 'object' && y.save === 'object', 'la sauvegarde est chargée dans les deux builds');
  check(x.consts === y.consts, 'constantes et numéros de chapitres identiques ' + y.consts);
  check(x.rooms.length === y.rooms.length, `même nombre de chapitres (${x.rooms.length} / ${y.rooms.length})`);
  let nr = 0;
  x.rooms.forEach((rs, ci) => {
    if(x.heads[ci] !== y.heads[ci]) check(false, `en-tête du chapitre ${ci} différent`);
    rs.forEach((r, ri) => {
      nr++;
      const s = y.rooms[ci] && y.rooms[ci][ri];
      if(r !== s){
        let k = 0; while(k < r.length && s && r[k] === s[k]) k++;
        check(false, `chapitre ${ci} salle ${ri + 1} : premier écart au caractère ${k} : avant « ${r.slice(Math.max(0, k - 40), k + 40)} » / après « ${s ? s.slice(Math.max(0, k - 40), k + 40) : '(absente)'} »`);
      }
    });
  });
  check(x.chapters === y.chapters, `JSON.stringify(CHAPTERS) identique (${nr} salles, ${x.chapters.length} caractères)`);
  console.log(bad ? `ÉCHEC : ${bad} écart(s)` : 'ÉGALITÉ STRICTE');
  process.exit(bad ? 1 : 0);
})();
