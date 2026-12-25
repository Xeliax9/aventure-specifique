// v64 : les bruitages sont de vrais sons libres (src/sons/*.mp3, intégrés en base64 par le build, 01b_son.js) :
// - chaque recette de outils/sons/choix.json a son fichier src/sons/<nom>.mp3, et chaque fichier a une ligne dans LICENCES.md ;
// - chaque SFX du jeu a son son intégré (directement ou par une variante) et un volume (SON_VOL) ;
// - chaque son intégré se décode (AudioContext du navigateur), dure entre 20 ms et 2 s, sans blanc au début ;
// - SFX.nom() joue l'échantillon (AudioBufferSourceNode), pas d'oscillateur ;
// - repli : un son retiré (ou qui n'a pas pu être décodé) → l'ancien son fabriqué par le code ;
// - son coupé (« Effets sonores ») : rien n'est joué ; aucune erreur JS.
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
    const odd = names.filter(k => SND.buf[k] && (SND.buf[k].duration < 0.02 || SND.buf[k].duration > (k.startsWith('voix_') ? 3.6 : 2.2)));
    ok(!odd.length, 'durées entre 20 ms et 2 s (voix : 3,6 s)' + (odd.length ? ' — ' + odd.map(k => `${k} ${SND.buf[k].duration.toFixed(2)} s`).join(', ') : ''));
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
  // le jeu tourne avec les sons : quelques secondes de jeu, sans erreur
  await p.evaluate(() => { newRun(0); startChapter(0); loadRoom(0, 0); fade = 0; fadeDir = 0; setState('play'); for(let i = 0; i < 240; i++){ input.right = i % 60 < 40; input.jumpPressed = i % 30 === 0; step(); } input.right = false; });
  ok(!errs.length, 'aucune erreur JS' + (errs.length ? ' : ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close();
  console.log(res.join('\n'));
  const fails = res.filter(r => r.startsWith('FAIL')).length;
  console.log(fails ? `\n${fails} échec(s)` : `\ntout est bon (${res.length} vérifications)`);
  process.exit(fails ? 1 : 0);
})();
