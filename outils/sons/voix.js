// La voix de XELIAX : découpe les enregistrements de l'utilisateur (perso/voix/*.m4a, hors de git) en répliques et les
// égalise comme les bruitages (outils/sons/preparer.js) → src/sons/voix_<moment><n>.mp3. Relancer après un nouvel enregistrement.
// usage : node outils/sons/voix.js      (demande ffmpeg)
const { execFileSync } = require('child_process'), fs = require('fs'), path = require('path');
const DE = path.resolve(__dirname, '../../perso/voix'), VERS = path.resolve(__dirname, '../../src/sons'), HZ = 44100;
// [moment, début du nom du fichier, [début, fin] de chaque réplique en secondes]
const REPLIQUES = [
  ['saut', 'Sauts', [[0.60, 0.78], [1.30, 1.58], [2.28, 2.66], [3.64, 4.26], [4.88, 5.48]]],
  ['touche', 'Diff', [[0.78, 1.28], [2.76, 3.50], [5.88, 6.94], [9.84, 10.32], [12.20, 13.42], [14.42, 15.76], [18.38, 19.14], [21.42, 23.20]]],
  ['mort', 'Mort', [[2.96, 4.14]]],
  ['chapitre', "Début d'un", [[0.12, 1.74]]],
  ['fin', 'Fin de', [[0.02, 3.12]]],
  ['combat', 'Début de combat', [[0.50, 1.14], [1.78, 3.24]]],
  ['parle', 'On parle', [[0.46, 1.34]]],
  ['couleur', 'Changement', [[0.96, 1.36]]],
];
const fichiers = fs.readdirSync(DE);
for(const [nom, debut, coupes] of REPLIQUES){
  const f = fichiers.find(x => x.normalize('NFC').startsWith(debut));
  if(!f) throw new Error('enregistrement absent : ' + debut);
  coupes.forEach(([a, b], i) => {
    a = Math.max(0, a - 0.05); b += 0.12;
    const brut = execFileSync('ffmpeg', ['-v', 'error', '-ss', String(a), '-t', String(b - a), '-i', path.join(DE, f), '-ac', '1', '-ar', String(HZ), '-af', 'highpass=f=80', '-f', 'f32le', '-']);
    let s = new Float32Array(brut.buffer.slice(brut.byteOffset, brut.byteOffset + brut.length - brut.length % 4));
    { let pk = 0, d = 0; for(const v of s) pk = Math.max(pk, Math.abs(v)); while(Math.abs(s[d]) < pk * 0.03) d++; s = s.slice(Math.max(0, d - Math.round(HZ * 0.003))); }   // aucun blanc au début : le cri part avec le saut
    const n = Math.round(HZ * 0.02); let rms = 0;
    for(let k = 0; k + n <= s.length; k += n){ let e = 0; for(let j = 0; j < n; j++) e += s[k + j] ** 2; rms = Math.max(rms, Math.sqrt(e / n)); }
    const g = 0.251 / rms, fi = HZ * 0.003, fo = HZ * 0.06;   // -12 dBFS, petits fondus aux bords, crêtes adoucies
    for(let k = 0; k < s.length; k++) s[k] = Math.tanh(s[k] * g * 0.9) / 0.9 * Math.min(1, k / fi, (s.length - k) / fo);
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(HZ), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '64k', '-map_metadata', '-1', path.join(VERS, `voix_${nom}${i + 1}.mp3`)], {input:Buffer.from(s.buffer)});
  });
}
console.log('ok :', fs.readdirSync(VERS).filter(x => x.startsWith('voix_')).length, 'répliques');
