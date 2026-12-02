// AudioContext après des allers-retours d'onglet rapides (visibilitychange seul, sans gel de la page)
const ROOT = 'C:/Users/Xeliax9/Documents/MAIN(pas_le_character_hein)/STPLEVRAITPS/aventure-specifique';
const { chromium } = require(ROOT + '/node_modules/playwright');
const url = require('url');
const GAME = url.pathToFileURL(ROOT + '/dist/aventure.html').href;
(async () => {
  const b = await chromium.launch({channel:'chromium', args:['--autoplay-policy=no-user-gesture-required']});
  const ctx = await b.newContext({viewport:{width:1280, height:720}});
  await ctx.addInitScript(() => {
    Object.defineProperty(navigator, 'getGamepads', {configurable:true, value:() => [null, null, null, null]});
    window.__hid = false;
    Object.defineProperty(document, 'hidden', {configurable:true, get:() => window.__hid});
    Object.defineProperty(document, 'visibilityState', {configurable:true, get:() => window.__hid ? 'hidden' : 'visible'});
  });
  const p = await ctx.newPage();
  await p.goto(GAME); await p.waitForTimeout(500);
  await p.mouse.click(640, 360); await p.waitForTimeout(500);
  const out = [];
  for(const gap of (process.env.GAPS||'30,5,120').split(',').map(Number)){
    await p.evaluate(() => { newRun(0); setState('play'); }); await p.waitForTimeout(400);
    const r = await p.evaluate(async gap => {
      const log = [ac.state]; const sleep = ms => new Promise(r => setTimeout(r, ms));
      for(let i = 0; i < 10; i++){
        window.__hid = true; document.dispatchEvent(new Event('visibilitychange')); await sleep(gap);
        window.__hid = false; document.dispatchEvent(new Event('visibilitychange')); await sleep(gap);
      }
      log.push(ac.state); await sleep(600); log.push(ac.state, +ac.currentTime.toFixed(2));
      return log;
    }, gap);
    out.push({gap, states:r});
  }
  console.log(JSON.stringify(out));
  await b.close();
})();
