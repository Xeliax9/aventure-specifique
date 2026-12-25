// v64 : les bruitages sont de vrais sons libres (src/sons/*.mp3, intégrés en base64 par le build, 01b_son.js) :
// - chaque recette de outils/sons/choix.json a son fichier src/sons/<nom>.mp3, et chaque fichier a une ligne dans LICENCES.md ;
// - chaque SFX du jeu a son son intégré (directement ou par une variante) et un volume (SON_VOL) ;
// - chaque son intégré se décode (AudioContext du navigateur), dure entre 20 ms et 2 s, sans blanc au début ;
// - SFX.nom() joue l'échantillon (AudioBufferSourceNode), pas d'oscillateur ;
// - repli : un son retiré (ou qui n'a pas pu être décodé) → l'ancien son fabriqué par le code ;
// - son coupé (« Effets sonores ») : rien n'est joué ; aucune erreur JS ;
// - la voix est là par défaut : joueur neuf, sauvegardes d'avant (rallumée une fois), « non » choisi ensuite gardé (aussi à la
//   remise à zéro de la 1.0.0), et elle s'entend dès la première partie, avec de vraies touches.
// usage : node outils/tests/tests_sons.js (après node outils/build.js) ; GAME=dist/demo.html pour la démo
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '../..');
const res = [];
const ok = (c, m) => res.push((c ? 'PASS ' : 'FAIL ') + m);

// ---- côté fichiers
const {sons} = JSON.parse(fs.readFileSync(path.join(ROOT, 'outils/sons/choix.json'), 'utf8'));
const lic = fs.readFileSync(path.join(ROOT, 'src/sons/LICENCES.md'), 'utf8') + fs.readFileSync(path.join(ROOT, 'src/sons/VOIX.md'), 'utf8');
const files = fs.readdirSync(path.join(ROOT, 'src/sons')).filter(f => f.endsWith('.mp3'));
const missing = Object.keys(sons).filter(n => !files.includes(n + '.mp3'));
ok(!missing.length, `chaque recette a son fichier src/sons/<nom>.mp3 (${files.length} fichiers)` + (missing.length ? ' — manquent : ' + missing.join(', ') : ''));
const noLic = files.map(f => f.slice(0, -4)).filter(n => !lic.includes(`| ${n} |`));
ok(!noLic.length, 'chaque fichier a sa ligne dans src/sons/LICENCES.md' + (noLic.length ? ' — manquent : ' + noLic.join(', ') : ''));
const total = files.reduce((s, f) => s + fs.statSync(path.join(ROOT, 'src/sons', f)).size, 0);
ok(total < 1.5 * 1024 * 1024, `poids total des sons raisonnable : ${(total / 1024).toFixed(0)} Ko (< 1,5 Mo)`);

