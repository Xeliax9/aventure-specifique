// v0.10.01 : la carte graphique perd toutes les images gardées (panne du pilote, veille) : le jeu doit tout repeindre (00c_toiles.js).
// Toutes les toiles sont vidées à la main, le navigateur prévient (contextrestored), et l'écran doit redevenir IDENTIQUE : démarrage,
// accueil, pages, chapitres, coin de XELIAX (jour, nuit, Fantôme), pause, saisons 1 et 2, bonus. Un cache oublié se voit aussi :
// après le ménage, aucune toile d'avant ne doit être posée. La même chose avec un vrai Firefox : outils/perf/carte_perdue.js.
// usage : node outils/tests/tests_images_perdues.js (après node outils/build.js)
const {chromium} = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({viewport:{width:1280, height:720}}), errs = [], out = [];
  p.on('pageerror', e => errs.push(e.message));
  // toute image prise hors de toileCtx échapperait au ménage
  const D = path.resolve(__dirname, '../../src/js'), directs = fs.readdirSync(D).filter(f => !/^(00_bases|00c_toiles|13f_ecran_mobile|15_pont_editeur)/.test(f) && /\.getContext\(/.test(fs.readFileSync(path.join(D, f), 'utf8')));
  out.push((directs.length ? 'FAIL ' : 'PASS ') + 'toutes les toiles passent par toileCtx ' + directs.join(', '));
  await p.addInitScript(() => {
    window.requestAnimationFrame = () => 0;
    const L = window.__toiles = [], c0 = document.createElement; document.createElement = function(t, ...a){ const e = c0.call(this, t, ...a); if(String(t).toLowerCase() === 'canvas') L.push(e); return e; };
  });
  await p.goto(require('url').pathToFileURL(process.env.GAME || path.resolve(__dirname, '../../dist/aventure.html')).href + '?skipIntro=1');
  await p.waitForTimeout(800);
  out.push(...await p.evaluate(async () => {
    const o = [], ok = (c, m) => o.push((c ? 'PASS ' : 'FAIL ') + m), neuf = typeof jeteImages === 'function', P = CanvasRenderingContext2D.prototype;
    Math.random = () => 0.42; SET.quality = 'haute'; save.settings.creator = true; save.demoSeen = {slime:1, swoop:1, arena:1, ascent:1, gecko:1, yeti:1, magpie:1};
    const lis = () => { const k = document.createElement('canvas'); k.width = canvas.width; k.height = canvas.height; const g = k.getContext('2d', {willReadFrequently:true}); g.drawImage(canvas, 0, 0); return g.getImageData(0, 0, k.width, k.height).data; };
    const ecart = (a, b) => { let n = 0; for(let i = 0; i < a.length; i += 4) if(Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) + Math.abs(a[i + 3] - b[i + 3]) > 12) n++; return n; };
    // les mêmes images, sans que le temps avance
    const pose = n => { for(let i = 0; i < n; i++){ canvasModeSync(uiCanvas()); try{ PET_VU = ''; }catch(e){} perfQ.avg = 4; render(1); decorPompe(); } };
    const vide = () => { for(const c of __toiles) if(c.width * c.height) c.width = c.width; canvas.width = canvas.width; };
    const vieille = new Set(); let guet = false; const d0 = P.drawImage;
    P.drawImage = function(im, ...a){ if(guet && im._age !== undefined && !im.isConnected && im._age < TOILES.n) vieille.add(new Error().stack.split('\n').slice(2, 5).map(l => (l.match(/at (\S+)/) || [])[1]).join(' < ')); return d0.call(this, im, ...a); };
    const calme = () => { toast.t = 0; fade = 0; fadeDir = 0; pendingAction = null; menu.splash = null; };
    const page = q => { toMenu(); calme(); menu.page = 'home'; menu.introT = 400; menu.t = 1; menu.from = null; if(q !== 'home'){ goPage(q); menu.t = 1; menu.from = null; } };
    const coin = (sk, nuit) => { toMenu(); save.settings.skin = sk; HERO.skin = null; applySettings(); openPet(); calme(); pet.nextEv = 1e9; pet.full = 2; pet.dark = nuit; pet.darkK = nuit ? 1 : 0; };
    const salle = (c, r) => { newRun(c); loadRoom(c, r); calme(); setState('play'); if(cine) finishCine(); cine = null; talk = null; bannerT = 0; bossDemo = null; particles = []; };
    const S = {
      'crédits':() => { introStart(); INTRO.fontsOk = true; INTRO.t = 120; }, 'écran titre':() => { introStart(); introGo(TITLE_SCREEN); INTRO.t = 200; }, 'première fois':() => { save = freshSave(); introStart(); INTRO.prem = true; introGo(PREMIERE); INTRO.t = 230; }, 'premier titre':() => { premTitre(true); INTRO.t = 200; },
      'accueil':() => page('home'), 'couleurs':() => page('look'), 'paramètres':() => page('settings'), 'commandes':() => page('controls'), 'crédits du menu':() => page('credits'), 'bonus':() => page('bonus'),
      'chapitres 1':() => { page('chapters'); selectApp(0); }, 'chapitres 6':() => { page('chapters'); selectApp(6); },
      'coin':() => coin('indigo', false), 'coin, Fantôme':() => coin('fantome', false), 'coin, nuit':() => coin('indigo', true),
      'ouverture':() => { startOpening(); OP.t = 60; }, 'annonce':() => { startAnnonce(true); for(let i = 0; i < 90; i++) updateAnnonce(); },
      'pause':() => { salle(0, 1); setState('pause'); stateT = 60; visSteps = 60; }, 'fin de chapitre':() => { salle(0, 1); chapterClear(); if(clearInfo) clearInfo.teaser = null; stateT = 300; },
    };
    CHAPTERS.forEach((c, i) => c.rooms.forEach((r, j) => { if(j === 0 || j === 2 || j === c.rooms.length - 1) S['salle ' + i + ':' + j] = () => salle(i, j); }));
    for(const nom in S){
      try{ S[nom](); }catch(e){ ok(false, nom + ' : ' + e.message); continue; }
      calme(); pose(45); const A = lis(); pose(1); const bruit = ecart(A, lis()); pose(1); const A2 = lis();
      const cartes = deck.cards.map(c => c.cv.width);
      vide(); const e0 = document.createElement('canvas');
      if(neuf){ canvas.dispatchEvent(new Event('contextrestored')); toilesTic(true); }
      vieille.clear(); guet = neuf; pose(45); guet = false;
      const n = ecart(A2, lis());
      ok(n <= bruit + 40 && !vieille.size, `${nom} : écran identique après la perte (${n} pixels différents${bruit ? ', ' + bruit + ' sans rien perdre' : ''})` + (vieille.size ? ' ; image oubliée : ' + [...vieille].slice(0, 3).join(' ; ') : ''));
      if(nom === 'chapitres 1'){ const c = deck.cards[0].cv, k = document.createElement('canvas'); k.width = k.height = 1; const g = k.getContext('2d'); g.drawImage(c, 0, 0, 1, 1); ok(g.getImageData(0, 0, 1, 1).data[3] > 200, 'chapitres : la carte elle-même est repeinte'); }
    }
    // effets légers : d'autres images gardées (HUD, herbe, pièces, lave, blocs)
    LITE = true; for(const [c, r] of [[0, 1], [1, 1], [3, 1], [7, 0]]){ salle(c, r); LITE = true; pose(30); vide(); if(neuf){ canvas.dispatchEvent(new Event('contextrestored')); toilesTic(true); } vieille.clear(); guet = neuf; for(let i = 0; i < 30; i++){ frame++; pose(1); } guet = false; ok(neuf && !vieille.size, `effets légers ${c}:${r} : aucune image oubliée ` + [...vieille].slice(0, 3).join(' ; ')); }
    LITE = false;
    // sans que le jeu sache que le fond est vide : pas de traînées dans le coin
    coin('fantome', false); pose(5); for(const [k, B] of BAKED_BACKS) if(k === 'coin') B.c.width = B.c.width;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#ff00ff'; ctx.fillRect(0, 0, canvas.width, canvas.height); pose(1);
    { const d = lis(); let m = 0; for(let i = 0; i < d.length; i += 4) if(d[i] > 240 && d[i + 1] < 20 && d[i + 2] > 240) m++; ok(m === 0, `coin : fond vidé, rien de l'image d'avant ne reste (${m} pixels)`); }
    if(!neuf) return o;
    // le navigateur ne dit rien : le témoin voit la perte
    toilesTic(true); let n0 = TOILES.n; TOILES.temoin.width = 160; TOILES.verif = 0; toilesTic(true); ok(TOILES.n === n0 + 1, 'perte silencieuse vue par le témoin');
    n0 = TOILES.n; TOILES.temoin = null; toilesTic(true); TOILES.verif = 0; toilesTic(true); ok(TOILES.n === n0, 'rien de perdu : rien de repeint');
    // en pleine partie, le témoin n'est pas relu
    TOILES.jeteeA = -1e9; TOILES.temoin.width = 160; TOILES.verif = 0; toilesTic(false); ok(TOILES.n === n0, 'en pleine partie : pas de relecture');
    // les images neuves se vident encore, deux fois de suite : la suite au processeur
    const t0 = performance.now; let plus = 0; performance.now = () => t0.call(performance) + plus; TOILES.echecs = 0; TOILES.cpu = false;
    for(let i = 0; i < 3; i++){ plus += 1600; TOILES.jeter = true; toilesTic(true); toilesTic(true); }
    ok(TOILES.cpu, 'deux rechutes : toiles au processeur'); ok(TOILES.temoin.getContext('2d').getContextAttributes().willReadFrequently === true, 'les toiles neuves le demandent bien');
    pose(3); performance.now = t0;
    return o;
  }));
  console.log(out.join('\n')); console.log((errs.length ? 'FAIL ' : 'PASS ') + 'aucune erreur JavaScript ' + errs.slice(0, 3).join(' | '));
  await b.close(); process.exit(errs.length || out.some(l => l.startsWith('FAIL')) ? 1 : 0);
})();
