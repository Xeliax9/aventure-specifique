// « La Partition des Étoiles » : peut-on passer par-dessus les grands murs en les escaladant ? Joué dans le vrai moteur :
// XELIAX, tous les pouvoirs, poussé contre la face gauche du mur, saute dès qu'il glisse (saut de mur, puis double saut).
// usage : node outils/verif/combo_murs.js [jeu.html]   (code de sortie 1 si un mur se laisse passer)
const { chromium } = require('playwright');
const MURS = [   // nom, départ [x, y], x à dépasser au-dessus du mur
  ['mur aux piques (section 2)', [820, 20], 930], ['linteau du pont (section 4)', [2020, 120], 2200],
  ['mur de la herse (section 5)', [2822, 60], 2870], ['mur du cadenas (section 5)', [3332, 220], 3392], ['grand bloc du final (section 6)', [3452, 200], 3640]];
(async () => {
  const b = await chromium.launch(), p = await b.newPage({viewport:{width:1280, height:800}});
  await p.goto(require('url').pathToFileURL(require('path').resolve(process.argv[2] || require('path').join(__dirname, '../../dist/aventure.html'))).href); await p.waitForTimeout(500);
  const R = await p.evaluate(MURS => { window.requestAnimationFrame = () => 0; const out = [];
    for(const [nom, [x, y], bord] of MURS){
      let best = 1e9, passe = null;
      for(const attente of [1, 3, 6, 10, 16]) for(const dj of [0, 8, 14, 20]){   // quand sauter, quand doubler
        newRun(4); fade = 0; fadeDir = 0; pendingAction = null; loadRoom(4, 2); setState('play'); if(cine) finishCine(); bannerT = 0; lives = 99;
        player.x = x; player.y = y; player.vx = player.vy = 0; snapCamera(); let g = 0, air = 99;
        for(let i = 0; i < 1500 && !player.dead; i++){
          input.left = false; input.right = true; input.jumpHeld = true; input.jumpPressed = false; input.dashPressed = false; air++;
          if(player.sliding){ if(++g > attente){ input.jumpPressed = true; g = 0; air = 0; } } else { g = 0; if(dj && air === dj) input.jumpPressed = true; if(player.onGround) input.jumpPressed = true; }
          step(); best = Math.min(best, player.y);
          if(player.x > bord && !passe){ passe = i; break; }
        }
        if(passe) break;
      }
      input.right = input.jumpHeld = false; out.push([nom, passe, Math.round(best)]);
    } return out; }, MURS);
  let mal = 0; for(const [n, f, h] of R){ if(f) mal++; console.log((f ? 'PASSE PAR-DESSUS en ' + f + ' images' : 'bloqué') + ' : ' + n + ' (au plus haut : y ' + h + ')'); }
  await b.close(); process.exit(mal ? 1 : 0);
})();
