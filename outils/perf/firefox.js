// Mesure dans le vrai Firefox installé (profil temporaire, serveur local) : la vraie boucle, sans limite d'images/s.
//   node outils/perf/firefox.js jeu.html [autre.html …] [--fenetre] [--taille 1707x1000] [--scenes menu,1:0:fin,1:1,coin:fantome,coin:indigo:nuit] [--fn drawHUD,…]
// Pour chaque scène : img/s, durée médiane et 95e centile entre deux images, temps du script ; avec --fn : part de chaque fonction.
// Taille en unités CSS (écran 2560x1600 à 150 % = 1707 de large). Sans --fenetre, Firefox tourne caché : comparer seulement, chiffres pas réels.
// --dpr 1.5 : finesse de l'écran forcée (utile caché, où elle vaut 1). Coin de XELIAX : redessiné à chaque image ici, alors que le jeu
// saute les images où rien n'a bougé (PET_VU) ; pour la vraie cadence, --saut.
// Si script50 = entre50 et des dizaines de ms : Firefox dessine le canvas au processeur ; script < 1 ms : par la carte graphique.
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), {spawn, execFileSync} = require('child_process');
const A = process.argv.slice(2), opt = (n, d) => { const i = A.indexOf('--' + n); return i < 0 ? d : A.splice(i, 2)[1]; };
const wi = A.indexOf('--fenetre'), FEN = wi >= 0; if(FEN) A.splice(wi, 1);
const si = A.indexOf('--saut'), SAUT = si >= 0; if(SAUT) A.splice(si, 1);
const [tw, th] = opt('taille', '1707x1000').split('x').map(Number), scenes = opt('scenes', 'menu,1:0:fin,1:1').split(','), fns = opt('fn', '').split(',').filter(Boolean), duree = +opt('ms', 2500), dpr = opt('dpr', '');
const FF = [process.env.FIREFOX, 'C:/Program Files/Mozilla Firefox/firefox.exe'].find(f => f && fs.existsSync(f));
const banc = async (scenes, fns, duree, saut) => {
  const env = {}; const dit = o => fetch('/r', {method:'POST', body:JSON.stringify(o)}), att = ms => new Promise(r => setTimeout(r, ms));
  try{
    await att(1500);
    const gl = document.createElement('canvas').getContext('webgl'), ex = gl && gl.getExtension('WEBGL_debug_renderer_info');
    await dit({rendu:gl ? gl.getParameter(ex ? ex.UNMASKED_RENDERER_WEBGL : gl.RENDERER) : 'pas de WebGL', dpr:devicePixelRatio, fen:innerWidth + 'x' + innerHeight});
    window.die = window.hurt = window.killPlayer = () => {}; SET.quality = 'haute'; save.demoSeen = {slime:1, swoop:1, arena:1, ascent:1};
    let I = [], D = [], T = {}, l = 0; const r0 = render;
    render = a => { if(!saut) try{ PET_VU = ''; }catch(e){} const t = performance.now(); r0(a); const e = performance.now(); if(l) I.push(t - l); l = t; D.push(e - t); };
    for(const f of fns){ const o = window[f]; if(!o) continue; T[f] = 0; window[f] = function(...a){ const t = performance.now(); try{ return o.apply(this, a); } finally { T[f] += performance.now() - t; } }; }
    const q = (a, k) => { a = a.slice().sort((x, y) => x - y); return +(a[Math.floor(a.length * k)] || 0).toFixed(1); };
    for(const s of scenes){
      const [c, r, fin] = s.split(':');
      if(c === 'coin'){   // le coin de XELIAX : coin[:couleur[:nuit]] (coin:fantome:nuit = lampe éteinte)
        if(r) save.settings.skin = r; HERO.skin = null; applySettings(); menu.splash = 0; toMenu(); openPet(); fade = 0; fadeDir = 0; pet.full = 2; pet.nextEv = 1e9; if(fin === 'nuit') petLamp(); }
      else if(c === 'menu'){ menu.splash = 0; toMenu(); fade = 0; fadeDir = 0; if(r) goPage(r); }
      else { newRun(+c); loadRoom(+c, +r); fade = 0; fadeDir = 0; setState('play'); if(cine) finishCine(); cine = null; bannerT = 0; talk = null;
        if(fin && checkpoints[0]){ const k = checkpoints[checkpoints.length - 1]; player.x = k.x; player.y = k.y - 60; player.vy = 0; } }
      await att(1500); I = []; D = []; for(const f in T) T[f] = 0;
      await att(duree);
      const n = D.length, o = {scene:s, img_s:Math.round(n * 1000 / duree), entre50:q(I, .5), entre95:q(I, .95), script50:q(D, .5), script95:q(D, .95), RES_K, LITE, canvas:canvas.width + 'x' + canvas.height};
      for(const f in T) o[f] = +(T[f] / n).toFixed(2);
      await dit(o);
    }
  } catch(e){ await dit({erreur:String(e && e.stack || e)}); }
  await dit({fini:1});
};
(async () => {
  for(const f of A){
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ff-mesure-'));
    fs.writeFileSync(path.join(dir, 'user.js'), ['"layout.frame_rate", 0', '"widget.windows.window_occlusion_tracking.enabled", false', '"browser.shell.checkDefaultBrowser", false', '"browser.aboutwelcome.enabled", false', '"datareporting.policy.dataSubmissionEnabled", false', '"toolkit.telemetry.reportingpolicy.firstRun", false', '"app.update.enabled", false', '"browser.startup.homepage_override.mstone", "ignore"', '"termsofuse.bypassNotification", true', '"privacy.reduceTimerPrecision", false', '"media.volume_scale", "0.0"', ...(dpr ? [`"layout.css.devPixelsPerPx", "${dpr}"`] : [])].map(p => `user_pref(${p});`).join('\n'));
    const page = fs.readFileSync(f, 'utf8').replace(/<\/body>(?![\s\S]*<\/body>)/, () => `<script>(${banc})(${JSON.stringify(scenes)},${JSON.stringify(fns)},${duree},${SAUT})</script></body>`);
    console.log('== ' + f);
    await new Promise(fin => {
      let ff, stop = () => { clearTimeout(to); srv.close(); srv.closeAllConnections(); try{ execFileSync('taskkill', ['/PID', ff.pid, '/T', '/F'], {stdio:'ignore'}); } catch(e){} fin(); };
      const srv = http.createServer((q, r) => {
        if(q.method === 'POST'){ let b = ''; q.on('data', d => b += d); q.on('end', () => { r.end(); const o = JSON.parse(b); if(o.fini) stop(); else console.log(JSON.stringify(o)); }); }
        else if(q.url.startsWith('/jeu')){ r.setHeader('content-type', 'text/html; charset=utf-8'); r.end(page); } else { r.statusCode = 404; r.end(); }
      });
      const to = setTimeout(() => { console.log('trop long, arrêt'); stop(); }, 45000);
      srv.listen(0, '127.0.0.1', () => {
        ff = spawn(FF, [...(FEN ? [] : ['-headless']), '-no-remote', '-wait-for-browser', '-profile', dir, '-width', String(tw), '-height', String(th), `http://127.0.0.1:${srv.address().port}/jeu?skipIntro=1`], {stdio:'ignore', env:{...process.env, MOZ_HEADLESS_WIDTH:String(tw), MOZ_HEADLESS_HEIGHT:String(th)}});
      });
    });
    await new Promise(r => setTimeout(r, 800)); try{ fs.rmSync(dir, {recursive:true, force:true, maxRetries:5, retryDelay:300}); } catch(e){}
  }
})();
