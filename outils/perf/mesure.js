// Mesure du temps de dessin, salle par salle et écran par écran (Playwright, Chromium avec le GPU si possible).
//
//   node outils/perf/mesure.js                      → toutes les salles + les écrans (menu, pause, résultats…)
//   node outils/perf/mesure.js 1-2 2-4 resultats    → seulement ces scènes (« 1-2 » = saison 1, « s2:3-1 » = saison 2)
//   options : --images 120 (images mesurées par scène), --taille 2560x1440, --dpr 1, --jeu dist/aventure.html,
//             --appels (compte les appels coûteux d'une image : shadowBlur, filter, dégradés, save, textes, drawImage…),
//             --detail (temps de chaque grande fonction de dessin, GPU compris), --fonctions drawA,drawB (les fonctions à détailler),
//             --png dossier (une image par scène, frame fixée : pour comparer deux versions),
//             --igpu (carte graphique intégrée d'un portable), --cpu (sans GPU), --json fichier.json (écrit les résultats)
//
// Pour chaque scène on donne :
//   js     : temps médian passé dans render() (JavaScript seul : le GPU travaille ensuite, en parallèle), en ms ;
//   image  : temps moyen d'une image complète, GPU compris, sur un écran à 240 Hz (--hz : 4 images par étape de jeu) (render() puis attente de la fin du travail du GPU),
//            moins le coût fixe de cette attente (mesuré sur une image vide) ; « pire » = la plus lente ;
//   step   : temps moyen d'une étape de jeu (physique, sons, manette…), 60 fois par seconde ;
//   img/s  : images par seconde affichées par la vraie boucle du jeu, Chromium lancé sans vsync (débit maximum).
//   Budget à 240 Hz = 4,17 ms par image (dessin + GPU), 144 Hz = 6,9 ms, 60 Hz = 16,7 ms.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), url = require('url');

const argv = process.argv.slice(2);
const opt = (name, def) => { const i = argv.indexOf('--' + name); if(i < 0) return def; const v = argv[i + 1]; argv.splice(i, 2); return v; };
const flag = name => { const i = argv.indexOf('--' + name); if(i < 0) return false; argv.splice(i, 1); return true; };
const N = +opt('images', 120);
const [VW, VH] = opt('taille', '2560x1440').split('x').map(Number);
const DPR = +opt('dpr', 1);
const GAME = path.resolve(opt('jeu', process.env.GAME || path.resolve(__dirname, '../../dist/aventure.html')));
const JSON_OUT = opt('json', null);
const FUNCS = opt('fonctions', null), PNG = opt('png', null);
const IGPU = flag('igpu'), HZ = +opt('hz', 240);
const CALLS = flag('appels'), CPU = flag('cpu'), DETAIL = flag('detail') || !!FUNCS;
const only = argv.filter(a => !a.startsWith('--'));

