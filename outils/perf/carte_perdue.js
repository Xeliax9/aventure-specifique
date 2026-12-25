// La carte graphique perd ses images (pilote relancé, veille…) pendant que le jeu tourne dans un vrai Firefox : que montre l'écran ?
//   node outils/perf/carte_perdue.js jeu.html [autre.html …] [--scenes coin:fantome,menu:home,menu:chapters,1:1] [--photo dossier] [--fenetre] [--prefs nom=valeur,…] [--attente ms]
// Pour chaque scène : un Firefox neuf (profil temporaire), puis on arrête SON processus « gpu » (et lui seul : enfant direct du Firefox lancé
// ici, reconnu à son profil). Firefox le relance aussitôt, comme après une panne du pilote. Affiche les événements reçus, l'état des images
// gardées, et le nombre de pixels différents entre l'image à l'écran et la même image, tout refait à neuf. --photo : avant.png, apres.png.
// Ne ferme JAMAIS un autre Firefox (l'utilisateur joue dans le sien).
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), {spawn, execFileSync} = require('child_process');
const A = process.argv.slice(2), opt = (n, d) => { const i = A.indexOf('--' + n); return i < 0 ? d : A.splice(i, 2)[1]; };
const fi = A.indexOf('--fenetre'), FEN = fi >= 0; if(FEN) A.splice(fi, 1);
const scenes = opt('scenes', 'coin:fantome,menu:home,menu:chapters,1:1').split(','), photo = opt('photo', ''), prefs = opt('prefs', ''), attente = +opt('attente', 3000), [tw, th] = opt('taille', '1707x1000').split('x').map(Number);
const np = A.indexOf('--sans-panne'), INTACT = np >= 0; if(INTACT) A.splice(np, 1);
const vi = A.indexOf("--vif"), VIF = vi >= 0; if(VIF) A.splice(vi, 1);
const pi = A.indexOf('--pouls'), POULS = pi >= 0; if(POULS) A.splice(pi, 1);
const FF = [process.env.FIREFOX, 'C:/Program Files/Mozilla Firefox/firefox.exe'].find(f => f && fs.existsSync(f));
const espion = () => {
  const L = window.__toiles = [], c0 = document.createElement, E = window.__ev = {};
  const suis = (e, n) => { for(const t of ['contextlost', 'contextrestored']) e.addEventListener(t, () => { const k = t + ' ' + (e.id === 'game' ? 'JEU' : 'autre'); E[k] = (E[k] || 0) + 1; }); };
  document.createElement = function(t, ...a){ const e = c0.call(this, t, ...a); if(String(t).toLowerCase() === 'canvas'){ L.push(new WeakRef(e)); suis(e); } return e; };
  document.addEventListener('DOMContentLoaded', () => { suis(document.getElementById('game')); });
  // --pouls : un fil à part dit chaque seconde depuis quand la page ne répond plus, et la dernière opération de canvas commencée
  // après la panne, Firefox n'appelle parfois plus requestAnimationFrame (fenêtre de mesure derrière une autre) : relais par une minuterie
  const r0 = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = f => { let fait = false; const g = t => { if(!fait){ fait = true; f(t); } }; r0(g); return setTimeout(() => g(performance.now()), 60); };
  window.__raf = 0; const tic = () => { __raf++; requestAnimationFrame(tic); }; requestAnimationFrame(tic);
  if(POULS){
    const w = new Worker(URL.createObjectURL(new Blob([`let d = 0, op = '', o0 = '${location.origin}'; onmessage = e => { d = performance.now(); op = e.data; }; setInterval(() => { const a = performance.now() - d; if(d && a > 900) fetch(o0 + '/r', {method:'POST', mode:'no-cors', body:JSON.stringify({bloque_depuis:Math.round(a), op})}); }, 1000);`])));
    window.__suis = () => { setInterval(() => w.postMessage('repos'), 200); const P = CanvasRenderingContext2D.prototype; for(const m of ['drawImage', 'getImageData', 'fill', 'stroke', 'fillRect', 'clearRect', 'fillText', 'save', 'restore', 'setTransform', 'getTransform', 'measureText', 'createLinearGradient', 'createRadialGradient', 'clip']){ const f = P[m]; P[m] = function(...a){ w.postMessage(m + ' ' + (this.canvas.id || this.canvas.width + 'x' + this.canvas.height) + (m === 'drawImage' ? ' < ' + a[0].width + 'x' + a[0].height + ' ' + new Error().stack.split('\n').slice(1, 7).map(l => l.split('@')[0]).join('<') : '')); const v = f.apply(this, a); w.postMessage('fini ' + m); return v; }; } };
  }
  window.__pouls = POULS; window.__err = []; window.addEventListener('error', e => __err.push(e.message));
};
const banc = async (s, attente, photo) => {
  const dit = o => fetch('/r', {method:'POST', body:JSON.stringify(o)}), att = ms => new Promise(r => setTimeout(r, ms));
  try{
    if(!s.startsWith('titre')) await att(1500);
    window.hurt = window.die = window.killPlayer = () => {}; if(!s.startsWith('titre')) SET.quality = 'haute'; save.demoSeen = {slime:1, swoop:1, arena:1, ascent:1};
    const [c, r] = s.split(':');
    if(c === 'titre' || c === 'titrepasse'){   // le vrai démarrage : crédits, puis écran titre
      save.owned = Object.fromEntries(SKINS.map(k => [k.id, 1])); save.settings.skin = 'fantome'; HERO.skin = null; applySettings(); introStart();
      if(c === 'titrepasse'){ while(INTRO.t < INTRO_SKIP + 6) await att(30); introPress(); } while(INTRO.phase !== TITLE_SCREEN) await att(50); await att(1200); }
    else if(c === 'coin'){ if(r){ save.owned = Object.fromEntries(SKINS.map(k => [k.id, 1])); save.settings.skin = r; } HERO.skin = null; applySettings(); menu.splash = 0; toMenu(); openPet(); pet.full = 2; pet.nextEv = 1e9; }
    else if(c === 'menu'){ menu.splash = 0; toMenu(); goPage(r); }
    else { newRun(+c); loadRoom(+c, +r); setState('play'); if(cine) finishCine(); cine = null; bannerT = 0; talk = null; }
    if(!c.startsWith('titre')){ fade = 0; fadeDir = 0; pendingAction = null; } await att(2000);
    // copie dans une toile du processeur : le canvas du jeu, lui, ne quitte pas la carte graphique
    const copie = e => { const k = document.createElement('canvas'); k.width = e.width; k.height = e.height; const g = k.getContext('2d', {willReadFrequently:true}); g.drawImage(e, 0, 0); return k; };
    const envoie = async (nom, k) => { if(photo) await dit({photo:nom, d:k.toDataURL('image/png')}); };
    const opaques = e => { const k = document.createElement('canvas'); k.width = k.height = 32; const g = k.getContext('2d', {willReadFrequently:true}); g.drawImage(e, 0, 0, 32, 32); const d = g.getImageData(0, 0, 32, 32).data; let n = 0; for(let i = 3; i < d.length; i += 4) if(d[i]) n++; return n; };
    const vides = () => { let n = 0, v = 0, p = 0; for(const w of __toiles){ const e = w.deref(); if(!e || e.width * e.height < 16384) continue; const g = e.getContext('2d'); if(!g) continue; n++; if(g.isContextLost && g.isContextLost()) p++; if(!opaques(e)) v++; } return {gardees:n, vides:v, contexte_perdu:p}; };
    const f0 = frame, t0 = performance.now(); if(window.__suis) __suis();
    if(!VIF){ // Firefox se bloque parfois pour de bon si une toile est posée pendant la coupure (drawImage qui attend le processus arrêté) : le jeu attend qu'il l'annonce
    const vrai = render; render = () => {}; const reprend = () => { render = vrai; }; for(const w of __toiles){ const e = w.deref(); if(e) e.addEventListener('contextlost', reprend); } canvas.addEventListener('contextlost', reprend); setTimeout(reprend, 4000); }
    await dit({tue:1}); const bat = []; while(performance.now() - t0 < attente){ await att(500); bat.push(Math.round((performance.now() - t0) / 100) / 10 + "s:" + (frame - f0) + "/" + __raf); if(window.__pouls) await dit({pouls:bat[bat.length - 1], perdu:canvas.getContext('2d').isContextLost(), ev:{...__ev}}); }
    await envoie('apres', copie(canvas)); await dit({apres:vides(), events:{...__ev}, jeu_perdu:canvas.getContext('2d').isContextLost(), images_jouees:frame - f0, ...(window.TOILES || typeof TOILES !== 'undefined' ? {menages:TOILES.n, processeur:TOILES.cpu} : {}), erreurs:__err.slice(0, 3)});
  } catch(e){ await dit({erreur:String(e && e.stack || e)}); }
  await dit({fini:1});
};
const ps = c => execFileSync('powershell', ['-NoProfile', '-Command', c], {encoding:'utf8'});
// le processus gpu du Firefox qui utilise CE profil, sinon rien
function gpuDe(dir){
  const l = ps("Get-CimInstance Win32_Process -Filter \"Name='firefox.exe'\" | ForEach-Object { \"$($_.ProcessId)|$($_.ParentProcessId)|$($_.CommandLine)\" }").split(/\r?\n/).map(x => { const [pid, pere, ...c] = x.split('|'); return {pid:+pid, pere:+pere, c:c.join('|')}; }).filter(x => x.pid);
  const nous = new Set(l.filter(x => x.c.includes(path.basename(dir)) && !x.c.includes('-contentproc')).map(x => x.pid));
  gpuDe.vus = nous.size + ' principal, enfants ' + l.filter(x => nous.has(x.pere)).map(x => x.c.trim().split(/\s+/).slice(-2).join(' ')).join(', ');
  return l.filter(x => nous.has(x.pere) && x.c.includes('-contentproc') && /\sgpu\s*$/.test(x.c));
}
(async () => {
  for(const f of A) for(const s of scenes){
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ff-mesure-'));
    fs.writeFileSync(path.join(dir, 'user.js'), ['"widget.windows.window_occlusion_tracking.enabled", false', '"browser.shell.checkDefaultBrowser", false', '"browser.aboutwelcome.enabled", false', '"datareporting.policy.dataSubmissionEnabled", false', '"toolkit.telemetry.reportingpolicy.firstRun", false', '"app.update.enabled", false', '"browser.startup.homepage_override.mstone", "ignore"', '"termsofuse.bypassNotification", true', '"media.volume_scale", "0.0"', ...prefs.split(',').filter(Boolean).map(p => `"${p.split('=')[0]}", ${p.split('=')[1]}`)].map(p => `user_pref(${p});`).join('\n'));
    const page = fs.readFileSync(f, 'utf8').replace(/<head[^>]*>/, m => `${m}<script>const POULS = ${POULS}, VIF = ${VIF}; (${espion})()</script>`).replace(/<\/body>(?![\s\S]*<\/body>)/, () => `<script>(${banc})(${JSON.stringify(s)},${attente},${!!photo})</script></body>`);
    console.log(`== ${f} ${s}`);
    let ff, fini = false;
    await new Promise(fin => {
      const stop = () => { if(fini) return; fini = true; clearTimeout(to); srv.close(); srv.closeAllConnections(); try{ execFileSync('taskkill', ['/PID', ff.pid, '/T', '/F'], {stdio:'ignore'}); }catch(e){} fin(); };
      for(const g of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.once(g, () => { stop(); process.exit(1); });
      const srv = http.createServer((q, r) => {
        if(q.method === 'POST'){ let b = ''; q.on('data', d => b += d); q.on('end', () => {
          const o = JSON.parse(b);
          if(o.fini){ r.end(); return stop(); }
          if(o.photo){ fs.mkdirSync(photo, {recursive:true}); fs.writeFileSync(path.join(photo, `${path.basename(f, '.html')}_${s.replace(/:/g, '-')}_${o.photo}.png`), Buffer.from(o.d.split(',')[1], 'base64')); }
          else if(o.tue && INTACT) console.log('aucune panne provoquée'); else if(o.tue){ const g = gpuDe(dir); if(g.length !== 1) console.log(`${g.length} processus gpu trouvé : rien arrêté ; processus : ${gpuDe.vus}`); else { execFileSync('taskkill', ['/PID', String(g[0].pid), '/F'], {stdio:'ignore'}); console.log('processus gpu du Firefox de mesure arrêté'); } }
          else console.log(JSON.stringify(o)); r.end(); }); }
        else if(q.url.startsWith('/jeu')){ r.setHeader('content-type', 'text/html; charset=utf-8'); r.end(page); } else { r.statusCode = 404; r.end(); }
      });
      const to = setTimeout(() => { console.log('trop long, arrêt'); stop(); }, 45000);
      srv.listen(0, '127.0.0.1', () => { ff = spawn(FF, [...(FEN ? [] : ['-headless']), '-no-remote', '-wait-for-browser', '-profile', dir, '-width', String(tw), '-height', String(th), `http://127.0.0.1:${srv.address().port}/jeu${s.startsWith('titre') ? '' : '?skipIntro=1'}`], {stdio:'ignore', env:{...process.env, MOZ_HEADLESS_WIDTH:String(tw), MOZ_HEADLESS_HEIGHT:String(th)}}); });
    });
    await new Promise(r => setTimeout(r, 800)); try{ fs.rmSync(dir, {recursive:true, force:true, maxRetries:5, retryDelay:300}); }catch(e){}
  }
})();
