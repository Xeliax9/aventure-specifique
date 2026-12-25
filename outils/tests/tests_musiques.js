// Musiques (01b_son.js) : chacune se programme sans erreur sur deux tours complets, ne touche jamais à Math.random
// (les robots rejouent la partie), garde des motifs de 16 doubles croches et des mélodies d'une note par croche.
// usage : node outils/tests/tests_musiques.js (après node outils/build.js) ; NAV=firefox pour Firefox
const pw = require('playwright'), path = require('path');
(async () => {
  const b = await pw[process.env.NAV || 'chromium'].launch(), p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(require('url').pathToFileURL(process.env.GAME || path.resolve(__dirname, '../../dist/aventure.html')).href + '?skipIntro=1');
  await p.waitForTimeout(600); await p.mouse.click(300, 300); await p.waitForTimeout(600);
  const out = await p.evaluate(() => {
    const o = [], ok = (c, m) => o.push((c ? 'PASS ' : 'FAIL ') + m); initAudio();
    const pats = [...Object.values(DRUMS), ...FILLS].flatMap(d => Object.values(d)).concat(Object.values(BASSES), Object.values(HOOKS), Object.values(ARPS));
    ok(pats.every(x => x.length === 16), `${pats.length} motifs de 16 doubles croches`);
    KIT = null; let t0 = performance.now(); const kit = drumKit(), tk = performance.now() - t0;
    ok(Object.values(kit).every(k => { const d = k.getChannelData(0); let pk = 0; for(const v of d){ if(!isFinite(v)) return false; pk = Math.max(pk, Math.abs(v)); } return pk <= 1.0001 && Math.abs(d[0]) < 0.001 && Math.abs(d[d.length - 1]) < 0.001; }), `batterie : ${Object.keys(kit).length} tampons, sans clic aux bords (calculés en ${tk.toFixed(0)} ms)`);
    const vrai = Math.random; let n = 0;
    for(const id in MUSIC){
      const m = MUSIC[id], nb = m.prog.length * 8; let err = '';
      const q = musStart(id); q.out.disconnect(); n = 0; Math.random = () => { n++; return vrai(); }; t0 = performance.now();
      try{ for(let s = 0; s < 512; s++){ q.step = s; musStep(q, ac.currentTime + 5 + s * 0.02); } }catch(e){ err = ' ' + e.message; } finally { Math.random = vrai; }
      const ms = (performance.now() - t0) / 512;
      ok(!err && !n && m.A.length === nb && m.B.length === nb && DRUMS[m.dr] && DRUMS[m.drB] && HOOKS[m.hook], `${id} : deux tours programmés, ${ms.toFixed(2)} ms par double croche${err}${n ? ' Math.random ×' + n : ''}`);
    }
    return o;
  });
  out.forEach(l => console.log(l)); errs.forEach(e => console.log('ERROR ' + e));
  const f = out.filter(l => l.startsWith('FAIL')).length + errs.length; console.log(f ? f + ' FAIL' : 'ALL PASS');
  await b.close(); process.exit(f ? 1 : 0);
})();
