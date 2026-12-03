const ROOT = require('path').resolve(__dirname, '../../..');   // racine du dépôt
const { chromium } = require(ROOT + '/node_modules/playwright');
const GAME = require('url').pathToFileURL(process.env.GAME || (ROOT + '/dist/aventure.html')).href;
(async () => {
  for(const [dsf, w, h] of [[1, 1280, 720], [2, 1920, 1080]]){
    const b = await chromium.launch({channel:'chromium'});
    const ctx = await b.newContext({viewport:{width:w, height:h}, deviceScaleFactor:dsf});
    await ctx.addInitScript(() => {
      Object.defineProperty(navigator, 'getGamepads', {configurable:true, value:() => [null, null, null, null]});
      const ce = document.createElement.bind(document); window.__all = [];
      document.createElement = (t, o) => { const e = ce(t, o); if(String(t).toLowerCase() === 'canvas') window.__all.push(new WeakRef(e)); return e; };
    });
    const p = await ctx.newPage();
    await p.goto(GAME); await p.waitForTimeout(500);
    await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(800);
    await p.evaluate(() => { newRun(0); }); await p.waitForTimeout(1200);
    await p.evaluate(() => setState('play')); await p.waitForTimeout(2500);
    const r = await p.evaluate(() => {
      const live = __all.map(x => x.deref()).filter(Boolean);
      const px = live.reduce((a, c) => a + c.width * c.height, 0);
      return {created:__all.length, live:live.length, liveMpx:+(px / 1e6).toFixed(1), mainCanvas:canvas.width + 'x' + canvas.height,
        bands:BANDS.size, layers:LAYERS.size, glow:GLOW_SPR.size, clouds:CLOUD_SPR.size, far:FAR_STRIPS.size};
    });
    console.log(dsf, w, JSON.stringify(r));
    await b.close();
  }
})();
