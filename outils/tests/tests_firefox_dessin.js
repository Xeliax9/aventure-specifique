// v0.10.01 : ce que Firefox ne sait pas faire sur la carte graphique ne doit jamais être posé, à chaque image, dans le canvas du jeu
// (il redessine alors l'écran au processeur : 550 → 70 img/s près d'une porte, puis pour toujours). Dans toutes les salles :
// - pas de mode de fusion inconnu de lui (« overlay »…), pas de découpe arrondie, pas de flou ni de filtre ;
// - pas d'image de plus de 5280 pixels de côté ; aucune image posée dans la petite toile de préparation des décors ;
// - une salle quittée ou recommencée rend ses images (Firefox n'accepte que 200 canvas sur la carte graphique).
// Mesure dans le vrai Firefox : node outils/perf/firefox.js dist/aventure.html --lourd --scenes tout
// usage : node outils/tests/tests_firefox_dessin.js (après node outils/build.js)
const {chromium} = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({viewport:{width:1707, height:960}, deviceScaleFactor:1.5}), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { window.requestAnimationFrame = () => 0; });
  await p.goto(require('url').pathToFileURL(process.env.GAME || require('path').resolve(__dirname, '../../dist/aventure.html')).href + '?skipIntro=1');
  await p.waitForTimeout(600);
  const out = await p.evaluate(async () => {
    const o = [], ok = (c, m) => o.push((c ? 'PASS ' : 'FAIL ') + m), P = CanvasRenderingContext2D.prototype, N = {}, rond = new WeakMap();
    let ou = '', note = false;
    window.hurt = window.die = window.killPlayer = () => {}; SET.quality = 'haute'; save.demoSeen = {slime:1, swoop:1, arena:1, ascent:1, gecko:1, yeti:1, magpie:1};
    const BON = new Set(['source-over', 'lighter', 'multiply', 'screen', 'destination-out', 'destination-over', 'source-atop', 'copy']);
    const dit = (g, k) => { if(!note || g.canvas !== canvas) return; const s = new Error().stack; if(/\b(drawWall|drawSolid|drawBossDemo)\b/.test(s)) return;   // bloc pas encore cuit, ou écran d'explication
      const f = s.split('\n').slice(3, 6).map(l => (l.match(/at (\S+)/) || [])[1]).join(' < '); (N[k] = N[k] || new Set()).add(ou + ' ' + f); };
    const mets = (m, av) => { const f = P[m]; P[m] = function(...a){ av.call(this, a); return f.apply(this, a); }; };
    mets('beginPath', function(){ rond.set(this, 0); }); mets('rect', function(){ rond.set(this, (rond.get(this) || 0) + 1); });
    for(const m of ['moveTo', 'arc', 'ellipse', 'roundRect', 'arcTo']) mets(m, function(){ rond.set(this, 9); });
    mets('clip', function(a){ if(typeof a[0] === 'object' || rond.get(this) > 1) dit(this, 'decoupe'); });
    for(const m of ['fill', 'stroke', 'fillRect', 'fillText', 'drawImage']) mets(m, function(a){
      if(!BON.has(this.globalCompositeOperation)) dit(this, 'mode'); if(this.shadowBlur || (this.filter && this.filter !== 'none')) dit(this, 'flou');
      if(m === 'drawImage'){ if(Math.max(a[0].width, a[0].height) > 5280) dit(this, 'grande'); if(DECOR.g && this === DECOR.g) (N.petite = N.petite || new Set()).add(ou); } });
    { const l0 = LITE; newRun(4); loadRoom(4, 2); setState('play'); if(cine) finishCine(); CANVAS_UI = false; LITE = true; fitCanvas(); for(let i = 0; i < 6; i++){ frame++; render(1); }
      ok(LUM.c && LUM.c.width * LUM.c.height >= 16384, 'effets légers : la carte de lumière reste assez grande pour la carte graphique (' + (LUM.c && LUM.c.width + ' x ' + LUM.c.height) + ')'); LITE = l0; }
    CANVAS_UI = false; fitCanvas();
    let n = 0;
    for(let c = 0; c < CHAPTERS.length; c++) for(let r = 0; r < CHAPTERS[c].rooms.length; r++){
      newRun(c); loadRoom(c, r); fade = 0; fadeDir = 0; setState('play'); if(cine) finishCine(); cine = null; talk = null; bannerT = 0; bossDemo = null; ou = c + ':' + r; n++;
      const L = [[player.x, player.y]]; for(const k of checkpoints) L.push([k.x, k.y - 60]); if(door) L.push([door.x - 50, door.y]);
      for(const s of platforms) if(s.slick || s._cut) L.push([s.x + s.w / 2, s.y - 40]);
      for(const [x, y] of L.slice(0, 7)){
        player.x = x; player.y = y; player.vy = 0;
        camX = prevCamX = clamp(x - W / 2, 0, Math.max(0, room.w - W)); camY = prevCamY = clamp(y - H / 2, 0, Math.max(0, room.h - H));
        note = false; for(let i = 0; i < 14; i++) render(1); note = true; frame++; render(1); decorPompe(); note = false;
      }
    }
    const L = k => N[k] ? ' : ' + [...N[k]].slice(0, 6).join(' ; ') : '';
    ok(!N.mode, `modes de fusion faits par la carte graphique, ${n} salles` + L('mode')); ok(!N.decoupe, 'aucune découpe arrondie dans le canvas du jeu' + L('decoupe'));
    ok(!N.flou, 'ni flou ni filtre' + L('flou')); ok(!N.grande, 'aucune image de plus de 5280 pixels de côté' + L('grande'));
    const d0 = DECOR.g; ok(!d0 || d0.drawImage !== P.drawImage, 'aucune image posée dans la petite toile de préparation');
    // la même salle recommencée : les anciennes images sont rendues
    loadRoom(1, 1); render(1); render(1); const V = platforms.filter(p => p._spr && p._spr.a).map(p => p._spr.a);
    loadRoom(1, 1); render(1);
    ok(V.length > 0 && V.every(c => c.width === 0), `salle recommencée : ${V.length} images rendues tout de suite`);
    render(1); render(1); ok(platforms.some(p => p._spr && p._spr.a && p._spr.a.width > 0), 'et la salle a ses nouvelles images');
    return o;
  });
  console.log(out.join('\n')); console.log((errs.length ? 'FAIL ' : 'PASS ') + 'aucune erreur JavaScript ' + errs.slice(0, 3).join(' | '));
  await b.close(); process.exit(errs.length || out.some(l => l.startsWith('FAIL')) ? 1 : 0);
})();
