// v63 : le réglage « Limiter à 60 images/s » (SET.cap60).
// On remplace requestAnimationFrame et performance.now par une horloge virtuelle pour simuler des écrans 60, 144 et 240 Hz,
// puis on compte les images dessinées (render) et les pas de physique (step).
// Vérifie : ~60 images/s avec la limite, la cadence de l'écran sans ; toujours 60 pas de physique par seconde ;
// activer la limite après plusieurs minutes ne fige plus l'écran (le bug signalé) ; la qualité automatique ne baisse pas
// à cause de la limite ; bascule et sauvegarde au clavier, à la souris et à la manette.
// Usage : node outils/tests/tests_fps60.js
const { chromium } = require('playwright');
const path = require('path'), url = require('url');
const GAME = url.pathToFileURL(process.env.GAME || path.resolve(__dirname, '../../dist/aventure.html')).href;
(async () => {
  const b = await chromium.launch();
  const out = [], ok = (c, m) => out.push((c ? 'PASS ' : 'FAIL ') + m);
  const ctx = await b.newContext({viewport:{width:1280, height:720}});
  await ctx.addInitScript(() => {
    // horloge virtuelle : la boucle du jeu n'avance que quand le test fait « battre » l'écran
    let now = 1000, queue = [];
    window.__vt = () => now;
    performance.now = () => now;
    window.requestAnimationFrame = cb => { queue.push(cb); return queue.length; };
    window.cancelAnimationFrame = () => {};
    // fait tourner l'écran à hz images/s pendant ms millisecondes (jit = gigue en ms, au hasard mais reproductible)
    window.__screen = (hz, ms, jit = 0) => {
      let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const end = now + ms, per = 1000 / hz; let base = now;
      while(now < end){
        base += per; now = base + (jit ? (rnd() - 0.5) * 2 * jit : 0);
        const q = queue; queue = [];
        for(const cb of q) cb(now);
      }
    };
    // manette factice (même principe que tests_manette.js)
    const btn = () => ({pressed:false, touched:false, value:0});
    window.__pad = {id:'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)', index:0, connected:true, mapping:'standard',
      timestamp:0, axes:[0, 0, 0, 0], buttons:Array.from({length:17}, btn)};
    window.__padOn = false;
    Object.defineProperty(navigator, 'getGamepads', {configurable:true, value:() => [window.__padOn ? window.__pad : null, null, null, null]});
  });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(GAME); await p.waitForTimeout(300);
  await p.evaluate(() => localStorage.clear());
  await p.reload(); await p.waitForTimeout(300);
  const T = (fn, a) => p.evaluate(fn, a);
  // compteurs : on enveloppe render et step (fonctions globales appelées par la boucle) ; __light = ne pas vraiment dessiner
  await T(() => {
    const r0 = window.render, s0 = window.step;
    window.__draws = 0; window.__steps = 0; window.__light = false;
    window.render = a => { window.__draws++; if(!window.__light) r0(a); };
    window.step = () => { window.__steps++; s0(); };
  });
  // mesure : cadence de dessin et de physique sur ms millisecondes d'écran à hz
  const measure = (hz, ms, jit = 0) => T(([hz, ms, jit]) => {
    const d0 = __draws, s0 = __steps, f0 = frame; __screen(hz, ms, jit);
    return {draws:(__draws - d0) * 1000 / ms, steps:(__steps - s0) * 1000 / ms, frames:(frame - f0) * 1000 / ms, fps:fpsShown};
  }, [hz, ms, jit]);
  const near = (v, want, tol) => Math.abs(v - want) <= tol;
  const r1 = v => Math.round(v * 10) / 10;

  // ---- en jeu (salle 1-1), pour que la qualité automatique compte aussi
  await T(() => { setSetting('cap60', false); setSetting('fps', true); newRun(0); fade = 0; fadeDir = 0; });
  await measure(60, 500);
  ok(await T(() => state === 'play'), 'en jeu');
  for(const hz of [60, 144, 240]){
    for(const cap of [false, true]){
      await T(c => setSetting('cap60', c), cap);
      await measure(hz, 600, hz === 60 ? 0.3 : 0.5);   // laisse le compteur se caler
      const m = await measure(hz, 2000, hz === 60 ? 0.3 : 0.5);
      const want = cap ? Math.min(60, hz) : hz;
      ok(near(m.draws, want, want * 0.04), `écran ${hz} Hz, limite ${cap ? 'OUI' : 'NON'} : ${r1(m.draws)} images/s dessinées (attendu ≈ ${want})`);
      ok(near(m.steps, 60, 1) && near(m.frames, 60, 1), `écran ${hz} Hz, limite ${cap ? 'OUI' : 'NON'} : physique à ${r1(m.steps)} pas/s (vitesse du jeu inchangée)`);
      ok(near(m.fps, want, want * 0.06), `écran ${hz} Hz, limite ${cap ? 'OUI' : 'NON'} : le compteur affiche ${m.fps} img/s`);
    }
  }
  // même vitesse du jeu avec ou sans la limite : XELIAX court autant
  const run = async (hz, cap) => T(async ([hz, cap]) => {
    setSetting('cap60', cap); loadRoom(0, 0); player.vx = 0; __screen(hz, 100);
    const x0 = player.x; window.dispatchEvent(new KeyboardEvent('keydown', {key:'ArrowRight'}));
    __screen(hz, 500); window.dispatchEvent(new KeyboardEvent('keyup', {key:'ArrowRight'}));
    return player.x - x0;
  }, [hz, cap]);
  const dx = [await run(240, false), await run(240, true), await run(60, false), await run(144, true)];
  ok(dx.every(v => v > 50 && Math.abs(v - dx[0]) <= 8), `même distance parcourue en 0,5 s quelle que soit la cadence (${dx.map(Math.round).join(' / ')} px)`);

  // ---- le bug signalé : plusieurs minutes sans la limite sur un écran rapide, puis on l'active → l'écran ne doit pas se figer
  await T(() => { setSetting('cap60', false); window.__light = true; });
  await measure(240, 180000);   // 3 minutes à 240 Hz
  await T(() => setSetting('cap60', true));
  const after = await measure(240, 1000);
  ok(near(after.draws, 60, 3), `après 3 min sans limite à 240 Hz, activer la limite : ${r1(after.draws)} images/s (l'écran ne se fige pas)`);
  await T(() => setSetting('cap60', false));
  const back = await measure(240, 1000);
  ok(near(back.draws, 240, 8), `puis la désactiver : retour à ${r1(back.draws)} images/s`);
  // la qualité automatique : la limite (16,7 ms entre deux images sur un écran 240 Hz) n'est pas prise pour de la lenteur
  await T(() => { RES_K = 1; perfQ.slow = 0; setSetting('cap60', true); });
  await measure(240, 20000);
  ok(await T(() => RES_K === 1), 'limite active sur un écran 240 Hz pendant 20 s : la qualité ne baisse pas');
  await T(() => { setSetting('cap60', false); window.__light = false; });

  // ---- la bascule dans Paramètres > Jeu : clavier, souris, manette, et la sauvegarde
  await T(() => { toMenu(); fade = 0; fadeDir = 0; menu.splash = null; goPage('home', -1); }); await measure(240, 400);
  await T(() => goPage('settings')); await measure(240, 400);
  await T(() => goPage('jeu')); await measure(240, 600);
  const row = await T(() => jeuRows().findIndex(r => r.id === 'cap60'));
  ok(await T(() => menu.page === 'jeu' && !SET.cap60), 'Paramètres > Jeu, limite sur NON');
  const saved = () => T(() => !!JSON.parse(localStorage.getItem('platformer_save_v2')).settings.cap60);
  const knob = () => T(() => menu.knobs.cap60);
  const key = k => T(k => { window.dispatchEvent(new KeyboardEvent('keydown', {key:k})); window.dispatchEvent(new KeyboardEvent('keyup', {key:k})); }, k);
  await T(r => { menu.sel.jeu = r; }, row);
  await key('Enter'); await measure(240, 500);
  ok(await T(() => SET.cap60 === true) && await saved() && await knob() > 0.95, 'Entrée : OUI, sauvegardé, l\'interrupteur a basculé à l\'écran');
  await key('Enter'); await measure(144, 500);
  ok(await T(() => SET.cap60 === false) && !(await saved()) && await knob() < 0.05, 'Entrée encore : NON (écran 144 Hz)');
  await key('ArrowRight'); await measure(60, 500);
  ok(await T(() => SET.cap60 === true) && await knob() > 0.95, '▶ : OUI');
  await key('ArrowLeft'); await measure(60, 500);
  ok(await T(() => SET.cap60 === false) && await knob() < 0.05, '◀ : NON');
  // souris : un clic sur l'interrupteur (canvas 640 × 360 ; 7 lignes de 31 px à partir de y 80)
  const el = await p.$('#game'); const box = await el.boundingBox();
  const at = (x, y) => [box.x + x * box.width / 640, box.y + y * box.height / 360];
  const cy = 80 + row * 31 + 15.5;
  await p.mouse.click(...at(150 + 340 - 30, cy)); await measure(240, 500);
  ok(await T(() => SET.cap60 === true) && await saved() && await knob() > 0.95, 'clic souris : OUI, sauvegardé, l\'interrupteur a basculé');
  const capOn = await measure(240, 1000);
  ok(near(capOn.draws, 60, 3), `dans le menu, juste après le clic : ${r1(capOn.draws)} images/s (pas d'écran figé)`);
  await p.mouse.click(...at(150 + 340 - 30, cy)); await measure(240, 500);
  ok(await T(() => SET.cap60 === false) && await knob() < 0.05, 'clic souris encore : NON');
  // manette : A sur la ligne
  await T(() => { window.__padOn = true; }); await measure(60, 200);
  await T(r => { menu.sel.jeu = r; }, row);
  const hold = on => T(on => { const q = window.__pad.buttons[0]; q.pressed = on; q.value = on ? 1 : 0; }, on);
  await hold(true); await measure(60, 100); await hold(false); await measure(60, 400);
  ok(await T(() => SET.cap60 === true) && await saved() && await knob() > 0.95, 'manette, bouton A : OUI, sauvegardé');
  await hold(true); await measure(60, 100); await hold(false); await measure(60, 400);
  ok(await T(() => SET.cap60 === false), 'manette, bouton A encore : NON');
  await hold(true); await measure(60, 100); await hold(false); await measure(60, 400);
  await T(() => { window.__padOn = false; });

  // ---- rechargement : le réglage est gardé, et la limite marche dès le départ
  await p.reload(); await p.waitForTimeout(300);
  ok(await T(() => SET.cap60 === true), 'après rechargement : la limite est toujours sur OUI');
  await T(() => { window.__d = 0; const r0 = window.render; window.render = a => { window.__d++; r0(a); }; });
  await T(() => __screen(240, 600));
  const d0 = await T(() => __d); await T(() => __screen(240, 2000));
  const dr = (await T(() => __d) - d0) / 2;
  ok(near(dr, 60, 3), `après rechargement, écran 240 Hz : ${r1(dr)} images/s`);

  ok(errs.length === 0, 'aucune erreur JavaScript' + (errs.length ? ' : ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close();
  console.log(out.join('\n'));
  const fails = out.filter(l => l.startsWith('FAIL')).length;
  console.log(`\n${out.length - fails} / ${out.length} réussis`);
  process.exit(fails ? 1 : 0);
})();
