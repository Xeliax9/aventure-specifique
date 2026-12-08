// Fabrique les bruitages du jeu : src/sons/<nom>.mp3 (mono, coupés au début, égalisés) + src/sons/LICENCES.md
// d'après outils/sons/choix.json (recettes) et outils/sons/paquets.json (sources, auteurs, licences).
// Il faut ffmpeg (https://ffmpeg.org ; sous Windows : winget install Gyan.FFmpeg) et les paquets téléchargés
// (node outils/sons/telecharger.js).
//
// Remplacer un son soi-même : déposer un fichier outils/sons/perso/<nom>.wav (ou .ogg, .mp3, .flac), puis relancer
// ce script : le fichier remplace la recette (il est coupé et égalisé pareil). Puis node outils/build.js.
//
// usage : node outils/sons/preparer.js [nom…] [--ecoute]
//   nom…     : seulement ces sons (par défaut : tous)
//   --ecoute : écrit aussi perso/sons/ecoute.html (page pour écouter chaque son et ses autres choix possibles)
const fs = require('fs'), path = require('path'), {execFileSync} = require('child_process');
const ROOT = path.join(__dirname, '..', '..'), OUT = path.join(ROOT, 'src', 'sons');
const DL = path.join(__dirname, 'telecharges'), PERSO = path.join(__dirname, 'perso');
const {sons} = JSON.parse(fs.readFileSync(path.join(__dirname, 'choix.json'), 'utf8'));
const {paquets} = JSON.parse(fs.readFileSync(path.join(__dirname, 'paquets.json'), 'utf8'));
const R = 44100;
const TARGET = -12;       // niveau visé : RMS le plus fort sur 20 ms (dBFS) ; le volume en jeu est réglé dans SON_VOL (01b_son.js)
const CEIL = 0.89;        // crête maximale (-1 dBFS)
const args = process.argv.slice(2), ECOUTE = args.includes('--ecoute'), only = args.filter(a => !a.startsWith('--'));

