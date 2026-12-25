// Rassemble le jeu : src/ -> dist/aventure.html (un seul fichier, jouable hors ligne)
//   1. les niveaux (levels/index.json, levels/<chapitre>/*.json) sont lus, vérifiés par le LevelLoader et embarqués
//      dans src/js/00b_niveaux.js (marque /*@LEVELS*/null) ; outils/cache/chapters2.js (saison 2 pour route2.js) est réécrit
//   2. les fichiers de src/js sont mis bout à bout dans l'ordre de src/ordre.json
//   --editeur : le moteur de l'éditeur de niveaux (dist/editeur_moteur.html, chargé en iframe par editor/editor.html) :
//      le jeu + src/js/15_pont_editeur.js (ce pont n'entre JAMAIS dans aventure.html ni demo.html), une autre clé de
//      sauvegarde (aventure_editeur_v1 au lieu de platformer_save_v2), le schéma des niveaux et le texte de route2.js
// usage : node outils/build.js [--out chemin.html] [--demo | --saison1] [--editeur]
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), SRC = path.join(ROOT, 'src');
const EDITEUR = process.argv.includes('--editeur');
const out = process.argv.includes('--out') ? process.argv[process.argv.indexOf('--out') + 1] : path.join(ROOT, 'dist', EDITEUR ? 'editeur_moteur.html' : 'aventure.html');

// ---- niveaux : levels/*.json, embarqués dans le jeu (src/js/00b_niveaux.js, marque /*@LEVELS*/null)
const NIV = require('./niveaux/charger.js');
const levelData = NIV.donnees();
const {CHAPTERS, S2_FIRST, S2_END} = NIV.charger();   // vérifie que le vrai LevelLoader accepte les fichiers
// copie de la saison 2 pour route2.js, schem.js, trop_haut.js… (même texte qu'avant la migration en JSON)
const q = s => "'" + String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";
function lit(v){
  if(v === null) return 'null';
  if(typeof v === 'string') return q(v);
  if(typeof v === 'number' || typeof v === 'boolean') return String(v);
  if(Array.isArray(v)) return '[' + v.map(lit).join(', ') + ']';
  return '{' + Object.entries(v).map(([k, x]) => `${k}:${lit(x)}`).join(', ') + '}';
}
const ORDER = ['name', 'label', 'width', 'height', 'sky', 'deco', 'tint', 'armed', 'shootUp', 'finale', 'gold', 'lava', 'barrierY', 'startG',
  'needsKey', 'keyAt', 'keySpot', 'start', 'platforms', 'walls', 'flips', 'springs', 'spikes', 'turrets', 'enemies', 'bats', 'signs',
  'powerUps', 'checkpoints', 'npcs', 'coins', 'boss', 'phase2Spikes', 'needsBoss', 'door'];
const LIST = new Set(['platforms', 'walls', 'flips', 'spikes', 'signs', 'turrets', 'enemies', 'bats']);
function roomText(r){
  const keys = [...ORDER.filter(k => k in r), ...Object.keys(r).filter(k => !ORDER.includes(k))];
  const o = []; let head = [];
  const flush = () => { if(head.length){ o.push('        ' + head.join(', ') + ','); head = []; } };
  for(const k of keys){
    const v = r[k];
    if(LIST.has(k) && Array.isArray(v) && v.length > 2){ flush(); o.push(`        ${k}:[`); v.forEach(x => o.push(`          ${lit(x)},`)); o.push('        ],'); }
    else if(['name', 'label', 'start', 'door', 'coins', 'checkpoints', 'powerUps', 'npcs', 'springs', 'boss', 'lava', 'keyAt', 'keySpot'].includes(k)){ flush(); o.push(`        ${k}:${lit(v)},`); }
    else head.push(`${k}:${lit(v)}`);
  }
  flush();
  return '      {\n' + o.join('\n') + '\n      },';
}
const chapters = CHAPTERS.slice(S2_FIRST, S2_END + 1).map(h => {
  const head = Object.entries(h).filter(([k]) => k !== 'rooms').map(([k, v]) => `${k}:${lit(v)}`).join(', ');
  return {obj:h, text:'  {\n    ' + head + ',\n    rooms:[\n' + h.rooms.map(roomText).join('\n') + '\n    ],\n  },'};
});
const body = chapters.map(c => c.text).join('\n');
fs.mkdirSync(path.join(ROOT, 'outils', 'cache'), {recursive:true});
fs.writeFileSync(path.join(ROOT, 'outils', 'cache', 'chapters2.js'), 'const CHAPTERS2 = [\n' + body + '\n];\n');

