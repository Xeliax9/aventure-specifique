// Compare deux dossiers d'images faites par « mesure.js --png » (avant / après une optimisation) :
//   node outils/perf/compare.js dossierAvant dossierApres [dossierDiff]
// Pour chaque image : part des pixels qui changent nettement (écart > 24 sur une couleur) et écart moyen.
// Avec dossierDiff : une image des différences (en rouge) pour chaque scène.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const [A, B, D] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  for(const f of fs.readdirSync(A).filter(n => n.endsWith('.png'))){
    if(!fs.existsSync(path.join(B, f))){ console.log(f.padEnd(18), 'absente après'); continue; }
    const a64 = fs.readFileSync(path.join(A, f)).toString('base64'), b64 = fs.readFileSync(path.join(B, f)).toString('base64');
    const r = await p.evaluate(async ({a64, b64, diff}) => {
      const load = s => new Promise(res => { const i = new Image(); i.onload = () => res(i); i.src = 'data:image/png;base64,' + s; });
      const [ia, ib] = await Promise.all([load(a64), load(b64)]);
      if(ia.width !== ib.width || ia.height !== ib.height) return {err:`tailles ${ia.width}x${ia.height} / ${ib.width}x${ib.height}`};
      const c = document.createElement('canvas'); c.width = ia.width; c.height = ia.height;
      const g = c.getContext('2d', {willReadFrequently:true});
      g.drawImage(ia, 0, 0); const da = g.getImageData(0, 0, c.width, c.height).data;
      g.drawImage(ib, 0, 0); const db = g.getImageData(0, 0, c.width, c.height).data;
      let big = 0, sum = 0; const out = diff ? g.createImageData(c.width, c.height) : null;
      for(let i = 0; i < da.length; i += 4){
        const d = Math.max(Math.abs(da[i] - db[i]), Math.abs(da[i + 1] - db[i + 1]), Math.abs(da[i + 2] - db[i + 2]));
        sum += d; if(d > 24) big++;
        if(out){ const v = da[i] * 0.3 + da[i + 1] * 0.59 + da[i + 2] * 0.11; out.data[i] = d > 24 ? 255 : v * 0.5; out.data[i + 1] = v * 0.5; out.data[i + 2] = v * 0.5; out.data[i + 3] = 255; }
      }
      let png = null; if(out){ g.putImageData(out, 0, 0); png = c.toDataURL('image/png'); }
      const n = da.length / 4;
      return {big: big / n * 100, mean: sum / n, png};
    }, {a64, b64, diff: !!D});
    if(r.err){ console.log(f.padEnd(18), r.err); continue; }
    console.log(f.padEnd(18), `pixels nettement différents ${r.big.toFixed(3)} %   écart moyen ${r.mean.toFixed(2)} / 255`);
    if(D && r.png){ fs.mkdirSync(D, {recursive:true}); fs.writeFileSync(path.join(D, f), Buffer.from(r.png.split(',')[1], 'base64')); }
  }
  await b.close();
})();
