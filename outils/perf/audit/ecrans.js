// v63 (perf) : coût des écrans d'interface en pleine résolution (résultats de fin de chapitre, pause, game over,
// victoire, accueil, ouverture). node outils/perf/audit/ecrans.js [largeur] [hauteur] [dsf]  (GAME = autre build)
// v0.10.01 : toutes les pages du menu aussi (ONLY=menus : accueil, souris qui bouge, mercerie, crédits, réglages, chapitres…,
// écran titre, coin de XELIAX, annonce de la saison 2).
// Chaque image : render() chronométré, puis lecture d'un pixel (force la fin du dessin). Médiane et pire sur 120 images,
// première seconde de l'écran (animations d'entrée) et régime établi à part ; canvas créés et pixels alloués comptés.
const ROOT = require('path').resolve(__dirname, '../../..');
const { chromium } = require(process.env.PW || (require('fs').existsSync(ROOT + '/node_modules/playwright') ? ROOT + '/node_modules/playwright' : 'playwright'));
const GAME = require('url').pathToFileURL(process.env.GAME || ROOT + '/dist/aventure.html').href;
const VW = +(process.argv[2] || 2100), VH = +(process.argv[3] || 1300), DSF = +(process.argv[4] || 1);
(async () => {
  const b = await chromium.launch({args:process.env.GPU ? ['--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--use-angle=d3d11', '--enable-accelerated-2d-canvas'] : []});
  const ctx = await b.newContext({viewport:{width:VW, height:VH}, deviceScaleFactor:DSF});
  await ctx.addInitScript(() => {
    Object.defineProperty(navigator, 'getGamepads', {configurable:true, value:() => [null, null, null, null]});
    window.requestAnimationFrame = () => 0;   // on fait avancer le jeu à la main
    window.__cv = 0; window.__px = 0;
    const ce = document.createElement; document.createElement = function(t){ if(String(t).toLowerCase() === 'canvas') window.__cv++; return ce.apply(this, arguments); };
    const d = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, 'height');
    Object.defineProperty(HTMLCanvasElement.prototype, 'height', {configurable:true, get:d.get, set(v){ d.set.call(this, v); window.__px += this.width * v; }});
  });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(GAME); await p.waitForTimeout(700);
  const SCREENS = ['teaser', 'chapter', 'pause', 'over', 'win', 'title', 'opening'];
  const MENUS = ['title', 'souris', 'look', 'settings', 'son', 'jeu', 'controls', 'credits', 'bonus', 'chapters', 'intro', 'opening', 'pet', 'annonce'];
  if(process.env.ONLY === 'menus') process.env.ONLY = MENUS.join(',');
  for(const name of (process.env.ONLY ? process.env.ONLY.split(',') : SCREENS)){
    const r = await p.evaluate(name => {
      const tiny = document.createElement('canvas').getContext('2d', {willReadFrequently:true});
      const flush = () => { tiny.drawImage(canvas, 0, 0, 1, 1); tiny.getImageData(0, 0, 1, 1); };
      newRun(0); loadRoom(0, 3); fade = 0; fadeDir = 0; pendingAction = null; setState('play'); if(cine) finishCine(); bannerT = 0;
      for(let i = 0; i < 20; i++) step();
      if(name === 'chapter'){ chCoins = 5; chapterClear(); if(clearInfo) clearInfo.teaser = null; }
      else if(name === 'teaser'){ chCoins = 5; chapterClear(); if(clearInfo && clearInfo.teaser) clearInfo.teaser.t = 0; }
      else if(name === 'title'){ setState('title'); menu.page = 'home'; }
      else if(name === 'souris'){ setState('title'); menu.page = 'home'; }
      else if(['look', 'settings', 'son', 'jeu', 'controls', 'credits', 'bonus', 'chapters'].includes(name)){ setState('title'); menu.page = 'home'; menu.t = 1; goPage(name); }
      else if(name === 'intro'){ setState('intro'); introGo(TITLE_SCREEN); }
      else if(name === 'pet'){ setState('title'); openPet(); }
      else if(name === 'annonce') startAnnonce(true);
      else if(name === 'opening'){ if(typeof startOpening === 'function') startOpening(); else setState('opening'); }
      else setState(name);
      fade = 0; fadeDir = 0;
      let souris = 0;
      const one = () => { if(name === 'souris'){ menu.mx = 320 + Math.sin(++souris * 0.05) * 280; menu.my = 180 + Math.cos(souris * 0.04) * 150; } step(); CANVAS_UI = !!uiCanvasFor(); fitCanvas(); const a = performance.now(); render(0.5); flush(); return performance.now() - a; };
      function uiCanvasFor(){ return typeof uiCanvas === 'function' ? uiCanvas() : UI_STATES.has(state); }
      const cv0 = __cv, px0 = __px, enter = [], steady = [];
      for(let i = 0; i < 60; i++) enter.push(one());
      const cv1 = __cv, px1 = __px;
      for(let i = 0; i < 120; i++) steady.push(one());   // (indice : 180 étapes au total, il dure 230)
      const med = q => { const c = [...q].sort((x, y) => x - y); return +c[c.length >> 1].toFixed(2); };
      return {name, state, canvas:canvas.width + 'x' + canvas.height, enterMed:med(enter), enterMax:+Math.max(...enter).toFixed(1), steadyMed:med(steady), steadyMax:+Math.max(...steady).toFixed(1),
        canvasEnter:cv1 - cv0, mpxEnter:+((px1 - px0) / 1e6).toFixed(1), canvasSteady:__cv - cv1, mpxSteady:+((__px - px1) / 1e6).toFixed(1)};
    }, name);
    console.log(JSON.stringify(r));
  }
  if(errs.length) console.log('ERREURS', errs.slice(0, 5));
  await b.close();
})();