(async () => {
  const b = await chromium.launch(); const p = await b.newPage({viewport:{width:1280, height:720}});
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(require('url').pathToFileURL(process.env.GAME || path.join(ROOT, 'dist/aventure.html')).href + '?skipIntro=1');
  await p.waitForTimeout(600);
  await p.mouse.click(640, 360);   // premier geste : le son démarre
  await p.waitForTimeout(200);
  const out = await p.evaluate(async () => {
    const o = []; const ok = (c, m) => o.push((c ? 'PASS ' : 'FAIL ') + m);
    initAudio();
    ok(!!ac && !!AU.sfx, 'le son démarre au premier geste');
    ok(SONS_B64 && Object.keys(SONS_B64).length > 0, `sons intégrés au fichier : ${SONS_B64 ? Object.keys(SONS_B64).length : 0}`);
    // attendre la fin des décodages
    for(let i = 0; i < 100 && (SND.wait > 0 || !SND.started); i++) await new Promise(r => setTimeout(r, 50));
    const names = Object.keys(SONS_B64 || {});
    const bad = names.filter(k => SND.bad[k] || !SND.buf[k]);
    ok(SND.started && SND.wait === 0 && !bad.length, 'chaque son intégré se décode' + (bad.length ? ' — en échec : ' + bad.join(', ') : ''));
    // durée la plus longue permise, réplique par réplique (secondes) : un cri reste un cri
    const VOIX_MAX = {saut:0.8, coup:0.8, couleur:0.8, telOui:0.8, telNon:0.8, telHesite:1.2, telBeurk:1, lave:1.4, touche:2.1, ficelle:4.6, oiseau:2.8, etoiles:9};
    const maxi = k => k.startsWith('voix_') ? VOIX_MAX[k.slice(5).replace(/\d+$/, '')] || 3.6 : 2.2;
    const odd = names.filter(k => SND.buf[k] && (SND.buf[k].duration < 0.02 || SND.buf[k].duration > maxi(k)));
    ok(!odd.length, 'durées entre 20 ms et 2 s (voix : le maximum de chaque moment)' + (odd.length ? ' — ' + odd.map(k => `${k} ${SND.buf[k].duration.toFixed(2)} s`).join(', ') : ''));
    const late = names.filter(k => (SND.off[k] || 0) > 0.03);
    ok(!late.length, 'aucun blanc au début (départ au premier vrai son, ≤ 30 ms de retard du codeur)' + (late.length ? ' — ' + late.join(', ') : ''));
    const loud = names.filter(k => { const d = SND.buf[k] && SND.buf[k].getChannelData(0); if(!d) return false; let pk = 0; for(const v of d) pk = Math.max(pk, Math.abs(v)); return pk < 0.2 || pk > 1.05; });
    ok(!loud.length, 'niveaux égalisés (crête entre 0,2 et 1)' + (loud.length ? ' — ' + loud.join(', ') : ''));
    // chaque SFX a son son (directement ou par une variante) et un volume
    const args = {dashDiag:true, gravity:-1, heart:2, tic:true, planche:true};
    // les bruits de la scène de la ficelle (05c) sont composés dans le code, calés sur l'image : pas d'échantillon
    const COMPOSES = new Set(['finCoeur', 'finTension', 'finChoc', 'finTriste']);
    const unmapped = Object.keys(SFX_SYN).filter(k => { if(COMPOSES.has(k)) return false; const v = SON_VAR[k] ? SON_VAR[k](args[k])[0] : k; return !SONS_B64[v] || !SON_VOL[v]; });
    ok(!unmapped.length, `chaque SFX (${Object.keys(SFX).length}) a un vrai son et un volume` + (unmapped.length ? ' — manquent : ' + unmapped.join(', ') : ''));
    const unused = names.filter(k => !k.startsWith('voix_') && !Object.keys(SFX_SYN).some(s => (SON_VAR[s] ? SON_VAR[s](args[s])[0] : s) === k));
    ok(!unused.length, 'chaque son intégré sert' + (unused.length ? ' — inutilisés : ' + unused.join(', ') : ''));
    // compter ce qui est créé : échantillons (BufferSource) ou anciens sons (oscillateurs)
    // (les anciens sons créent aussi des BufferSource : le bruit blanc AU.noise ; on ne compte que les vrais échantillons)
    let made = [], osc = 0; const cs = ac.createBufferSource.bind(ac), co = ac.createOscillator.bind(ac);
    ac.createBufferSource = () => { const s = cs(); made.push(s); return s; };
    ac.createOscillator = () => { osc++; return co(); };
    const play = k => { made = []; osc = 0; SFX[k](args[k]); return {src:made.filter(s => s.buffer && s.buffer !== AU.noise).length, osc:osc + made.filter(s => s.buffer === AU.noise).length}; };
    muted = false; if(!(VOL > 0)) VOL = 1;
    const muets = [...COMPOSES].filter(k => { try{ return play(k).osc === 0; }catch(e){ return true; } });
    ok(!muets.length, 'les bruits composés sonnent' + (muets.length ? ' — ' + muets.join(', ') : ''));
    const viaOsc = Object.keys(SFX).filter(k => { if(COMPOSES.has(k)) return false; const r = play(k); return r.src !== 1 || r.osc !== 0; });
    ok(!viaOsc.length, 'SFX.nom() joue le vrai son (une source, aucun oscillateur)' + (viaOsc.length ? ' — ' + viaOsc.join(', ') : ''));
    // repli : un son retiré → l'ancien son du code
    const keep = SND.buf.jump; delete SND.buf.jump;
    const r1 = play('jump'); SND.buf.jump = keep;
    ok(r1.osc > 0 && r1.src === 0, `repli : sans le fichier, SFX.jump() joue l'ancien son (${r1.osc} oscillateurs)`);
    const keepD = SND.buf.dash; delete SND.buf.dash;
    const r2 = play('dashDiag'); SND.buf.dash = keepD;
    ok(r2.osc > 0 && r2.src === 0, 'repli d’une variante : sans dash.mp3, SFX.dashDiag() joue l’ancien son');
    const r3 = play('jump');
    ok(r3.src === 1 && r3.osc === 0, 'le son remis, il rejoue');
    // son coupé : rien
    muted = true; const r4 = play('coin'); const r5 = play('herseMonte'); muted = !SET.sound;
    ok(r4.src + r4.osc + r5.src + r5.osc === 0, '« Effets sonores » coupé : aucun bruitage');
    // variation : la hauteur change d'une fois à l'autre (sauf les petits airs)
    const rates = []; const cs2 = ac.createBufferSource; ac.createBufferSource = () => { const s = cs(); rates.push(s.playbackRate); return s; };
    for(let i = 0; i < 6; i++) SFX.jump();
    for(let i = 0; i < 3; i++) SFX.win();
    ac.createBufferSource = cs2;
    const jr = rates.slice(0, 6).map(r => r.value), wr = rates.slice(6).map(r => r.value);
    ok(new Set(jr.map(v => v.toFixed(4))).size > 1 && jr.every(v => v > 0.9 && v < 1.1), 'petite variation de hauteur à chaque saut (' + jr.map(v => v.toFixed(3)).join(' ') + ')');
    ok(wr.every(v => v === 1), 'les petits airs (victoire…) ne sont jamais désaccordés');
    ac.createBufferSource = cs; ac.createOscillator = co;
    return o;
  });
  res.push(...out);
  // ---- la voix de XELIAX (01d) : chaque moment déclenche la bonne réplique, dans le vrai moteur
  res.push(...await p.evaluate(() => {
    const o = []; const ok = (c, m) => o.push((c ? 'PASS ' : 'FAIL ') + m);
    let osc = 0; const co = ac.createOscillator.bind(ac); ac.createOscillator = () => { osc++; return co(); };
    const raz = () => { voixTais(); VOIX.quand = {}; VOIX.dernier = {}; VOIX.fin = 0; osc = 0; };
    const dits = () => Object.keys(VOIX.dernier).join(' ');
    const salle = (c, r) => { newRun(c); startChapter(c); loadRoom(c, r); cine = null; heartFill = null; bossDemo = null; fade = 0; fadeDir = 0; hitStop = 0; VOIX.debut = false; setState('play'); raz(); };
    const pas = (n, stop) => { for(let i = 0; i < n; i++){ if(stop && stop()) return i; step(); } return n; };
    const copie = JSON.stringify(save), voix0 = SET.voix;
    ok(SET.voix === true, 'la voix est allumée au départ');
    muted = false; SET.voix = true;
    const orphelines = Object.keys(SND.buf).filter(k => k.startsWith('voix_') && !VOIX_RANG[k.slice(5).replace(/\d+$/, '')]);
    ok(!orphelines.length && voixCles('saut').length === 5 && voixCles('coup').length === 3, 'chaque réplique a son moment ; 5 sauts, 3 « coup réussi »' + (orphelines.length ? ' — ' + orphelines : ''));
    // le téléphone : la voix dit ce qui est écrit, sans le petit son par-dessus
    const attendu = {'Oui.':'telOui', 'Non.':'telNon', 'Beurk…':'telBeurk', 'J\'hésite…':'telHesite'};
    const faux = [], vus = [];
    for(const A of [...PHONE_ANSWERS, ...PHONE_RARE]){
      raz(); pet.phone = {stage:'think', t:39, ans:A}; updatePhone();
      const veut = attendu[A.text] || ''; if(veut) vus.push(A.text);
      if(dits() !== veut || (veut ? osc > 0 : osc === 0) || !pet.bubble) faux.push(`${A.text} → ${dits() || 'petit son'}`);
    }
    ok(!faux.length && vus.length === 4, `téléphone : ${vus.join(' ')} disent leur réplique, les autres gardent le petit son` + (faux.length ? ' — ' + faux.join(', ') : ''));
    SET.voix = false; raz(); pet.phone = {stage:'think', t:39, ans:PHONE_ANSWERS[0]}; updatePhone();
    ok(!dits() && osc > 0, 'téléphone, voix coupée : le petit son'); SET.voix = true; pet.phone = null;
    // un monstre battu, un coup sur un boss
    salle(0, 0);
    let e = enemies.find(x => x.alive && !x.spiky) || null;
    if(!e){ for(let r = 0; r < CHAPTERS[0].rooms.length && !e; r++){ salle(0, r); e = enemies.find(x => x.alive && !x.spiky) || null; } }
    player.invuln = 0; player.x = e.x + e.w / 2 - player.w / 2; player.y = e.y - player.h - 3; player.vy = 6; player.onGround = false;
    pas(6, () => !e.alive);
    ok(!e.alive && dits() === 'coup', 'saut sur un petit monstre : « coup »' + (e.alive ? ' — toujours vivant' : ` (${dits()})`));
    const d1 = VOIX.dernier.coup; VOIX.src = null; VOIX.fin = 0; killFx(e); ok(VOIX.dernier.coup === d1 && !VOIX.src, 'un autre monstre aussitôt après : pas de nouvelle réplique');
    { const S = {}, noms = ['jump', 'flip', 'walljump']; let bruits = 0; for(const k of noms){ S[k] = SFX[k]; SFX[k] = () => { bruits++; }; }
      raz(); let cris = 0; for(const k of noms){ VOIX.dernier = {}; sonSaut(k); if(dits() === 'saut') cris++; }
      ok(cris === 3 && bruits === 0, `saut, double saut, saut de mur : sa voix seule, à chaque fois (${cris} cris, ${bruits} bruitages)`);
      raz(); SET.voix = false; for(const k of noms) sonSaut(k); SET.voix = true; ok(bruits === 3 && !dits(), 'voix coupée : les bruitages reviennent');
      for(const k of noms) SFX[k] = S[k]; }
    raz(); voixDit('coup'); { const c = VOIX.gain.gain.value; raz(); voixDit('saut'); ok(c < VOIX.gain.gain.value * 0.6, 'un monstre battu : sa voix est plus discrète que ses sauts'); }
    { const v0 = SET.vol, m0 = SET.volMus; SET.volMus = 0; applySettings(); const muet = musWant() === null, sons = sOn(); SET.volMus = m0; SET.vol = 0; applySettings(); const son0 = !sOn(), mus = musWant() !== null; SET.vol = v0; applySettings();
      ok(muet && sons && son0 && mus, 'deux volumes séparés : musique à 0, les sons restent ; sons à 0, la musique reste');
      ok(SET.vol === 6 && SET.volMus === 8 && VOL < VOLM, 'au départ, les sons sont moins forts que la musique'); }
    raz(); voixDit('coup'); ok(voixDit('saut') === true && VOIX.q === 'coup' && !!VOIX.src, 'un saut s\'entend par-dessus la réplique en cours, sans la couper');
    const cb = CHAPTERS.findIndex(c => c.rooms.some(r => r.boss)); salle(cb, CHAPTERS[cb].rooms.findIndex(r => r.boss)); boss.inv = 0; bossDamage();
    ok(dits() === 'coup', 'un coup réussi sur un boss : « coup »');
    // la lave : la course-poursuite, sa reprise, Le Grand Sommet
    const ra = CHAPTERS[STORY_END].rooms.findIndex(r => r.boss && r.boss.mode === 'ascent'); salle(STORY_END, ra);
    boss.hp = 0; boss.dying = 1;
    const quandLave = pas(400, () => 'lave' in VOIX.dernier), y0 = lavaY; pas(20);
    ok(quandLave < 200 && boss.dying && lavaY < y0, `course-poursuite : « la lave » quand elle se met à monter (image ${quandLave})`);
    raz(); restartPhase(false); fade = 0; fadeDir = 0; const rep = pas(400, () => 'lave' in VOIX.dernier); ok(rep < 200, 'à la reprise de la course-poursuite : encore');
    const bi = CHAPTERS.findIndex(c => c.rooms.some(r => r.lava) && c.bonus), br = CHAPTERS[bi].rooms.findIndex(r => r.lava);
    salle(bi, br); timerRunning = true; lavaDelay = 2; pas(4); ok('lave' in VOIX.dernier, 'Le Grand Sommet : « la lave » quand elle part');
    VOIX.src = null; VOIX.dernier = {}; lavaDelay = 2; pas(4); ok(!('lave' in VOIX.dernier), 'et pas répétée aussitôt');
    // la ficelle, puis la pie
    salle(STORY_END, ra); boss.alive = false; boss.dying = 0; startEscape(false); launch = null; startFinale();
    ok(dits() === 'ficelle' && !!steal, 'il attrape la ficelle : « la bonne ficelle aux olives »');
    ok(SND.buf.voix_ficelle1.duration * 60 < FIN.bring, 'elle est finie avant que la tension monte');
    pas(1000, () => finaleT >= FIN.snatch - 1); const avant = dits(); pas(40);
    ok(avant === 'ficelle' && VOIX.q === 'oiseau' && 'oiseau' in VOIX.dernier && steal.got, 'la pie vole la ficelle : « l\'oiseau, arrête ! », pas avant');
    // les trois étoiles
    const bilan = (trois, avant = trois) => { salle(0, 0); save.gems[0] = avant; save.allCoins[0] = avant; chGem = trois; chCoinsTotal = Math.max(1, chCoinsTotal); chCoins = trois ? chCoinsTotal : 0; chapterClear(); };
    bilan(true); const teaser = !!clearInfo.teaser; pas(100); const pendant = dits();
    pas(400, () => 'etoiles' in VOIX.dernier);
    ok(teaser && !pendant && dits() === 'etoiles' && !clearInfo.teaser && state === 'chapter', 'trois étoiles : la réplique attend les résultats (rien pendant l\'indice), à la place de « fin »');
    pas(60); const tient = !!VOIX.src; confirmAction(); pas(2);
    ok(tient && !VOIX.src, 'elle s\'arrête dès qu\'on quitte les résultats');
    fade = 0; fadeDir = 0; pendingAction = null;
    bilan(false); ok(dits() === 'fin', 'sans les trois étoiles : la réplique de fin d\'avant'); pas(400); ok(!('etoiles' in VOIX.dernier), 'et jamais celle des étoiles'); fade = 0; fadeDir = 0; pendingAction = null; bilan(false, true); pas(400); ok(!('etoiles' in VOIX.dernier), 'chapitre déjà complété, rejoué sans tout reprendre : pas « trois étoiles »');
    // avec la voix, un saut ne fait entendre que la voix : ni au départ, ni en retombant
    const bruits = []; const sauve = {}; for(const k of ['jump', 'flip', 'walljump', 'land']){ sauve[k] = SFX[k]; SFX[k] = () => bruits.push(k); }
    const saute = (double) => { salle(0, 0); enemies.length = 0; pas(90); bruits.length = 0; raz(); input.jumpHeld = true; input.jumpPressed = true; pas(12); if(double){ input.jumpPressed = true; pas(1); } pas(150, () => player.onGround); input.jumpHeld = false; return player.onGround; };
    SET.voix = true; const s1 = saute(false), b1 = bruits.join(' '), s2 = saute(true), b2 = bruits.join(' ');
    ok(s1 && s2 && !b1 && !b2 && dits() === 'saut', 'saut et double saut avec la voix : aucun bruitage, même à la réception' + (b1 || b2 ? ` — ${b1} / ${b2}` : ''));
    bruits.length = 0; player.y -= 150; player.onGround = false; player.vy = 0; player.coyote = 0; pas(150, () => player.onGround);
    ok(bruits.join(' ') === 'land', 'une chute sans avoir sauté garde son bruit (' + bruits.join(' ') + ')');
    SET.voix = false; saute(false); ok(bruits.join(' ') === 'jump land', 'voix coupée : les bruitages reviennent (' + bruits.join(' ') + ')');
    SET.voix = true; Object.assign(SFX, sauve);
    // le son coupé en pleine réplique
    raz(); voixDit('parle'); muted = true; step(); const coupe = !VOIX.src; const refuse = !voixDit('lave'); muted = false;
    ok(coupe && refuse, 'son coupé : la réplique en cours s\'arrête, aucune autre ne part');
    raz(); SET.voix = false; ok(!voixDit('ficelle') && !VOIX.src, 'voix coupée dans les Paramètres : rien');
    SET.voix = voix0; ac.createOscillator = co; for(const k in save) delete save[k]; Object.assign(save, JSON.parse(copie));
    return o;
  }));
  // le jeu tourne avec les sons : quelques secondes de jeu, sans erreur
  await p.evaluate(() => { newRun(0); startChapter(0); loadRoom(0, 0); fade = 0; fadeDir = 0; setState('play'); for(let i = 0; i < 240; i++){ input.right = i % 60 < 40; input.jumpPressed = i % 30 === 0; step(); } input.right = false; });
  ok(!errs.length, 'aucune erreur JS' + (errs.length ? ' : ' + errs.slice(0, 3).join(' | ') : ''));
  // ---- la voix est là par défaut, dans la version actuelle et en 1.0.0 (remise à zéro de la sauvegarde)
  const jeu = process.env.GAME || path.join(ROOT, 'dist/aventure.html');
  const v1 = path.join(ROOT, 'outils/tmp/sons_v1.html'); fs.mkdirSync(path.dirname(v1), {recursive:true});
  fs.writeFileSync(v1, fs.readFileSync(jeu, 'utf8').replace(/const VERSION = 'v[\d.]+'/, "const VERSION = 'v1.0.0'"));
  const ouvre = async (f, store) => {
    const ctx = await b.newContext({viewport:{width:1280, height:720}}), q = await ctx.newPage(); q.on('pageerror', e => errs.push(e.message));
    await q.addInitScript(() => { Object.defineProperty(navigator, 'getGamepads', {configurable:true, value:() => []}); });
    if(store) await q.addInitScript(s => { if(!sessionStorage.getItem('mis')){ localStorage.setItem('platformer_save_v2', s); sessionStorage.setItem('mis', '1'); } }, JSON.stringify(store));
    await q.goto(require('url').pathToFileURL(f).href + '?skipIntro=1'); await q.waitForTimeout(400);
    return [ctx, q];
  };
  const CAS = [['joueur neuf', null, true], ['sauvegarde v0.9.63', {unlocked:2, bestCh:[90000], settings:{vol:8, sound:true}}, true],
    ['ancien « non » d\'office', {settings:{vol:8, voix:false}}, true], ['« non » choisi', {resetV1:true, settings:{voix:false, voixV:1}}, false],
    ['« non » choisi, puis remise à zéro', {settings:{voix:false, voixV:1}}, false]];
  for(const [version, f] of [['actuelle', jeu], ['1.0.0', v1]]){
    const faux = [];
    for(const [nom, store, veut] of CAS){
      const [ctx, q] = await ouvre(f, store), a = await q.evaluate(() => SET.voix);
      await q.reload(); await q.waitForTimeout(400); const a2 = await q.evaluate(() => SET.voix);
      if(a !== veut || a2 !== veut) faux.push(`${nom} : ${a} puis ${a2}`);
      await ctx.close();
    }
    res.push((faux.length ? 'FAIL ' : 'PASS ') + `version ${version} : voix par défaut, « non » gardé` + (faux.length ? ' — ' + faux.join(', ') : ''));
  }
  // la première partie d'un joueur neuf, au clavier : la voix s'entend (mesurée à la sortie du volume des sons)
  const [ctx, q] = await ouvre(jeu);
  const attends = (fn, t = 4000) => q.waitForFunction(fn, null, {timeout:t}).then(() => true, () => false);
  const touche = async k => { await q.keyboard.down(k); await q.waitForTimeout(120); await q.keyboard.up(k); };
  for(let i = 0; i < 5 && !(await q.evaluate(() => state === 'opening' || state === 'play')); i++){ await touche('Enter'); await q.waitForTimeout(900); }
  const chap = await attends(() => !!VOIX.dernier.chapitre, 30000);
  res.push((chap ? 'PASS ' : 'FAIL ') + 'première partie au clavier : « chapitre » après l\'ouverture');
  await q.evaluate(() => { window.__pk = 0; const a = ac.createAnalyser(), d = new Float32Array(2048); a.fftSize = 2048; AU.sfxV.connect(a); setInterval(() => { a.getFloatTimeDomainData(d); for(const v of d) __pk = Math.max(__pk, Math.abs(v)); }, 15); });
  const entend = async (nom, moment, action) => {
    await q.waitForTimeout(700); await q.evaluate(() => { voixTais(); VOIX.dernier = {}; VOIX.quand = {}; }); await q.waitForTimeout(200); await q.evaluate(() => { __pk = 0; });
    await action(); const dit = await attends(`!!VOIX.dernier.${moment}`); await q.waitForTimeout(400);
    const pk = await q.evaluate(() => __pk);
    res.push((dit && pk > 0.02 ? 'PASS ' : 'FAIL ') + `première partie : la voix s'entend (${nom}, niveau ${pk.toFixed(2)})`);
  };
  // XELIAX posé sur un petit monstre (dessus) ou contre lui, puis le vrai moteur fait le reste
  const pose = dessus => q.evaluate(dessus => {
    for(let r = 0; r < CHAPTERS[0].rooms.length; r++){
      loadRoom(0, r); const e = enemies.find(x => x.alive && !x.spiky && x.on != null); if(!e) continue;
      cine = null; fade = 0; fadeDir = 0; hitStop = 0; setState('play'); player.invuln = 0; player.onGround = false; player.vx = 0;
      player.x = e.x + e.w / 2 - player.w / 2; player.y = dessus ? e.y - player.h - 6 : e.y + e.h - player.h; player.vy = dessus ? 4 : 0;
      return;
    }
  }, dessus);
  await q.evaluate(() => { enemies.length = 0; }); await attends(() => player.onGround);
  await entend('saut', 'saut', () => touche(' '));
  await attends(() => player.onGround); await q.evaluate(() => { hasDJ = true; });
  await entend('double saut', 'saut', async () => { await touche(' '); await q.evaluate(() => { delete VOIX.dernier.saut; }); await touche(' '); });
  await entend('monstre battu', 'coup', () => pose(true));
  await entend('coup reçu', 'touche', () => pose(false));
  await entend('mort', 'mort', async () => { await q.evaluate(() => { lives = 1; }); await pose(false); });
  await ctx.close(); fs.rmSync(v1);
  await b.close();
  console.log(res.join('\n'));
  const fails = res.filter(r => r.startsWith('FAIL')).length;
  console.log(fails ? `\n${fails} échec(s)` : `\ntout est bon (${res.length} vérifications)`);
  process.exit(fails ? 1 : 0);
})();
