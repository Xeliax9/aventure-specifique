// Parcours joués par outils/tests/tests_tour_forteresse.js dans le vrai moteur (entrées clavier simulées).
// Commandes : walk x (se poser au centre x) · go x · steer x (en l'air : se diriger vers x jusqu'à se poser) ·
// hold dir n · wait n · jump [dir] · dj [dir] [avance] (au sommet du saut) · release · until 'expr' [dir] [max] ·
// shoot [dir] · charge n [dir] (super tir) · face dir · js 'code' · die · expect 'expr' 'texte'.
// from : [x, y] = réapparaître là (un drapeau : y = le sol du drapeau). Sans expect : il faut atteindre la porte.
const POUR_DONE = k => `pourC(MECH.pours[${k}]) === 100`;
// la coulée k ne verse pas pendant les images d0 … d1 à venir
const POUR_FREE = (k, d0, d1) => `(() => { const o = MECH.pours[${k}], c = pourC(o); for(let d = ${d0}; d <= ${d1}; d++){ const q = (c + d) % o.period - MECH_WARN; if(q >= 0 && q < o.on) return false; } return true; })()`;
const NO_SHOT = (x0, x1) => `!bullets.some(b => !b.dead && b.x > ${x0} && b.x < ${x1})`;
// 3-1 : du rempart (derrière le merlon) à la porte : dalle fragile, monte-charge (plateformes 5 et 6) qui traverse la ligne de tir
const LIFT = [
  ['until', 'platforms[6].move.dir === 1 && platforms[6].y > 215 && platforms[6].y < 255 && turrets[0].t > 35 && turrets[0].t < 53 && ' + NO_SHOT(1090, 1260), 0, 1700],
  ['jump', 1], ['steer', 1214], ['expect', 'player.standingOn === platforms[5]', 'sur la dalle fragile'],
  ['until', 'platforms[6].y > 290', 0, 30], ['jump', 1], ['hold', 1, 11], ['release'], ['steerP', 6], ['expect', 'player.standingOn === platforms[6]', 'sur le monte-charge'],
  ['until', 'platforms[6].y < 170 && player.standingOn === platforms[6]', 0, 400],
  ['jump', 1], ['dj', 1], ['steer', 1500], ['walk', 1624],
];
module.exports = [
  // ---------------------------------------------------------------- 3-1 Le Pied de la Tour
  {room:'3-1', name:'de la porte à la sortie (contrepoids, puis dalle fragile et monte-charge sous la tourelle)', dodge:true, cmds:[
    ['walk', 430], ['jump', 1], ['dj', 1], ['steer', 505],
    ['until', 'MECH.pairs[0].t > 80'],
    ['jump', 1], ['dj', 1], ['steer', 680],
    ['jump', 1], ['dj', 1], ['steer', 800], ['walk', 806],
    ['expect', 'checkpoint.x === 800', 'drapeau du haut de la tour'],
    ['walk', 860], ['jump', 1], ['steer', 1040], ['walk', 1110],
    ...LIFT,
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
    ['until', 'MECH.pairs[0].t > 80'], ['jump', 1], ['dj', 1], ['steer', 835],
    ['jump', 1], ['dj', 1], ['steer', 1010], ['walk', 1200], ['info', 'MECH.links.h.t'], ['expect', 'checkpoint.x === 1190', 'drapeau après la herse'],
    ['walk', 1460], ['until', 'bats[0].y > 145 && Math.cos(bats[0].t * 2) < 0', 0],
    ['jump', 0], ['dj', 0], ['bat', 0],
    ['dj', 0], ['until', 'chGem || player.onGround', 0], ['expect', 'chGem', 'gemme attrapée (chauve-souris-ascenseur)'],
    ['until', 'player.onGround', 0], ['walk', 1680], ['until', 'platforms[5].x < 1725', 0], ['jump', 1], ['steer', 1765],
    ['until', 'platforms[5].x > 1815', 0], ['jump', 1], ['steer', 1940], ['walkj', 2093],
  ]},
  // ---------------------------------------------------------------- 4-1 Les Portes
  {room:'4-1', name:'de la porte à la sortie (portes, cadenas, cible et pont-levis, cible au saut)', dodge:true, cmds:[
    ['walk', 200], ['shoot', 1], ['wait', 30], ['walk', 400], ['charge', 50, 1], ['wait', 30], ['walk', 515],
    ['expect', '!MECH.links.a', 'le pont 1 est relevé avant le tir'],
    ['shoot', 1], ['wait', 40], ['expect', "linkOn('a') && !platforms[3].gone", 'un tir debout dans la cible abaisse le pont 1'],
    ['walk', 660], ['jump', 1], ['steer', 735], ['walk', 745],
    ['shoot', 1], ['wait', 30], ['expect', "!linkOn('b')", 'tir debout : la cible de la voûte est trop haute'],
    ['jump', 0], ['until', 'player.vy < 0 && player.y + player.h < 235', 0], ['shoot', 1], ['until', 'player.onGround', 0], ['wait', 10], ['jump', 0], ['until', 'player.vy < 0 && player.y + player.h < 235', 0], ['shoot', 1], ['until', 'player.onGround', 0], ['wait', 10], ['jump', 0], ['until', 'player.vy < 0 && player.y + player.h < 235', 0], ['shoot', 1], ['until', 'player.onGround', 0], ['wait', 10],
    ['expect', "linkOn('b')", 'tir en sautant : le pont 2 s abaisse'], ['wait', 20],
    ['walk', 1065], ['jump', 1], ['steer', 1200], ['walk', 1240],
    ['walk', 1290], ['jump', 1], ['steer', 1320], ['jump', 0], ['until', 'player.vy < 0 && player.y + player.h < 186', 0], ['shoot', 1], ['until', 'player.onGround', 0], ['wait', 6], ['jump', 0], ['until', 'player.vy < 0 && player.y + player.h < 186', 0], ['shoot', 1], ['until', 'player.onGround', 0], ['wait', 6], ['expect', '!turrets[0].alive', 'tourelle du mur abattue en sautant'], ['jump', 1], ['dj', 1], ['steer', 1420],
    ['jump', 1], ['steer', 1500], ['stomp', 0, 80], ['walk', 1660],
    ['shoot', 1], ['wait', 20], ['shoot', 1], ['wait', 20], ['shoot', 1], ['wait', 20], ['shoot', 1], ['wait', 30], ['walkj', 1813],
  ]},
  // ---------------------------------------------------------------- 4-2 Les Cachots
  {room:'4-2', name:'de la porte à la sortie (mâchicoulis, vague, plateforme + cible + herse, gemme de la fente)', dodge:true, max:9000, cmds:[
    ['walk', 395], ['until', POUR_DONE(0), 0], ['walk', 520], ['walk', 600], ['expect', 'checkpoint.x === 580', 'drapeau avant la vague'],
    ['until', POUR_DONE(1), 0], ['walk', 698], ['until', POUR_DONE(2), 0], ['walk', 788], ['until', POUR_DONE(3), 0], ['walk', 878],
    ['until', POUR_DONE(4), 0], ['walk', 965],
    ['until', 'platforms[2].x < 1020 && platforms[2].move.dir > 0 && ' + POUR_FREE(5, 95, 165), 0, 3000], ['jump', 1], ['steerP', 2],
    ['until', 'platforms[2].x > 1440', 0], ['shoot', 1], ['wait', 12], ['expect', "linkOn('p')", 'cible touchée depuis la plateforme'],
    ['until', 'platforms[2].x > 1466', 0], ['hold', 1, 6], ['steer', 1640], ['walk', 1660], ['expect', 'checkpoint.x === 1650', 'passé la herse de la porte basse'],
    ['walk', 1688], ['jump', 0], ['hold', 1, 6], ['until', 'player.vy < -12', 0], ['dj', 0], ['steer', 1710], ['expect', 'player.y + player.h <= 91', 'sur la pierre fragile de la fente'],
    ['jump', 0], ['dj', 0], ['until', 'chGem || player.onGround', 0], ['expect', 'chGem', 'gemme de la fente attrapée'],
    ['until', 'player.y > 150 && player.vy > 0', 0, 400], ['steer', 1760], ['walkj', 1803],
  ]},
  {room:'4-2', name:'sans le ressort, la gemme est hors de portée (double saut depuis le sol)', from:[1650, 340], expect:'!chGem && player.y + player.h > 300', cmds:[
    ['walk', 1680], ['jump', 0], ['dj', 0], ['steer', 1680], ['wait', 20],
  ]},
  {room:'3-4', name:'sans la chauve-souris, la gemme est hors de portée (double saut tout droit)', from:[1190, 200], setup:'bats[0].alive = false', expect:'!chGem', cmds:[
    ['walk', 1500], ['jump', 0], ['dj', 0], ['until', 'player.onGround', 0],
  ]},
  // ---------------------------------------------------------------- morts au pire moment : jamais bloqué
  {room:'3-1', name:'mort sur le monte-charge après la dalle fragile, puis on repart du drapeau', from:[800, 50], dodge:true, cmds:[
    ['walk', 860], ['jump', 1], ['steer', 1040], ['walk', 1110], ...LIFT.slice(0, 4), ['until', 'platforms[5].gone', 0, 120],
    ['die'], ['wait', 70], ['expect', 'Math.abs(player.x + player.w / 2 - checkpoint.x - player.w / 2) < 30 && !player.dead', 'réapparu au drapeau'],
    ['walk', 860], ['jump', 1], ['steer', 1040], ['walk', 1110],
    ['until', '!platforms[5].gone', 0, 300], ['expect', 'true', 'la dalle fragile est revenue'],
    ...LIFT,
  ]},
  {room:'3-2', name:'mort sur les piques près du monte-charge, puis on repart du drapeau', from:[360, 800], dodge:true, cmds:[
    ['walk', 330], ['js', 'player.x = 258; player.y = 760; player.vy = 2'], ['until', 'player.dead', 0, 60],
    ['wait', 70], ['expect', '!player.dead && checkpoint.x === 360', 'réapparu au drapeau'],
    ['walk', 330], ['jump', -1], ['steer', 200], ['walk', 55], ['jump', 0], ['dj', 0], ['steer', 55],
    ['until', 'MECH.pairs[0].t > 97'], ['jump', 1], ['dj', 1], ['steer', 145], ['jump', 1], ['dj', 1], ['steer', 300],
    ['expect', 'player.y + player.h === 520', 'étage de la tourelle atteint'],
  ], expect:'player.y + player.h === 520'},
  {room:'3-3', name:'mort pendant la course (herse ouverte), puis on repart du drapeau du rempart', from:[680, 200], dodge:true, cmds:[
    ['walk', 784], ['walk', 820], ['jump', 1], ['steer', 910],
    ['die'], ['wait', 70], ['expect', 'Math.abs(player.x + player.w / 2 - checkpoint.x - player.w / 2) < 30 && !player.dead', 'réapparu au drapeau'],
    ['until', "!linkOn('b') && platforms.find(p => p.herse === 'b').hk === 0", 0, 600], ['expect', 'true', 'la herse s est refermée'],
    ['until', '!platforms[3].gone && !platforms[4].gone', 0, 400],
    ['walk', 784], ['walk', 820], ['jump', 1], ['steer', 910], ['jump', 1], ['steer', 1030], ['jump', 1], ['steer', 1160], ['walk', 1300],
  ], expect:'checkpoint.x === 1290'},
  {room:'3-4', name:'mort au fond du puits après la dalle (garde déjà écrasé), puis on remonte quand même', from:[530, 520], dodge:true, cmds:[
    ['js', 'enemies[0].alive = false'], ['walk', 576], ['jump', 1], ['dj', 1], ['steer', 675],
    ['die'], ['wait', 70], ['expect', 'Math.abs(player.x + player.w / 2 - checkpoint.x - player.w / 2) < 30 && !player.dead', 'réapparu au drapeau'],
    ['walk', 576], ['jump', 1], ['dj', 1], ['steer', 675],
    ['until', 'MECH.pairs[0].t > 80'], ['jump', 1], ['dj', 1], ['steer', 835], ['jump', 1], ['dj', 1], ['steer', 1010], ['walk', 1200],
  ], expect:'checkpoint.x === 1190'},
  {room:'3-4', name:'gemme : chauve-souris ratée (écrasée trop bas), elle revient et on réessaie', from:[1190, 200], dodge:true, cmds:[
    ['walk', 1440], ['until', 'bats[0].y > 140 && Math.cos(bats[0].t * 2) > 0', 0], ['jump', 0], ['bat', 0],
    ['dj', 0], ['until', 'player.onGround', 0], ['expect', '!chGem', 'trop bas : pas de gemme'],
    ['until', 'bats[0].alive', 0, 400], ['expect', 'true', 'la chauve-souris est revenue'],
    ['walk', 1460], ['until', 'bats[0].y > 145 && Math.cos(bats[0].t * 2) < 0', 0], ['jump', 0], ['dj', 0], ['bat', 0], ['dj', 0], ['until', 'chGem || player.onGround', 0],
  ], expect:'chGem'},
  {room:'4-1', name:'mort dans la lave une fois le pont 2 relevé : on revient par le pont 1 resté baissé', dodge:true, cmds:[
    ['walk', 200], ['shoot', 1], ['wait', 30], ['walk', 400], ['charge', 50, 1], ['wait', 30], ['walk', 515], ['shoot', 1], ['wait', 40],
    ['walk', 660], ['jump', 1], ['steer', 735], ['walk', 745],
    ['js', "player.x = 860; player.y = 300; player.vy = 2"], ['until', 'player.dead', 0, 80], ['wait', 70],
    ['until', "!linkOn('b')", 0, 400],
    ['walk', 515], ['expect', '!platforms[3].gone', 'le pont 1 est resté baissé'], ['walk', 660], ['jump', 1], ['steer', 735], ['walk', 745],
    ['jump', 0], ['until', 'player.vy < 0 && player.y + player.h < 235', 0], ['shoot', 1], ['until', 'player.onGround', 0], ['wait', 10],
    ['jump', 0], ['until', 'player.vy < 0 && player.y + player.h < 235', 0], ['shoot', 1], ['until', 'player.onGround', 0], ['wait', 10],
    ['jump', 0], ['until', 'player.vy < 0 && player.y + player.h < 235', 0], ['shoot', 1], ['until', 'player.onGround', 0], ['wait', 10],
    ['walk', 1065], ['jump', 1], ['steer', 1200], ['walk', 1240],
  ], expect:'checkpoint.x === 1200'},
  {room:'4-2', name:'mort dans la lave depuis la plateforme (herse refermée), puis on repart du drapeau', from:[580, 340], dodge:true, max:9000, cmds:[
    ['walk', 600], ['until', POUR_DONE(1), 0], ['walk', 698], ['until', POUR_DONE(2), 0], ['walk', 788], ['until', POUR_DONE(3), 0], ['walk', 878],
    ['until', POUR_DONE(4), 0], ['walk', 965],
    ['js', 'player.x = 1300; player.y = 300; player.vy = 2'], ['until', 'player.dead', 0, 80], ['wait', 70],
    ['expect', '!player.dead && checkpoint.x === 580', 'réapparu au drapeau d avant la vague'],
    ['walk', 600], ['until', POUR_DONE(1), 0], ['walk', 698], ['until', POUR_DONE(2), 0], ['walk', 788], ['until', POUR_DONE(3), 0], ['walk', 878],
    ['until', POUR_DONE(4), 0], ['walk', 965],
    ['until', 'platforms[2].x < 1020 && platforms[2].move.dir > 0 && ' + POUR_FREE(5, 95, 165), 0, 3000], ['jump', 1], ['steerP', 2],
    ['until', 'platforms[2].x > 1440', 0], ['shoot', 1], ['wait', 12], ['until', 'platforms[2].x > 1466', 0], ['hold', 1, 6], ['steer', 1640], ['walk', 1660],
  ], expect:'checkpoint.x === 1650'},
  // ---------------------------------------------------------------- chapitres 1 et 2 : équité (v0.10)
  {room:'1-4', name:'la chauve-souris indispensable revient : on traverse même si elle a été écrasée avant de mourir', from:[1075, 290], setup:'bats[0].alive = false', cmds:[
    ['walk', 1120], ['until', 'bats[0].alive && Math.sin(bats[0].t * 2 - 0.3) > 0.3', 0], ['jump', 1], ['dj', 1], ['bat', 0], ['dj', 1], ['steer', 1450],
  ], expect:'player.onGround && player.x > 1400 && player.y + player.h === 170'},
  {room:'2-2', name:'sous le mur à piques : un petit saut suffit, sans double saut', setup:'bats.length = 0; player.x = 668; player.y = 312', cmds:[
    ['go', 707], ['jump', 1], ['hold', 1, 3], ['release'], ['steer', 840], ['expect', 'player.onGround && platforms.indexOf(player.standingOn) >= 9', 'posé sur les dalles sous le mur'],
    ['go', 878], ['jump', 1], ['dj', 1], ['steer', 900],
  ], expect:'player.onGround && player.y + player.h === 240'},
  {room:'4-2', name:'la coulée s arrête toujours avant le passage de la plateforme (aller et retour, 4 tours)', setup:'player.invuln = 0; window.TCH = 0', expect:'window.TCH === 0', cmds:[
    ['until', `(() => { const p = platforms[2], o = MECH.pours[5], q = pourSpan(o); if(q && p.x < o.x + o.w && p.x + p.w > o.x) window.TCH++; return MECH.t > 2400; })()`, 0, 2600],
  ]},
];
