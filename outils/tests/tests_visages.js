// v0.10.01 : les visages de XELIAX ne clignotent pas (au bord d'une plateforme, en attendant), et la version
// --saison1 ne parle pas de la saison 2 avant la fin de la saison 1 (textes des cadenas).
// usage : node outils/tests/tests_visages.js   (après node outils/build.js et node outils/build.js --saison1 --out dist/saison1.html)
const path = require('path');
const { chromium } = require('playwright');
const url = f => require('url').pathToFileURL(path.resolve(__dirname, '../../dist', f)).href;
(async () => {
  const b = await chromium.launch();
  let pass = 0, fail = 0; const errs = [];
  const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); c ? pass++ : fail++; };
  const open = async f => {
    const p = await b.newPage(); p.on('pageerror', e => errs.push(f + ' : ' + e.message));
    await p.goto(url(f) + '?skipIntro=1'); await p.waitForTimeout(500);
    await p.evaluate(() => { window.requestAnimationFrame = () => 0; });
    return p;
  };
  let p = await open('aventure.html');
  const r = await p.evaluate(() => {
    let pire = 0, bords = 0;
    newRun(1); fade = 0; fadeDir = 0; pendingAction = null; loadRoom(1, 2); setState('play'); cine = null;
    for(const e of enemies) e.alive = false;
    const n = platforms.length;
    for(let i = 0; i < n; i++) for(const cote of [-1, 1]){
      loadRoom(1, 2); setState('play'); cine = null; for(const e of enemies) e.alive = false;
      const q = platforms[i], x = (cote < 0 ? q.x : q.x + q.w) - player.w / 2;
      Object.assign(player, {x, y:q.y - player.h, vx:0, vy:0, facing:cote, invuln:9999}); idleReset();
      for(let k = 0; k < 40; k++) step();
      if(player.standingOn !== q) continue;
      if(anim.curFace === 'o') bords++;
      let avant = anim.curFace, ch = 0;
      for(let k = 0; k < 120; k++){ step(); if(anim.curFace !== avant){ ch++; avant = anim.curFace; } }
      pire = Math.max(pire, ch);
    }
    return {pire, bords};
  });
  ok(r.bords > 0 && r.pire <= 4, `au bord d'une plateforme : visage étonné stable (${JSON.stringify(r)})`);
  await p.close();
  p = await open('saison1.html');
  const t = await p.evaluate(() => {
    const cristal = SKINS.find(s => s.id === 'cristal'), lire = () => [lockText(4), lockText(8), skinHint(cristal)];
    const avant = lire(); save.bestCh[STORY_END] = 1; return {avant, apres:lire()};
  });
  ok(!t.avant.some(x => /saison 2/i.test(x)), '--saison1, avant la fin : aucun cadenas ne parle de la saison 2 (' + t.avant.join(' | ') + ')');
  ok(t.apres[0] === 'La saison 2 arrive bientôt', '--saison1, après la fin : « La saison 2 arrive bientôt »');
  ok(!errs.length, 'aucune erreur JS' + (errs.length ? ' : ' + errs.join(' ; ') : ''));
  console.log(fail ? `${fail} ÉCHEC(S) sur ${pass + fail}` : 'ALL PASS'); await b.close(); process.exit(fail ? 1 : 0);
})();
