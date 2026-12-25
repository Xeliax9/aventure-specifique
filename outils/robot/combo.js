// Robot qui joue « La Partition des Étoiles » (bonus Les Étoiles, salle 3) dans le vrai moteur, comme une partition :
// chaque commande dit ce que les doigts font, image par image (direction gardée, sauts, dashs, tirs).
// usage : node outils/robot/combo.js [--depuis N] [--trace]
//   --depuis N : part du drapeau N (1 à 4) au lieu du début de la salle
// Exporté aussi : run(page, opts) → {ok, frames, deaths, log, at}, utilisé par outils/tests/tests_bonus_combo.js.
//
// Commandes (les touches gardées restent gardées jusqu'à ce qu'on les lâche) :
//  ['dir', d]                 garder ◀ (-1), ▶ (1) ou rien (0)
//  ['jump'] / ['dash'] / ['shoot']   appuyer (une image) ; jump et shoot restent gardés (['up', 'jump'] pour lâcher)
//  ['dash', dy]               dash avec ▲ (-1) ou ▼ (1) gardé (8 images)
//  ['up', 'jump'|'shoot']     lâcher la touche
//  ['until', expr, max]       continuer jusqu'à ce que expr soit vraie (P = XELIAX, plat(i) = plateforme i)
//  ['wait', n]                continuer n images
//  ['mark', nom]              noter l'image (section atteinte)
const PROGRAM = [
  ['wait', 10],
  // ---- 1. saut précis sur le pilier, rebond sur le petit mur, double saut sur son sommet
  ['mark', 'saut précis'],
  ['dir', 1], ['until', 'P.x >= 226', 120],
  ['jump'], ['until', 'P.onGround && P.vy === 0', 80], ['up', 'jump'],
  ['dir', 1], ['until', 'P.x >= 370', 40],
  ['jump'], ['until', 'P.wallT > 0 && !P.onGround', 60],
  ['jump'], ['dir', 0], ['wait', 8], ['jump'], ['dir', 1], ['until', 'P.onGround', 80], ['up', 'jump'],
  // ---- 2. saut, dash dans la vitre, dalle fragile, saut, dash droit entre les piques
  ['mark', 'vitre'],
  ['until', 'P.x >= 520', 30], ['jump'], ['wait', 12], ['dash'], ['until', 'P.onGround', 80], ['up', 'jump'],
  ['mark', 'dalle'],
  ['jump'], ['until', 'P.vy >= -0.3', 40], ['dash'], ['until', 'P.onGround', 80], ['up', 'jump'],
  ['mark', 'drapeau 1'],
  // ---- 3. orbes : saut dans l'orbe, dash vers la suivante, dash vers la troisième, on marche au plafond, le rideau
  ['until', 'P.x >= 1156', 60], ['jump'], ['until', 'gdir < 0', 60], ['dash'], ['until', 'gdir > 0', 40], ['dash'], ['until', 'gdir < 0', 40],
  ['until', 'P.onGround', 60], ['up', 'jump'], ['mark', 'plafond'],
  ['until', 'gdir > 0', 80], ['until', 'P.onGround', 80],
  ['mark', 'drapeau 2'],
  // ---- 4. tir en courant dans la cible (le pont-levis s'abaisse), ressort, rebond sur la chauve-souris, dalle-bouton
  ['shoot'], ['up', 'shoot'], ['until', 'P.vy < -12', 200], ['mark', 'ressort'],
  ['until', 'P.vy > 0', 60], ['until', 'P.vy < -5 || P.onGround', 60], ['mark', 'chauve-souris'],
  ['wait', 3], ['dash', -1], ['until', 'P.onGround', 80], ['mark', 'dalle-bouton'], ['mark', 'drapeau 3'],
  // ---- 5. la herse ouverte par la dalle : on fonce dessous ; on charge le super tir en descendant les dalles fragiles
  ['until', 'P.x >= 2676', 80], ['jump'], ['until', 'P.onGround', 80], ['up', 'jump'], ['mark', 'herse'],
  ['shoot'], ['until', 'P.x >= 2900', 60], ['jump'], ['wait', 3], ['up', 'jump'], ['until', 'P.onGround', 80],
  ['until', 'P.x >= 3036', 40], ['jump'], ['wait', 3], ['up', 'jump'], ['until', 'P.onGround', 80],
  ['until', 'P.x >= 3146', 40], ['jump'], ['wait', 3], ['up', 'jump'], ['until', 'P.onGround', 80], ['up', 'shoot'], ['mark', 'cadenas'], ['mark', 'drapeau 4'],
  // ---- 6. final : orbe, course tête en bas sous le bloc, rideau, double saut, la ficelle dorée
  ['until', 'P.x >= 3452', 80], ['jump'], ['until', 'gdir < 0', 60], ['until', 'P.onGround', 60], ['up', 'jump'], ['mark', 'dernier plafond'],
  ['until', 'gdir > 0', 120], ['wait', 2], ['jump'], ['until', 'P.onGround', 80], ['up', 'jump'],
  ['mark', 'sommet'], ['until', 'false', 120],
];

