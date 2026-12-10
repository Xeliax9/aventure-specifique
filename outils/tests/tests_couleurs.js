// v0.10.01 : la page « Couleur de XELIAX » (mercerie : bobines sur une étagère, cabine d'essayage).
// Navigation ◀ ▶ ▲ ▼, clic sur une bobine, achat avec assez de pièces, refus sans assez, démo, aucune erreur JS.
// Usage : node outils/tests/tests_couleurs.js (après node outils/build.js et node outils/build.js --demo --out dist/demo.html)
const { chromium } = require('playwright');
const path = require('path'), url = require('url');
const D = path.resolve(__dirname, '../../dist');
(async () => {
  const b = await chromium.launch();
  const out = [], ok = (c, m) => out.push((c ? 'PASS ' : 'FAIL ') + m);
  const errs = [];
  async function open(file){
    const p = await b.newPage({viewport:{width:1280, height:720}});
    p.on('pageerror', e => errs.push(file + ' : ' + e.message));
    await p.goto(url.pathToFileURL(path.join(D, file)).href + '?skipIntro=1'); await p.waitForTimeout(300);
    await p.evaluate(() => localStorage.clear());
    await p.reload(); await p.waitForTimeout(300);
    await p.evaluate(() => { window.requestAnimationFrame = () => 0; });
    await p.waitForTimeout(100);
    return p;
  }

  // ---------------------------------------------------------------- jeu complet
  const p = await open('aventure.html');
  const T = (fn, a) => p.evaluate(fn, a);
  const steps = n => T(`(() => { for(let i = 0; i < ${n}; i++){ step(); if(i % 7 === 0) render(1); } render(1); })()`);
  const key = k => T(`window.dispatchEvent(new KeyboardEvent('keydown', {key:${JSON.stringify(k)}})); window.dispatchEvent(new KeyboardEvent('keyup', {key:${JSON.stringify(k)}}));`);
  const box = await (await p.$('#game')).boundingBox();
  const click = async (x, y) => { await p.mouse.click(box.x + x * box.width / 640, box.y + y * box.height / 360); await steps(2); };
  await T(() => { menu.splash = 0; save.bank = 0; save.owned = {}; SET.skin = 'indigo'; goPage('settings'); });
  await steps(20);
  await T(() => goPage('look')); await steps(40);
  ok(await T(() => menu.page === 'look' && menu.sel.look === 0), 'la page s\'ouvre sur la couleur portée (Indigo)');

  // la disposition : 5 bobines par planche, 3 planches, des places distinctes, dans l'écran
  const slots = await T(() => SKINS.map((s, j) => lookSlot(j)));
  ok(slots.length === 15 && slots.every(q => q.x > 300 && q.x < 625 && q.y > 90 && q.y < 265), 'les 15 bobines sont sur l\'étagère, dans l\'écran');
  ok(slots.every((q, j) => j % 5 === 0 || q.x > slots[j - 1].x + 40) && slots.every((q, j) => j < 5 || q.y === slots[j - 5].y + 56), 'colonnes et planches bien séparées');

  // clavier : ◀ ▶ (dans l'ordre, avec bouclage), ▲ ▼ (même colonne)
  await key('ArrowRight');
  ok(await T(() => menu.sel.look === 1 && SET.skin === 'menthe'), '▶ : couleur suivante, XELIAX la porte aussitôt');
  await key('ArrowLeft'); await key('ArrowLeft');
  ok(await T(() => menu.sel.look === 14 && SET.skin === 'indigo'), '◀ depuis la première : la dernière (verrouillée : il garde la sienne)');
  await key('ArrowDown');
  ok(await T(() => menu.sel.look === 4), '▼ depuis la dernière planche : on repart de la première, même colonne');
  await key('ArrowDown');
  ok(await T(() => menu.sel.look === 9), '▼ : planche du dessous');
  await key('ArrowUp'); await key('ArrowUp');
  ok(await T(() => menu.sel.look === 14), '▲ depuis la première planche : la dernière');

  // clic sur une bobine ouverte, sur une bobine verrouillée
  await T(() => render(1));
  await click(slots[2].x, slots[2].y - 18);
  ok(await T(() => menu.sel.look === 2 && SET.skin === 'framboise'), 'clic sur la bobine Framboise : il la porte');
  await click(slots[2].x, slots[2].y + 8);
  ok(await T(() => menu.sel.look === 2), 'clic sur son étiquette : même bobine');
  const citron = await T(() => SKINS.findIndex(s => s.id === 'citron'));
  await T(() => render(1));
  await click(slots[citron].x, slots[citron].y - 18);
  ok(await T(() => !save.owned.citron && SET.skin === 'framboise' && toast.t > 0 && /150 pièces/.test(toast.text)), 'pas assez de pièces : refus, un message dit le prix');

  // achat : Espace sur une couleur à vendre
  await T(() => { save.bank = 200; menu.sel.look = SKINS.findIndex(s => s.id === 'citron'); });
  await key(' ');
  ok(await T(() => save.owned.citron && save.bank === 50 && SET.skin === 'citron' && menu.page === 'look'), 'Espace avec assez de pièces : achetée (200 - 150 = 50), portée, on reste sur la page');
  await T(() => { menu.sel.look = SKINS.findIndex(s => s.id === 'lavande'); });
  await key(' ');
  ok(await T(() => !save.owned.lavande && save.bank === 50 && menu.page === 'look'), 'Espace sans assez de pièces : rien n\'est acheté');
  ok(await T(() => toast.t > 0 && /250 pièces/.test(toast.text)), 'Espace sans assez de pièces : un message dit pourquoi');
  // l'aide dit le bon geste : le bouton à la manette, le clic ou Espace sinon ; et combien il manque
  ok(await T(() => { const s = SKINS.find(q => q.price === 400), b = save.bank, pad = PAD.on;
    save.bank = 400; PAD.on = true; const m = skinHint(s); PAD.on = false; const c = skinHint(s); save.bank = 50; const n = skinHint(s); save.bank = b; PAD.on = pad;
    return /Appuie sur A /.test(m) && !/lique/.test(m) && /Clique/.test(c) && /350 pièces/.test(n); }), 'aide : bouton A à la manette, clic ou Espace sinon, pièces qui manquent');
  // gemmes : hors de portée, Espace explique sans quitter la page
  await T(() => { toast.t = 0; save.gems = save.gems.map(() => false); menu.sel.look = SKINS.findIndex(s => s.gems); });
  await key(' ');
  ok(await T(() => menu.page === 'look' && toast.t > 0 && /gemmes/.test(toast.text)), 'Espace sans assez de gemmes : un message, on reste sur la page');
  await T(() => { save.gems = save.gems.map((g, i) => i < 3); });
  await click(slots[13].x, slots[13].y - 18);
  ok(await T(() => save.owned.emeraude && SET.skin === 'emeraude'), 'clic sur Émeraude avec 3 gemmes : débloquée');
  await click(slots[14].x, slots[14].y - 18);
  ok(await T(() => !save.owned.galaxie && SET.skin === 'emeraude'), 'Galaxie (7 gemmes) reste fermée');

  // l'aiguille marque la couleur portée ; la page se dessine dans tous les cas sans erreur
  const needles = await T(() => { const n0 = bobbinNeedle; let n = 0; bobbinNeedle = () => { n++; }; try{ render(1); } finally{ bobbinNeedle = n0; } return n; });
  ok(needles === 1, 'une seule aiguille : sur la bobine portée');
  await T(() => { SET.reduced = true; applySettings(); for(let j = 0; j < SKINS.length; j++){ menu.sel.look = j; render(1); } SET.reduced = false; applySettings(); });
  await T(() => { save.goldFicelle = true; for(const s of SKINS) save.owned[s.id] = true; for(let j = 0; j < SKINS.length; j++){ menu.sel.look = j; step(); render(1); } });
  ok(true, 'toutes les bobines choisies l\'une après l\'autre (animations réduites ou non, tout acheté)');
  await key('Escape'); await steps(30);
  ok(await T(() => menu.page === 'settings'), 'Échap : retour aux Paramètres');

  // ---------------------------------------------------------------- démo
  const q = await open('demo.html');
  const Q = fn => q.evaluate(fn);
  await Q(() => { menu.splash = 0; save.owned = {menthe:true}; SET.skin = 'menthe'; goPage('settings'); for(let i = 0; i < 20; i++) step(); render(1); });
  ok(await Q(() => settingsRows().find(r => r.id === 'look').demoOff), 'démo : « Couleur de XELIAX » est fermée dans les Paramètres');
  ok(await Q(() => skinOf().id === 'indigo'), 'démo : XELIAX reste Indigo');
  await Q(() => { goPage('look'); for(let i = 0; i < 40; i++){ step(); render(1); } });
  ok(await Q(() => menu.page === 'look'), 'démo : la page se dessine quand même sans erreur (si on y arrive)');

  ok(errs.length === 0, 'aucune erreur JS' + (errs.length ? ' : ' + errs.join(' | ') : ''));
  await b.close();
  console.log(out.join('\n'));
  const fails = out.filter(l => l.startsWith('FAIL')).length;
  console.log(fails ? `${fails} échec(s)` : 'tout passe');
  process.exit(fails ? 1 : 0);
})();
