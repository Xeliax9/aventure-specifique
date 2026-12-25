// v64 : La Tour (S1 chapitre 3, salles 1 à 4) et La Forteresse (S1 chapitre 4, salles 1 et 2) refaites avec les mécanismes.
// Chaque salle est JOUÉE dans le vrai moteur avec des entrées clavier simulées (input.left/right/jumpPressed/jumpHeld/
// shootPressed/shootHeld puis step()), de la porte d'entrée jusqu'à la sortie (exitT > 0), sans perdre de cœur.
// Puis, depuis chaque drapeau : mourir et réapparaître ne bloque jamais (herse refermée, pont relevé, contrepoids
// revenu à l'équilibre…) : on rejoue la fin de la salle à partir du drapeau, après une mort au pire moment.
// La gemme du chapitre (3-4 et 4-2) est aussi attrapée, par la montée visible.
// usage : node outils/tests/tests_tour_forteresse.js [3-1|3-2|…] [-v]   (après node outils/build.js)
const { chromium } = require('playwright');
const ROUTES = require(process.env.PARCOURS || './donnees/parcours_tour_forteresse.js');
(async () => {
  const only = process.argv.slice(2).find(a => /^\d-\d$/.test(a)), verbose = process.argv.includes('-v');
  const b = await chromium.launch(); const p = await b.newPage({viewport:{width:1280, height:720}});
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(require('url').pathToFileURL(process.env.GAME || require('path').resolve(__dirname, '../../dist/aventure.html')).href + '?skipIntro=1');
  await p.waitForTimeout(600);
  await p.evaluate(() => { window.requestAnimationFrame = () => 0; });
  const out = [];
  for(const R of ROUTES){
    if(only && R.room !== only) continue;
    const res = await p.evaluate(([R, verbose]) => {
      const [c, r] = R.room.split('-').map(Number), ci = c - 1, ri = r - 1;
      // hasard rejouable (tourelles, chauves-souris) : la même partie à chaque lancement
      let seed = R.seed || 12345; Math.random = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x80000000);
      save.demoSeen = {slime:1, swoop:1, arena:1, ascent:1, gecko:1, yeti:1, magpie:1};
      startChapter(ci, false); hasDJ = true; canShoot = ci >= 3; hasDash = false; hasWall = false;
      loadRoom(ci, ri); setState('play'); if(cine) finishCine();
      fade = 0; fadeDir = 0; pendingAction = null; bannerT = 0;
      if(R.from) checkpoint = {x:R.from[0], y:R.from[1] - player.h - 1, g:1};
      resetPlayer(); lives = 99; player.invuln = 0; chGem = false;
      for(const k of ['left', 'right', 'jumpHeld', 'shootHeld', 'up', 'down']) input[k] = false;
      if(R.setup) (0, eval)('(function(){' + R.setup + '})')();
      const log = []; const cx = () => player.x + player.w / 2;
      let air = false, pc = 0, t = 0, dir = 0, hits = 0, deaths = 0, f = 0;
      // saute un tir de tourelle qui arrive à hauteur de XELIAX (walkj toujours ; walk, wait, until si R.dodge)
      const dodge = () => {
        const near = bullets.some(b => !b.dead && b.y + b.h > player.y && b.y < player.y + player.h && Math.abs(b.x + b.w / 2 - cx()) < 56 && Math.sign(b.vx) === -Math.sign(b.x + b.w / 2 - cx()));
        if(near && player.onGround){ input.jumpPressed = true; input.jumpHeld = true; }
      };
      const cmds = R.cmds, ev = s => (0, eval)('(function(){return (' + s + ');})')();
      for(; f < (R.max || 6000) && pc < cmds.length; f++){
        const c = cmds[pc]; let next = false;
        input.jumpPressed = false; input.shootPressed = false;
        const k = c[0];
        if(k === 'walk'){   // se place au pixel près (centre de XELIAX), posé
          const d = c[1] - cx();
          dir = Math.abs(d) > 1.5 ? Math.sign(d) : 0;
          if(Math.abs(d) < 3 && player.onGround && Math.abs(player.vx) < 0.4){ dir = 0; next = true; }
          if(++t > 400) { log.push('walk bloqué'); break; }
        }
        else if(k === 'walkj'){   // comme walk, en sautant les tirs qui arrivent à hauteur de XELIAX
          const d = c[1] - cx();
          dir = Math.abs(d) > 1.5 ? Math.sign(d) : 0;
          dodge();
          if(Math.abs(d) < 3 && player.onGround && Math.abs(player.vx) < 0.4){ dir = 0; next = true; }
          if(++t > 600) { log.push('walkj bloqué'); break; }
        }
        else if(k === 'walkh'){   // comme walk, en sautant par-dessus les ennemis au sol devant lui (les hérissons)
          const d = c[1] - cx(); dir = Math.abs(d) > 1.5 ? Math.sign(d) : 0;
          const e = enemies.find(e => e.alive && Math.abs(e.y + e.h - player.y - player.h) < 30 && (e.x + e.w / 2 - cx()) * (dir || Math.sign(e.x + e.w / 2 - cx())) > 0 && Math.abs(e.x + e.w / 2 - cx()) < (c[2] || 58));
          if(player.onGround) input.jumpHeld = false;
          const sous = !player.onGround && player.vy >= 0 && !player.usedDJ && enemies.some(e => e.alive && e.y > player.y && e.y - player.y < 150 && Math.abs(e.x + e.w / 2 - cx()) < 58);   // un hérisson encore dessous : double saut
          if(sous){ input.jumpPressed = true; input.jumpHeld = true; }
          const hop = e && player.onGround; if(hop){ input.jumpPressed = true; input.jumpHeld = true; }
          if(!hop && Math.abs(d) < 4 && player.onGround && Math.abs(player.vx) < 0.4){ dir = 0; next = !c[3] || ev(c[3]); }   // c[3] : attend sur place, en sautant ceux qui passent
          if(++t > 700){ log.push('walkh bloqué'); break; }
        }
        else if(k === 'stomp'){   // saute sur l'ennemi c[1] quand il est à moins de c[2] px, puis le suit jusqu'à l'écraser
          const e = enemies[c[1]];
          if(!e.alive){ next = true; dir = 0; }
          else if(player.onGround && !air){ dir = 0; if(Math.abs(e.x + e.w / 2 - cx()) < (c[2] || 60)){ input.jumpPressed = true; input.jumpHeld = true; air = true; } }
          else { const d = e.x + e.w / 2 - cx(); dir = Math.abs(d) > 3 ? Math.sign(d) : 0; if(player.onGround && t > 5){ log.push('stomp raté'); break; } }
          if(air) t++;
        }
        else if(k === 'bat'){   // tombe sur la chauve-souris c[1] par au-dessus (s'en écarte tant qu'on est plus bas qu'elle)
          const bt = bats[c[1]];
          if(!bt.alive){ next = true; dir = 0; }
          else { const d = bt.x + bt.w / 2 - cx(), above = player.y + player.h < bt.y - 2; dir = above ? (Math.abs(d) > 3 ? Math.sign(d) : 0) : (Math.abs(d) < 40 ? -Math.sign(d || 1) : 0); if(player.onGround && t++ > 2){ log.push('bat : raté'); break; } }
        }
        else if(k === 'go'){ dir = Math.sign(c[1] - cx()); if(Math.abs(c[1] - cx()) < 3 || (c[2] && dir === -c[2])) next = true; }
        else if(k === 'hold'){ dir = c[1]; if(++t >= c[2]) next = true; }
        else if(k === 'wait'){ dir = 0; if(++t >= c[1]) next = true; }
        else if(k === 'jump'){ input.jumpPressed = true; input.jumpHeld = true; if(c[1] !== undefined) dir = c[1]; next = true; }
        else if(k === 'dj'){ if(c[1] !== undefined) dir = c[1]; if(player.vy * gdir >= -0.55 * (c[2] || 0)){ input.jumpPressed = true; input.jumpHeld = true; next = true; } }
        else if(k === 'release'){ input.jumpHeld = false; next = true; }
        else if(k === 'steer'){ const d = c[1] - cx(); dir = Math.abs(d) > 2 ? Math.sign(d) : 0; if(!player.onGround) air = true; if(t++ > 1 && player.onGround && air) next = true; if(t > 400){ log.push('steer: jamais posé'); break; } }
        else if(k === 'steerP'){ const q = platforms[c[1]], d = q.x + q.w / 2 - cx(); dir = Math.abs(d) > 2 ? Math.sign(d) : 0; if(!player.onGround) air = true; if(t++ > 1 && player.onGround && air) next = true; if(t > 400){ log.push('steerP: jamais posé'); break; } }
        else if(k === 'land'){ dir = c[1]; if(t++ > 1 && player.onGround) next = true; if(t > 300){ log.push('land: jamais posé'); break; } }
        else if(k === 'until'){ if(c[2] !== undefined) dir = c[2]; if(ev(c[1])) next = true; else if(++t > (c[3] || 900)){ log.push('until jamais vrai : ' + c[1]); break; } }
        else if(k === 'shoot'){ input.shootPressed = true; if(c[1]) player.facing = c[1]; next = true; }
        else if(k === 'charge'){ input.shootHeld = ++t < c[1]; if(c[2]) player.facing = c[2]; if(t >= c[1]){ input.shootHeld = false; next = true; } }
        else if(k === 'face'){ player.facing = c[1]; next = true; }
        else if(k === 'js'){ (0, eval)('(function(){' + c[1] + '})')(); next = true; }
        else if(k === 'info'){ log.push('info ' + c[1] + ' = ' + JSON.stringify(ev(c[1]))); next = true; }
        else if(k === 'die'){ killPlayer(); next = true; }
        else if(k === 'expect'){ const v = ev(c[1]); log.push((v ? 'ok   ' : 'RATÉ ') + (c[2] || c[1])); if(!v) break; next = true; }
        if(R.dodge && (k === 'walk' || k === 'wait' || k === 'until') && !next) dodge();
        input.left = dir < 0; input.right = dir > 0;
        if(next){ if(verbose) log.push(`${pc} ${JSON.stringify(c)} > ${player.x | 0},${player.y | 0} f${f}`); pc++; t = 0; air = false; }
        const was = player.dead, lv = lives;
        step();
        if(lives < lv && !(c[0] === 'die') && !(c[0] === 'until' && /player\.dead/.test(c[1]))){ hits++; log.push(`AÏE f${f} cmd ${pc} ${JSON.stringify(cmds[Math.min(pc, cmds.length - 1)])} à ${player.x | 0},${player.y | 0}`); if(!R.allowHits) break; }
        if(player.dead && !was) deaths++;
        if(exitT > 0) break;
      }
      const done = R.expect ? ev(R.expect) : exitT > 0;
      log.push(`fin : ${pc}/${cmds.length} commandes, ${f} images, XELIAX ${player.x | 0},${player.y | 0}, sol ${player.onGround}, sortie ${exitT > 0}, gemme ${chGem}`);
      return {ok:done && (R.allowHits || hits === 0), log};
    }, [R, verbose]);
    out.push((res.ok ? 'PASS ' : 'FAIL ') + R.room + ' : ' + R.name);
    if(!res.ok || verbose) res.log.forEach(l => out.push('     ' + l));
  }
  out.forEach(l => console.log(l));
  const fails = out.filter(l => l.startsWith('FAIL')).length;
  console.log(errs.length ? 'ERREURS JS : ' + errs.join(' | ') : 'aucune erreur JavaScript');
  console.log(fails || errs.length ? fails + ' échec(s)' : 'TOUT PASSE (' + out.filter(l => l.startsWith('PASS')).length + ')');
  await b.close(); process.exit(fails || errs.length ? 1 : 0);
})();
