// Mesure dans le vrai Firefox installé (profil temporaire, serveur local) : la vraie boucle, sans limite d'images/s.
//   node outils/perf/firefox.js jeu.html [autre.html …] [--fenetre] [--taille 1707x1000] [--scenes menu,1:0:fin,1:1,coin:fantome,coin:indigo:nuit | tout] [--fn drawHUD,…]
// Pour chaque scène : img/s, durée médiane et 95e centile entre deux images, temps du script ; avec --fn : part de chaque fonction.
//   [--skin fantome] [--js "code"] (exécuté une fois la scène posée) [--avant "code"] (une fois, avant tout : couper une fonction)
//   [--joue ms] : partie simulée de cette durée dans chaque scène avant la mesure (XELIAX traverse la salle, tire, est touché, meurt, met en pause)
//   [--sans f1,f2] : dans chaque scène, coupe ces fonctions de dessin l'une après l'autre (« ctx.clip » : toutes les découpes) : ms par image gagnées (le coût sur la carte
//   graphique ne se voit pas dans « script »)
//   [--lourd] : dans chaque scène, les opérations du canvas du jeu que Firefox fait mal ou pas du tout sur la carte graphique, par image et par fonction
//   [--qualite auto|haute|eco] : haute par défaut (rien ne baisse) ; auto : ce que vit le joueur
//   [--toiles] : qui a créé les canvas encore gardés (assez grands pour la carte graphique), et leur poids
//   [--prefs nom=valeur,…] : préférences de Firefox ; [--limite ms] : durée au plus par fichier (45000, jamais plus de 110000 en tout : l'outil s'arrête avant le délai de celui qui l'appelle)
// acc : le canvas du jeu est-il dessiné par la carte graphique (vrai) ou au processeur (faux) ? Firefox ne revient JAMAIS en arrière pour un canvas :
//   il l'abandonne au processeur dès que plus de 30 % de ses images ont eu une opération qu'il ne sait pas faire sur la carte (« overlay », relecture…).
// cpu : les toiles refaites à chaque image (fond, lumière…) qui sont, elles, au processeur (renvoyées à la carte à chaque image : lent).
// toiles : canvas créés et encore gardés / dont assez grands pour la carte graphique (Firefox en accepte 200 au plus, les suivants sont au processeur).
// Taille en unités CSS (écran 2560x1600 à 150 % = 1707 de large). Sans --fenetre, Firefox tourne caché : comparer seulement, chiffres pas réels.
// --dpr 1.5 : finesse de l'écran forcée (utile caché, où elle vaut 1). Coin de XELIAX : redessiné à chaque image ici, alors que le jeu
// saute les images où rien n'a bougé (PET_VU) ; pour la vraie cadence, --saut.
// Si script50 = entre50 et des dizaines de ms : Firefox dessine le canvas au processeur ; script < 1 ms : par la carte graphique.
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), {spawn, execFileSync} = require('child_process');
const A = process.argv.slice(2), opt = (n, d) => { const i = A.indexOf('--' + n); return i < 0 ? d : A.splice(i, 2)[1]; };
const wi = A.indexOf('--fenetre'), FEN = wi >= 0; if(FEN) A.splice(wi, 1);
const si = A.indexOf('--saut'), SAUT = si >= 0; if(SAUT) A.splice(si, 1);
const qi = A.indexOf('--toiles'), QUI = qi >= 0; if(QUI) A.splice(qi, 1);
const li = A.indexOf('--lourd'), LOURD = li >= 0; if(LOURD) A.splice(li, 1);
const [tw, th] = opt('taille', '1707x1000').split('x').map(Number), scenes = opt('scenes', 'menu,1:0:fin,1:1').split(','), fns = opt('fn', '').split(',').filter(Boolean), duree = +opt('ms', 2500), skin = opt('skin', ''), js = opt('js', ''), avant = opt('avant', ''), joue = +opt('joue', 0), prefs = opt('prefs', ''), dpr = opt('dpr', ''), qualite = opt('qualite', 'haute'), sans = opt('sans', '').split(',').filter(Boolean), limite = Math.min(110000, +opt('limite', 45000));
const vi = A.indexOf('--vrai'), VRAI = vi >= 0; if(VRAI) A.splice(vi, 1);   // --vrai : comme chez le joueur, fichier ouvert directement (file://), images synchronisées à l'écran, plein écran (kiosque)
const ONGLETS = +opt('onglets', 0);   // --onglets n : n autres onglets du jeu ouverts dans la même fenêtre, avec beaucoup d'images gardées
const T_DEBUT = Date.now();
let fermer = null, fini = true, dossier = '';
// arrêté de l'extérieur : Firefox est fermé avant de partir
for(const g of ['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGBREAK']) process.on(g, () => { if(!fini && fermer) fermer(); try{ fs.rmSync(dossier, {recursive:true, force:true, maxRetries:5, retryDelay:300}); }catch(e){} process.exit(1); });
const FF = [process.env.FIREFOX, 'C:/Program Files/Mozilla Firefox/firefox.exe'].find(f => f && fs.existsSync(f));
// posé avant le jeu : compte les canvas encore vivants
const compteur = () => { const L = window.__toiles = [], c0 = document.createElement; document.createElement = function(t, ...a){ const e = c0.call(this, t, ...a); if(String(t).toLowerCase() === 'canvas') { L.push(new WeakRef(e)); if(window.__qui) e.__qui = new Error().stack.split('\n').slice(1, 5).map(l => l.split('@')[0]).join('<'); } return e; }; };
const banc = async (scenes, fns, duree, skin, js, avant, joue, sans, lourd, quiToiles, saut, qualite) => {
  const env = {}; const dit = o => fetch((window.__RAPPORT || '') + '/r', {method:'POST', mode:'no-cors', body:JSON.stringify(o)}), att = ms => new Promise(r => setTimeout(r, ms));
  try{
    await att(1500);
    const gl = document.createElement('canvas').getContext('webgl'), ex = gl && gl.getExtension('WEBGL_debug_renderer_info');
    await dit({rendu:gl ? gl.getParameter(ex ? ex.UNMASKED_RENDERER_WEBGL : gl.RENDERER) : 'pas de WebGL', dpr:devicePixelRatio, fen:innerWidth + 'x' + innerHeight});
    const H0 = {hurt:window.hurt, die:window.die, killPlayer:window.killPlayer};
    const abri = on => { for(const f in H0) window[f] = on ? () => {} : H0[f]; }; abri(true);
    // le carré vert que Firefox pose en haut à droite des canvas de la carte graphique (gfx.canvas.accelerated.debug)
    const son = document.createElement('canvas'); son.width = son.height = 4; const sg = son.getContext('2d', {willReadFrequently:true});
    const acc = c => { sg.clearRect(0, 0, 4, 4); sg.drawImage(c, c.width - 8, 4, 4, 4, 0, 0, 4, 4); const d = sg.getImageData(1, 1, 1, 1).data; return d[1] > 240 && d[0] < 20 && d[2] < 20; };
    if(quiToiles) window.__qui = 1;
    const nToiles = () => { const v = __toiles.map(w => w.deref()).filter(Boolean); return v.length + '/' + v.filter(c => c.width * c.height >= 16384 && Math.min(c.width, c.height) >= 16).length; };
    if(skin) SET.skin = skin; if(avant) (0, eval)(avant);
    SET.quality = qualite; save.demoSeen = {slime:1, swoop:1, arena:1, ascent:1};
    let I = [], D = [], T = {}, l = 0; const r0 = render;
    render = a => { if(!saut) try{ PET_VU = ''; }catch(e){} const t = performance.now(); r0(a); const e = performance.now(); if(l) I.push(t - l); l = t; D.push(e - t); };
    for(const f of fns){ const o = window[f]; if(!o) continue; T[f] = 0; window[f] = function(...a){ const t = performance.now(); try{ return o.apply(this, a); } finally { T[f] += performance.now() - t; } }; }
    const q = (a, k) => { a = a.slice().sort((x, y) => x - y); return +(a[Math.floor(a.length * k)] || 0).toFixed(1); };
    if(scenes[0] === 'tout'){ scenes = []; CHAPTERS.forEach((c, i) => c.rooms.forEach((r, j) => scenes.push(i + ':' + j))); }
    for(const s of scenes){
      const [c, r, fin] = s.split(':');
      if(c === 'coin'){   // le coin de XELIAX : coin[:couleur[:nuit]] (coin:fantome:nuit = lampe éteinte)
        if(r) save.settings.skin = r; HERO.skin = null; applySettings(); menu.splash = 0; toMenu(); openPet(); fade = 0; fadeDir = 0; pet.full = 2; pet.nextEv = 1e9; if(fin === 'nuit') petLamp(); }
      else if(c === 'menu'){ menu.splash = 0; toMenu(); fade = 0; fadeDir = 0; if(r) goPage(r); }
      else { newRun(+c); loadRoom(+c, +r); fade = 0; fadeDir = 0; setState('play'); if(cine) finishCine(); cine = null; bannerT = 0; talk = null;
        if(fin && checkpoints[0]){ const k = checkpoints[checkpoints.length - 1]; player.x = k.x; player.y = k.y - 60; player.vy = 0; } }
      if(js) (0, eval)(js);
      if(joue && c !== 'menu' && c !== 'coin'){   // une vraie partie, en accéléré : traversées, tirs, coups, morts, pause
        const t0 = performance.now(); let k = 0, dir = 1; abri(false);
        while(performance.now() - t0 < joue){
          await att(100); k++;
          if(state === 'over' || state === 'chapter' || state === 'title' || rIndex !== +r || chIndex !== +c){ if(fade === 0 && fadeDir === 0) { newRun(+c); loadRoom(+c, +r); setState('play'); } continue; }
          if(cine) finishCine(); if(talk && state === 'talk') setState('play'); talk = null; bossDemo = null;
          if(k % 80 === 0) setState('pause'); else if(k % 80 === 12 && state === 'pause') setState('play');
          if(state !== 'play') continue;
          player.x += dir * 22; if(player.x > room.w - 40) dir = -1; if(player.x < 30) dir = 1; player.y = Math.min(player.y, 250); player.vy = -1;
          if(k % 9 === 0 && window.boom) boom(player.x, player.y, 12, '#ffd54a');
          if(k % 90 === 45) lives = 1; if(k % 200 === 199) lives = 5;
        }
        abri(true); if(state !== 'play') setState('play');
      }
      await att(lourd ? 400 : 1500); I = []; D = []; for(const f in T) T[f] = 0;
      await att(duree);
      const n = D.length, o = {scene:s, img_s:Math.round(n * 1000 / duree), entre50:q(I, .5), entre95:q(I, .95), script50:q(D, .5), script95:q(D, .95), RES_K, LITE, canvas:canvas.width + 'x' + canvas.height, acc:acc(canvas), toiles:nToiles()};
      { const F = {fond:() => S2D.cv, lumiere:() => LUM.c, formes:() => FORME.c, eclat:() => ECLAT.c}, X = []; for(const k in F){ try{ const e = F[k](); if(e && e.width * e.height >= 16384 && !acc(e)) X.push(k); }catch(e){} } if(X.length) o.cpu = X.join(','); }
      for(const f in T) o[f] = +(T[f] / n).toFixed(2);
      await dit(o);
      if(quiToiles){ const Q = {}; for(const w of __toiles){ const e = w.deref(); if(e && e.width * e.height >= 16384){ const k = e.__qui || 'chargement'; Q[k] = Q[k] || [0, 0]; Q[k][0]++; Q[k][1] += e.width * e.height * 4 / 1048576; } } for(const k in Q) Q[k] = Q[k][0] + ' / ' + Q[k][1].toFixed(1) + ' Mo'; await dit({toiles:Q}); }
      if(lourd){   // recensement, sur 60 images, XELIAX traversant la salle : ce que Firefox ne fait pas, ou mal, sur la carte graphique, posé droit dans le canvas du jeu
        const P = CanvasRenderingContext2D.prototype, N = {}, or = {}, deg = new WeakMap(), rond = new WeakMap(), r1 = render; let n = 0;
        const lieu = () => new Error().stack.split('\n').map(l => l.split('@')[0].replace(/\/<$/, '')).filter(x => x && !/^(lieu|note|P\[|render|loop|drawScene|drawWorld|banc)/.test(x)).slice(0, 3).join(' < ');
        const note = (g, k) => { if(g.canvas !== canvas) return; const c = k + ' : ' + lieu(); N[c] = (N[c] || 0) + 1; };
        const mets = (m, av) => { or[m] = P[m]; P[m] = function(...a){ av.call(this, a); const q = or[m].apply(this, a); if(q) deg.set(q, m === 'createRadialGradient'); return q; }; };
        mets('createRadialGradient', function(){ note(this, 'dégradé rond créé'); }); mets('createLinearGradient', function(){ note(this, 'dégradé créé'); });
        mets('beginPath', function(){ rond.set(this, 0); }); mets('rect', function(){ rond.set(this, (rond.get(this) || 0) + 1); }); for(const m of ['moveTo', 'arc', 'ellipse', 'roundRect', 'arcTo']) mets(m, function(){ rond.set(this, 9); });
        mets('clip', function(a){ if(typeof a[0] === 'object' || rond.get(this) > 1) note(this, 'découpe en forme'); });
        for(const m of ['fill', 'stroke', 'fillRect', 'strokeRect', 'fillText', 'strokeText', 'drawImage']) mets(m, function(a){
          const op = this.globalCompositeOperation; if(!['source-over', 'lighter', 'multiply', 'screen', 'destination-out', 'destination-over', 'source-atop', 'copy'].includes(op)) note(this, 'mode ' + op);
          if(m === 'drawImage' && Math.max(a[0].width, a[0].height) > 5280) note(this, 'image de plus de 5280 px'); if(this.shadowBlur) note(this, 'ombre floue'); if(this.filter && this.filter !== 'none') note(this, 'filtre');
          if(m !== 'drawImage' && deg.get(/^stroke/.test(m) ? this.strokeStyle : this.fillStyle)) note(this, 'dégradé rond posé'); });
        render = a => { r1(a); n++; if(c !== 'menu' && !room.boss){ player.x = 40 + (room.w - 80) * Math.min(1, n / 55); player.y = Math.min(player.y, room.h - 120); player.vy = 0; } }; while(n < 60) await att(20); render = r1; for(const m in or) P[m] = or[m];
        for(const c in N) N[c] = +(N[c] / n).toFixed(1); await dit({lourd:N});
      }
      if(sans.length){
        const mes = async () => { await att(120); I = []; await att(280); return I.reduce((a, b) => a + b, 0) / I.length; }, G = {}; let a = await mes();
        for(const f of sans){ const m = f.startsWith('ctx.'), T0 = m ? CanvasRenderingContext2D.prototype : window, h = m ? f.slice(4) : f, o = T0[h]; if(!o){ G[f] = '?'; continue; } T0[h] = () => {}; const b = await mes(); T0[h] = o; const c = await mes(); G[f] = +((a + c) / 2 - b).toFixed(2); a = c; }
        await dit({gain_ms:G});
      }
    }
  } catch(e){ await dit({erreur:String(e && e.stack || e)}); }
  await dit({fini:1});
};
// Un ancien outil tué avant la fin (timeout…) laisse son Firefox ouvert, qui fausse toutes les mesures : on ferme ceux de plus de 3 minutes.
// Seulement ceux dont le profil est un dossier « ff-mesure-… » de cet outil : jamais le Firefox de l'utilisateur.
function menage(){
  const T = os.tmpdir(), vieux = d => { const m = fs.statSync(d).birthtimeMs; return Date.now() - m > 180000; };
  let dirs = []; try{ dirs = fs.readdirSync(T).filter(d => d.startsWith('ff-mesure-')).map(d => path.join(T, d)).filter(d => { try{ return vieux(d); }catch(e){ return false; } }); }catch(e){}
  if(!dirs.length) return;
  try{
    const l = execFileSync('powershell', ['-NoProfile', '-Command', "Get-CimInstance Win32_Process -Filter \"Name='firefox.exe'\" | ForEach-Object { \"$($_.ProcessId)|$($_.CommandLine)\" }"], {encoding:'utf8'});
    for(const x of l.split(/\r?\n/)){ const [pid, ...c] = x.split('|'), cmd = c.join('|'); if(+pid && dirs.some(d => cmd.includes(path.basename(d)))) try{ execFileSync('taskkill', ['/PID', pid, '/T', '/F'], {stdio:'ignore'}); console.log('ancien Firefox de mesure fermé : ' + pid); }catch(e){} }
  }catch(e){}
  for(const d of dirs) try{ fs.rmSync(d, {recursive:true, force:true, maxRetries:5, retryDelay:300}); }catch(e){}
}
(async () => {
  menage();
  for(const f of A){
    const dir = dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'ff-mesure-'));
    fs.writeFileSync(path.join(dir, 'user.js'), [...(VRAI ? [] : ['"layout.frame_rate", 0']), '"widget.windows.window_occlusion_tracking.enabled", false', '"browser.shell.checkDefaultBrowser", false', '"browser.aboutwelcome.enabled", false', '"datareporting.policy.dataSubmissionEnabled", false', '"toolkit.telemetry.reportingpolicy.firstRun", false', '"app.update.enabled", false', '"browser.startup.homepage_override.mstone", "ignore"', '"termsofuse.bypassNotification", true', '"privacy.reduceTimerPrecision", false', '"media.volume_scale", "0.0"', '"gfx.canvas.accelerated.debug", true', ...(dpr ? [`"layout.css.devPixelsPerPx", "${dpr}"`] : []), ...prefs.split(',').filter(Boolean).map(p => `"${p.split('=')[0]}", ${p.split('=')[1]}`)].map(p => `user_pref(${p});`).join('\n'));
    const page = fs.readFileSync(f, 'utf8').replace(/<head[^>]*>/, m => `${m}<script>(${compteur})()</script>`).replace(/<\/body>(?![\s\S]*<\/body>)/, () => `<script>(${banc})(${JSON.stringify(scenes)},${JSON.stringify(fns)},${duree},${JSON.stringify(skin)},${JSON.stringify(js)},${JSON.stringify(avant)},${joue},${JSON.stringify(sans)},${LOURD},${QUI},${SAUT},${JSON.stringify(qualite)})</script></body>`);
    console.log('== ' + f);
    await new Promise(fin => {
      let ff, stop = () => { if(fini) return; fini = true; clearTimeout(to); srv.close(); srv.closeAllConnections(); try{ execFileSync('taskkill', ['/PID', ff.pid, '/T', '/F'], {stdio:'ignore'}); } catch(e){} fin(); };
      const srv = http.createServer((q, r) => {
        if(q.method === 'POST'){ let b = ''; q.on('data', d => b += d); q.on('end', () => { r.end(); const o = JSON.parse(b); if(o.fini) stop(); else console.log(JSON.stringify(o)); }); }
        else if(q.url.startsWith('/jeu')){ r.setHeader('content-type', 'text/html; charset=utf-8'); r.end(page); } else { r.statusCode = 404; r.end(); }
      });
      const to = setTimeout(() => { console.log('trop long, arrêt'); stop(); }, Math.max(1000, Math.min(limite, 112000 - (Date.now() - T_DEBUT))));
      fermer = stop; fini = false;
      srv.listen(0, '127.0.0.1', () => {
        const jeu = path.join(dir, 'jeu.html'); if(VRAI) fs.writeFileSync(jeu, page.replace(/<head[^>]*>/, m => `${m}<script>window.__RAPPORT = 'http://127.0.0.1:${srv.address().port}'</script>`));
        ff = spawn(FF, [...(FEN ? [] : ['-headless']), ...(VRAI && FEN ? ['--kiosk'] : []), '-no-remote', '-wait-for-browser', '-profile', dir, '-width', String(tw), '-height', String(th), ...Array.from({length:VRAI ? ONGLETS : 0}, (_, i) => { const n = path.join(dir, `autre${i}.html`); fs.writeFileSync(n, fs.readFileSync(f, 'utf8').replace(/<\/body>(?![\s\S]*<\/body>)/, () => `<script>window.__plein = Array.from({length:90}, () => { const c = document.createElement('canvas'); c.width = c.height = 300; const g = c.getContext('2d'); g.fillRect(0, 0, 300, 300); return c; }); setTimeout(() => { for(const c of __plein) ctx.drawImage(c, 0, 0); }, 1500);</script></body>`)); return require('url').pathToFileURL(n).href + '?skipIntro=1'; }), VRAI ? require('url').pathToFileURL(jeu).href + '?skipIntro=1' : `http://127.0.0.1:${srv.address().port}/jeu?skipIntro=1`], {stdio:'ignore', env:{...process.env, MOZ_HEADLESS_WIDTH:String(tw), MOZ_HEADLESS_HEIGHT:String(th)}});
      });
    });
    await new Promise(r => setTimeout(r, 800)); try{ fs.rmSync(dir, {recursive:true, force:true, maxRetries:5, retryDelay:300}); } catch(e){}
  }
})();
