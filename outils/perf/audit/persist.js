const { chromium } = require(process.env.PW || require('path').resolve(__dirname, '../../../node_modules/playwright'));
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({viewport:{width:1280, height:720}});
  await ctx.addInitScript(() => { Object.defineProperty(navigator, 'getGamepads', {configurable:true, value:() => [null, null, null, null]}); window.requestAnimationFrame = () => 0; });
  const p = await ctx.newPage();
  await p.goto(require('url').pathToFileURL(process.env.GAME || require('path').resolve(__dirname, '../../../dist/aventure.html')).href);
  await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    const out = [];
    const bi = CHAPTERS.findIndex(c => c.bonus);
    for(const min of [0, 1, 2, 5]){
      const n = min * 3600 / SR_GHOST_STEP, g = [];
      for(let i = 0; i < n; i++) g.push(0, 1000 + (i % 3000), 200 + (i % 150), 1);
      save.speed = save.speed || {}; if(min) save.speed[bi] = {t:min * 60000, splits:[1, 2], ghost:g, medal:null}; else delete save.speed[bi];
      const q = [];
      for(let i = 0; i < 40; i++){ const a = performance.now(); persist(); q.push(performance.now() - a); }
      q.sort((x, y) => x - y);
      out.push({ghostMin:min, ghostNums:g.length, saveKB:Math.round(JSON.stringify(save).length / 1024), persistMed:+q[20].toFixed(2), persistMax:+q[39].toFixed(2)});
    }
    return out;
  });
  r.forEach(x => console.log(JSON.stringify(x)));
  await b.close();
})();
