// v64 : le coin de XELIAX (état 'pet') en plan rapproché : toutes les fonctions d'avant (nourrir, caresser, chatouiller,
// téléphone, lampe, fenêtre, étagère, Retour) et leurs zones cliquables, le regard qui suit la souris, la touche à
// l'endroit touché, le décor cuit une seule fois, aucune erreur.
// usage : node outils/tests/tests_coin.js (après node outils/build.js)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({viewport:{width:1280, height:720}});
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(require('url').pathToFileURL(process.env.GAME || require('path').resolve(__dirname, '../../dist/aventure.html')).href + '?skipIntro=1');
  await p.waitForTimeout(700);
  const out = await p.evaluate(() => {
    const o = [], ok = (c, m) => o.push((c ? 'PASS ' : 'FAIL ') + m);
    const run = n => { for(let i = 0; i < n; i++){ step(); render(1); } };
    save.food = {ficelle:true, croissant:true, olive:true, piment:true, brocoli:true}; save.bank = 500;
    toMenu(); fade = 0; fadeDir = 0; run(20);
    openPet(); fade = 0; fadeDir = 0; ok(state === 'pet', 'le coin s\'ouvre');
    run(5);
    ok(PET.s >= 7 && PET.s <= 8 && PET.y - 45 > PET_COUNTER && PET_COUNTER < PET.y - 8 * PET.s, 'plan rapproché, un peu reculé : XELIAX à l\'échelle ' + PET.s + ', pieds cachés par le comptoir, même quand il saute');
    const feed = (i, n = 120) => { petGive(i); run(n); };
    pet.full = 0; pet.after = [];
    feed(0); ok(pet.full === 1, 'ficelle mangée : ventre 1');
    feed(1); feed(2); ok(pet.full === 3, 'baguette + croissant : ventre 3');
    feed(3, 90); ok(pet.parts.some(q => q.type === 'pit'), 'olive : il crache le noyau');
    const pit = pet.parts.find(q => q.type === 'pit'); run(80);
    ok(!pit || pit.y <= PET_FLOOR + 0.01, 'le noyau retombe sur le comptoir (y ' + (pit && pit.y.toFixed(0)) + ')');
    feed(4, 70); ok(pet.spicy > 0, 'piment : ça pique');
    feed(6, 90); ok(pet.spicy === 0, 'l\'eau calme le piment');
    const before = pet.full; feed(5, 60); ok(pet.full === before, 'brocoli refusé');
    pet.full = 5; feed(0, 70); ok(pet.full === 5, 'ventre plein : il refuse même la ficelle');
    pet.full = 0; pet.ev = null; pet.after = []; run(120);
    // zones du corps, au point touché
    const ex = PET.x - 3.6 * PET.s, ey = PET.y + pet.hy - 24.3 * PET.s;
    pet.crossT = 0; pet.taps = []; petPointer(ex, ey); step();
    ok(pet.bubble && [...PET_LINES.eye, ...PET_LINES.eye2, ...PET_LINES.hicScare].map(frTypo).includes(pet.bubble.text), 'un doigt dans l\'œil');
    ok(pet.poke && Math.abs(pet.poke.x - ex) < 1 && pet.lookAt && Math.abs(pet.lookAt.y - ey) < 1, 'il regarde l\'endroit touché, la marque est au bon endroit');
    run(160); pet.taps = []; pet.crossT = 0;
    petPointer(PET.x, PET.y + pet.hy - 14 * PET.s); step();
    ok(pet.bubble && [...PET_LINES.tickle, ...PET_LINES.tickleMax].map(frTypo).includes(pet.bubble.text), 'chatouilles sur le ventre');
    run(160); pet.taps = []; pet.crossT = 0;
    petPointer(PET.x, PET.y + pet.hy - 31 * PET.s); step();
    ok(pet.parts.some(q => q.type === 'heart'), 'caresse sur la tête : des cœurs');
    for(let i = 0; i < 8; i++){ petPointer(PET.x, PET.y + pet.hy - 14 * PET.s); step(); }
    ok(pet.crossT > 0, 'trop de chatouilles : il boude');
    pet.crossT = 0; pet.taps = []; run(200);
    // sous le bord du comptoir : on ne touche plus XELIAX (les aliments sont là)
    const t0 = pet.lastTouchF; petPointer(PET.x + 140, PET_COUNTER + 6); step();
    ok(pet.lastTouchF === t0, 'le comptoir cache le bas de XELIAX : rien à toucher dessous');
    // le décor : fenêtre, étagère, lampe
    pet.ev = null; petPointer(PET_WIN.x + 40, PET_WIN.y + 40); step();
    ok(pet.lookAt && pet.lookAt.x < PET.x && pet.bubble, 'clic sur la fenêtre (à gauche) : il la regarde et en parle');
    run(130); petPointer(PET_SHELF.x + 60, PET_SHELF.y + 20); step();
    ok(pet.shelfN >= 1 || pet.shelfGone > 0, 'clic sur l\'étagère à pain (à droite)');
    run(100); petPointer(PET_LAMP.x, 50); step();
    ok(pet.dark, 'clic sur la lampe : éteinte'); run(40); render(1);
    petPointer(PET_LAMP.x, 50); step(); ok(!pet.dark, 'rallumée'); run(40);
    // regard qui suit la souris
    pet.ev = null; pet.look = null; pet.lookAt = null; pet.flight = null; pet.eating = null; pet.phone = null;
    menu.mx = 600; menu.my = 120; run(40);
    const eR = pet.hero.eyes[0].x; menu.mx = 40; menu.my = 120; run(40);
    ok(eR > 0.3 && pet.hero.eyes[0].x < -0.3, 'ses yeux suivent la souris (' + eR.toFixed(2) + ' → ' + pet.hero.eyes[0].x.toFixed(2) + ')');
    // téléphone (carte du plateau) et un aliment au clic
    pet.after = []; pet.bubble = null;
    const ti = FOODS.findIndex(f => f.phone);
    petPointer(trayX(ti) + TRAY.w / 2, TRAY.y + TRAY.h / 2); run(40);
    ok(pet.phone && pet.phone.stage === 'listen', 'clic sur le téléphone : il décroche');
    petPointer(trayX(ti) + TRAY.w / 2, TRAY.y + TRAY.h / 2); run(130); ok(pet.phone && pet.phone.stage === 'listen', 'il répond à la question');
    pet.phone = null; pet.after = [];
    petPointer(trayX(1) + 10, TRAY.y + 10); ok(!!pet.flight && pet.flight.f.id === 'pain', 'clic sur la baguette : elle vole vers sa bouche'); run(100);
    // le décor n'est cuit qu'une fois
    const L = BAKED_BACKS.get('coin'), k = L && L.key; let cuit = 0; const pbs = drawPetBackSharp; drawPetBackSharp = l => { cuit++; pbs(l); }; run(60); drawPetBackSharp = pbs;
    ok(L && L.key === k && !cuit, 'décor cuit une fois (image \'coin\' inchangée en 60 images)');
    // entre deux pas du jeu, rien n’est redessiné (écrans à plus de 60 Hz)
    let dessins = 0; const dh = drawHero; drawHero = (...a) => { dessins++; dh(...a); };
    render(0.2); render(0.5); render(0.8); const vide = dessins; step(); render(1); drawHero = dh;
    ok(vide === 0 && dessins === 1, 'même pas du jeu : pas redessiné ; pas suivant : redessiné une fois');
    // Fantôme : posé d'un seul bloc (dessiné opaque dans sa toile), sans nouvelle toile à chaque image
    SET.skin = 'fantome'; applySettings(); pet.ev = null; pet.bubble = null; pet.after = []; pet.nextEv = 1e9; run(5); let neuves = 0; const ce = document.createElement; document.createElement = function(t){ if(t === 'canvas') neuves++; return ce.apply(document, arguments); };
    run(60); delete document.createElement;
    const px = PET_LUI.g.getImageData(PET_LUI.c.width * 0.29, 0, 1, PET_LUI.c.height).data; let plein = 0; for(let i = 3; i < px.length; i += 4) if(px[i] === 255) plein++;
    ok(!neuves && plein > 20, 'Fantôme : opaque dans sa toile (' + plein + ' px), aucune toile neuve en 60 images');
    // Retour
    const bk = pet.back; petPointer(bk.x + 10, 20); run(80);
    ok(state === 'title', 'Retour : on revient au menu');
    return o;
  });
  out.push((errs.length ? 'FAIL ' : 'PASS ') + 'aucune erreur JavaScript' + (errs.length ? ' : ' + errs.join(' | ') : ''));
  console.log(out.join('\n'));
  const f = out.filter(l => l.startsWith('FAIL')).length;
  console.log(f ? f + ' ÉCHEC(S)' : 'TOUT PASSE (' + out.length + ')');
  await b.close(); process.exit(f ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
