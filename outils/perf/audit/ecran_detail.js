// v63 (perf) : détail des premières images d'un écran d'interface : temps par fonction de dessin et canvas créés (avec
// la fonction qui les crée). node outils/perf/audit/ecran_detail.js <écran> [largeur] [hauteur] [dsf]  (GPU=1 : vrai GPU)
const ROOT = require('path').resolve(__dirname, '../../..');
const { chromium } = require(process.env.PW || ROOT + '/node_modules/playwright');
const GAME = require('url').pathToFileURL(process.env.GAME || ROOT + '/dist/aventure.html').href;
const NAME = process.argv[2] || 'chapter', VW = +(process.argv[3] || 2100), VH = +(process.argv[4] || 1300), DSF = +(process.argv[5] || 1);
(async () => {
  const b = await chromium.launch({args:process.env.GPU ? ['--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--use-angle=d3d11', '--enable-accelerated-2d-canvas'] : []});
  const ctx = await b.newContext({viewport:{width:VW, height:VH}, deviceScaleFactor:DSF});
  await ctx.addInitScript(() => {
    Object.defineProperty(navigator, 'getGamepads', {configurable:true, value:() => [null, null, null, null]});
    window.requestAnimationFrame = () => 0;
    window.__mk = {};
    const ce = document.createElement;
    document.createElement = function(t){
      if(String(t).toLowerCase() === 'canvas'){ const st = (new Error().stack || '').split('\n').slice(2, 4).map(l => l.trim().split(' ')[1]).join(' < '); window.__mk[st] = (window.__mk[st] || 0) + 1; }
      return ce.apply(this, arguments);
    };
  });
  const p = await ctx.newPage();
  await p.goto(GAME); await p.waitForTimeout(700);
  const r = await p.evaluate(([name, process_N]) => {
    const tiny = document.createElement('canvas').getContext('2d', {willReadFrequently:true});
    const flush = () => { tiny.drawImage(canvas, 0, 0, 1, 1); tiny.getImageData(0, 0, 1, 1); };
    const T = {};
    for(const f of ['drawScene', 'drawBackground', 'drawWorld', 'drawLighting', 'overlayDim', 'panelBox', 'panelSkin', 'drawHero', 'drawClearStamp', 'drawClearStars', 'cartTab', 'promptLine', 'drawHUD', 'cachedLayer', 'drawPause', 'drawGameOver', 'drawWin', 'drawMenu', 'drawTitle', 'drawOpening', 'drawChapterClear', 'heading', 'drawTeaser', 'appArt', 'drawSkipHint', 'opShadow', 'drawIris', 'drawHome', 'drawHomeScene', 'drawHomeButton', 'drawCover', 'drawSplash', 'drawMenuFx', 'drawMenuToast', 'drawVersion', 'drawAppIcon', 'drawPageContent']){
      if(typeof window[f] !== 'function') continue;
      const o = window[f]; let depth = 0;
      window[f] = function(){ const a = performance.now(); depth++; try{ return o.apply(this, arguments); } finally { depth--; if(!depth) T[f] = (T[f] || 0) + performance.now() - a; } };
    }
    newRun(0); loadRoom(0, 3); fade = 0; fadeDir = 0; pendingAction = null; setState('play'); if(cine) finishCine(); bannerT = 0;
    for(let i = 0; i < 20; i++){ step(); render(0.5); }
    __mk = {};
    if(name === 'chapter'){ chCoins = 5; chapterClear(); if(clearInfo) clearInfo.teaser = null; }
    else if(name === 'teaser'){ chCoins = 5; chapterClear(); for(let i = 0; i < 70; i++) step(); }
    else if(name === 'title'){ setState('title'); menu.page = 'home'; }
    else setState(name);
    fade = 0; fadeDir = 0;
    const out = [];
    for(let i = 0; i < (+process_N || 6); i++){
      for(const k in T) delete T[k];
      step(); CANVAS_UI = typeof uiCanvas === 'function' ? uiCanvas() : UI_STATES.has(state); fitCanvas();
      const a = performance.now(); render(0.5); const js = performance.now() - a; flush(); const all = performance.now() - a;
      out.push({i, js:+js.toFixed(1), all:+all.toFixed(1), parts:Object.fromEntries(Object.entries(T).filter(([, v]) => v > 0.3).map(([k, v]) => [k, +v.toFixed(1)]))});
    }
    return {out, made:__mk};
  }, [NAME, process.env.N || 6]);
  r.out.forEach(o => console.log(JSON.stringify(o)));
  console.log('canvas créés :', JSON.stringify(r.made, null, 1));
  await b.close();
})();
