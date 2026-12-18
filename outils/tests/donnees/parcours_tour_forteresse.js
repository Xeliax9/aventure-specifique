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
// 3-2 (refaite par l'utilisateur) : du bas au drapeau, puis du drapeau à la porte
const ESC_BAS = [
  ['walk', 170], ['jump', 1], ['steer', 245], ['jump', 1], ['steer', 385], ['jump', 1], ['dj', 1], ['steer', 525],
  ['jump', -1], ['dj', -1], ['steer', 365], ['walk', 330], ['expect', 'checkpoint.x === 360', 'drapeau du palier'],
];
const ESC_HAUT = [
  ['walk', 330], ['jump', -1], ['dj', -1], ['steerP', 9], ['jump', -1], ['dj', -1], ['steerP', 10],
  ['jump', 1], ['dj', 1], ['steer', 290], ['walk', 330], ['until', 'enemies[0].x < 362', 0], ['jump', 1], ['dj', 1], ['steer', 495],
  ['expect', 'enemies[0].x + enemies[0].w < player.x', 'hérisson sauté (il ne va pas plus loin que x 474)'], ['until', 'player.vy < -6', 1, 60], ['expect', 'player.vy < -6', 'le ressort lance dès qu\'on le touche en marchant'],
  ['until', 'player.vy >= 0', 0, 100], ['dj', -1], ['steer', 380], ['expect', 'player.y + player.h === 280', 'sur le bloc de la tourelle qui vise'],
  ['walkj', 170], ['until', 'turrets[1].t > 30 && turrets[1].t < 34', 0], ['jump', -1], ['dj', -1], ['steerP', 7],
  ['jump', 1], ['dj', 1], ['steer', 340], ['walk', 386],
];
// 3-3 (refaite par l'utilisateur) : dalle a, marche, rempart 1 et sa dalle b (5 s) ; puis la fenêtre entre les deux murs du
// contrepoids : on se pose sur le haut du mur du bas (y 400), on descend sur le plateau de droite, qui s'enfonce jusqu'au rempart 2
const REMP_DEBUT = [
  ['walk', 320], ['expect', "linkOn('a')", 'la dalle ouvre la 1re herse'], ['wait', 20],
  ['walk', 490], ['jump', 0], ['dj', 0], ['steer', 490], ['jump', 1], ['dj', 1], ['steer', 700], ['walk', 784],
];
const REMP_FENETRE = [
  ['expect', "linkOn('b')", 'la dalle du rempart lance le minuteur'],
  ['walk', 805], ['jump', 1], ['steerP', 7], ['walk', 980], ['jump', 0], ['until', 'player.y + player.h < 465', 0], ['dj', 0, 30],
  ['until', 'player.y + player.h < 405', 0], ['hold', 1, 20], ['steer', 1030], ['expect', 'player.y + player.h === 400', 'dans la fenêtre, sur le mur du bas'],
  ['walk', 1090], ['until', 'platforms[8].y > 538', 0], ['info', 'MECH.links.b.t'], ['walk', 1300], ['expect', 'checkpoint.x === 1282', '2e drapeau, après la herse'],
];
const REMP_PILIER = [
  ['walk', 1390], ['hold', 1, 6], ['steer', 1430], ['expect', "linkOn('d')", 'la dalle éclair'], ['go', 1715], ['walk', 1715], ['expect', 'true', 'passé sous la herse du pilier'],
  ['walk', 2100], ['expect', "linkOn('c')", 'la dalle du couloir'], ['walk', 1715],
  ['jump', 0], ['dj', 0], ['steerP', 11], ['jump', 0], ['steerP', 12], ['jump', 0], ['steerP', 13], ['jump', 0], ['steerP', 14],
  ['jump', 1], ['steer', 1790], ['info', 'MECH.links.c.t'],
];
// 3-4 (v0.10.01)
const PUITS = [
  ['walk', 500], ['hold', 1, 10], ['steer', 540], ['expect', 'checkpoint.x === 530', 'drapeau au fond du puits'],
  ['walk', 600], ['stomp', 0, 70], ['expect', '!enemies[0].alive', 'le garde du monte-charge est écrasé'],
  ['until', 'player.onGround', 0], ['hold', -1, 4], ['steer', 560], ['walk', 576], ['expect', "linkOn('h')", 'la dalle du puits ouvre la herse'],
  ['jump', 1], ['dj', 1], ['steer', 675],
  ['until', 'MECH.pairs[0].t > 80'], ['jump', 1], ['dj', 1], ['steer', 835],
  ['jump', 1], ['dj', 1], ['steer', 1010], ['walk', 1200], ['info', 'MECH.links.h.t'], ['expect', 'checkpoint.x === 1190', 'drapeau après la herse'],
];
const BRECHE = [['walk', 1225], ['jump', 1], ['steerP', 9], ['jump', 1], ['steerP', 10], ['jump', 1], ['steer', 1470], ['expect', 'checkpoint.x === 1458', 'brèche franchie : drapeau du pilier de la gemme']];
const GEMME = [
  ['walk', 1460], ['until', 'bats[0].y > 145 && Math.cos(bats[0].t * 2) < 0', 0], ['jump', 0], ['dj', 0], ['bat', 0],
  ['dj', 0], ['until', 'chGem || player.onGround', 0], ['expect', 'chGem', 'gemme attrapée (chauve-souris-ascenseur)'], ['until', 'player.onGround', 0],
];
const FIN = [
  ['walk', 1660], ['expect', "linkOn('g')", 'la 2e dalle ouvre la herse de la porte'], ['walk', 1692], ['until', 'platforms[5].x < 1725', 0],
  ['jump', 1], ['steerP', 5], ['expect', 'player.standingOn === platforms[5]', 'sur la plateforme qui va et vient'],
  ['until', 'platforms[5].x > 1815', 0], ['jump', 1], ['steer', 1925], ['info', 'MECH.links.g.t'], ['walkj', 2093],
];
module.exports = [
  // ---------------------------------------------------------------- 3-1 Le Pied de la Tour (refaite par l'utilisateur, v0.10.01)
  {room:'3-1', name:'de la porte à la sortie (contrepoids, puis dalle fragile et monte-charge sous la tourelle)', dodge:true, cmds:[
    ['walk', 415], ['jump', 1], ['dj', 1], ['steerP', 1], ['expect', 'player.standingOn === platforms[1]', 'sur le plateau de gauche'],
    ['until', 'MECH.pairs[0].t > 80'],
    ['jump', 1], ['dj', 1], ['steerP', 2], ['expect', 'player.standingOn === platforms[2]', 'sur le plateau de droite, monté'],
    ['jump', 1], ['dj', 1], ['steer', 800], ['walk', 806],
    ['expect', 'checkpoint.x === 800', 'drapeau du haut de la tour'],
    ['walk', 860], ['jump', 1], ['steer', 1040], ['walk', 1110],
    ...LIFT,
  ]},
  // ---------------------------------------------------------------- 3-2 L'Escalier (refaite par l'utilisateur, v0.10.01)
  {room:'3-2', name:'de la porte à la sortie (dalles fragiles, hérisson sauté, ressort, tourelle qui vise)', dodge:true, cmds:[
    ...ESC_BAS,
    ...ESC_HAUT,
  ]},
  // ---------------------------------------------------------------- 3-3 Les Remparts (refaite par l'utilisateur, v0.10.01)
  {room:'3-3', name:'de la porte au 2e drapeau (herse, course minutée, fenêtre du contrepoids)', dodge:true, cmds:[
    ...REMP_DEBUT, ...REMP_FENETRE,
  ], expect:'checkpoint.x === 1282'},
  {room:'3-3', name:"du 2e drapeau au haut du pilier (dalle éclair, couloir, échelle de dalles fragiles) ; la suite n'est pas jouée", from:[1282, 540], dodge:true, cmds:[
    ...REMP_PILIER,
  ], expect:'player.onGround && player.y + player.h === 350 && player.x > 1750'},
  // ---------------------------------------------------------------- 3-4 Le Chemin de Ronde (v0.10.01 : brèche, 2e dalle et herse de la porte)
  {room:'3-4', name:'de la porte à la sortie (puits, garde, monte-charge, herse, brèche, gemme, course finale sous la tourelle)', dodge:true, cmds:[
    ...PUITS, ...BRECHE, ...GEMME, ...FIN,
  ]},
  {room:'3-4', name:'course finale au pire moment (on quitte la dalle quand la plateforme vient de partir) : la herse est encore ouverte', from:[1458, 200], dodge:true, cmds:[
    ...FIN.slice(0, 3), ['until', 'platforms[5].x > 1722 && platforms[5].x < 1726 && platforms[5].move.dir > 0', 0, 400], ['info', 'MECH.links.g.t'], ...FIN.slice(3),
  ]},
  {room:'3-4', name:'herse de la porte fermée : elle arrête les tirs de la tourelle (XELIAX attend devant)', from:[1925, 200], cmds:[
    ['js', 'window.TIRS = 0'],
    ['until', `(() => { for(const b of bullets) if(!b.dead && b.kind === 'turret' && b.x < 1960) window.TIRS++; return MECH.t > 400; })()`, 0, 500],
    ['info', "[window.TIRS, turrets[0].t, camX | 0]"],
  ], expect:"window.TIRS === 0 && !linkOn('g') && bullets.length + MECH.t > 0 && lives === 99"},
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
    ['until', 'platforms[2].x > 1330', 0], ['expect', "!linkOn('p')", 'la cible est trop haute pour un tir debout'], ['shoot', 1], ['wait', 12], ['expect', "!linkOn('p')", 'tir debout sur la plateforme : sous la cible'],
    ['jump', 1], ['until', 'player.vy < 0 && player.y + player.h < 222', 1], ['shoot', 1], ['wait', 24], ['expect', "linkOn('p')", 'cible touchée en sautant depuis la plateforme'],
    ['steerP', 2], ['until', 'platforms[2].x > 1466', 0], ['hold', 1, 6], ['steer', 1640], ['walk', 1660], ['expect', 'checkpoint.x === 1650', 'passé la herse de la porte basse'],
    ['until', 'player.vy < -12', 1, 60], ['dj', 0], ['steer', 1710], ['expect', 'player.y + player.h <= 91', 'sur la pierre fragile de la fente'],
    ['jump', 0], ['dj', 0], ['until', 'chGem || player.onGround', 0], ['expect', 'chGem', 'gemme de la fente attrapée'],
    ['until', 'player.y > 150 && player.vy > 0', 0, 400], ['steer', 1760], ['walkj', 1803],
  ]},
  {room:'4-2', name:'sans le ressort, la gemme est hors de portée (double saut depuis le sol)', from:[1650, 340], expect:'!chGem && player.y + player.h > 300', cmds:[
    ['walk', 1680], ['jump', 0], ['dj', 0], ['steer', 1680], ['wait', 20],
  ]},
  {room:'3-4', name:'sans la chauve-souris, la gemme est hors de portée (double saut tout droit)', from:[1458, 200], setup:'bats[0].alive = false', expect:'!chGem', cmds:[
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
  {room:'3-2', name:'mort sur les piques du palier, puis on repart du drapeau', from:[360, 800], dodge:true, cmds:[
    ['walk', 330], ['js', 'player.x = 258; player.y = 760; player.vy = 2'], ['until', 'player.dead', 0, 60],
    ['wait', 70], ['expect', '!player.dead && checkpoint.x === 360', 'réapparu au drapeau'],
    ...ESC_HAUT.slice(0, 10), ['expect', 'player.y + player.h === 520', 'étage du hérisson atteint'],
  ], expect:'player.y + player.h === 520'},
  {room:'3-3', name:'mort pendant la course (herse ouverte), puis on repart du drapeau du rempart', from:[680, 539], dodge:true, cmds:[
    ['walk', 784], ['expect', "linkOn('b')", 'la dalle du rempart lance le minuteur'],
    ['die'], ['wait', 70], ['expect', 'Math.abs(player.x + player.w / 2 - checkpoint.x - player.w / 2) < 30 && !player.dead', 'réapparu au drapeau'],
    ['until', "!linkOn('b') && platforms.find(p => p.herse === 'b').hk === 0", 0, 600], ['expect', 'true', 'la herse s est refermée'],
    ['walk', 784], ...REMP_FENETRE,
  ], expect:'checkpoint.x === 1282'},
  {room:'3-4', name:'mort au fond du puits après la dalle (garde déjà écrasé), puis on remonte quand même', from:[530, 520], dodge:true, cmds:[
    ['js', 'enemies[0].alive = false'], ['walk', 576], ['jump', 1], ['dj', 1], ['steer', 675],
    ['die'], ['wait', 70], ['expect', 'Math.abs(player.x + player.w / 2 - checkpoint.x - player.w / 2) < 30 && !player.dead', 'réapparu au drapeau'],
    ['walk', 576], ['jump', 1], ['dj', 1], ['steer', 675],
    ['until', 'MECH.pairs[0].t > 80'], ['jump', 1], ['dj', 1], ['steer', 835], ['jump', 1], ['dj', 1], ['steer', 1010], ['walk', 1200],
  ], expect:'checkpoint.x === 1190'},
  {room:'3-4', name:'mort dans la brèche : retour au drapeau de la herse, les dalles fragiles reviennent', from:[1190, 200], dodge:true, cmds:[
    ['walk', 1225], ['jump', 1], ['steerP', 9], ['until', 'platforms[9].gone', 0, 120], ['until', 'player.dead', 0, 200],
    ['wait', 70], ['expect', '!player.dead && checkpoint.x === 1190', 'réapparu au drapeau de la herse'],
    ['until', '!platforms[9].gone', 0, 400], ['expect', 'true', 'la dalle fragile est revenue'],
    ...BRECHE,
  ], expect:'checkpoint.x === 1458'},
  {room:'3-4', name:'mort pendant la course finale (herse ouverte) : drapeau du pilier, la herse se referme, on recommence', from:[1458, 200], dodge:true, cmds:[
    ['walk', 1660], ['expect', "linkOn('g')", '2e dalle'], ['walk', 1680], ['js', 'player.x = 1850; player.y = 420; player.vy = 2'], ['until', 'player.dead', 0, 120],
    ['wait', 70], ['expect', '!player.dead && checkpoint.x === 1458', 'réapparu au drapeau du pilier'],
    ['until', "!linkOn('g') && platforms.find(p => p.herse === 'g').hk === 0", 0, 600], ['expect', 'true', 'la herse de la porte s est refermée'],
    ...FIN,
  ]},
  {room:'3-4', name:'gemme : chauve-souris ratée (écrasée trop bas), elle revient et on réessaie', from:[1458, 200], dodge:true, cmds:[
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
    ['until', 'platforms[2].x > 1330', 0], ['jump', 1], ['until', 'player.vy < 0 && player.y + player.h < 222', 1], ['shoot', 1], ['wait', 24], ['steerP', 2], ['until', 'platforms[2].x > 1466', 0], ['hold', 1, 6], ['steer', 1640], ['walk', 1660],
  ], expect:'checkpoint.x === 1650'},
  // ---------------------------------------------------------------- chapitres 1 et 2 : équité (v0.10)
  {room:'1-4', name:'la chauve-souris indispensable revient : on traverse même si elle a été écrasée avant de mourir', from:[1075, 290], setup:'bats[0].alive = false', cmds:[
    ['walk', 1120], ['until', 'bats[0].alive && Math.sin(bats[0].t * 2 - 0.3) > 0.3', 0], ['jump', 1], ['dj', 1], ['bat', 0], ['dj', 1], ['steer', 1450],
  ], expect:'player.onGround && player.x > 1400 && player.y + player.h === 170'},
  // (2-2 « sous le mur à piques » retiré le 11 déc. 2026 : l'utilisateur a refait la salle, la dalle sous le mur n'existe plus)
];