// ---- assemblage
const order = JSON.parse(fs.readFileSync(path.join(SRC, 'ordre.json'), 'utf8'));
if(order.includes('js/15_pont_editeur.js')) throw new Error('src/ordre.json ne doit pas contenir le pont de l’éditeur (il est ajouté par --editeur seulement)');
if(EDITEUR) order.push('js/15_pont_editeur.js');
let js = order.map(f => { const t = fs.readFileSync(path.join(SRC, f), 'utf8'); return f === 'js/00b_niveaux.js' ? NIV.injecter(t, levelData) : t; }).join('');
// --demo : version en ligne, seuls les chapitres 1 et 2 (voir DEMO dans src/js/00_bases.js)
if(process.argv.includes('--demo')) js = js.replace('/*@DEMO*/false', 'true');
// --saison1 : la version en ligne à la sortie : saison 1 complète et annonce de la saison 2, qui reste fermée (voir SAISON1 dans src/js/00_bases.js)
if(process.argv.includes('--saison1')){
  if(process.argv.includes('--demo')) throw new Error('--demo et --saison1 ne vont pas ensemble');
  const before = js;
  js = js.replace('/*@SAISON1*/false', 'true');
  if(js === before) throw new Error('marque /*@SAISON1*/false introuvable dans 00_bases.js');
}
if(EDITEUR){
  const before = js;
  js = js.replace("const SAVE_KEY = 'platformer_save_v2';", "const SAVE_KEY = 'aventure_editeur_v1';");   // jamais la vraie sauvegarde
  if(js === before) throw new Error('--editeur : clé de sauvegarde introuvable dans 01_couleurs_sauvegarde_son.js');
  // « < » écrit en échappement unicode (u003c) : aucun « </script> » possible dans le HTML
  const asJS = v => JSON.stringify(v).replace(/</g, () => String.fromCharCode(92) + 'u003c');
  js = js.replace('/*@SCHEMA*/null', () => asJS(JSON.parse(fs.readFileSync(path.join(ROOT, 'levels', 'schema_v1.json'), 'utf8'))));
  js = js.replace('/*@ROUTE2*/null', () => asJS(fs.readFileSync(path.join(ROOT, 'outils', 'verif', 'route2.js'), 'utf8')));
}
// numéro de version : le plus grand fichier de versions/ ; vNN.txt = « v0.9.NN » (anciennes versions, jusqu'à v64),
// v0.10.01.txt = « v0.10.01 » (depuis le 7 décembre 2026 : tout ce qui est nouveau va dans 0.10.xx, gardé sur le PC
// jusqu'à la sortie 1.0.0) ; comparés nombre par nombre, le texte du fichier est affiché tel quel
const VERS = fs.readdirSync(path.join(ROOT, 'versions')).map(f => {
  let m = /^v(\d+)\.txt$/.exec(f);
  if(m) return {n:[0, 9, +m[1]], s:'v0.9.' + m[1]};
  m = /^v(\d+)\.(\d+)\.(\d+)\.txt$/.exec(f);
  return m ? {n:[+m[1], +m[2], +m[3]], s:'v' + m[1] + '.' + m[2] + '.' + m[3]} : null;
}).filter(Boolean).sort((a, b) => a.n[0] - b.n[0] || a.n[1] - b.n[1] || a.n[2] - b.n[2]);
const VERSION_TXT = VERS.length ? VERS[VERS.length - 1].s : 'v0.9.0';
js = js.replace("/*@VERSION*/''", () => `'${VERSION_TXT}'`);   // affiché en bas à gauche des menus (1.0.0 = jeu complet : remise à zéro unique de la sauvegarde)
// v64 : bruitages (src/sons/*.mp3, faits par outils/sons/preparer.js ; licences dans src/sons/LICENCES.md) intégrés en base64
// à la place de /*@SONS*/null (01b_son.js) ; décodés une fois au premier geste du joueur. Sans fichier : les anciens sons du code.
const SONS_DIR = path.join(SRC, 'sons');
const sons = fs.existsSync(SONS_DIR) ? fs.readdirSync(SONS_DIR).filter(f => /\.mp3$/i.test(f)).sort() : [];
let sonsKo = 0;
if(sons.length){
  const obj = {};
  for(const f of sons){ const b = fs.readFileSync(path.join(SONS_DIR, f)); obj[f.replace(/\.mp3$/i, '')] = b.toString('base64'); sonsKo += b.length / 1024; }
  const before = js;
  js = js.replace('/*@SONS*/null', () => JSON.stringify(obj));
  if(js === before) throw new Error('marque /*@SONS*/null introuvable dans 01b_son.js');
}
// v0.10.01 : décors des cartes de chapitres, peints à l'avance par outils/vignettes.js (sans eux, le jeu les peint lui-même)
const VIG = require('./vignettes.js');
const vigs = fs.existsSync(VIG.DIR) ? fs.readdirSync(VIG.DIR).filter(f => /^\d+\.webp$/.test(f)) : [];
if(vigs.length){
  const obj = {}, before = js;
  for(const f of vigs) obj[parseInt(f, 10)] = fs.readFileSync(path.join(VIG.DIR, f)).toString('base64');
  js = js.replace('/*@VIGNETTES*/null', () => JSON.stringify(obj));
  if(js === before) throw new Error('marque /*@VIGNETTES*/null introuvable dans 13i_vignettes.js');
  const e = path.join(VIG.DIR, 'empreinte.txt');
  if(!fs.existsSync(e) || fs.readFileSync(e, 'utf8').trim() !== VIG.empreinte()) console.warn('attention : les décors ont changé, les cartes de chapitres montrent les anciens → node outils/vignettes.js puis reconstruire');
}
const css = fs.readFileSync(path.join(SRC, 'style.css'), 'utf8');
const page = fs.readFileSync(path.join(SRC, 'page.html'), 'utf8');
// polices intégrées (base64) : le titre et le texte du jeu gardent leur police hors ligne ; licences dans src/polices/OFL-*.txt
// (sous-ensemble « latin » de Google Fonts : accents français, « », œ, €)
const LATIN = 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD';
const fonts = [['Young Serif', 400, 'young-serif-400'], ['Barlow Semi Condensed', 500, 'barlow-semi-condensed-500'],
  ['Barlow Semi Condensed', 600, 'barlow-semi-condensed-600'], ['Barlow Semi Condensed', 700, 'barlow-semi-condensed-700']]
  .map(([fam, wt, f]) => `@font-face{font-family:'${fam}'; font-style:normal; font-weight:${wt}; font-display:swap; unicode-range:${LATIN};\n  src:url(data:font/woff2;base64,${fs.readFileSync(path.join(SRC, 'polices', f + '.woff2')).toString('base64')}) format('woff2');}`).join('\n');
const html = page.replace('/*@POLICES*/', () => fonts).replace('/*@CSS*/', () => css).replace('/*@JS*/', () => js);
fs.mkdirSync(path.dirname(out), {recursive:true});
fs.writeFileSync(out, html);
console.log('ok :', path.relative(process.cwd(), out), (html.length / 1024).toFixed(0) + ' Ko' + (EDITEUR ? ' (moteur de l’éditeur : editor/editor.html)' : ''), '| saison 2 :', chapters.map(c => `${c.obj.num}:${c.obj.rooms.length}`).join(' '), `| sons : ${sons.length} (${sonsKo.toFixed(0)} Ko)`);
