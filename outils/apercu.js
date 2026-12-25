// Fabrique site/apercu.png (1200 x 630) : l'image de l'aperçu quand on partage le lien du jeu (og:image dans src/page.html).
// C'est l'écran titre d'un nouveau joueur (13h_premiere_fois.js), rogné de 10 px en haut et 35 px en bas (sans le numéro de version). Le workflow de publication copie site/ à la racine du site.
// usage : node outils/build.js --saison1 --out dist/saison1.html && node outils/apercu.js
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({viewport:{width:1200, height:675}});
  await p.goto(require('url').pathToFileURL(path.resolve(__dirname, '../dist/saison1.html')).href);
  await p.evaluate(() => document.fonts.ready);
  await p.waitForFunction(() => INTRO.phase === TITLE_SCREEN && INTRO.t > 130, null, {timeout:30000});   // l'écran titre a fini d'apparaître
  await p.screenshot({path:path.resolve(__dirname, '../site/apercu.png'), clip:{x:0, y:10, width:1200, height:630}});
  await b.close();
  console.log('ok : site/apercu.png');
})();
