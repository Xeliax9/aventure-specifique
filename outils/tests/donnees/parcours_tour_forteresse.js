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
// 3-4 (v1.0.0 : la partie A, le puits aux hérissons, est de l'utilisateur ; la partie B va de la 1re herse à la porte)
// walkh x [dist] ['expr'] : comme walk, en sautant les ennemis au sol à moins de dist px ; avec expr, attend sur place qu'elle soit vraie.
const PUITS = [["walk", 505], ["wait", 6], ["hold", 1, 22], ["land", 1], ["walkh", 676, 67], ["hold", 1, 5], ["land", 0], ["hold", -1, 8], ["land", -1], ["walkh", 631, 67], ["wait", 28], ["walkh", 728, 53], ["wait", 2], ["expect", "linkOn('h')", "dalle h"], ["go", 667], ["jump", -1], ["until", "player.x+player.w<670", -1, 60], ["dj", 0], ["until", "player.y+player.h<378", 0, 60], ["go", 718], ["until", "player.onGround", 1, 90], ["wait", 17], ["walkh", 747, 40, "enemies[2].x > 879"], ["jump", 0], ["wait", 14], ["dj", 0], ["until", "player.y+player.h<248", 0, 60], ["go", 817], ["until", "player.onGround", 1, 90], ["until", "Math.abs(enemies[2].x-player.x)<50", 0, 60], ["jump", 1], ["dj", 1, 5], ["go", 1150], ["info", "MECH.links.h.t"]];   // trouvé par recherche au hasard, avec seed 838243
const BRECHE = [['walk', 1222], ['jump', 1], ['dj', 1], ['steer', 1470], ['expect', 'checkpoint.x === 1458', 'brèche franchie : drapeau du pilier']];
const GEMME = [
  ['walk', 1460], ['until', 'bats[0].y > 145 && Math.cos(bats[0].t * 2) < 0', 0], ['jump', 0], ['dj', 0], ['bat', 0],
  ['dj', 0], ['until', 'chGem || player.onGround', 0], ['expect', 'chGem', 'gemme attrapée (chauve-souris-ascenseur)'], ['until', 'player.onGround', 0],
];
const PIERRES = [['walk', 1660], ['expect', "linkOn('g')", 'la 2e dalle ouvre la herse de la porte'], ['walk', 1688], ['jump', 1], ['steerP', 9], ['jump', 1], ['steerP', 10]];
const BAS = [['jump', 1], ['steer', 1985], ['walk', 1996], ['jump', 1], ['steer', 2095]];
const HAUT = [['jump', 1], ['dj', 1], ['steer', 2040], ['expect', 'player.y + player.h === 84', 'sur le créneau'], ['walk', 2085], ['hold', 1, 8], ['steer', 2112]];
const NAVETTE = [['walk', 2116], ['until', 'platforms[13].x < 2165', 0], ['jump', 1], ['steer', 2192], ['expect', 'player.standingOn === platforms[13]', 'sur la plateforme à piques, à gauche'], ['jump', 1], ['dj', 1], ['steer', 2365], ['info', 'MECH.links.g.t'], ['walkj', 2533]];
const FIN = [...PIERRES, ...BAS, ...NAVETTE];
// 4-4 (v1.0.0) : le boss est battu, la lave monte ; on reprend sur la grande plateforme
const BATTU="for(let i=0;i<4&&cine;i++)finishCine();lives=5;for(let i=0;i<40&&boss.alive&&!boss.dying;i++){boss.inv=0;bossDamage();step();}let l=false;for(let i=0;i<600&&!(l&&!launch);i++){step();if(launch)l=true;}lavaT=566;lavaY=1650;player.x=200;player.y=1231;player.vx=player.vy=0;lives=99;";
const DROITE=[['stomp',1,70],['until','player.onGround',0],['walkh',338],['jump',1],['until','player.y<1195',1],['release'],['until','player.x>408',1],['dj',1],['steer',530],['info','[player.x|0,player.y|0]'],['jump',1],['dj',1],['steer',595],['info','[player.x|0,player.y|0]'],['jump',0],['dj',0],['steer',575],['info','[player.x|0,player.y|0]'],['jump',0],['until',"linkOn('a')",0,60],['until','player.onGround',0],['info','[player.x|0,player.y|0]'],['jump',-1],['steer',440],['info','[player.x|0,player.y|0]']];
// version de 17 h 07 (25 décembre 2026) : cadenas, cible, pont, étages à hérissons, cible du couloir, puits à ressorts, herses de bois
const MONTEE=[['walkh',200],['face',-1],['charge',60,-1],['wait',30],['walkh',90],['face',-1],['jump',0],['until','player.y<1030',0],['shoot',-1],['until','player.onGround',0],
 ['jump',0],['dj',0],['until','player.onGround',0],
 ['js','window.libre=(i,x,m)=>{const e=enemies[i],c=e.x+e.w/2,n=window.__h||(window.__h={});const v=c-(n[i]??c);n[i]=c;return Math.abs(c-x)>m&&Math.abs(c+v*30-x)>m;}'],
 ['walk',300],['until','libre(4,300,62)',0,300],['jump',0],['dj',0],['until','player.onGround',0],
 ['expect','player.y+player.h===780','etage 2'],['walk',312],
 ['until','enemies[6].x+enemies[6].w/2<290',0,400],['jump',1],['steer',392],['expect','player.y+player.h===710','etage 3'],
 ['walk',395],['until','libre(7,395,60)',0,400],['jump',0],['dj',0],['steer',395],['until','player.onGround',0],['expect','player.y+player.h===570','sommet'],
 ['walk',30],['jump',0],['until','!!tube',0,40],['js','window.__vus=new Set();window.__col=0;'],['until','(()=>{for(const s of colonnes[0].L)if(s.anim>0)__vus.add(s);__col=__vus.size;return !tube})()',0,140],['expect','window.__col === colonnes[0].L.length && colonnes[0].L.length >= 25','les ressorts de la colonne se compriment tous'],['until','player.onGround',0,10],['expect','player.y+player.h===130','devant les herses'],
 ...[1,2,3,4,5,6].flatMap(()=>[['face',1],['shoot',1],['wait',20]]),['walk',333],['jump',0],['wait',20],];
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
  {room:'3-4', name:'de la porte à la sortie (puits aux hérissons, herse, brèche, gemme, course par le bas)', dodge:true, seed:838243, cmds:[
    ...PUITS, ['walk', 1205], ...BRECHE, ...GEMME, ...FIN,
  ]},
  {room:'3-4', name:'la course par le haut (créneau)', from:[1458, 200], dodge:true, cmds:[...PIERRES, ...HAUT, ...NAVETTE]},
  {room:'3-4', name:'herse de la porte fermée : elle arrête les tirs de la tourelle (XELIAX attend devant)', from:[2360, 200], cmds:[
    ['js', 'window.TIRS = 0'],
    ['until', `(() => { for(const b of bullets) if(!b.dead && b.kind === 'turret' && b.x < 2400) window.TIRS++; return MECH.t > 400; })()`, 0, 500],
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
  // ---------------------------------------------------------------- 4-4 L'Ascension : la dalle du plafond et le pont (avant : impossibles sans traverser le plancher)
  {room:'4-4', name:'le haut de la fuite, la lave aux trousses : dalle du plafond, cadenas, cible, pont, étages à hérissons, colonne de ressorts, herses de bois, ficelle', from:[200, 1260], setup:BATTU, max:4000, cmds:[
    ...DROITE, ...MONTEE, ['expect', 'lavaY - player.y > 250', 'la lave reste loin d un robot sans erreur'],
  ], expect:'finaleT > 0'},
  {room:'4-4', name:'la lave monte jusque sous la dernière plateforme, où l on reste à l abri', from:[200, 1260], setup:BATTU + 'lavaDelay=0;lavaY=170;player.x=400;player.y=102;', cmds:[
    ['wait', 90], ['expect', 'lavaY === room.lava.min && lavaY <= 150', 'la lave est tout en haut'], ['expect', '!player.dead && lives === 99', 'à l abri'],
  ], expect:'player.y + player.h === 130'},
  {room:'4-4', name:'une dalle de plafond sans `tete` (posée dans l éditeur) marche aussi d un coup de tête', from:[200, 1260], setup:BATTU + 'for(const pl of MECH.plates) delete pl.tete;', cmds:DROITE, expect:"linkOn('a')"},
  {room:'4-4', name:'sans ouvrir la herse, on ne passe pas (le plancher est plein)', from:[200, 1260], setup:BATTU, cmds:[
    ['walkh', 300], ['jump', 0], ['dj', 0], ['until', 'player.onGround', 0], ['expect', 'player.y > 1200', 'le plancher arrête XELIAX'],
  ], expect:"player.y + player.h > 1110 && !linkOn('a')"},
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
  {room:'3-4', name:'mort dans la brèche : retour au drapeau de la herse, on repasse', from:[1190, 200], dodge:true, cmds:[
    ['walk', 1225], ['jump', 1], ['until', 'player.dead', 1, 200], ['wait', 70], ['expect', '!player.dead && checkpoint.x === 1190', 'réapparu au drapeau de la herse'], ...BRECHE,
  ], expect:'checkpoint.x === 1458'},
  {room:'3-4', name:'mort pendant la course : drapeau du pilier, la herse se referme, les pierres reviennent, on recommence', from:[1458, 200], dodge:true, max:4000, cmds:[
    ...PIERRES, ['until', 'player.dead', 0, 300], ['wait', 70], ['expect', '!player.dead && checkpoint.x === 1458', 'réapparu au drapeau du pilier'],
    ['until', "!linkOn('g') && platforms.find(p => p.herse === 'g').hk === 0 && !platforms[9].gone && !platforms[10].gone", 0, 700], ['expect', 'true', 'herse refermée, pierres revenues'], ...FIN,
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