(async () => {
  const args = CPU ? ['--disable-gpu'] : ['--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--use-angle=d3d11', '--enable-accelerated-2d-canvas'];
  if(IGPU) args.push('--force_low_power_gpu');   // portable : la carte graphique intégrée (celle que le navigateur prend souvent)
  args.push('--disable-gpu-vsync', '--disable-frame-rate-limit');   // rAF sans limite : on voit le débit réel
  const b = await chromium.launch({channel:'chromium', args});
  const p = await b.newPage({viewport:{width:VW, height:VH}, deviceScaleFactor:DPR});
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(url.pathToFileURL(GAME).href);
  await p.waitForTimeout(800);
  const gpu = await p.evaluate(() => {
    const g = document.createElement('canvas').getContext('webgl'), e = g && g.getExtension('WEBGL_debug_renderer_info');
    return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'inconnu';
  });
  console.log(`jeu : ${path.relative(process.cwd(), GAME)} | fenêtre ${VW}x${VH} dpr ${DPR} | GPU : ${gpu}`);

  // la liste des scènes (dans la page : on lit CHAPTERS)
  const scenes = await p.evaluate(() => {
    const out = [], s2 = CHAPTERS.findIndex(q => q.season === 2);
    CHAPTERS.forEach((c, ci) => {
      if(c.bonus) return;
      const num = c.season === 2 ? 's2:' + (ci - s2 + 1) : String(ci + 1);
      c.rooms.forEach((r, ri) => out.push({id:`${num}-${ri + 1}`, ci, ri, name:r.name || ''}));
    });
    return out;
  });
  // pages du menu (page = menu.page ; sel = chapitre choisi ; s2 = saison 2 visible, comme après la saison 1)
  const screens = [{id:'accueil', screen:'title', page:'home'}, {id:'chapitres', screen:'title', page:'chapters', sel:0},
    {id:'chapitres-s2', screen:'title', page:'chapters', sel:'s2', s2:true}, {id:'boutique', screen:'title', page:'look'},
    {id:'parametres', screen:'title', page:'settings'}, {id:'son', screen:'title', page:'son'}, {id:'commandes', screen:'title', page:'controls'},
    {id:'credits', screen:'title', page:'credits'}, {id:'pause', screen:'pause', ci:0, ri:1}, {id:'resultats', screen:'chapter', ci:1, ri:3},
    {id:'resultats-1', screen:'chapter', ci:0, ri:3}, {id:'gameover', screen:'over', ci:1, ri:1}];
  let list = [...scenes, ...screens];
  if(only.length) list = list.filter(s => only.includes(s.id));

  // compteur d'appels coûteux (installé seulement avec --appels : il ralentit un peu le dessin)
  if(CALLS) await p.evaluate(() => {
    const P = CanvasRenderingContext2D.prototype; window.__calls = {};
    const bump = k => { __calls[k] = (__calls[k] || 0) + 1; };
    for(const m of ['createLinearGradient', 'createRadialGradient', 'createPattern', 'save', 'fillText', 'strokeText', 'measureText', 'drawImage', 'getImageData', 'putImageData', 'fill', 'stroke', 'arc', 'ellipse', 'bezierCurveTo', 'quadraticCurveTo', 'lineTo', 'fillRect', 'clip']){
      const f = P[m]; P[m] = function(){ bump(m); return f.apply(this, arguments); };
    }
    for(const k of ['shadowBlur', 'filter', 'font']){
      const d = Object.getOwnPropertyDescriptor(P, k);
      Object.defineProperty(P, k, {get: d.get, set(v){ if((k !== 'shadowBlur' || v) && !(k === 'filter' && v === 'none')) bump(k + '='); d.set.call(this, v); }, configurable:true});
    }
    const ce = document.createElement; document.createElement = function(t){ if(String(t).toLowerCase() === 'canvas') bump('nouveau canvas'); return ce.apply(this, arguments); };
  });

  const res = [];
  for(const s of list){
    const r = await p.evaluate(async ({s, N, DETAIL, FUNCS, PNG, HZ}) => {
      // mise en place : la salle (joueur à son départ, immobile) ou l'écran voulu
      input.left = input.right = input.jumpHeld = input.up = input.down = false;
      // qualité automatique coupée : sans vsync elle croirait le PC trop lent ; on mesure toujours en pleine résolution
      autoQuality = () => {}; RES_K = 1; fitCanvas();
      const clean = () => { fade = 0; fadeDir = 0; pendingAction = null; };
      if(s.screen === 'title'){
        if(s.s2){ save.s2Revealed = true; save.bestCh[STORY_END] = save.bestCh[STORY_END] || 60000; }   // la saison 2 apparaît (fin de la saison 1)
        toMenu(); refreshMainCh(); clean(); menu.splash = null; menu.reveal = null;
        if(s.sel !== undefined){ const i = s.sel === 's2' ? CHAPTERS.findIndex(c => c.season === 2 && !c.bonus) : s.sel; menuSel = i; menu.scroll = appPos(appIndex(i)); loadRoom(i, 0); }
        menu.page = s.page; menu.from = null; menu.t = 1;
      }
      else {
        newRun(s.ci); loadRoom(s.ci, s.ri); clean(); setState('play');
        if(typeof finishCine === 'function' && cine) finishCine();
        bannerT = 0; lives = 5; player.invuln = 0; bossDemo = null;   // le tuto du boss est fermé : on mesure le combat
        if(s.screen === 'pause') setState('pause');
        if(s.screen === 'over') setState('over');
        if(s.screen === 'chapter'){ chapterClear(); clean(); state = 'chapter'; stateT = 0; if(clearInfo) clearInfo.teaser = null; }
      }
      const keep = state;
      // la vraie boucle tourne : on laisse passer ~1,5 s (animations d'entrée finies), puis on compte les images affichées
      await new Promise(r => setTimeout(r, 1500));
      // 5 fenêtres de 0,4 s : on garde la médiane (une fenêtre gênée par le système ne fausse pas tout)
      const wins = [];
      for(let w = 0; w < 5; w++){
        const t0 = performance.now(); let n0 = 0;
        await new Promise(res => { const f = () => { n0++; if(performance.now() - t0 < 400) requestAnimationFrame(f); else res(); }; requestAnimationFrame(f); });
        wins.push(n0 * 1000 / (performance.now() - t0));
      }
      wins.sort((x, y) => x - y);
      const fps = wins[2], fpsMin = wins[0];
      // render() image par image, sans rendre la main au navigateur (step + render à la main)
      const times = [], steps = [];
      const ui = UI_STATES.has(state);
      for(let i = 0; i < N; i++){
        let a = performance.now(); step(); steps.push(performance.now() - a);
        if(state !== keep){ state = keep; if(keep === 'play') player.dead = false; }
        canvasModeSync(ui);
        a = performance.now(); render(0.5); times.push(performance.now() - a);
      }
      // image complète, GPU compris : render() puis on attend que le GPU ait fini (lecture d'un pixel de l'image réduite) ;
      // on retire le coût de cette attente, mesuré sur une image vide (un simple fillRect plein écran)
      const tiny = window.__tiny || (window.__tiny = document.createElement('canvas').getContext('2d', {willReadFrequently:true}));
      const flush = () => { tiny.drawImage(canvas, 0, 0, 1, 1); tiny.getImageData(0, 0, 1, 1); };
      const med = q => { const c = [...q].sort((x, y) => x - y); return c[c.length >> 1]; };
      const base = [], full = [];
      for(let i = 0; i < 15; i++){ const a = performance.now(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, canvas.width, canvas.height); flush(); base.push(performance.now() - a); }
      // comme sur un écran à HZ images par seconde : une étape de jeu toutes les HZ / 60 images (240 Hz : 4 images par étape)
      const R = Math.max(1, Math.round(HZ / 60));
      for(let i = 0; i < Math.max(60, 16 * R); i++){
        if(i % R === 0){ step(); if(state !== keep){ state = keep; if(keep === 'play') player.dead = false; } }
        const a = performance.now(); render((i % R + 0.5) / R); flush(); full.push(performance.now() - a);
      }
      const mean = q => q.reduce((x, y) => x + y, 0) / q.length;
      const b0 = med(base), gpu = Math.max(0, mean(full) - b0), worst = Math.max(0, Math.max(...full) - b0);
      // --detail : ce que coûte chaque grande fonction de dessin, GPU compris. On la remplace par une fonction vide et on
      // regarde combien de temps l'image complète gagne (couper l'image en morceaux pour attendre le GPU entre chaque
      // fausserait tout : chaque attente oblige le GPU à recharger toute l'image)
      let detail = null;
      if(DETAIL){
        detail = {};
        const names = FUNCS ? FUNCS.split(',') : ['drawBackground', 'drawWorld', 'drawAmbient', 'drawLighting', 'drawLavaHeat', 'drawSkinGlowOver', 'drawHUD', 'drawChapterClear',
          'drawPause', 'drawHomeScene', 'drawWorldPage', 'drawPageContent', 'drawMenuFx', 'overlayDim', 'drawHero', 'drawClearStars', 'drawClearStamp'];
        // une étape par image ici (le coût brut, couches en cache comprises) ; 5 manches qui alternent « avec » et « sans »,
        // on garde la médiane des écarts (le GPU d'un portable change de vitesse sans prévenir)
        const imageTime = () => { const q = []; for(let i = 0; i < 16; i++){ step(); if(state !== keep){ state = keep; if(keep === 'play') player.dead = false; } const a = performance.now(); render(0.5); flush(); q.push(performance.now() - a); } q.sort((x, y) => x - y); return q.slice(3, 13).reduce((x, y) => x + y, 0) / 10; };
        for(const n of names){
          if(typeof window[n] !== 'function') continue;
          const f = window[n]; let used = false;
          const off = function(){ used = true; };
          const d = [];
          for(let r = 0; r < 5; r++){ window[n] = f; const t0 = imageTime(); window[n] = off; const t1 = imageTime(); d.push(t0 - t1); }
          window[n] = f;
          if(used) detail[n] = +med(d).toFixed(2);
        }
      }
      // --png : une image de la scène (frame fixée, pour comparer deux versions pixel par pixel)
      let png = null;
      if(PNG){ frame = 1000; stateT = Math.max(stateT, 200); render(0.5); png = canvas.toDataURL('image/png'); }
      let calls = null;
      if(window.__calls){ for(const k in __calls) delete __calls[k]; render(0.5); calls = {...__calls}; }
      const sum = q => q.reduce((x, y) => x + y, 0);
      const stepAvg = sum(steps) / steps.length;
      return {id:s.id, name:s.name || '', js:med(times), gpu, worst, step:stepAvg, fps, fpsMin, calls, detail, png, canvas:`${canvas.width}x${canvas.height}`};
    }, {s, N, DETAIL, FUNCS, PNG, HZ});
    if(r.png){ fs.mkdirSync(PNG, {recursive:true}); fs.writeFileSync(path.join(PNG, r.id.replace(':', '_') + '.png'), Buffer.from(r.png.split(',')[1], 'base64')); delete r.png; }
    res.push(r);
    console.log(`${r.id.padEnd(11)} ${r.name.slice(0, 22).padEnd(22)} js ${r.js.toFixed(2).padStart(5)} ms  image ${r.gpu.toFixed(2).padStart(5)} ms (pire ${r.worst.toFixed(1).padStart(5)})  step ${r.step.toFixed(2).padStart(5)} ms | ${r.fps.toFixed(0).padStart(4)} img/s (min ${r.fpsMin.toFixed(0)})  (${r.canvas})`);
    if(r.detail) console.log('            gain si on l\'enlève (ms) : ' + Object.entries(r.detail).sort((x, y) => y[1] - x[1]).map(([k, v]) => `${k} ${v}`).join(', '));
    if(r.calls) console.log('            appels : ' + Object.entries(r.calls).sort((x, y) => y[1] - x[1]).map(([k, v]) => `${k} ${v}`).join(', '));
  }
  errs.forEach(e => console.log('ERREUR ' + e));
  if(JSON_OUT) fs.writeFileSync(JSON_OUT, JSON.stringify(res, null, 1));
  await b.close();
})();
