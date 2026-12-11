// Éditeur de niveaux (editor/editor.html + dist/editeur_moteur.html) : ouverture, édition à la souris, renumérotation
// des ennemis, annuler / rétablir, validateur, aller-retour sans perte, test dans le vrai moteur (F5, Échap), une seule
// boucle d'animation ensuite, la vraie sauvegarde (platformer_save_v2) intacte, et le pont absent du jeu.
// Captures dans perso/editeur/captures/ (vue d'ensemble, sélection + inspecteur, validateur, test).
// Prérequis : node outils/build.js && node outils/build.js --editeur
// Usage : node outils/tests/tests_editeur.js
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), url = require('url');
const ROOT = path.resolve(__dirname, '../..');
const EDITOR = url.pathToFileURL(path.join(ROOT, 'editor', 'editor.html')).href;
// une copie figée (salle d'avant la v0.10) : les index vérifiés ici ne bougent plus quand la vraie salle est refaite
const ROOM = path.join(ROOT, 'outils', 'tests', 'donnees', 'editeur', '02-le-grand-arbre.json');
const CAP = path.join(ROOT, 'perso', 'editeur', 'captures');
(async () => {
  const out = [], ok = (c, m) => out.push((c ? 'PASS ' : 'FAIL ') + m);
  // ---- 0. le pont n'est que dans le moteur de l'éditeur
  const game = fs.readFileSync(path.join(ROOT, 'dist', 'aventure.html'), 'utf8');
  const eng = fs.readFileSync(path.join(ROOT, 'dist', 'editeur_moteur.html'), 'utf8');
  const order = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'ordre.json'), 'utf8'));
  ok(!/PONT_SCHEMA|pontSend|pontVueRender|aventure_editeur_v1/.test(game) && !order.some(f => /pont/.test(f)), 'dist/aventure.html ne contient pas le pont de l\'éditeur (ni src/ordre.json)');
  const demoF = path.join(ROOT, 'dist', 'demo.html');
  if(fs.existsSync(demoF)) ok(!/PONT_SCHEMA|pontSend/.test(fs.readFileSync(demoF, 'utf8')), 'dist/demo.html ne contient pas le pont');
  ok(/pontVueRender/.test(eng) && eng.includes("const SAVE_KEY = 'aventure_editeur_v1'") && !eng.includes("const SAVE_KEY = 'platformer_save_v2'"), 'dist/editeur_moteur.html : le pont et une clé de sauvegarde à part');

  fs.mkdirSync(CAP, {recursive:true});
  const b = await chromium.launch();
  const ctx = await b.newContext({viewport:{width:1600, height:900}, acceptDownloads:true});
  // une vraie manette est branchée sur le PC : on la cache ; on compte les requestAnimationFrame de chaque page
  await ctx.addInitScript(() => {
    Object.defineProperty(navigator, 'getGamepads', {configurable:true, value:() => [null, null, null, null]});
    const raf = window.requestAnimationFrame.bind(window);
    window.__rafPending = 0;
    window.requestAnimationFrame = cb => { window.__rafPending++; return raf(ts => { window.__rafPending--; cb(ts); }); };
  });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if(m.type() === 'error') errs.push(m.text()); });
  p.on('dialog', d => d.accept());
  // la vraie sauvegarde du joueur (même origine file:// que l'éditeur et son moteur) : un témoin
  await p.goto(EDITOR);
  const SENT = JSON.stringify({temoin:'ne pas toucher', bank:123, seen:{0:true}});
  await p.evaluate(s => { localStorage.setItem('platformer_save_v2', s); localStorage.removeItem('aventure_editeur_brouillon'); }, SENT);
  await p.reload();
  await p.waitForFunction(() => window.ED && ED.cat && ED.doc, null, {timeout:15000});
  ok(true, 'l\'éditeur s\'ouvre et reçoit le catalogue du moteur (' + await p.evaluate(() => ED.cat.bossModes.length + ' modes de boss, ' + Object.keys(ED.cat.npcs).length + ' personnages, ' + ED.cat.powerTypes.length + ' objets') + ')');
  const pal = await p.evaluate(() => ({n:ED.palette.length, boss:ED.palette.filter(t => t.l === 'boss').map(t => t.o.mode), npcs:ED.palette.filter(t => t.l === 'npcs').length}));
  ok(pal.n > 40 && pal.boss.includes('magpie') && pal.boss.includes('slime') && pal.npcs === 9, `palette : ${pal.n} éléments, boss ${pal.boss.join('/')}, ${pal.npcs} personnages (lus dans le moteur)`);

  // ---- 1. ouvrir le fichier, aller-retour sans perte
  const srcText = fs.readFileSync(ROOM, 'utf8');
  await p.setInputFiles('#fichier', ROOM);
  await p.waitForFunction(() => ED.doc && ED.doc.id === 's2-4-2');
  await p.waitForTimeout(400);
  ok(await p.evaluate(t => ED.texte() === t, srcText), 'Le Grand Arbre ouvert : le texte exporté est identique au fichier (notes et fins de ligne comprises)');
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#bExporter')]);
  const dlText = fs.readFileSync(await dl.path(), 'utf8');
  ok(dl.suggestedFilename() === '02-le-grand-arbre.json' && dlText === srcText, 'Exporter : fichier téléchargé identique octet pour octet (' + dlText.length + ' caractères)');
  ok(await p.evaluate(() => ED.alerts.filter(a => a.lvl === 'error').length === 0), 'validateur : aucune erreur sur la salle telle qu\'elle est');
  await p.evaluate(() => ED.vue.fit());
  await p.waitForTimeout(300);
  await p.screenshot({path:path.join(CAP, '1_vue_ensemble.png')});

  // outils : coordonnées écran d'un point du monde
  const box = await p.locator('#calque').boundingBox();
  const scr = async (wx, wy) => { const [x, y] = await p.evaluate(([a, c]) => ED.vue.toS(a, c), [wx, wy]); return [box.x + x, box.y + y]; };
  const drag = async (a, c, steps = 8) => { await p.mouse.move(a[0], a[1]); await p.mouse.down(); await p.mouse.move(c[0], c[1], {steps}); await p.mouse.up(); };
  const ons = () => p.evaluate(() => ED.doc.room.enemies.map(e => e.on));
  await p.evaluate(() => ED.vue.centerOn(400, 1100, 1));

  // ---- 2. placer une plateforme (outil Placer, glisser = rectangle)
  const n0 = await p.evaluate(() => ED.doc.room.platforms.length);
  await p.evaluate(() => ED.setTpl(ED.palette.find(t => t.label === 'Plateforme')));
  await drag(await scr(100, 1200), await scr(203, 1204));
  let pl = await p.evaluate(() => ED.doc.room.platforms.slice(-1)[0]);
  ok(await p.evaluate(() => ED.doc.room.platforms.length) === n0 + 1 && pl.x === 100 && pl.y === 1200 && pl.w === 100 && !('h' in pl), 'placer : une plateforme tracée à la souris, sur la grille de 10 px (' + JSON.stringify(pl) + ')');
  ok(JSON.stringify(await ons()) === '[5,9,10]', 'ajouter une plateforme (à la fin) ne change pas les liens des ennemis');

  // ---- 3. déplacer, redimensionner (outil Sélection)
  await p.keyboard.press('v');
  const last = n0;
  await drag(await scr(150, 1207), await scr(181, 1188));
  pl = await p.evaluate(i => ED.doc.room.platforms[i], last);
  ok(pl.x === 130 && pl.y === 1180, 'déplacer : la plateforme suit la souris, magnétisée (x 130, y 1180 : ' + pl.x + ', ' + pl.y + ')');
  await drag(await scr(230, 1187), await scr(262, 1187));
  pl = await p.evaluate(i => ED.doc.room.platforms[i], last);
  ok(pl.x === 130 && pl.w === 130, 'redimensionner : la poignée de droite allonge la plateforme (w ' + pl.w + ')');
  await p.screenshot({path:path.join(CAP, '2_selection_inspecteur.png')});
  const inspTxt = await p.locator('#insp').innerText();
  ok(/Plateforme #13/.test(inspTxt) && /solid/.test(inspTxt) && /crumble/.test(inspTxt), 'inspecteur : nom, index et propriétés réelles de la plateforme');

  // ---- 4. supprimer : les ennemis sont renumérotés (le bug classique de ce jeu)
  await p.evaluate(() => { ED.sel = [{l:'platforms', i:3}]; ED.selChanged(); });
  await p.keyboard.press('Delete');
  ok(JSON.stringify(await ons()) === '[4,8,9]', 'supprimer la plateforme 3 : les ennemis passent de 5, 9, 10 à ' + JSON.stringify(await ons()));
  await p.evaluate(() => { ED.sel = [{l:'platforms', i:4}]; ED.selChanged(); });
  await p.keyboard.press('Delete');
  ok(JSON.stringify(await ons()) === '[7,8]', 'supprimer la plateforme qui porte l\'ennemi 0 : il part avec elle, les autres suivent (' + JSON.stringify(await ons()) + ')');
  // réordonner : l'ennemi suit sa plateforme
  await p.evaluate(() => { ED.sel = [{l:'platforms', i:7}]; ED.selChanged(); });
  await p.keyboard.press('PageUp');
  ok(JSON.stringify(await ons()) === '[6,8]' && await p.evaluate(() => ED.sel[0].i === 6), 'réordonner (Page préc.) : la plateforme passe en 6, son ennemi la suit (' + JSON.stringify(await ons()) + ')');

  // ---- 5. annuler / rétablir
  for(let k = 0; k < 3; k++) await p.keyboard.press('Control+z');
  ok(JSON.stringify(await ons()) === '[5,9,10]' && await p.evaluate(() => ED.doc.room.platforms.length) === n0 + 1, 'Ctrl+Z (trois fois) : plateformes et ennemis comme avant');
  await p.keyboard.press('Control+y');
  ok(JSON.stringify(await ons()) === '[4,8,9]', 'Ctrl+Y : la suppression revient');
  for(let k = 0; k < 4; k++) await p.keyboard.press('Control+z');   // déplacement et redimensionnement annulés aussi
  for(let k = 0; k < 2; k++) await p.keyboard.press('Control+z');
  ok(await p.evaluate(t => ED.texte() === t, srcText), 'tout annulé : le texte est de nouveau identique au fichier');

  // ---- 5b. aimant des piques (v0.10.01) : collées au bord d'une plateforme proche, elles suivent la plateforme ; Alt = libre
  await p.evaluate(() => { ED.setTool('select'); ED.grid = 0; ED.sel = []; ED.selChanged(); ED.mutate(() => { ED.doc.room.platforms.push({x:200, y:1150, w:120}); }); ED.vue.centerOn(260, 1160, 2); });
  await p.waitForTimeout(100);
  const PI = await p.evaluate(() => ED.doc.room.platforms.length - 1), PH = await p.evaluate(() => ED.S.platformH);
  const spk = () => p.evaluate(() => ED.doc.room.spikes.slice(-1)[0]);
  const placeSpk = async (label, wx, wy, alt) => { await p.evaluate(l => ED.setTpl(ED.palette.find(t => t.label === l)), label); const [x, y] = await scr(wx, wy); await p.mouse.move(x, y); if(alt) await p.keyboard.down('Alt'); await p.mouse.down(); await p.mouse.up(); if(alt) await p.keyboard.up('Alt'); await p.waitForTimeout(60); };
  await placeSpk('Piques au plafond', 230, 1150 + PH + 6);
  let sp = await spk();
  ok(sp.down && sp.y === 1150 + PH && sp.x === 230, 'aimant : des piques du plafond posées 6 px sous une plateforme se collent à son dessous (y ' + sp.y + ', bas de la plateforme ' + (1150 + PH) + ')');
  await placeSpk('Piques au sol', 290, 1153);
  sp = await spk();
  ok(!sp.down && sp.y === 1150 && sp.x === 260, 'aimant : des piques au sol qui dépassent du bout se rangent dans la largeur de la plateforme (x ' + sp.x + ', y ' + sp.y + ')');
  await placeSpk('Piques au plafond', 230, 1150 + PH + 6, true);
  sp = await spk();
  ok(sp.y === 1150 + PH + 6, 'Alt pendant le geste : pas d\'aimant (y ' + sp.y + ')');
  ok(await p.evaluate(() => ED.validate().some(a => a.lvl === 'warn' && /à 6 px de Plateforme.*presque collées/.test(a.msg))), 'validateur : des piques à 6 px d\'une plateforme sont signalées (« presque collées »)');
  await p.keyboard.press('Control+z');
  await placeSpk('Piques côté gauche', 196, 1152);
  sp = await spk();
  ok(sp.side === 'left' && sp.x === 200 && sp.y === 1152, 'aimant : des piques de côté posées 4 px à côté se collent à la face de la plateforme (' + JSON.stringify(sp) + ')');
  await p.keyboard.press('Control+z');
  // la plateforme déplacée emmène ses piques collées
  await p.keyboard.press('v');
  await p.evaluate(i => { ED.sel = [{l:'platforms', i}]; ED.selChanged(); }, PI);
  await drag(await scr(212, 1150 + PH / 2), await scr(252, 1170 + PH / 2));
  const mv5 = await p.evaluate(i => ({pl:ED.doc.room.platforms[i], s:ED.doc.room.spikes.slice(-2)}), PI);
  ok(mv5.pl.x === 240 && mv5.pl.y === 1170 && mv5.s[0].x === 270 && mv5.s[0].y === 1170 + PH && mv5.s[1].x === 300 && mv5.s[1].y === 1170,
    'déplacer la plateforme : ses deux rangées de piques collées la suivent (' + JSON.stringify(mv5) + ')');
  // étirer la rangée du dessous : le bord tiré s'arrête au bout de la plateforme
  const si5 = await p.evaluate(() => ED.doc.room.spikes.length - 2);
  await p.evaluate(i => { ED.sel = [{l:'spikes', i}]; ED.selChanged(); }, si5);
  await drag(await scr(330, 1170 + PH + 6), await scr(365, 1170 + PH + 6));
  sp = await p.evaluate(i => ED.doc.room.spikes[i], si5);
  ok(sp.x === 270 && sp.x + sp.w === 360, 'étirer des piques collées : le bord s\'arrête au bout de la plateforme (x ' + sp.x + ', w ' + sp.w + ')');
  // déplacer des piques tout près : elles se recollent
  await drag(await scr(300, 1170 + PH + 6), await scr(300, 1170 + PH + 11));
  sp = await p.evaluate(i => ED.doc.room.spikes[i], si5);
  ok(sp.y === 1170 + PH, 'glisser des piques collées de 5 px vers le bas : elles restent collées (y ' + sp.y + ')');
  await p.evaluate(() => { ED.grid = 10; });
  for(let k = 0; k < 15 && !(await p.evaluate(t => ED.texte() === t, srcText)); k++) await p.keyboard.press('Control+z');
  ok(await p.evaluate(t => ED.texte() === t, srcText), 'aimant : tout annulé, la salle est revenue');

  // ---- 6. validateur : erreurs, clic = caméra centrée sur l'élément
  await p.evaluate(() => ED.mutate(() => { ED.doc.room.enemies[1].on = 99; ED.doc.room.start = {x:0, y:600}; }));
  await p.waitForTimeout(100);
  const al = await p.evaluate(() => ED.alerts.filter(a => a.lvl === 'error').map(a => a.msg));
  ok(al.some(m => /Ennemi #1.*aucune plateforme/.test(m)) && al.some(m => /départ est dans un bloc plein/.test(m)), 'validateur : ennemi sans plateforme et départ dans un mur détectés (' + al.length + ' erreurs)');
  ok((await p.locator('#bValid .err').innerText()) === String(al.length), 'indicateur de la barre : ' + al.length + ' erreurs');
  await p.evaluate(() => ED.vue.centerOn(400, 100, 1));
  await p.locator('#alertes li.error', {hasText:'départ est dans un bloc plein'}).click();
  const c = await p.evaluate(() => { const b = ED.box({l:'start'}); return {cx:ED.cam.x + ED.vue.w / 2 / ED.cam.z, cy:ED.cam.y + ED.vue.h / 2 / ED.cam.z, bx:b.x + b.w / 2, by:b.y + b.h / 2, sel:ED.sel[0] && ED.sel[0].l}; });
  ok(Math.abs(c.cx - c.bx) < 2 && Math.abs(c.cy - c.by) < 2 && c.sel === 'start', 'clic sur une alerte : la caméra se centre sur l\'élément et le sélectionne');
  await p.screenshot({path:path.join(CAP, '3_validateur.png')});
  await p.keyboard.press('Control+z');
  await p.waitForTimeout(150);
  const left = await p.evaluate(() => ED.alerts.filter(a => a.lvl === 'error').map(a => a.msg));
  ok(left.length === 0, 'Ctrl+Z : plus d\'erreur' + (left.length ? ' : ' + left.join(' | ') : ''));

  // ---- 7. ▶ tester (F5) : le vrai moteur, le joueur bouge ; Échap revient
  await p.evaluate(() => ED.vue.centerOn(300, 1200, 1));
  const camBefore = await p.evaluate(() => JSON.stringify(ED.cam));
  await p.evaluate(() => { ED.sel = [{l:'platforms', i:5}]; ED.selChanged(); });
  await p.locator('#calque').focus();
  await p.keyboard.press('F5');
  await p.waitForFunction(() => document.querySelector('#testCadre iframe'));
  const tf = () => p.frames().find(f => /pont=test/.test(f.url()));
  await p.waitForFunction(() => true);
  let f = null;
  for(let k = 0; k < 50 && !f; k++){ f = tf(); if(!f) await p.waitForTimeout(100); }
  await f.waitForFunction(() => typeof PONT !== 'undefined' && PONT.test && state === 'play', null, {timeout:10000});
  const st = await f.evaluate(() => ({room:room.name, x:player.x, y:player.y, sx:room.start.x}));
  ok(st.room === 'Le Grand Arbre' && Math.abs(st.x - st.sx) < 3, 'F5 : le test démarre dans le vrai moteur, XELIAX au départ (' + st.room + ', x ' + Math.round(st.x) + ')');
  await p.locator('#testCadre iframe').focus();
  await f.locator('canvas#game').focus();
  await p.keyboard.down('ArrowRight'); await p.waitForTimeout(700); await p.keyboard.up('ArrowRight');
  const x2 = await f.evaluate(() => player.x);
  ok(x2 > st.x + 40, 'pendant le test, XELIAX court vers la droite au clavier (x ' + Math.round(st.x) + ' → ' + Math.round(x2) + ')');
  await p.keyboard.press('r');
  await p.waitForTimeout(150);
  ok(Math.abs(await f.evaluate(() => player.x) - st.sx) < 3, 'R : le test recommence au départ');
  await p.screenshot({path:path.join(CAP, '4_mode_test.png')});
  ok(await f.evaluate(s => localStorage.getItem('platformer_save_v2') === s, SENT), 'le moteur de test voit la même mémoire locale (le témoin est bien partagé)');
  await p.keyboard.press('Escape');
  await p.waitForFunction(() => !document.querySelector('#testCadre iframe'));
  await p.waitForTimeout(300);
  ok(!p.frames().some(fr => /pont=test/.test(fr.url())) && p.frames().length === 2, 'Échap : l\'iframe de test est détruite (il reste l\'éditeur et la vue)');
  const after = await p.evaluate(() => ({cam:JSON.stringify(ED.cam), sel:JSON.stringify(ED.sel), hidden:document.getElementById('test').hidden}));
  ok(after.cam === camBefore && after.sel === '[{"l":"platforms","i":5}]' && after.hidden, 'retour à l\'édition au même endroit (caméra et sélection gardées)');
  const vue = p.frames().find(fr => /pont=vue/.test(fr.url()));
  const raf = {page:await p.evaluate(() => window.__rafPending), vue:await vue.evaluate(() => window.__rafPending)};
  ok(raf.page <= 1 && raf.vue <= 1, 'une seule boucle d\'animation par page après le test (éditeur ' + raf.page + ', vue ' + raf.vue + ')');
  ok(await p.evaluate(s => localStorage.getItem('platformer_save_v2') === s, SENT), 'la vraie sauvegarde (platformer_save_v2) n\'a pas changé');
  // depuis le curseur (Maj+F5)
  await p.mouse.move(...await scr(500, 960));
  await p.keyboard.press('Shift+F5');
  f = null; for(let k = 0; k < 50 && !f; k++){ f = tf(); if(!f) await p.waitForTimeout(100); }
  await f.waitForFunction(() => typeof PONT !== 'undefined' && PONT.test && state === 'play', null, {timeout:10000});
  const pc = await f.evaluate(() => ({x:player.x, y:player.y}));
  ok(Math.abs(pc.x + 11 - 500) < 4 && Math.abs(pc.y + 14 - 960) < 50, 'Maj+F5 : le test part du curseur (x ' + Math.round(pc.x) + ', y ' + Math.round(pc.y) + ')');
  await p.click('#bStop');
  await p.waitForFunction(() => !document.querySelector('#testCadre iframe'));
  ok(await p.evaluate(s => localStorage.getItem('platformer_save_v2') === s, SENT), '« Arrêter le test » : la vraie sauvegarde est toujours intacte');

  // ---- 8. brouillon automatique
  await p.evaluate(() => ED.mutate(() => { ED.doc.room.name = 'Le Grand Arbre (brouillon)'; }));
  await p.waitForTimeout(1200);
  await p.reload();
  await p.waitForFunction(() => window.ED && ED.cat && ED.doc, null, {timeout:15000});
  ok(await p.evaluate(() => ED.doc.room.name === 'Le Grand Arbre (brouillon)' && ED.isDirty()), 'brouillon : la salle modifiée revient après un rechargement');

  // ---- 9. v64 : mécanismes (palette « Mécanismes », liens, validateur, route2, vue et test dans le moteur)
  await p.evaluate(() => { ED.openDoc(ED.newDoc('s1-3', 'Essai mécanismes', '99-essai-mecanismes', 99), null, null, {savedText:''}); ED.vue.fit(); });
  await p.waitForTimeout(300);
  const pal2 = await p.evaluate(() => ED.palette.filter(t => ['pulley', 'herse', 'bridge', 'plate', 'target', 'pour'].includes(t.ic)).map(t => t.label));
  ok(pal2.length >= 9 && pal2.includes('Contrepoids (paire)') && pal2.includes('Herse + dalle') && pal2.includes('Pont-levis + cible'), 'palette « Mécanismes » : ' + pal2.length + ' modèles (' + pal2.slice(0, 3).join(', ') + '…)');
  const box2 = await p.locator('#calque').boundingBox();
  const scr2 = async (wx, wy) => { const [x, y] = await p.evaluate(([a, c]) => ED.vue.toS(a, c), [wx, wy]); return [box2.x + x, box2.y + y]; };
  const place = async (label, wx, wy) => { await p.evaluate(l => ED.setTpl(ED.palette.find(t => t.label === l)), label); const [x, y] = await scr2(wx, wy); await p.mouse.click(x, y); await p.waitForTimeout(60); };
  await place('Herse + dalle', 200, 336);
  await place('Pont-levis + cible', 360, 250);
  await place('Contrepoids (paire)', 40, 200);
  await place('Mâchicoulis (coulée de lave)', 470, 60);
  await place('Dalle-bouton minutée (4 s)', 100, 338);
  let R = await p.evaluate(() => ED.clone(ED.doc.room));
  ok(R.plates.length === 2 && R.plates[0].link === 'a' && R.plates[0].y === 340 && R.walls[0].herse === 'a' && R.walls[0].y + R.walls[0].h === 340,
    'Herse + dalle : la dalle se pose sur le sol (y 340), la herse porte le même lien « a » (' + JSON.stringify(R.plates[0]) + ' / ' + JSON.stringify(R.walls[0]) + ')');
  ok(R.platforms.some(q => q.bridge === 'left' && q.link === 'b') && R.targets.length === 1 && R.targets[0].link === 'b', 'Pont-levis + cible : un lien nouveau « b » pour la paire');
  const pul = R.platforms.filter(q => q.pulley);
  ok(pul.length === 2 && pul[0].pulley === pul[1].pulley && pul[0].drop === 90, 'Contrepoids (paire) : deux plateformes du même nom « ' + (pul[0] || {}).pulley + ' », posées d\'un coup');
  ok(R.pours.length === 1 && R.pours[0].y + R.pours[0].h === 340, 'Mâchicoulis : la coulée va jusqu\'au sol (y ' + R.pours[0].y + ', h ' + R.pours[0].h + ')');
  ok(R.plates[1].link === 'b' && R.plates[1].time === 240, 'une dalle seule rejoint le dernier lien de la salle (« ' + R.plates[1].link + ' »)');
  let al2 = await p.evaluate(() => ED.validate().filter(a => a.lvl === 'error').map(a => a.msg));
  ok(al2.length === 0, 'validateur : aucune erreur sur les mécanismes bien reliés' + (al2.length ? ' : ' + al2.join(' | ') : ''));
  const soft = await p.evaluate(() => ED.alerts.filter(a => a.lvl === 'info' && /maçonnerie/.test(a.msg)).length);
  ok(soft === 1, 'validateur : herse sans maçonnerie au-dessus = remarque douce');
  const chk = async (fn, re, lvl) => { await p.evaluate(fn); const a = await p.evaluate(() => ED.validate().map(x => x.lvl + ' ' + x.msg)); await p.keyboard.press('Control+z'); return a.some(m => m.startsWith(lvl) && re.test(m)); };
  await p.locator('#calque').focus();
  ok(await chk(() => ED.mutate(() => { ED.doc.room.plates.splice(0, 1); }), /Herse.*aucun interrupteur.*« a »/, 'error'), 'validateur : herse dont le lien n\'a plus d\'interrupteur = erreur');
  ok(await chk(() => ED.mutate(() => { ED.doc.room.walls.splice(0, 1); }), /Dalle-bouton.*n'ouvre rien/, 'warn'), 'validateur : dalle dont le lien n\'ouvre rien = avertissement');
  ok(await chk(() => ED.mutate(() => { ED.doc.room.platforms.push({x:500, y:150, w:40, pulley:'a'}); }), /exactement 2/, 'error'), 'validateur : contrepoids à 3 plateformes = erreur');
  ok(await chk(() => ED.mutate(() => { ED.doc.room.pours[0].h = 100; }), /ne touche aucun sol/, 'warn'), 'validateur : coulée qui ne touche aucun sol = avertissement');
  ok(await p.evaluate(() => ED.doc.room.plates.length === 2 && ED.doc.room.pours[0].h === 280), 'Ctrl+Z après chaque essai : la salle est revenue');
  // redimensionner une dalle (poignée de droite), allonger une coulée (poignée du bas), déplacer une cible
  await p.evaluate(() => { ED.setTool('select'); ED.sel = [{l:'plates', i:0}]; ED.selChanged(); });
  await drag(await scr2(220, 336), await scr2(240, 336));
  ok(await p.evaluate(() => ED.doc.room.plates[0].w) === 60, 'redimensionner une dalle-bouton : w ' + await p.evaluate(() => ED.doc.room.plates[0].w));
  await p.evaluate(() => { ED.sel = [{l:'pours', i:0}]; ED.selChanged(); });
  const pb = await p.evaluate(() => ED.box({l:'pours', i:0}));
  await drag(await scr2(pb.x + pb.w / 2, pb.y), await scr2(pb.x + pb.w / 2, pb.y + 20));
  R = await p.evaluate(() => ED.clone(ED.doc.room));
  ok(R.pours[0].y === 80 && R.pours[0].h === 260, 'poignée du haut d\'un mâchicoulis : le bec descend, la coulée garde son bas (y ' + R.pours[0].y + ', h ' + R.pours[0].h + ')');
  const tg = R.targets[0];
  await drag(await scr2(tg.x, tg.y), await scr2(tg.x + 20, tg.y - 30));
  R = await p.evaluate(() => ED.clone(ED.doc.room));
  ok(R.targets[0].x === tg.x + 20 && R.targets[0].y === tg.y - 30, 'déplacer une cible à la souris (' + R.targets[0].x + ', ' + R.targets[0].y + ')');
  const txt = await p.evaluate(() => ED.texte());
  ok(/"plates": \[\n    \{"x": /.test(txt) && /"pours": \[\n    \{/.test(txt) && txt.indexOf('"coins"') < txt.indexOf('"plates"') || !/"coins"/.test(txt), 'export : une dalle, une cible, une coulée par ligne, comme les autres listes');
  await p.evaluate(() => { ED.sel = [{l:'walls', i:0}]; ED.selChanged(); });
  await p.waitForTimeout(400);
  const vue2 = p.frames().find(fr => /pont=vue/.test(fr.url()));
  const mv = await vue2.evaluate(() => ({ok:PONT.ok, err:PONT.err, plates:MECH.plates.length, targets:MECH.targets.length, pours:MECH.pours.length, pairs:MECH.pairs.length, herse:platforms.filter(q => q.herse).length}));
  ok(mv.ok && !mv.err && mv.plates === 2 && mv.targets === 1 && mv.pours === 1 && mv.pairs === 1 && mv.herse === 1, 'la vue (vrai moteur) dessine les mécanismes : ' + JSON.stringify(mv));
  ok((await p.locator('#insp').innerText()).includes('Ouvert par'), 'inspecteur d\'une herse : « Ouvert par » la dalle de même lien');
  await p.screenshot({path:path.join(CAP, '5_mecanismes.png')});
  // route2 : ne plante pas, dit « non simulé »
  await p.click('#bRoute');
  await p.waitForFunction(() => ED.routeMsg && !/cherche/.test(ED.routeMsg.msg), null, {timeout:120000});
  const rm = await p.evaluate(() => ED.routeMsg);
  ok(/non simulés/.test(rm.msg) && rm.lvl !== 'warn', 'route2 : pas d\'erreur, « mécanismes non simulés » dans le message (' + rm.lvl + ')');
  // ▶ tester : les mécanismes sont dans le vrai jeu
  await p.locator('#calque').focus();
  await p.keyboard.press('F5');
  let f2 = null; for(let k = 0; k < 50 && !f2; k++){ f2 = p.frames().find(fr => /pont=test/.test(fr.url())); if(!f2) await p.waitForTimeout(100); }
  await f2.waitForFunction(() => typeof PONT !== 'undefined' && PONT.test && state === 'play', null, {timeout:10000});
  await p.waitForTimeout(300);
  const mt = await f2.evaluate(() => ({plates:MECH.plates.length, pairs:MECH.pairs.length, pours:MECH.pours.length, t:MECH.t}));
  ok(mt.plates === 2 && mt.pairs === 1 && mt.pours === 1 && mt.t > 5, 'F5 : les mécanismes marchent dans le test (' + JSON.stringify(mt) + ')');
  await p.keyboard.press('Escape');
  await p.waitForFunction(() => !document.querySelector('#testCadre iframe'));
  ok(errs.length === 0, 'aucune erreur JavaScript' + (errs.length ? ' : ' + errs.join(' | ') : ''));
  await p.evaluate(() => localStorage.removeItem('aventure_editeur_brouillon'));
  await b.close();
  console.log(out.join('\n'));
  const fails = out.filter(l => l.startsWith('FAIL')).length;
  console.log(fails ? fails + ' ÉCHEC(S)' : 'TOUT PASSE (' + out.length + ')');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
