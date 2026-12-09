// v0.10 : annonce de la saison 2 (« SAISON 2 — 26 DÉCEMBRE », src/js/12d_annonce_saison2.js), dans le vrai moteur.
// usage : node outils/tests/tests_annonce.js   (après node outils/build.js et node outils/build.js --demo --out dist/demo.html)
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '../..');
const url = f => require('url').pathToFileURL(path.join(ROOT, 'dist', f)).href;
(async () => {
  const b = await chromium.launch();
  let pass = 0, fail = 0; const errs = [];
  const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); c ? pass++ : fail++; };
  const open = async (f, q, o = {}) => {
    const ctx = await b.newContext({viewport:{width:1280, height:720}, reducedMotion:o.reduced ? 'reduce' : 'no-preference'});
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(f + ' : ' + e.message));
    await p.goto(url(f) + q); await p.waitForTimeout(700);
    await p.evaluate(() => { window.requestAnimationFrame = () => 0; });
    return p;
  };
  const steps = (p, n) => p.evaluate(n => { for(let i = 0; i < n; i++) step(); render(1); }, n);

  // ---- 1. ?ending=1 : la cinématique se lance, sans toucher à la sauvegarde
  let p = await open('aventure.html', '?skipIntro=1&ending=1');
  const prog = () => JSON.stringify([save.bestCh, save.unlocked, save.unlocked2, save.gems, save.s2Revealed]);
  const before = await p.evaluate('(' + prog + ')()');
  ok(await p.evaluate(() => state === 'annonce' && ANN.test), '?ending=1 : la cinématique démarre');
  await p.evaluate(() => { ANN.t = 0; });
  ok(await p.evaluate(() => musWant() === null), 'actes 1 à 3 : pas de musique (la scène a ses sons)');
  // passer : rien avant 2 s
  await steps(p, 60); await p.keyboard.press('Space'); await steps(p, 1);
  ok(await p.evaluate(() => state === 'annonce' && ANN.t < 100), 'Espace avant 2 s : rien (pas de passage par erreur)');
  // les trois actes défilent
  for(const [t, m] of [[150, 'acte 1'], [330, 'acte 2'], [520, 'acte 3']]){
    await p.evaluate(t => { while(ANN.t < t) step(); render(1); }, t);
    ok(await p.evaluate(() => state === 'annonce'), m + ' : dessiné sans erreur');
  }
  await p.evaluate(() => { while(ANN.t < ANN_END + 40) step(); render(1); });
  ok(await p.evaluate(() => ANN.btns.length === 2), 'tableau final : deux boutons');
  ok(await p.evaluate(() => musWant() === 'results' || !SET.music), 'tableau final : la musique douce');
  // ◀ : « Rejouer l'animation », Espace : ça repart du début
  await p.keyboard.press('ArrowLeft'); await p.keyboard.press('Space'); await steps(p, 2);
  ok(await p.evaluate(() => state === 'annonce' && ANN.t < 10), '« Rejouer l\'animation » : la cinématique recommence');
  // passer après 2 s : droit au tableau final
  await steps(p, 130); await p.keyboard.press('Enter'); await steps(p, 1);
  ok(await p.evaluate(() => ANN.t >= ANN_END && ANN.t < ANN_END + 5), 'Entrée après 2 s : droit au tableau final');
  // clic sur « Menu » : retour à l'accueil, sauvegarde intacte
  await steps(p, 40);
  const bt = await p.evaluate(() => { const r = canvas.getBoundingClientRect(), q = ANN.btns[1]; return [r.left + (q.x + q.w / 2) / W * r.width, r.top + (q.y + q.h / 2) / H * r.height]; });
  await p.mouse.move(bt[0], bt[1]); await p.mouse.down(); await p.mouse.up();
  await steps(p, 60);
  ok(await p.evaluate(() => state === 'title'), 'clic sur « Menu » : retour à l\'accueil');
  ok(await p.evaluate('(' + prog + ')()') === before, "essai : la progression n'est pas touchée");
  // la console
  ok(await p.evaluate(() => annonceS2() && state === 'annonce'), 'annonceS2() dans la console la relance');
  await p.close();

  // ---- 2. la vraie fin de la saison 1 : carton « À suivre… », Espace, l'annonce, puis l'écran des résultats
  p = await open('aventure.html', '?skipIntro=1');
  await p.evaluate(() => {
    save.demoSeen = {slime:1, swoop:1, arena:1, ascent:1, gecko:1, yeti:1, magpie:1};
    newRun(3); fade = 0; fadeDir = 0; loadRoom(3, CHAPTERS[3].rooms.length - 1); setState('play');
    chIndex = 3; chapter = CHAPTERS[3]; chapterClear();
  });
  ok(await p.evaluate(() => state === 'annonce' && !ANN.test && save.bestCh[STORY_END] != null), 'fin de la saison 1 : la progression est enregistrée, puis l\'annonce');
  await p.evaluate(() => { while(ANN.t < ANN_END + 40) step(); render(1); });
  ok(await p.evaluate(() => ANN.sel === 1), 'tableau final : « Continuer » choisi d\'office');
  await p.keyboard.press('Space'); await steps(p, 60);
  ok(await p.evaluate(() => state === 'win' && clearInfo.season === 1), '« Continuer » : l\'écran des résultats de la saison 1');
  await p.close();

  // ---- 3. animations réduites : le tableau final tout de suite
  p = await open('aventure.html', '?skipIntro=1&ending=1', {reduced:true});
  await steps(p, 2);
  ok(await p.evaluate(() => state === 'annonce' && ANN.t >= ANN_END && ANN.btns.length === 2), 'animations réduites : tableau final immobile, boutons tout de suite');
  await p.close();

  // ---- 4. la démo : jamais
  p = await open('demo.html', '?skipIntro=1&ending=1');
  ok(await p.evaluate(() => state !== 'annonce'), 'démo : ?ending=1 ne fait rien');
  await p.close();

  ok(errs.length === 0, 'aucune erreur JavaScript' + (errs.length ? ' : ' + errs.join(' | ') : ''));
  console.log(fail ? fail + ' échec(s)' : 'TOUT PASSE (' + pass + ')');
  await b.close();
  process.exit(fail ? 1 : 0);
})();
