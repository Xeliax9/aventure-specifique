// Peint à l'avance le décor de chaque carte de chapitre (src/vignettes/<n° du chapitre>.webp), embarqué ensuite par build.js :
// sur un petit PC, peindre un décor bloquait la page des chapitres près d'une seconde. À refaire quand un décor change
// (build.js le signale) : node outils/build.js && node outils/vignettes.js && node outils/build.js
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..'), DIR = path.join(ROOT, 'src', 'vignettes');
const SOURCES = ['01c_lumiere_themes.js', '08c_decors_s1.js', '08d_decors_s2.js'];
const empreinte = () => { const h = crypto.createHash('sha1'); for(const f of SOURCES) h.update(fs.readFileSync(path.join(ROOT, 'src', 'js', f), 'utf8').replace(/\r/g, '')); return h.digest('hex'); };
module.exports = {DIR, empreinte};
if(require.main === module) (async () => {
  const b = await require('playwright').chromium.launch(), p = await b.newPage({viewport:{width:1280, height:720}});
  await p.goto(require('url').pathToFileURL(path.join(ROOT, 'dist', 'aventure.html')).href + '?skipIntro=1');
  await p.waitForTimeout(1200);
  const L = await p.evaluate(() => CHAPTERS.map((c, i) => vigScene(i, c.bonus ? H : VIG_W, 1.3).toDataURL('image/webp', 0.86)));
  await b.close();
  fs.mkdirSync(DIR, {recursive:true});
  let ko = 0;
  L.forEach((u, i) => { const d = Buffer.from(u.split(',')[1], 'base64'); ko += d.length / 1024; fs.writeFileSync(path.join(DIR, i + '.webp'), d); });
  fs.writeFileSync(path.join(DIR, 'empreinte.txt'), empreinte() + '\n');
  console.log(`ok : ${L.length} vignettes, ${ko.toFixed(0)} Ko`);
})();
