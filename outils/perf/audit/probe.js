// Audit perf : allers-retours d'onglet rapides. node probe.js [dsf] [resk]
const ROOT = 'C:/Users/Xeliax9/Documents/MAIN(pas_le_character_hein)/STPLEVRAITPS/aventure-specifique';
const { chromium } = require(ROOT + '/node_modules/playwright');
const url = require('url');
const GAME = url.pathToFileURL(ROOT + '/dist/aventure.html').href;
const DSF = +(process.argv[2] || 1), RESK = process.argv[3] ? +process.argv[3] : null;
const HEADED = !!process.env.HEADED;
(async () => {
  const b = await chromium.launch(process.env.CH ? {headless: !HEADED, channel:process.env.CH} : {headless: !HEADED});
  const ctx = await b.newContext({viewport:{width:1280, height:720}, deviceScaleFactor:DSF});
  await ctx.addInitScript(() => {
    Object.defineProperty(navigator, 'getGamepads', {configurable:true, value:() => [null, null, null, null]});
    const raf0 = window.requestAnimationFrame.bind(window);
    window.__inflight = 0; window.__maxInflight = 0; window.__rafCalls = 0;
    window.requestAnimationFrame = cb => {
      window.__rafCalls++; window.__inflight++; window.__maxInflight = Math.max(window.__maxInflight, window.__inflight);
      return raf0(ts => { window.__inflight--; cb(ts); });
    };
    window.__ev = [];
    const log = n => window.__ev.push([n, Math.round(performance.now()), document.visibilityState, typeof state !== 'undefined' ? state : '?']);
    document.addEventListener('visibilitychange', () => log('vis'));
    window.addEventListener('blur', () => log('blur'));
    window.addEventListener('focus', () => log('focus'));
    window.addEventListener('pagehide', () => log('pagehide'));
    window.addEventListener('pageshow', () => log('pageshow'));
    window.addEventListener('freeze', () => log('freeze'), true);
    document.addEventListener('freeze', () => log('freeze'));
    document.addEventListener('resume', () => log('resume'));
  });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(GAME); await p.waitForTimeout(500);
  await p.evaluate(() => { localStorage.clear(); });
  await p.reload(); await p.waitForTimeout(800);
  // instrumentation : loop (frames), step par frame, durée de render, fitCanvas, redimensionnements
  await p.evaluate(() => {
    const r0 = window.render, s0 = window.step, f0 = window.fitCanvas;
    window.__F = []; window.__cur = null; window.__fits = 0; window.__resizes = 0;
    let lastW = canvas.width;
    window.step = () => { if(window.__cur) window.__cur.steps++; s0(); };
    window.fitCanvas = () => { window.__fits++; f0(); if(canvas.width !== lastW){ window.__resizes++; lastW = canvas.width; } };
    window.render = a => {
      const t0 = performance.now(); r0(a); const t1 = performance.now();
      if(window.__cur){ window.__cur.render = t1 - t0; }
    };
    // on mesure chaque image via un rAF parallèle léger ? Non : on enveloppe loop par l'ordre des callbacks.
  });
  // Enveloppe de la boucle : on ne peut pas réassigner loop (référencée par la closure rAF), on mesure donc
  // par un compteur de pas entre deux render.
  await p.evaluate(() => {
    const r1 = window.render, s1 = window.step;
    let steps = 0, lastTs = null;
    window.step = () => { steps++; s1(); };
    window.render = a => {
      const ts = performance.now();
      const t0 = performance.now(); r1(a); const dur = performance.now() - t0;
      window.__F.push({t:Math.round(ts), dt:lastTs == null ? 0 : +(ts - lastTs).toFixed(1), steps, render:+dur.toFixed(2), resk:RES_K, cw:canvas.width, st:state, inflight:window.__inflight});
      steps = 0; lastTs = ts;
      if(window.__F.length > 20000) window.__F.shift();
    };
  });
  await p.evaluate(() => { initAudio && initAudio(); newRun(0); });
  await p.waitForTimeout(1500);
  await p.evaluate(r => { setState('play'); if(r != null){ RES_K = r; fitCanvas(); } }, RESK);
  const mark = () => p.evaluate(() => window.__F.length);
  const stats = (a, z) => p.evaluate(([a, z]) => {
    const F = window.__F.slice(a, z).filter(f => f.dt > 0);
    const s = k => F.map(f => f[k]);
    const avg = v => v.reduce((x, y) => x + y, 0) / Math.max(1, v.length);
    const max = v => Math.max(0, ...v);
    const pct = (v, q) => { const w = [...v].sort((x, y) => x - y); return w[Math.min(w.length - 1, Math.floor(w.length * q))] || 0; };
    return {frames:F.length, dtAvg:+avg(s('dt')).toFixed(2), dtP95:pct(s('dt'), 0.95), dtMax:max(s('dt')), renderAvg:+avg(s('render')).toFixed(2), renderMax:max(s('render')),
      stepsMax:max(s('steps')), steps0:F.filter(f => f.steps === 0).length, steps2p:F.filter(f => f.steps >= 2).length,
      resk:[...new Set(s('resk'))], cw:[...new Set(s('cw'))], states:[...new Set(s('st'))], inflightMax:max(s('inflight'))};
  }, [a, z]);
  const info = () => p.evaluate(() => ({RES_K, cw:canvas.width, SCALE:+SCALE.toFixed(3), perfQ:{...perfQ}, fpsShown, state, CANVAS_UI, maxInflight:__maxInflight, fits:__fits, resizes:__resizes, vis:document.visibilityState, ac:ac ? ac.state : null}));

  const out = {DSF, RESK};
  let m0 = await mark(); await p.waitForTimeout(3000); out.before = await stats(m0, await mark()); out.infoBefore = await info();
  // 10 allers-retours rapides
  const cdp = await ctx.newCDPSession(p);
  await p.evaluate(() => {
    window.__hid = false;
    Object.defineProperty(document, 'hidden', {configurable:true, get:() => window.__hid});
    Object.defineProperty(document, 'visibilityState', {configurable:true, get:() => window.__hid ? 'hidden' : 'visible'});
  });
  const VW = +(process.env.VW || 120);
  m0 = await mark();
  for(let i = 0; i < 10; i++){
    await p.evaluate(() => { window.dispatchEvent(new Event('blur')); window.__hid = true; document.dispatchEvent(new Event('visibilitychange')); });
    await cdp.send('Page.setWebLifecycleState', {state:'frozen'});
    await new Promise(r => setTimeout(r, VW));
    await cdp.send('Page.setWebLifecycleState', {state:'active'});
    await p.evaluate(() => { window.__hid = false; document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('focus')); });
    await new Promise(r => setTimeout(r, VW));
    if(process.env.RESUME) await p.keyboard.press('Escape');   // le joueur reprend aussitôt
  }
  out.during = await stats(m0, await mark());
  out.events = await p.evaluate(() => window.__ev.slice(-50));
  out.infoAfterSwitch = await info();
  // reprise du jeu (comme le joueur : Échap)
  await p.keyboard.press('Escape'); await p.waitForTimeout(50);
  out.stateAfterEsc = await p.evaluate(() => state);
  if(out.stateAfterEsc !== 'play') await p.evaluate(() => setState('play'));
  m0 = await mark(); await p.waitForTimeout(600);
  out.resume600 = await stats(m0, await mark());
  out.firstFramesAfterResume = await p.evaluate(a => window.__F.slice(a, a + 8), m0);
  m0 = await mark(); await p.waitForTimeout(3000);
  out.after = await stats(m0, await mark()); out.infoAfter = await info();
  out.slowAfter = await p.evaluate(a => window.__F.slice(a).filter(f => f.render > 8 || f.dt > 40).map(f => [f.t, f.dt, f.render, f.steps]), m0);
  out.slowAll = await p.evaluate(() => window.__F.filter(f => f.render > 8 || f.dt > 40).map(f => [f.t, f.dt, f.render, f.steps, f.st]));
  out.evAll = await p.evaluate(() => window.__ev.map(e => e.slice(0,2).join('@')).join(' '));
  out.errs = errs;
  console.log(JSON.stringify(out, null, 1));
  await b.close();
})();
