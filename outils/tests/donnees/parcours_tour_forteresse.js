// Parcours joués par outils/tests/tests_tour_forteresse.js dans le vrai moteur (entrées clavier simulées).
// Commandes : walk x (se poser au centre x) · go x · steer x (en l'air : se diriger vers x jusqu'à se poser) ·
// hold dir n · wait n · jump [dir] · dj [dir] [avance] (au sommet du saut) · release · until 'expr' [dir] [max] ·
// shoot [dir] · charge n [dir] (super tir) · face dir · js 'code' · die · expect 'expr' 'texte'.
// from : [x, y] = réapparaître là (un drapeau : y = le sol du drapeau). Sans expect : il faut atteindre la porte.
const NO_SHOT = (x0, x1) => `!bullets.some(b => !b.dead && b.x > ${x0} && b.x < ${x1})`;
module.exports = [
  // ---------------------------------------------------------------- 3-1 Le Pied de la Tour
  {room:'3-1', name:'de la porte à la sortie (contrepoids 1, puis le 2e sous la tourelle)', cmds:[
    ['walk', 430], ['jump', 1], ['dj', 1], ['steer', 505],
    ['until', 'MECH.pairs[0].t > 80'],
    ['jump', 1], ['dj', 1], ['steer', 680],
    ['jump', 1], ['dj', 1], ['steer', 800], ['walk', 806],
    ['expect', 'checkpoint.x === 800', 'drapeau du haut de la tour'],
    ['walk', 860], ['jump', 1], ['steer', 1040], ['walk', 1110],
    ['until', 'turrets[0].t === 2'], ['until', NO_SHOT(1060, 1260)],
    ['jump', 1], ['steer', 1215],
    ['until', 'MECH.pairs[1].t > 80 && ' + NO_SHOT(1200, 1440) + ' && turrets[0].t < 90'],
    ['jump', 1], ['dj', 1], ['steer', 1365],
    ['jump', 1], ['steer', 1500], ['walk', 1624],
  ]},
  // ---------------------------------------------------------------- 3-2 L'Escalier
  {room:'3-2', name:'de la porte à la sortie (monte-charge, ressort)', dodge:true, cmds:[
    ['walk', 170], ['jump', 1], ['steer', 245], ['jump', 1], ['steer', 385], ['jump', 1], ['dj', 1], ['steer', 525],
    ['jump', -1], ['dj', -1], ['steer', 365],
    ['walk', 330], ['jump', -1], ['steer', 200], ['walk', 55], ['jump', 0], ['dj', 0], ['steer', 55],
    ['until', 'MECH.pairs[0].t > 97'],
    ['jump', 1], ['dj', 1], ['steer', 145],
    ['jump', 1], ['dj', 1], ['steer', 300],
    ['walkj', 460], ['until', NO_SHOT(430, 640) + ' && turrets[0].t > 70 && turrets[0].t < 90', 0], ['walk', 530], ['jump', 0], ['until', 'player.vy < -12', 0],
    ['hold', -1, 20], ['dj', -1], ['steer', 400],
    ['walk', 350], ['stomp', 0, 80], ['walk', 180], ['jump', -1], ['steer', 75], ['jump', -1], ['steer', 60], ['walk', 52],
  ]},
  // ---------------------------------------------------------------- 3-3 Les Remparts
  {room:'3-3', name:'de la porte à la sortie, par le chemin de ronde du haut (sous la tourelle)', dodge:true, cmds:[
    ['walk', 320], ['expect', "linkOn('a')", 'la dalle ouvre la 1re herse'], ['wait', 20], ['walk', 560],
    ['jump', 1], ['steer', 615], ['jump', 1], ['steer', 700], ['walk', 784],
    ['expect', "linkOn('b')", 'la dalle du rempart lance le minuteur'],
    ['walk', 820], ['jump', 1], ['steer', 910], ['jump', 1], ['steer', 1030], ['jump', 1], ['steer', 1160],
    ['walk', 1300], ['expect', "checkpoint.x === 1290", 'drapeau après la course'],
    ['walk', 1330], ['wait', 5], ['jump', 1], ['steer', 1470],
    ['walkj', 1990], ['hold', 1, 8], ['steer', 2080], ['until', 'player.x > 2180', 1], ['info', 'MECH.links.c.t'], ['walk', 2350],
  ]},
  {room:'3-3', name:"du 2e drapeau, par la galerie couverte (à l'abri)", from:[1290, 200], dodge:true, cmds:[
    ['walk', 1330], ['hold', 1, 25], ['steer', 1480], ['walk', 1690], ['jump', 1], ['steer', 1800],
    ['stomp', 0, 80], ['until', 'player.x > 2180', 1], ['info', 'MECH.links.c.t'], ['walk', 2350],
  ]},
  // ---------------------------------------------------------------- 3-4 Le Chemin de Ronde
  {room:'3-4', name:'de la porte à la sortie (puits, garde, monte-charge, herse minutée, gemme par la chauve-souris)', dodge:true, cmds:[
    ['walk', 500], ['hold', 1, 10], ['steer', 540], ['expect', 'checkpoint.x === 530', 'drapeau au fond du puits'],
    ['walk', 600], ['stomp', 0, 70], ['expect', '!enemies[0].alive', 'le garde du monte-charge est écrasé'],
    ['until', 'player.onGround', 0], ['hold', -1, 4], ['steer', 560], ['walk', 576], ['expect', "linkOn('h')", 'la dalle du puits ouvre la herse'],
    ['jump', 1], ['dj', 1], ['steer', 675],
    ['until', 'MECH.pairs[0].t > 95'], ['jump', 1], ['dj', 1], ['steer', 835],
    ['jump', 1], ['dj', 1], ['steer', 1010], ['walk', 1200], ['info', 'MECH.links.h.t'], ['expect', 'checkpoint.x === 1190', 'drapeau après la herse'],
    ['walk', 1460], ['until', 'bats[0].y > 145 && Math.cos(bats[0].t * 2) < 0', 0],
    ['jump', 0], ['dj', 0], ['bat', 0],
    ['dj', 0], ['until', 'chGem || player.onGround', 0], ['expect', 'chGem', 'gemme attrapée (chauve-souris-ascenseur)'],
    ['until', 'player.onGround', 0], ['walk', 1680], ['until', 'platforms[5].x < 1725', 0], ['jump', 1], ['steer', 1765],
    ['until', 'platforms[5].x > 1815', 0], ['jump', 1], ['steer', 1940], ['walkj', 2093],
  ]},
];
