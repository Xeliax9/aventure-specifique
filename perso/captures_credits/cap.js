const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const errs = [];
  for (const [file, s2, label] of [['aventure', false, 'cache'], ['aventure', true, 'revele'], ['demo', true, 'demo']]) {
    for (const [vw, vh] of [[1280, 720], [2560, 1440]]) {
      const pg = await b.newPage({ viewport: { width: vw, height: vh } });
      pg.on('pageerror', e => errs.push(label + ' ' + e.message));
      await pg.goto('file:///' + path.resolve('dist/' + file + '.html').split(String.fromCharCode(92)).join('/') + '?skipIntro=1');
      await pg.waitForTimeout(800);
      await pg.evaluate((s2) => { if (s2) { save.unlocked2 = 5; } menu.splash = 0; goPage('credits'); }, s2);
      await pg.waitForTimeout(300);
      const p0 = await pg.evaluate(() => particles.length);
      for (const y of [700, 835, 900, 965]) {
        await pg.evaluate(y => { menu.credY = y; }, y);
        await pg.waitForTimeout(250);
        if (vw === 1280 || y === 830 || y === 900) await pg.screenshot({ path: `perso/captures_credits/${label}_${vw}_${y}.png` });
      }
      await pg.waitForTimeout(1500);
      const p1 = await pg.evaluate(() => [particles.length, s2Visible()]);
      console.log(label, vw, 'particules', p0, p1);
      await pg.close();
    }
  }
  console.log('erreurs', errs);
  await b.close();
})();
