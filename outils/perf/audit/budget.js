// pour chaque salle : pixels de tuiles qu'il faudrait cuire pour toute la salle (grandes plateformes), à S = 2, 3, 3.75, 4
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
    CHAPTERS.forEach((c, ci) => c.rooms.forEach((rm, ri) => {
      const deco = rm.deco || c.deco;
      const all = [...rm.platforms.map(q => ({...q, h:q.h || (q.fall ? 16 : 14)})), ...(rm.walls || []).map(w => ({...w, solid:true}))]
        .filter(q => !q.gate && !q.hp && !q.glass && !q.slick && !q.move && !q.crumble && !q.fall);
      const row = {room:`${ci}:${ri} ${rm.name}`, w:rm.width || 640, h:rm.height || 360};
      for(const S of [2, 3, 3.75, 4]){
        let px = 0, big = 0;
        for(const q of all){
          const cw = Math.ceil((q.w + PL_PAD * 2) * S), ch = Math.ceil((q.h + PL_PAD * 2) * S);
          if(cw * ch <= PL_MAXPX) continue;
          big++;
          const mid = q.solid ? WALL_MID(deco) : SOLID_MID(deco);
          px += cw * ch * (mid ? 2 : 1);
        }
        row['S' + S] = big ? `${big} gr. / ${(px / 1e6).toFixed(0)} Mpx${px > PL_TILE_MAX ? ' > BUDGET (' + Math.round(PL_TILE_MAX / px * 100) + ' %)' : ''}` : '-';
      }
      out.push(row);
    }));
    return out;
  });
  for(const x of r) console.log(`${x.room.padEnd(34)} ${String(x.w + 'x' + x.h).padEnd(10)} S2: ${x.S2.padEnd(30)} S3: ${x.S3.padEnd(30)} S3.75: ${x['S3.75'].padEnd(30)} S4: ${x.S4}`);
  await b.close();
})();
