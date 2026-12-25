// Lance TOUTES les suites de tests, les plus longues d'abord, plusieurs à la fois ; les mesures de vitesse (tests_perf,
// tests_fps60) passent seules à la fin. Un échec = code de sortie non nul, ligne FAIL / ÉCHEC / ✗, erreur JS ou délai dépassé.
// usage : node outils/tests/tout.js [nom …] [--jobs N] [--sans-build] [--sans-mesures]
//   nom : seulement ces suites (ex. : tests14 tests_lave) ; journaux complets dans outils/tmp/log/
const fs = require('fs'), path = require('path'), {spawn, spawnSync} = require('child_process');
const ROOT = path.join(__dirname, '..', '..'), LOG = path.join(ROOT, 'outils', 'tmp', 'log');
const args = process.argv.slice(2), opt = n => args.includes(n);
const iJ = args.indexOf('--jobs'), JOBS = iJ >= 0 ? +args[iJ + 1] || 5 : 5;
const noms = args.filter((a, i) => !a.startsWith('--') && !(iJ >= 0 && i === iJ + 1)).map(a => a.replace(/\.js$/, ''));
fs.mkdirSync(LOG, {recursive:true});

if(!opt('--sans-build')) for(const a of [[], ['--demo', '--out', path.join(ROOT, 'dist', 'demo.html')], ['--saison1', '--out', path.join(ROOT, 'dist', 'saison1.html')], ['--editeur']]){
  const r = spawnSync(process.execPath, [path.join(ROOT, 'outils', 'build.js'), ...a], {cwd:ROOT, encoding:'utf8'});
  if(r.status){ console.log('ÉCHEC du build ' + a.join(' ') + '\n' + r.stderr); process.exit(1); }
}

const SEULS = ['tests_perf', 'tests_fps60'];
const LONGS = ['tests_bonus_combo', 'tests_nid_final', 'tests_petits_pc', 'tests_ressort_debout', 'tests_yeti', 'tests_s2', 'tests14', 'tests_tour_forteresse'];
let suites = fs.readdirSync(__dirname).filter(f => /^tests.*\.js$/.test(f)).map(f => ({nom:f.slice(0, -3), js:path.join(__dirname, f), env:{}, a:[]}));
// la recherche de chemin du bonus (plusieurs minutes, un seul cœur) a son propre processus, en premier
const combo = suites.find(s => s.nom === 'tests_bonus_combo');
if(combo){ combo.env.SANS_ROUTE = '1'; suites.unshift({nom:'route_bonus', js:path.join(ROOT, 'outils', 'verif', 'route_bonus.js'), env:{}, a:['3']}); }
if(noms.length){
  const inconnus = noms.filter(n => !suites.some(s => s.nom === n));
  if(inconnus.length){ console.log('Suite inconnue : ' + inconnus.join(', ')); process.exit(1); }
  suites = suites.filter(s => noms.includes(s.nom) || (s.nom === 'route_bonus' && noms.includes('tests_bonus_combo')));
}
const rang = s => s.nom === 'route_bonus' ? -1 : (i => i < 0 ? 99 : i)(LONGS.indexOf(s.nom));
const file = suites.filter(s => !SEULS.includes(s.nom)).sort((a, b) => rang(a) - rang(b));
const mesures = opt('--sans-mesures') ? [] : suites.filter(s => SEULS.includes(s.nom));

const MAUVAIS = l => /^\s*(FAIL|ÉCHEC|✗|ERROR\b|ERREUR\b|PAGE ERRORS)/.test(l) || /SOME FAIL/.test(l) || /\berrors? \[\s*(['"]|$)/.test(l);
const t00 = Date.now(), rates = [];
function lancer(s){
  return new Promise(res => {
    const t0 = Date.now(), f = fs.openSync(path.join(LOG, s.nom + '.txt'), 'w');
    const p = spawn(process.execPath, [s.js, ...s.a], {cwd:ROOT, env:{...process.env, ...s.env}, stdio:['ignore', f, f]});
    let tard = false; const m = setTimeout(() => { tard = true; p.kill(); }, 900000);
    p.on('close', code => {
      clearTimeout(m); fs.closeSync(f);
      const txt = fs.readFileSync(path.join(LOG, s.nom + '.txt'), 'utf8'), ko = txt.split(/\r?\n/).filter(MAUVAIS);
      const ok = !code && !tard && !ko.length && txt.trim();
      console.log(`${ok ? 'ok   ' : 'ÉCHEC'} ${s.nom.padEnd(24)} ${String(Math.round((Date.now() - t0) / 1000)).padStart(4)} s  ${(txt.match(/^PASS/gm) || []).length} PASS`);
      if(!ok){
        rates.push(s.nom);
        if(tard) console.log('      délai dépassé (15 min)');
        ko.forEach(l => console.log('      ' + l.trim().slice(0, 240)));   // TOUTES les lignes d'échec, pas seulement la dernière
        if(!ko.length) console.log('      code ' + code + ' : ' + txt.trim().split('\n').slice(-6).join('\n      ').slice(0, 900));
      }
      res();
    });
  });
}
(async () => {
  await Promise.all(Array.from({length:JOBS}, async () => { while(file.length) await lancer(file.shift()); }));
  for(const s of mesures) await lancer(s);
  console.log(`\n${rates.length ? 'ÉCHEC : ' + rates.join(', ') : 'TOUT PASSE'} (${suites.length - (opt('--sans-mesures') ? SEULS.length : 0)} suites, ${Math.round((Date.now() - t00) / 1000)} s)`);
  process.exit(rates.length ? 1 : 0);
})();
