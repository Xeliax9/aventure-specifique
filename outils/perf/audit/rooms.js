const { chromium } = require(process.env.PW || require('path').resolve(__dirname, '../../../node_modules/playwright'));
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({viewport:{width:1280,height:720}});
  await ctx.addInitScript(() => { Object.defineProperty(navigator, 'getGamepads', {configurable:true, value:() => [null,null,null,null]}); window.requestAnimationFrame = () => 0; });
  const p = await ctx.newPage();
  await p.goto(require('url').pathToFileURL(process.env.GAME || require('path').resolve(__dirname, '../../../dist/aventure.html')).href);
  await p.waitForTimeout(500);
  const r = await p.evaluate(() => CHAPTERS.map((c, ci) => ({ci, name:c.name || c.title, season:c.season, bonus:!!c.bonus, rooms:c.rooms.map((r, ri) => `${ri}:${r.name||''} ${r.width||W}x${r.height||H} pl${r.platforms.length} w${(r.walls||[]).length} en${(r.enemies||[]).length} bat${(r.bats||[]).length} tur${(r.turrets||[]).length} lava${r.lava?1:0} boss${r.boss?r.boss.mode:''}`)})));
  console.log(JSON.stringify(r, null, 1));
  await b.close();
})();
