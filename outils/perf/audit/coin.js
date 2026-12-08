// Le coin de XELIAX (état 'pet') : captures à plusieurs tailles d'écran et coût du dessin.
// node outils/perf/audit/coin.js [largeur hauteur ...]  → perso/captures_coin/coin_<l>x<h>_<moment>.png
// Par défaut 1280×720, 1920×1080, 2560×1440. Chaque taille : l'arrivée, la caresse, le repas, le piment, le téléphone,
// la lampe éteinte ; puis 240 images chronométrées (render() + lecture d'un pixel) : médiane et pire.
const ROOT = require('path').resolve(__dirname, '../../..');
const { chromium } = require(process.env.PW || ROOT + '/node_modules/playwright');
const GAME = require('url').pathToFileURL(process.env.GAME || ROOT + '/dist/aventure.html').href;
const OUT = ROOT + '/perso/captures_coin';
const args = process.argv.slice(2).map(Number);
const SIZES = args.length >= 2 ? args.reduce((a, v, i) => (i % 2 ? a[a.length - 1].push(v) : a.push([v]), a), []) : [[1280, 720], [1920, 1080], [2560, 1440]];
(async () => {
  require('fs').mkdirSync(OUT, {recursive:true});
  const b = await chromium.launch();
  for(const [VW, VH] of SIZES){
    const ctx = await b.newContext({viewport:{width:VW, height:VH}});
    await ctx.addInitScript(() => Object.defineProperty(navigator, 'getGamepads', {configurable:true, value:() => [null, null, null, null]}));
    const p = await ctx.newPage();
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(GAME + '?skipIntro=1'); await p.waitForTimeout(800);
    const shot = async (name, prep, n = 40) => {
      await p.evaluate(([prep, n]) => { eval(prep); }, [prep, n]);
      await p.waitForTimeout(n * 16 + 150);
      await p.screenshot({path:`${OUT}/coin_${VW}x${VH}_${name}.png`});
    };
    await shot('1_arrivee', "save.bank = 999; setState('title'); openPet(); fade = 0; fadeDir = 0; pet.hint = 1;", 60);
    await shot('2_caresse', "pet.bubble = null; petTouch('pat');", 25);
    await shot('3_repas', "pet.full = 1; petGive(0);", 55);
    await shot('4_piment', "save.food = Object.assign(save.food || {}, {piment:true}); pet.after = []; petGive(FOODS.findIndex(f => f.id === 'piment'));", 110);
    await shot('5_telephone', "pet.spicy = 0; pet.after = []; pet.bubble = null; petGive(FOODS.findIndex(f => f.id === 'tel'));", 70);
    await shot('6_nuit', "pet.phone = null; pet.after = []; petLamp();", 60);
    await shot('7_dodo', "pet.dark = false; pet.darkK = 0; pet.after = []; startEv('sleep');", 200);
    const t = await p.evaluate(() => {
      pet.ev = null; pet.after = [];
      const tiny = document.createElement('canvas').getContext('2d', {willReadFrequently:true});
      const flush = () => { tiny.drawImage(canvas, 0, 0, 1, 1); tiny.getImageData(0, 0, 1, 1); };
      const a = [];
      for(let i = 0; i < 240; i++){ step(); const t0 = performance.now(); render(1); flush(); a.push(performance.now() - t0); if(i === 60) petTouch('belly'); if(i === 120) petGive(1); }
      a.sort((x, y) => x - y);
      return {med:a[120].toFixed(2), p95:a[228].toFixed(2), max:a[239].toFixed(2), canvas:canvas.width + '×' + canvas.height};
    });
    console.log(`${VW}×${VH} : rendu médiane ${t.med} ms, 95 % ${t.p95} ms, pire ${t.max} ms (canvas ${t.canvas})` + (errs.length ? ' ERREURS : ' + errs.join(' | ') : ''));
    await ctx.close();
  }
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