function ffmpeg(){
  try{ execFileSync('ffmpeg', ['-version'], {stdio:'ignore'}); return 'ffmpeg'; }catch(e){}
  throw new Error('ffmpeg introuvable : l’installer (winget install Gyan.FFmpeg) puis rouvrir le terminal');
}
const FF = ffmpeg();
function decode(file, filtre, vit){
  const af = ['aresample=' + R];
  if(vit && vit !== 1) af.push(`asetrate=${Math.round(R * vit)}`, 'aresample=' + R);
  if(filtre) af.push(filtre);
  const b = execFileSync(FF, ['-v', 'error', '-i', file, '-af', af.join(','), '-ac', '1', '-ar', String(R), '-f', 'f32le', '-'], {maxBuffer:1 << 28});
  return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
}
const peakOf = x => { let p = 0; for(const v of x) p = Math.max(p, Math.abs(v)); return p; };
// coupe le blanc du début : premier échantillon au-dessus de 2 % de la crête, moins 2 ms
function trimStart(x){
  const th = peakOf(x) * 0.02; let i = 0;
  while(i < x.length && Math.abs(x[i]) < th) i++;
  return x.subarray(Math.max(0, i - Math.round(R * 0.002)));
}
function loudness(x){   // RMS le plus fort sur une fenêtre de 20 ms
  const w = Math.round(R * 0.02); let s = 0, best = 0;
  for(let i = 0; i < x.length; i++){ s += x[i] * x[i]; if(i >= w) s -= x[i - w] * x[i - w]; best = Math.max(best, s); }
  return Math.sqrt(best / Math.min(w, x.length));
}
const fileOf = (p, f) => {
  if(!paquets[p]) throw new Error(`paquet inconnu : ${p}`);
  const file = path.join(DL, p, f);
  if(!fs.existsSync(file)) throw new Error(`fichier absent : ${p}/${f} (lancer node outils/sons/telecharger.js)`);
  return file;
};
// une recette → un signal fini (mono, 44,1 kHz)
function render(rec){
  const layers = rec.src.map(l => {
    let x = trimStart(decode(l.file || fileOf(l.p, l.f), l.filtre || rec.filtre, (l.vit || 1) * (rec.vit || 1)));
    const g = Math.pow(10, (l.db || 0) / 20), at = Math.round((l.at || 0) * R);
    return {x, g, at};
  });
  let n = Math.max(...layers.map(l => l.at + l.x.length));
  if(rec.dur) n = Math.min(n, Math.round(rec.dur * R));
  const y = new Float32Array(n);
  for(const l of layers) for(let i = 0; i < l.x.length && l.at + i < n; i++) y[l.at + i] += l.x[i] * l.g;
  // fin : on coupe ce qui est sous 0,3 % de la crête, puis fondu
  const pk = peakOf(y); let end = y.length;
  while(end > 1 && Math.abs(y[end - 1]) < pk * 0.003) end--;
  const z = y.slice(0, end);
  const fin = Math.min(Math.round(R * 0.03), Math.floor(z.length * 0.25)), deb = Math.round(R * 0.001);
  for(let i = 0; i < fin; i++) z[z.length - 1 - i] *= Math.pow(i / fin, 1.5);
  for(let i = 0; i < deb && i < z.length; i++) z[i] *= i / deb;
  // égalisation
  let g = Math.pow(10, TARGET / 20) / Math.max(1e-6, loudness(z));
  g = Math.min(g, CEIL / Math.max(1e-6, peakOf(z)));
  for(let i = 0; i < z.length; i++) z[i] *= g;
  return z;
}
function encode(x, out){
  const raw = Buffer.from(x.buffer, x.byteOffset, x.byteLength);
  return execFileSync(FF, ['-v', 'error', '-f', 'f32le', '-ar', String(R), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-q:a', '5', '-f', 'mp3', out || '-'], {input:raw, maxBuffer:1 << 26});
}
function persoOf(nom){
  if(!fs.existsSync(PERSO)) return null;
  const f = fs.readdirSync(PERSO).find(f => f.replace(/\.[^.]+$/, '') === nom && /\.(wav|ogg|mp3|flac|m4a|aac|opus|webm)$/i.test(f));
  return f ? path.join(PERSO, f) : null;
}

fs.mkdirSync(OUT, {recursive:true});
const done = [];
for(const [nom, rec] of Object.entries(sons)){
  if(only.length && !only.includes(nom)) continue;
  const perso = persoOf(nom);
  const x = render(perso ? {src:[{file:perso}], dur:rec.dur || 3} : rec);
  const mp3 = encode(x);
  fs.writeFileSync(path.join(OUT, nom + '.mp3'), mp3);
  done.push(nom);
  console.log(`${nom.padEnd(12)} ${(x.length / R).toFixed(2)} s  ${(mp3.length / 1024).toFixed(1)} Ko${perso ? '  (perso : ' + path.basename(perso) + ')' : ''}`);
}
// fichiers qui ne correspondent plus à aucune recette
for(const f of fs.readdirSync(OUT)) if(f.endsWith('.mp3') && !sons[f.slice(0, -4)]){ fs.unlinkSync(path.join(OUT, f)); console.log('retiré :', f); }
const total = fs.readdirSync(OUT).filter(f => f.endsWith('.mp3')).reduce((s, f) => s + fs.statSync(path.join(OUT, f)).size, 0);
console.log(`total : ${(total / 1024).toFixed(0)} Ko (${(total * 4 / 3 / 1024).toFixed(0)} Ko une fois en base64 dans le jeu)`);

// ---- LICENCES.md (toujours réécrit d'après les recettes)
const used = {};
const lines = ['# Bruitages : sources et licences', '',
  'Chaque bruitage du jeu (`src/sons/<nom>.mp3`) est fabriqué par `node outils/sons/preparer.js` à partir de sons libres',
  'téléchargés par `node outils/sons/telecharger.js` (recettes : `outils/sons/choix.json`). Tous les sons utilisés sont en',
  '**CC0 1.0** (domaine public, https://creativecommons.org/publicdomain/zero/1.0/) : aucune obligation, l’attribution',
  'est donnée par politesse. Les fichiers ont été coupés, mélangés, mis en mono, égalisés et réencodés en MP3.', '',
  '| Son | Rôle dans le jeu | Fichier(s) d’origine | Paquet | Auteur | Licence |', '|---|---|---|---|---|---|'];
for(const [nom, rec] of Object.entries(sons)){
  const perso = persoOf(nom);
  if(perso){ lines.push(`| ${nom} | ${rec.q} | ${path.basename(perso)} (son personnel, outils/sons/perso/) | — | — | à préciser |`); continue; }
  for(const l of rec.src){
    const p = paquets[l.p]; used[l.p] = 1;
    lines.push(`| ${nom} | ${rec.q} | \`${l.f}\` | [${p.titre}](${p.page}) | ${p.auteur} | ${p.licence} |`);
  }
}
lines.push('', '## Paquets', '');
for(const id of Object.keys(used)){ const p = paquets[id]; lines.push(`- **${p.titre}** — ${p.auteur} — ${p.licence} — ${p.page}`); }
lines.push('');
fs.writeFileSync(path.join(OUT, 'LICENCES.md'), lines.join('\n'));

// ---- page d'écoute (perso/, pas dans git)
if(ECOUTE){
  const dir = path.join(ROOT, 'perso', 'sons'); fs.mkdirSync(dir, {recursive:true});
  const b64 = buf => 'data:audio/mpeg;base64,' + buf.toString('base64');
  const rows = [];
  for(const [nom, rec] of Object.entries(sons)){
    const main = path.join(OUT, nom + '.mp3');
    const alts = (rec.alt || []).map(a => { const [p, f] = a.split(/:(.+)/); try{ return {nom:`${p} / ${f}`, src:b64(encode(render({src:[{p, f}], dur:rec.dur, filtre:rec.filtre})))}; }catch(e){ return null; } }).filter(Boolean);
    rows.push({nom, q:rec.q, src:b64(fs.readFileSync(main)), from:rec.src.map(l => `${l.p} / ${l.f}`).join(' + '), alts});
  }
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const html = `<!DOCTYPE html><html lang="fr"><meta charset="utf-8"><title>Bruitages — écoute</title>
<style>body{font:15px system-ui,sans-serif;background:#1d1726;color:#eee6f5;margin:24px;max-width:1000px}
h1{font-size:22px}table{border-collapse:collapse;width:100%}td{padding:6px 8px;border-bottom:1px solid #3a3048;vertical-align:top}
button{font:inherit;background:#4b3a66;color:#fff;border:0;border-radius:6px;padding:4px 10px;cursor:pointer;margin:2px}
button.alt{background:#2f2840;font-size:12px}small{color:#b8a9cc}code{color:#ffd58a}</style>
<h1>Bruitages de L'aventure spécifique</h1>
<p>Clique pour écouter (le jeu varie un peu la hauteur à chaque fois). « Autres » = d'autres sons possibles pour le même rôle.
Pour en garder un autre : changer la recette dans <code>outils/sons/choix.json</code>, ou déposer son propre fichier dans
<code>outils/sons/perso/&lt;nom&gt;.wav</code>, puis <code>node outils/sons/preparer.js</code> et <code>node outils/build.js</code>.</p>
<table>${rows.map((r, i) => `<tr><td><button onclick="play('m${i}')">▶ ${esc(r.nom)}</button></td><td>${esc(r.q)}<br><small>${esc(r.from)}</small></td>
<td>${r.alts.map((a, j) => `<button class="alt" title="${esc(a.nom)}" onclick="play('a${i}_${j}')">autre ${j + 1}</button>`).join('')}<br><small>${r.alts.map(a => esc(a.nom)).join('<br>')}</small></td></tr>`).join('\n')}</table>
<script>const S = ${JSON.stringify(Object.fromEntries(rows.flatMap((r, i) => [['m' + i, r.src], ...r.alts.map((a, j) => ['a' + i + '_' + j, a.src])])))};
let cur = null; function play(k){ if(cur) cur.pause(); cur = new Audio(S[k]); cur.play(); }</script></html>`;
  fs.writeFileSync(path.join(dir, 'ecoute.html'), html);
  console.log('page d’écoute :', path.relative(ROOT, path.join(dir, 'ecoute.html')));
}
