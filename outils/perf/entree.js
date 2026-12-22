// Entrée dans un chapitre et dans une salle : durée de chaque image pendant le fondu et juste après, par la vraie boucle.
//   node outils/perf/entree.js [jeu.html] [options]
//   --faible        petit PC simulé (sans carte graphique, processeur ralenti ×4, 1366 × 768, qualité auto)
//   --ch 0,5        ces chapitres seulement (index 0 à 8) ; --salles 3 : salles visitées par chapitre, au plus
//   --detail        toutes les images de plus de 25 ms de chaque passage
// Scénario : page des chapitres (glisser vers un chapitre), JOUER, puis XELIAX est posé près de la porte et la prend.
// « visible » : l'image précédente restait à l'écran et n'était pas noire. « noir » : temps passé l'écran tout noir.
const {chromium} = require('playwright'), path = require('path'), url = require('url');
const av = process.argv.slice(2), flag = n => { const i = av.indexOf('--' + n); if(i < 0) return false; av.splice(i, 1); return true; };
const opt = (n, d) => { const i = av.indexOf('--' + n); if(i < 0) return d; return av.splice(i, 2)[1]; };
const FAIBLE = flag('faible'), DETAIL = flag('detail'), CH = opt('ch', '0,1,2,3,4,5,6,7,8').split(',').map(Number), NR = +opt('salles', 3);
const GAME = path.resolve(av[0] || path.join(__dirname, '../../dist/aventure.html'));
(async () => {
  const b = await chromium.launch(FAIBLE ? {args:['--disable-gpu']} : {channel:'chromium', args:['--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--use-angle=d3d11', '--enable-accelerated-2d-canvas']});
  const ctx = await b.newContext({viewport:FAIBLE ? {width:1366, height:768} : {width:1920, height:1080}}), p = await ctx.newPage();
  p.on('pageerror', e => console.log('ERREUR', e.message));
  await p.addInitScript(() => { Object.defineProperty(navigator, 'getGamepads', {value:() => [null, null, null, null]}); });
  await p.goto(url.pathToFileURL(GAME).href + '?skipIntro=1'); await p.waitForTimeout(1200);
  await p.evaluate(() => {
    window.hurt = window.killPlayer = window.die = () => {};
    save.unlocked = 4; save.unlocked2 = 4; save.s2Done = save.s2Seen = save.s2Revealed = true; save.demoSeen = {slime:1, swoop:1, arena:1, ascent:1, gecko:1, yeti:1, magpie:1, tower:1}; save.openingSeen = true; refreshMainCh();
    window.__f = []; let av = null, noir = false;
    const r0 = render, st0 = step; let st = 0;
    step = () => { const t = performance.now(); st0(); st += performance.now() - t; };
    // écran noir tenu pendant que le décor se peint (08f) : ces images-là ne passent pas toutes par render()
    if(typeof decorNoir === 'function'){ const n0 = decorNoir; let dans = false;
      decorNoir = ts => { const t = performance.now(), avn = av, nn = noir; dans = true; const r = n0(ts); dans = false; if(r){ if(avn !== null) __f.push({dt:t - avn, d:performance.now() - t, st, vu:!nn, f:1, s:state + '*'}); st = 0; av = t; noir = true; } return r; };
      const r1 = r0; window.__dans = () => dans; }
    render = a => {
      if(window.__dans && __dans()){ r0(a); return; }
      const t = performance.now(); r0(a); const d = performance.now() - t;
      __f.push({dt:av === null ? 0 : t - av, d, st, vu:!noir, f:+fade.toFixed(2), s:state}); st = 0; av = t; noir = fade >= 0.995;
    };
  });
  if(FAIBLE){ const c = await ctx.newCDPSession(p); await c.send('Emulation.setCPUThrottlingRate', {rate:4}); }
  let pire = 0, nb = 0;
  const lire = async nom => {
    const F = await p.evaluate(() => __f.splice(0)), V = F.filter(f => f.vu), m = Math.max(0, ...V.map(f => f.dt)), n = V.filter(f => f.dt > 50).length;
    const noir = F.filter(f => !f.vu).reduce((a, f) => a + f.dt, 0), pn = Math.max(0, ...F.filter(f => !f.vu).map(f => f.dt));
    const tri = F.slice(-40).map(f => f.dt).sort((x, y) => x - y);
    pire = Math.max(pire, m); nb += n;
    console.log(nom.padEnd(20), `pire visible ${m.toFixed(0).padStart(4)} ms   > 50 ms : ${n}   noir ${noir.toFixed(0).padStart(4)} ms (une image : ${pn.toFixed(0)})   ensuite ${tri[20] ? tri[20].toFixed(1) : '-'} ms`);
    if(DETAIL) console.log('   ' + F.filter(f => f.dt > 25).map(f => `${f.dt.toFixed(0)}${f.vu ? '' : ' (noir)'} dessin ${f.d.toFixed(0)} étapes ${f.st.toFixed(0)} fondu ${f.f} ${f.s}`).join(' | '));
  };
  const T = FAIBLE ? 3500 : 1600, vider = () => p.evaluate(() => { __f.length = 0; });
  for(const ci of CH){
    await p.evaluate(ci => { toMenu(); const j = ci === 0 ? 1 : 0; menuSel = j; loadRoom(j, 0); }, ci);
    await p.waitForTimeout(T); await vider();
    if(!(await p.evaluate(ci => CHAPTERS[ci].bonus, ci))){ await p.evaluate(ci => selectApp(ci), ci); await p.waitForTimeout(T); await lire(`${ci} glisser`); }
    await p.evaluate(ci => { delete (save.resume || {})[ci]; newRun(ci); }, ci); await p.waitForTimeout(T); await lire(`${ci}:0 JOUER`);
    const n = await p.evaluate(ci => CHAPTERS[ci].rooms.length, ci);
    for(let r = 1; r < Math.min(n, NR + 1); r++){
      const ok = await p.evaluate(() => { if(cine) finishCine(); cine = null; talk = null; bossDemo = null; if(state !== 'play') setState('play'); if(!door) return false; if(boss) boss.alive = false; player.x = door.x - 90; player.y = door.ceil ? door.y : door.y + door.h - player.h; player.vx = player.vy = 0; snapCamera(); return true; });
      if(!ok) break;
      await p.waitForTimeout(FAIBLE ? 1800 : 900); await vider();
      await p.evaluate(() => { player.x = door.x; player.y = door.ceil ? door.y : door.y + door.h - player.h; exitKind = 'room'; exitT = 1; }); await p.waitForTimeout(T); await lire(`${ci}:${r} porte`);
    }
    if(await p.evaluate(() => typeof BANDS !== 'undefined')) console.log('   mémoire : ' + await p.evaluate(() => {
      const px = c => c ? c.width * c.height * 4 / 1048576 : 0; let bd = 0, s1 = 0, s2 = 0, pl = PL_TILE_PX * 4 / 1048576;
      for(const b of BANDS.values()) for(const t of b.tiles) bd += px(t); if(typeof S1_BANDES !== "undefined") for(const b of S1_BANDES.values()) for(const t of b.tiles) bd += px(t); for(const c of S1_SPR.values()) s1 += px(c); for(const c of S2D.spr.values()) s2 += px(c);
      return `bandes ${bd.toFixed(0)} Mo, images S1 ${s1.toFixed(0)} Mo (${S1_SPR.size}), images S2 ${s2.toFixed(0)} Mo (${S2D.spr.size}), tuiles ${pl.toFixed(0)} Mo, RES_K ${RES_K}, LITE ${LITE}`;
    }));
  }
  console.log(`TOTAL pire visible ${pire.toFixed(0)} ms, ${nb} image(s) visibles de plus de 50 ms`);
  await b.close();
})();