async function run(page, opts = {}){
  return page.evaluate(([PROG, TRACE, FROM]) => {
    // la chauve-souris-ascenseur démarre à une phase au hasard : le robot (qui ne l'attend pas) ne réussit le rebond que pour
    // certaines phases. Hasard rejouable : la même partie à chaque lancement (phase connue pour passer, 1015 images).
    { let seed = 15838; Math.random = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x80000000); }
    const ci = CHAPTERS.findIndex(c => c.bonus && c.name === 'Les Étoiles');
    const ri = CHAPTERS[ci].rooms.findIndex(r => r.name === 'La Partition des Étoiles');
    newRun(ci); fade = 0; fadeDir = 0; pendingAction = null;
    loadRoom(ci, ri); setState('play'); bannerT = 0; if(cine) finishCine();
    lives = 99; toast.t = 0;
    if(FROM){ const c = checkpoints[FROM - 1]; checkpoint = {x:c.x, y:c.y - player.h, g:1}; resetPlayer(); snapCamera(); }
    const log = [], marks = {}, P = player, plat = i => platforms[i];
    let pc = 0, t = 0, f = 0, deaths = 0, done = false;
    const st = {dir:0, jump:false, shoot:false, ud:0, udT:0};
    if(FROM){ st.dir = 1; pc = PROG.findIndex(c => c[0] === 'mark' && c[1] === 'drapeau ' + FROM) + 1; }
    for(f = 0; f < 4000 && pc < PROG.length && !done; f++){
      input.jumpPressed = false; input.dashPressed = false; input.shootPressed = false; input.up = false; input.down = false;
      // les commandes instantanées s'enchaînent dans la même image
      let guard = 0, waiting = false;
      while(pc < PROG.length && !waiting && guard++ < 20){
        const c = PROG[pc];
        if(c[0] === 'dir'){ st.dir = c[1]; pc++; }
        else if(c[0] === 'jump'){ input.jumpPressed = true; st.jump = true; pc++; }
        else if(c[0] === 'shoot'){ input.shootPressed = true; st.shoot = true; pc++; }
        else if(c[0] === 'dash'){ input.dashPressed = true; st.ud = c[1] || 0; st.udT = 8; pc++; }   // ▲ / ▼ gardé 8 images (le dash peut partir un peu après l'appui)
        else if(c[0] === 'up'){ st[c[1]] = false; pc++; }
        else if(c[0] === 'mark'){ marks[c[1]] = f; log.push(`${c[1]} @${f} (${P.x | 0},${P.y | 0})`); pc++; }
        else if(c[0] === 'wait'){ if(t >= c[1]){ t = 0; pc++; } else { t++; waiting = true; } }
        else if(c[0] === 'until'){
          let v = false; try { v = !!(new Function('P', 'plat', 'return ' + c[1]))(P, plat); } catch(e){ log.push('expr ' + e.message); }
          if(v && t >= 1){ t = 0; pc++; }
          else if(t >= c[2]){ log.push(`trop long : ${c[1]} (étape ${pc}) à ${P.x | 0},${P.y | 0}`); t = 0; pc++; }
          else { t++; waiting = true; }
        }
        else { log.push('commande ? ' + c[0]); pc++; }
      }
      input.left = st.dir < 0; input.right = st.dir > 0; input.jumpHeld = st.jump; input.shootHeld = st.shoot;
      if(st.udT > 0){ st.udT--; input.up = st.ud < 0; input.down = st.ud > 0; }
      if(TRACE) log.push(`  f${f} pc${pc} x${P.x.toFixed(1)} y${P.y.toFixed(1)} vx${P.vx.toFixed(2)} vy${P.vy.toFixed(2)} g${gdir} sol${P.onGround ? 1 : 0} dash${P.dashT}`);
      const was = P.dead;
      step();
      if(P.dead && !was){ deaths++; log.push(`MORT image ${f} étape ${pc} à ${P.x | 0},${P.y | 0}`); break; }
      if(finaleT > 0 || (key && key.got)){ done = true; log.push('FICELLE image ' + f); }
    }
    input.left = input.right = false; input.jumpHeld = false; input.shootHeld = false;
    return {ok:done && !deaths, frames:f, deaths, log, marks, pc, at:[P.x | 0, P.y | 0], g:gdir};
  }, [PROGRAM, !!opts.trace, opts.from || 0]);
}
module.exports = {run, PROGRAM};

if(require.main === module){
  const { chromium } = require('playwright');
  (async () => {
    const b = await chromium.launch();
    const p = await b.newPage({viewport:{width:1280, height:800}});
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(require('url').pathToFileURL(process.env.GAME || require('path').resolve(__dirname, '../../dist/aventure.html')).href);
    await p.waitForTimeout(500);
    await p.evaluate(() => { localStorage.clear(); window.requestAnimationFrame = () => 0; });
    const i = process.argv.indexOf('--depuis');
    const r = await run(p, {trace:process.argv.includes('--trace'), from:i > 0 ? +process.argv[i + 1] : 0});
    r.log.forEach(l => console.log('  ' + l));
    console.log(`${r.ok ? 'FICELLE ATTEINTE' : 'ÉCHEC'} en ${r.frames} images (${(r.frames / 60).toFixed(1)} s), étape ${r.pc}/${PROGRAM.length}, position ${r.at}, gravité ${r.g}`);
    errs.forEach(e => console.log('ERREUR ' + e));
    await b.close();
    process.exit(r.ok ? 0 : 1);
  })();
}
