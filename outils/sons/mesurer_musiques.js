// Mesure chaque musique, rendue hors ligne (OfflineAudioContext) par le vrai mixage du jeu (compresseur, réverbération,
// volume, limiteur), volume général au maximum : crête, volume moyen (RMS), part de basses, attaques, nœuds créés.
// usage : node outils/sons/mesurer_musiques.js [fichier.html …] [--sec 20] [--de <double croche de départ>] [--que night,boss]
const { chromium } = require('playwright'), path = require('path');
const arg = (n, d) => { const i = process.argv.indexOf(n); return i < 0 ? d : process.argv[i + 1]; };
const files = process.argv.slice(2).filter(a => a.endsWith('.html'));
if(!files.length) files.push(path.resolve(__dirname, '../../dist/aventure.html'));
(async () => {
  const b = await chromium.launch(), tout = [];
  for(const f of files){
    const p = await b.newPage(); await p.goto(require('url').pathToFileURL(path.resolve(f)).href + '?skipIntro=1');
    await p.waitForTimeout(500); await p.mouse.click(300, 300); await p.waitForTimeout(1500);
    tout.push(await p.evaluate(async ({SEC, DE, QUE}) => {
      const res = {}, vrai = ac;
      for(const id of Object.keys(MUSIC)){
        if(QUE && !QUE.includes(id)) continue;
        const o = new OfflineAudioContext(2, 48000 * SEC, 48000), gardeAU = Object.assign({}, AU);
        let n = 0; for(const k of ['Gain', 'Oscillator', 'BufferSource', 'BiquadFilter']){ const c = o['create' + k].bind(o); o['create' + k] = () => { n++; return c(); }; }
        // les notes sont programmées au fil du rendu (comme en jeu) : tout créer d'avance rendrait le calcul très lent.
        // Chaque passage est synchrone : la vraie musique du jeu ne peut pas s'intercaler
        let P, nAU; const dans = fn => { ac = o; if(nAU) Object.assign(AU, nAU); try{ fn(); } finally { nAU = Object.assign({}, AU); ac = vrai; Object.assign(AU, gardeAU); } };
        const avance = lim => { const st = 60 / P.m.bpm / 4; while(P.t < lim && P.t < SEC){ musStep(P, P.t + (P.step % 2 ? (P.m.swing || 0) * st : 0)); P.t += st; P.step++; } };
        dans(() => { buildAudio(); AU.master.gain.value = 0.9; AU.musV.gain.value = MUS_LEVEL; n = 0; P = musStart(id); P.step = DE; avance(0.6); });
        for(let t = 0.25; t < SEC; t += 0.25) o.suspend(t).then(() => { dans(() => avance(t + 0.6)); o.resume(); });
        const buf = await o.startRendering(), L = buf.getChannelData(0), R = buf.getChannelData(1), N = L.length;
        let pk = 0, e = 0, bas = 0, sat = 0, nan = 0, lp = 0, lp2 = 0; const a = 1 - Math.exp(-2 * Math.PI * 160 / 48000);
        const H = 480, env = []; let hp = 0, prev = 0, fe = 0;
        for(let i = 0; i < N; i++){
          const x = (L[i] + R[i]) / 2, m = Math.max(Math.abs(L[i]), Math.abs(R[i]));
          if(!(m < 9)) nan++; if(m > pk) pk = m; if(m >= 0.999) sat++;
          e += x * x; lp += (x - lp) * a; lp2 += (lp - lp2) * a; bas += lp2 * lp2;
          const d = x - prev; prev = x; fe += d * d;
          if(i % H === H - 1){ env.push(Math.log10(fe / H + 1e-9)); fe = 0; }
        }
        let on = 0, last = -9;
        for(let i = 3; i < env.length; i++){ const d = env[i] - Math.min(env[i - 1], env[i - 2], env[i - 3]); if(d > 0.35 && i - last > 5){ on++; last = i; } }
        res[id] = {crete:pk, rms:10 * Math.log10(e / N), basses:100 * bas / e, attaques:on / SEC, noeuds:n / SEC, sat, nan};
      }
      return res;
    }, {SEC:+arg('--sec', 20), DE:+arg('--de', 0), QUE:arg('--que', '') ? arg('--que', '').split(',') : null}));
    await p.close();
  }
  await b.close();
  for(const id of Object.keys(tout[tout.length - 1])) console.log(id.padEnd(9), tout.map(r => { const x = r[id]; return x ? `crête ${x.crete.toFixed(2)}  RMS ${x.rms.toFixed(1)} dB  basses ${x.basses.toFixed(0)} %  attaques ${x.attaques.toFixed(1)}/s  nœuds ${x.noeuds.toFixed(0)}/s  ±1:${x.sat} NaN:${x.nan}` : '—'; }).join('  |  '));
})();
