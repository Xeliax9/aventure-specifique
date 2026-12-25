// La 1re étoile se gagne au temps (starTime) : écran des résultats, trois étoiles, carte du chapitre.
const {chromium} = require('playwright'), path = require('path'), url = require('url');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({viewport:{width:1280, height:720}}); let rate = 0;
  const ok = (v, t) => { console.log((v ? 'PASS ' : 'FAIL ') + t); if(!v) rate++; }; p.on('pageerror', e => ok(false, 'erreur : ' + e.message));
  await p.goto(url.pathToFileURL(path.resolve(__dirname, '../../dist/aventure.html')).href + '?skipIntro=1'); await p.waitForTimeout(500);
  await p.evaluate(() => { window.requestAnimationFrame = () => 0; });
  ok(await p.evaluate(() => CHAPTERS[0].starTime === 40000 && CHAPTERS[1].starTime === 55000 && CHAPTERS[2].starTime === 180000 && CHAPTERS[3].starTime === 105000), 'Les Plaines : 40 s, Les Grottes : 55 s, La Tour : 3 min, La Forteresse : 1 min 45');
  const fin = (i, ms, shot) => p.evaluate(([i, ms]) => { save.bestCh[i] = null; save.allCoins[i] = save.gems[i] = true; newRun(i); chCoins = chCoinsTotal; chGem = true; elapsed = chStartTime + ms; chapterClear(); clearInfo.teaser = null; stateT = 200; fade = 0; fadeDir = 0; render(1);
    const c = cardInfo(i); return {trois:troisEtoiles(), n:c.badge[2].split('<svg').length - 1, stat:c.stat, carte:c.trois}; }, [i, ms]);
  for(const [i, lim, nom] of [[0, 40000, '0:40'], [1, 55000, '0:55'], [2, 180000, '3:00'], [3, 105000, '1:45']]){
    let r = await fin(i, lim - 10); ok(r.trois && r.carte && r.n === 3 && !r.stat.includes('étoile'), `chapitre ${i + 1}, juste sous ${nom} : trois étoiles`);
    if(process.env.SHOT) await p.screenshot({path:process.env.SHOT + i + 'a.png'});
    r = await fin(i, lim); ok(!r.trois && !r.carte && r.n === 2 && r.stat.includes('étoile sous ' + nom), `chapitre ${i + 1}, ${nom} pile : pas l'étoile (${r.stat})`);
    if(process.env.SHOT) await p.screenshot({path:process.env.SHOT + i + 'b.png'});
  }
  await p.evaluate(() => { delete CHAPTERS[0].starTime; }); const r = await fin(0, 900000); ok(r.trois && r.n === 3, 'sans temps demandé : finir suffit');
  await b.close(); process.exit(rate ? 1 : 0);
})();
