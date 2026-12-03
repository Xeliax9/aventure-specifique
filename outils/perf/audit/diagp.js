const { chromium } = require(process.env.PW || require('path').resolve(__dirname, '../../../node_modules/playwright'));
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({viewport:{width:1280, height:720}});
  await ctx.addInitScript(() => { Object.defineProperty(navigator, 'getGamepads', {configurable:true, value:() => [null, null, null, null]}); window.requestAnimationFrame = () => 0; });
  const p = await ctx.newPage();
  await p.goto(require('url').pathToFileURL(process.env.GAME || require('path').resolve(__dirname, '../../../dist/aventure.html')).href);
  await p.waitForTimeout(500);
  const [ci, ri] = process.argv[2].split(':').map(Number);
  const r = await p.evaluate(({ci, ri}) => {
    autoQuality = () => {}; newRun(ci); if(ri) loadRoom(ci, ri); fade = 0; fadeDir = 0; setState('play'); if(cine) finishCine(); bannerT = 0; lives = 99; bossDemo = null;
    // trace : qui pousse des particules (pile d'appel)
    const origPush = Array.prototype.push; const who = {};
    const d = door ? {x:door.x, y:door.y + door.h - player.h} : {x:room.w - 60, y:room.start.y};
    const N = 800, res = [];
    for(let i = 0; i <= N; i++){
      const t = i / N;
      player.x = room.start.x + (d.x - room.start.x) * t; player.y = room.start.y + (d.y - room.start.y) * t; player.vx = player.vy = 0; player.dead = false; player.invuln = 60; lives = 99;
      const n0 = particles.length;
      particles.push = function(...a){ const s = new Error().stack.split('\n')[2].trim().replace(/\(.*\//, '(').slice(0, 70); who[s] = (who[s] || 0) + a.length; return origPush.apply(this, a); };
      step(); if(state !== 'play') state = 'play'; cine = null; talk = null;
      render(0.5);
      if(i % 80 === 0) res.push({t, n:particles.length, dead:player.dead, hurt:player.hurtT, x:Math.round(player.x), y:Math.round(player.y)});
    }
    return {res, who:Object.entries(who).sort((a, b) => b[1] - a[1]).slice(0, 8)};
  }, {ci, ri});
  console.log(JSON.stringify(r, null, 1));
  await b.close();
})();
