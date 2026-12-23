// Les écrans d'interface dans le vrai Firefox (même principe que firefox.js : profil temporaire, vraie boucle, sans limite d'images/s).
//   node outils/perf/firefox_menus.js jeu.html [autre.html …] [--fenetre] [--taille 1707x1000] [--scenes home,chapters,…] [--ms 1500]
//     [--skin fantome] [--qualite haute|auto|eco] [--ops] [--essai "code exécuté avant la mesure"] [--pref nom=valeur,…] [--max 45] [--photo dossier]
// Scènes : les pages du menu, titre, opening, annonce, pet, pause, over, chapter, win, souris (l'accueil, souris qui bouge), indice,
//   chapters:N (la page des chapitres sur le chapitre d'index N). Attention : toMenu() ouvre la page des chapitres, pas l'accueil.
// --toiles : à la fin, la liste des toiles repeintes souvent, et si Firefox les dessine encore par la carte graphique (coin vert de
//   gfx.canvas.accelerated.debug) ou au processeur. Firefox rétrograde pour toujours une toile dont plus de 30 % des images
//   (dès la 10e) ont surtout chargé des images neuves.
// --ops : ce que coûte chaque opération du canvas (méthode, toile visée, taille de l'image posée), pour trouver la coupable.
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), {spawn, execFileSync} = require('child_process');
const A = process.argv.slice(2), opt = (n, d) => { const i = A.indexOf('--' + n); return i < 0 ? d : A.splice(i, 2)[1]; }, drap = n => { const i = A.indexOf('--' + n); if(i >= 0) A.splice(i, 1); return i >= 0; };
const FEN = drap('fenetre'), OPS = drap('ops'), GPU = drap('toiles'), [tw, th] = opt('taille', '1707x1000').split('x').map(Number), photo = opt('photo', '');
const TOUT = 'home,chapters,look,settings,son,jeu,controls,credits,bonus,titre,opening,annonce,pet,pause,over,chapter,win';
const scenes = opt('scenes', TOUT).replace('tout', TOUT).split(','), duree = +opt('ms', 1500), skin = opt('skin', 'fantome'), essai = opt('essai', ''), prefs = opt('pref', '').split(',').filter(Boolean).map(p => p.split('=')), max = +opt('max', 45), qualite = opt('qualite', 'haute');
const FF = [process.env.FIREFOX, 'C:/Program Files/Mozilla Firefox/firefox.exe'].find(f => f && fs.existsSync(f));
const banc = async (scenes, duree, skin, OPS, photo, GPU, QUAL) => {
  const dit = o => fetch('/r', {method:'POST', body:JSON.stringify(o)}), att = ms => new Promise(r => setTimeout(r, ms));
  try{
    await att(1200);
    const gl = document.createElement('canvas').getContext('webgl'), ex = gl && gl.getExtension('WEBGL_debug_renderer_info');
    await dit({rendu:gl ? gl.getParameter(ex ? ex.UNMASKED_RENDERER_WEBGL : gl.RENDERER) : 'pas de WebGL', dpr:devicePixelRatio, fen:innerWidth + 'x' + innerHeight});
    window.die = window.hurt = window.killPlayer = () => {}; SET.quality = QUAL; SET.fps = true; save.settings.skin = skin; save.demoSeen = {slime:1, swoop:1, arena:1, ascent:1};
    let I = [], D = [], T = {}, N = {}, l = 0; const r0 = render;
    const mes = a => { const t = performance.now(); r0(a); const e = performance.now(); if(l) I.push(t - l); l = t; D.push(e - t); };
    render = mes;
    const toiles = new Map(); let nImg = 0;
    if(GPU){
      const P = CanvasRenderingContext2D.prototype, tic = () => { nImg++; requestAnimationFrame(tic); }; requestAnimationFrame(tic);
      for(const m of ['fill', 'stroke', 'fillRect', 'clearRect', 'fillText', 'drawImage']){
        const o = P[m]; P[m] = function(...a){ let t = toiles.get(this.canvas); if(!t) toiles.set(this.canvas, t = {n:0, i:-1}); if(t.i !== nImg){ t.i = nImg; t.n++; } return o.apply(this, a); };
      }
    }
    if(OPS){
      const P = CanvasRenderingContext2D.prototype;
      for(const m of ['fill', 'stroke', 'fillRect', 'clearRect', 'fillText', 'strokeText', 'drawImage', 'clip', 'save', 'restore', 'measureText', 'getImageData', 'putImageData', 'createLinearGradient', 'createRadialGradient']){
        const o = P[m]; P[m] = function(...a){ const t = performance.now(), v = o.apply(this, a), e = performance.now() - t;
          let k = m + (this.canvas === canvas ? '' : ' [' + this.canvas.width + 'x' + this.canvas.height + ']');
          if(m === 'drawImage') k += ' <' + a[0].width + 'x' + a[0].height;
          T[k] = (T[k] || 0) + e; N[k] = (N[k] || 0) + 1; return v; };
      }
    }
    const q = (a, k) => { a = a.slice().sort((x, y) => x - y); return +(a[Math.floor(a.length * k)] || 0).toFixed(1); };
    for(const s of scenes){
      const PAGES = ['look', 'settings', 'son', 'jeu', 'controls', 'credits', 'bonus', 'chapters'];
      menu.splash = null; toast.t = 0;
      if(s === 'home' || s === 'souris'){ toMenu(); menu.page = 'home'; menu.t = 1; menu.from = null; menu.introT = 0; }
      else if(s.startsWith('chapters:')){ toMenu(); fade = 0; fadeDir = 0; pendingAction = null; save.settings.creator = true; menu.page = 'chapters'; menu.t = 1; selectApp(+s.slice(9)); }
      else if(PAGES.includes(s)){ toMenu(); fade = 0; fadeDir = 0; pendingAction = null; menu.t = 1; goPage(s); }
      else if(s === 'titre'){ setState('intro'); introGo(TITLE_SCREEN); }
      else if(s === 'opening') startOpening();
      else if(s === 'annonce') startAnnonce(true);
      else if(s === 'pet'){ toMenu(); openPet(); }
      else { newRun(0); loadRoom(0, 3); setState('play'); if(cine) finishCine(); cine = null; bannerT = 0; talk = null; fade = 0; fadeDir = 0; await att(500);
        if(s === 'chapter' || s === 'indice'){ chCoins = 5; chapterClear(); if(clearInfo && s === 'chapter') clearInfo.teaser = null; } else setState(s); }
      fade = 0; fadeDir = 0; pendingAction = null;
      let sm = 0; render = s === 'souris' ? a => { menu.mx = 320 + Math.sin(++sm * 0.05) * 280; menu.my = 180 + Math.cos(sm * 0.04) * 150; mes(a); } : mes;
      await att(1300); I = []; D = []; T = {}; N = {};
      await att(duree);
      const n = D.length || 1, o = {scene:s, etat:state, img_s:Math.round(D.length * 1000 / duree), entre50:q(I, .5), entre95:q(I, .95), script50:q(D, .5), script95:q(D, .95), canvas:canvas.width + 'x' + canvas.height + (LITE ? ' LITE' : '')};
      if(OPS) o.ops = Object.keys(T).sort((a, b) => T[b] - T[a]).slice(0, 12).map(k => `${k} : ${(T[k] / n).toFixed(2)} ms (${(N[k] / n).toFixed(1)}×)`);
      if(window.__etat) o.info = window.__etat();
      await dit(o);
      if(photo) await dit({photo:s, d:canvas.toDataURL('image/png')});
    }
    if(GPU){
      const L = [...toiles].filter(([c, t]) => c.width >= 17 && c.height >= 17 && (t.n >= 5 || c === canvas));
      for(const [c, t] of L.sort((a, b) => b[1].n - a[1].n).slice(0, 25)){
        const d = c.getContext('2d').getImageData(c.width - 8, 4, 1, 1).data, nom = c === canvas ? 'JEU' : [...LAYERS].concat([...BAKED_BACKS], [...SKIN_CACHE]).filter(([, v]) => v.c === c).map(e => e[0])[0] || (c === S2D.cv ? 'S2D' : '');
        await dit({toile:c.width + 'x' + c.height, nom, repeinte:t.n, par:d[1] > 240 && d[0] < 16 && d[2] < 16 ? 'carte graphique' : 'PROCESSEUR'});
      }
    }
  } catch(e){ await dit({erreur:String(e && e.stack || e)}); }
  await dit({fini:1});
};
(async () => {
  for(const f of A){
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ff-menus-'));
    const P = [['layout.frame_rate', 0], ['widget.windows.window_occlusion_tracking.enabled', false], ['browser.shell.checkDefaultBrowser', false], ['browser.aboutwelcome.enabled', false], ['datareporting.policy.dataSubmissionEnabled', false], ['toolkit.telemetry.reportingpolicy.firstRun', false], ['app.update.enabled', false], ['browser.startup.homepage_override.mstone', '"ignore"'], ['termsofuse.bypassNotification', true], ['privacy.reduceTimerPrecision', false], ['media.volume_scale', '"0.0"'], ...(GPU ? [['gfx.canvas.accelerated.debug', true]] : []), ...prefs];
    fs.writeFileSync(path.join(dir, 'user.js'), P.map(([k, v]) => `user_pref("${k}", ${v});`).join('\n'));
    const page = fs.readFileSync(f, 'utf8').replace(/<\/body>(?![\s\S]*<\/body>)/, () => `<script>${essai}</script><script>(${banc})(${JSON.stringify(scenes)},${duree},${JSON.stringify(skin)},${OPS},${!!photo},${GPU},${JSON.stringify(qualite)})</script></body>`);
    console.log('== ' + f + (essai ? ' + essai' : ''));
    await new Promise(fin => {
      let ff, stop = () => { clearTimeout(to); srv.close(); srv.closeAllConnections(); try{ execFileSync('taskkill', ['/PID', ff.pid, '/T', '/F'], {stdio:'ignore'}); } catch(e){} fin(); };
      const srv = http.createServer((q, r) => {
        if(q.method === 'POST'){ let b = ''; q.on('data', d => b += d); q.on('end', () => { r.end(); const o = JSON.parse(b); if(o.fini) stop(); else if(o.photo) fs.writeFileSync(path.join(photo, o.photo + '.png'), Buffer.from(o.d.split(',')[1], 'base64')); else { const ops = o.ops; delete o.ops; console.log(JSON.stringify(o)); if(ops) for(const x of ops) console.log('     ' + x); } }); }
        else if(q.url.startsWith('/jeu')){ r.setHeader('content-type', 'text/html; charset=utf-8'); r.end(page); } else { r.statusCode = 404; r.end(); }
      });
      const to = setTimeout(() => { console.log('trop long, arrêt'); stop(); }, max * 1000);
      srv.listen(0, '127.0.0.1', () => {
        ff = spawn(FF, [...(FEN ? [] : ['-headless']), '-no-remote', '-wait-for-browser', '-profile', dir, '-width', String(tw), '-height', String(th), `http://127.0.0.1:${srv.address().port}/jeu?skipIntro=1`], {stdio:'ignore', env:{...process.env, MOZ_HEADLESS_WIDTH:String(tw), MOZ_HEADLESS_HEIGHT:String(th)}});
      });
    });
    await new Promise(r => setTimeout(r, 800)); try{ fs.rmSync(dir, {recursive:true, force:true, maxRetries:5, retryDelay:300}); } catch(e){}
  }
})();
