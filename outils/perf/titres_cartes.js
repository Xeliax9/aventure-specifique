// Vérifie que le titre de chaque carte de la page Chapitres tient sur sa ligne (pas de « … ») :
//   node outils/perf/titres_cartes.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({viewport:{width:1280, height:720}, deviceScaleFactor:2});
  await p.goto(require('url').pathToFileURL(require('path').resolve(__dirname, '../../dist/aventure.html')).href);
  await p.waitForTimeout(800);
  const out = await p.evaluate(async () => {
    save.bestCh[STORY_END] = 60000; save.s2Revealed = true; toMenu(); refreshMainCh(); menu.splash = null; menu.reveal = null; fade = 0; fadeDir = 0; state = 'title';
    menu.page = 'chapters'; menu.from = null; menu.t = 1;
    await new Promise(r => setTimeout(r, 400));   // la boucle du jeu construit les cartes
    const res = [];
    for(const i of MAIN_CH){
      menuSel = i; menu.scroll = appPos(appIndex(i)); loadRoom(i, 0);
      await new Promise(r => setTimeout(r, 120));
      const c = deck.cards.find(q => q.i === i);
      res.push({name:CHAPTERS[i].name, ok:c.name.scrollWidth <= c.name.clientWidth + 0.5, size:getComputedStyle(c.name).fontSize});
    }
    return res;
  });
  let bad = 0;
  for(const r of out){ console.log((r.ok ? 'PASS ' : 'FAIL ') + r.name + ' (' + r.size + ')'); if(!r.ok) bad++; }
  await b.close(); process.exit(bad ? 1 : 0);
})();
