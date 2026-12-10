// v64 : parcours du robot pour tests_nid_final.js (saison 2, monde 4 : L'Orage, Le Grand Arbre).
// Commandes : ['walk', x] marcher jusqu'au centre x (posé) ; ['go', x] tenir la direction jusqu'à x (en l'air aussi) ;
// ['hold', dir, n] ; ['wait', n] ; ['jump'] / ['dj'] (appui + touche gardée) ; ['release'] ; ['dir', d] ;
// ['dash', dir, dy] (dy -1 = diagonale vers le haut, 1 = vers le bas) ; ['shoot'] ; ['charge', n] (super tir : touche gardée n images) ;
// ['face', d] ; ['land', dir] (jusqu'à se poser) ; ['apex', dir, marge] (jusqu'au sommet du saut) ;
// ['until', expression, dir, max] (attend une condition du moteur).
// Chaque tronçon part du drapeau `cp` (celui où XELIAX réapparaît) et doit finir avec `expect` vrai.
const R = ['until', 'player.wallT > 0 && !player.onGround && player.wallSide > 0', 1, 200];
const L = ['until', 'player.wallT > 0 && !player.onGround && player.wallSide < 0', -1, 200];
const herse = l => `platforms.find(q => q.herse === '${l}')`;
module.exports = [
  {
    ri:0, nom:'L\'Orage',
    segments:[
      {nom:'Le Seuil : ressort, dalle jaune, herse', expect:'checkpoint.x === 880', cmds:[
        ['walk', 260], ['jump'], ['go', 358], ['dir', 0], ['until', 'player.vy < -12'], ['hold', 0, 14], ['go', 500], ['land', 0], ['wait', 5],
        ['walk', 660], ['until', `${herse('a')}.hk >= 1`], ['walk', 890]]},
      {nom:'Le Rempart : cible en sautant, pont-levis, tourelle', cp:true, expect:'checkpoint.x === 1300', cmds:[
        ['walk', 975], ['jump'], ['until', 'player.y < 385'], ['shoot'], ['land', 0], ['wait', 30],
        ['walk', 990], ['jump'], ['hold', 1, 14], ['apex', 1], ['dj'], ['land', 1],
        ['walk', 1200], ['jump'], ['hold', 1, 12], ['dj'], ['hold', 1, 10], ['land', 1], ['face', 1], ['shoot'], ['wait', 20], ['shoot'], ['wait', 20], ['walk', 1310]]},
      {nom:'La Grande Balance : plateau A, dalles fragiles, orbe, ascenseur tête en bas', cp:true, expect:'checkpoint.x === 2440 && gdir < 0', cmds:[
        ['until', '!platforms[7].gone && !platforms[8].gone', 0, 400],
        ['walk', 1625], ['hold', 1, 10], ['land', 1], ['wait', 10], ['walk', 1770], ['jump'], ['hold', 1, 40], ['land', 1],
        ['walk', 1940], ['jump'], ['hold', 1, 16], ['apex', 1], ['dj'], ['land', 1],
        ['walk', 2190], ['jump'], ['until', 'gdir < 0', 1], ['until', 'player.onGround', 0], ['until', 'MECH.pairs[0].t > 105', 1], ['walk', 2450]]},
      {nom:'Le Surplomb : dalle au plafond, herse cyan, vitre au dash, rideau', cp:true, expect:'checkpoint.x === 3010 && gdir > 0', cmds:[
        ['walk', 2492], ['walk', 2628], ['until', `${herse('c')}.hk >= 1`], ['dash', 1, 0], ['hold', 1, 20],
        ['walk', 2720], ['face', 1], ['shoot'], ['wait', 30], ['walk', 2940], ['hold', 1, 60], ['land', 1], ['walk', 3020]]},
      {nom:'Les Mâchicoulis : cadenas au super tir, coulées en vague', cp:true, expect:'checkpoint.x === 3560', cmds:[
        ['walk', 3080], ['face', 1], ['charge', 48], ['wait', 30], ['walk', 3170], ['until', 'pourC(MECH.pours[0]) === 104'], ['walk', 3570]]},
      {nom:'Les Planches : le pont sous le rocher, la porte', cp:true, killAt:0.4, expect:'exitT > 0', cmds:[
        ['walk', 3640], ['wait', 40], ['walk', 3680], ['jump'], ['hold', 1, 14], ['land', 0], ['wait', 40],
        ['walk', 3780], ['jump'], ['hold', 1, 20], ['land', 1], ['walk', 3862]]},
    ],
    triches:[
      {nom:'les douves sans le pont-levis (saut + double saut + dash en diagonale)', cp:[880, 471], interdit:'player.onGround && player.y + player.h <= 241 && player.x > 1228',
        cmds:[['walk', 990], ['jump'], ['hold', 1, 16], ['apex', 1], ['dj'], ['hold', 1, 14], ['apex', 1], ['dash', 1, -1], ['hold', 1, 60]]},
      {nom:'passer sous la lèvre du surplomb sans l\'ascenseur', cp:[2150, 411], interdit:'player.x > 2430 && !player.dead',
        cmds:[['walk', 2190], ['jump'], ['until', 'gdir < 0', 1], ['until', 'player.onGround', 1], ['jump'], ['hold', 1, 12], ['apex', 1], ['dj'], ['apex', 1], ['dash', 1, 1], ['hold', 1, 60]]},
      {nom:'passer sous la herse cyan fermée (tête en bas, saut + double saut + dash)', cp:[2560, 205, -1], interdit:'player.x > 2702 && !player.dead',
        cmds:[['walk', 2600], ['jump'], ['hold', 1, 12], ['apex', 1], ['dj'], ['apex', 1], ['dash', 1, 1], ['hold', 1, 60]]},
      {nom:'la fosse sans les planches (dash)', cp:[3560, 471], setup:'platforms.filter(p => p.fall).forEach(p => { p.gone = true; p.rT = 1e9; })', interdit:'player.x > 3800 && !player.dead',
        cmds:[['walk', 3500], ['hold', 1, 25], ['jump'], ['dash', 1, 0], ['hold', 1, 60]]},
    ],
    captures:[
      [200, 471], [560, 301], [960, 471], [1150, 301, 1, 'MECH.links.b = {t:1e9, max:0}; for(let i = 0; i < 40; i++) step();'], [1450, 211],
      [1720, 299, 1, 'for(let i = 0; i < 90; i++) step();'], [2000, 371], [2300, 205, -1, 'player.x = 2300; player.y = 300 + 14; for(let i = 0; i < 20; i++) step();'],
      [2600, 205, -1], [2850, 205, -1], [3050, 471], [3300, 471], [3700, 471],
    ],
  },
  {
    ri:1, nom:'Le Grand Arbre',
    segments:[
      {nom:'Les Racines : la trappe écrase le hérisson', expect:'checkpoint.x === 720 && !enemies[0].alive', cmds:[
        ['walk', 200], ['jump'], ['hold', 1, 12], ['land', 1], ['walk', 360],
        ['until', '!enemies[0].alive || (enemies[0].x > 325 && enemies[0].x < 345 && enemies[0].dir > 0)', 0, 1500],
        ['walk', 420], ['until', '!enemies[0].alive || player.y > 2000', 0, 200], ['land', 0], ['walk', 720]]},
      {nom:'La cheminée (cible tirée en plein saut de mur), le pont-levis (dash en diagonale), le balancier, l\'orbe', cp:true, killAt:0.75, max:6000,
        expect:'checkpoint.x === 640 && gdir < 0', cmds:[
        ['walk', 720], ['jump'], R, ['jump'], L, ['jump'], R, ['jump'], ['until', 'player.y < 1776', -1, 40], ['shoot'],
        L, ['jump'], R, ['jump'], L, ['jump'], R, ['jump'], ['hold', -1, 5], ['dj'], ['hold', -1, 25], ['land', -1],
        ['walk', 280], ['jump'], ['hold', -1, 14], ['apex', 0], ['dj'], ['hold', 0, 12], ['apex', 0, 2], ['dash', -1, -1], ['hold', -1, 10], ['land', -1],
        ['walk', 160], ['jump'], ['hold', 1, 20], ['land', 1], ['walk', 300], ['until', 'MECH.pairs[0].t > 91'],
        ['jump'], ['hold', 1, 14], ['apex', 1], ['dj'], ['land', 1],
        ['jump'], ['hold', 1, 4], ['apex', 0], ['dj'], ['hold', 0, 8], ['apex', 0, 2], ['dash', 1, -1], ['hold', 1, 20], ['land', 1],
        ['walk', 650], ['jump'], ['until', 'gdir < 0', 0], ['until', 'player.onGround', 0], ['walk', 640]]},
      {nom:'Sous la canopée : dalle au plafond, herse rose, rideau', cp:true, expect:'checkpoint.x === 120 && gdir > 0', cmds:[
        ['walk', 622], ['walk', 360], ['until', `${herse('k')}.hk >= 1`], ['walk', 250], ['until', 'player.onGround', -1],
        ['walk', 150], ['hold', -1, 30], ['land', 0], ['walk', 130]]},
      {nom:'La cime : ressort, branche mouillée, tourelle, dalle fragile, plateforme mobile', cp:true, expect:'checkpoint.x === 560', cmds:[
        ['until', '!platforms[16].gone', 0, 400],
        ['walk', 200], ['jump'], ['hold', 1, 20], ['land', 1], ['walk', 470], ['jump'], ['go', 508], ['dir', 0], ['until', 'player.vy < -12'], ['hold', 1, 20], ['land', 0],
        ['wait', 5], ['face', 1], ['shoot'], ['wait', 18], ['shoot'], ['wait', 10],
        ['until', 'platforms[17].y > 250 && platforms[17].y < 251.5 && platforms[17].move.dir > 0', 0, 400], ['walk', 548], ['jump'], ['hold', 1, 6], ['apex', 0], ['dj'], ['hold', 1, 4], ['land', 0],
        ['jump'], ['hold', -1, 10], ['apex', -1], ['dj'], ['hold', -1, 6], ['land', 0], ['until', 'platforms[17].y < 235', 0, 400],
        ['jump'], ['hold', 1, 25], ['land', 1], ['walk', 575]]},
      {nom:'La corniche du nid : porte en bois, dernier orbe, la porte', cp:true, killAt:0.3, expect:'exitT > 0', cmds:[
        ['walk', 590], ['face', 1], ['shoot'], ['wait', 20], ['shoot'], ['wait', 20], ['shoot'], ['wait', 30], ['walk', 680], ['until', 'gdir < 0'], ['until', 'player.onGround'], ['walk', 737]]},
    ],
    triches:[
      {nom:'le pont-levis sans la cible (saut + double saut + dash en diagonale)', cp:[560, 1516], interdit:'player.onGround && player.y + player.h <= 1366 && player.x < 200',
        cmds:[['walk', 280], ['jump'], ['hold', -1, 14], ['apex', 0], ['dj'], ['hold', 0, 12], ['apex', 0, 2], ['dash', -1, -1], ['hold', -1, 10], ['land', -1]]},
      {nom:'le balancier depuis le palier, sans le pont-levis', cp:[400, 1516], interdit:'player.onGround && player.y + player.h <= 1300',
        cmds:[['walk', 330], ['jump'], ['apex', 0], ['dj'], ['hold', 0, 10], ['apex', 0, 2], ['dash', -1, -1], ['hold', -1, 20], ['land', 0]]},
      {nom:'la branche du balancier depuis B au repos (sans remonter B)', cp:[100, 1336], setup:'MECH.links.p = {t:1e9, max:0}; for(let i = 0; i < 30; i++) step(); resetPlayer();',
        interdit:'player.onGround && player.y + player.h <= 1021',
        cmds:[['walk', 160], ['jump'], ['hold', 1, 10], ['apex', 1], ['dj'], ['land', 1], ['jump'], ['hold', 1, 4], ['apex', 0], ['dj'], ['hold', 0, 8], ['apex', 0, 2], ['dash', 1, -1], ['hold', 1, 20], ['land', 1]]},
      {nom:'passer sous la herse rose fermée (tête en bas)', cp:[560, 801, -1], interdit:'player.x < 300 && !player.dead',
        cmds:[['walk', 400], ['jump'], ['hold', -1, 12], ['apex', -1], ['dj'], ['apex', -1], ['dash', -1, 1], ['hold', -1, 60]]},
      {nom:'sauter par-dessus la porte en bois', cp:[560, 141], interdit:'player.x > 644',
        cmds:[['walk', 600], ['jump'], ['hold', 1, 10], ['apex', 1], ['dj'], ['hold', 1, 10], ['apex', 1], ['dash', 1, -1], ['hold', 1, 40]]},
    ],
    captures:[
      [100, 2031], [330, 1951], [700, 1800], [520, 1516], [120, 1336, 1, 'MECH.links.p = {t:1e9, max:0}; for(let i = 0; i < 40; i++) step();'], [430, 1251],
      [640, 991], [500, 801, -1], [200, 511, -1], [150, 671], [560, 561], [300, 451], [600, 141], [700, 41, -1],
    ],
  },
];
