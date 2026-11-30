const CHAPTERS = [
  {
    name:'Les Plaines', color:'#62d26f', sky:['#0b1d3a', '#2e5f8f'], deco:'hills', tint:'#123354', grants:{},
    rooms:[
      {
        name:'Premiers pas',
        width:1920,
        start:{x:30, y:300},
        platforms:[
          {x:0, y:340, w:460, h:20},
          {x:540, y:340, w:360, h:20},
          {x:1260, y:340, w:300, h:20},
          {x:1640, y:340, w:280, h:20},
          {x:240, y:272, w:80, opt:true},
          {x:960, y:280, w:60},
          {x:1090, y:240, w:60},
          {x:1470, y:282, w:56},
        ],
        walls:[{x:1560, y:222, w:80, h:138}], enemies:[{on:1, from:60, to:300, speed:1}, {on:2, from:40, to:200, speed:1.1}],
        signs:[
          {x:60, y:340, text:'{move} pour bouger, {jump} pour sauter'},
          {x:600, y:340, text:'Écrase les ennemis en sautant dessus'},
          {x:1320, y:340, text:'Les drapeaux sont des checkpoints'},
        ],
        checkpoints:[{x:1272, y:340}],
        npcs:[{who:'farine', x:168, y:340}],
        coins:[[280, 242], [500, 290], [700, 312], [990, 250], [1120, 210], [1205, 250], [1400, 312], [1498, 252], [1600, 190], [1700, 290], [1780, 312]],
        door:{x:1850, y:300},
      },
      {
        name:'Le cristal bleu',
        width:1440,
        start:{x:30, y:300},
        platforms:[
          {x:0, y:340, w:300, h:20},
          {x:1160, y:340, w:280, h:20},
          {x:230, y:236, w:100},
          {x:490, y:180, w:70, move:{axis:'x', min:490, max:600, speed:1.1}},
          {x:740, y:200, w:70},
          {x:960, y:130, w:60},
        ],
        enemies:[{on:1, from:70, to:220, speed:1.2}], signs:[{x:40, y:340, text:'Cristal bleu : saute, puis saute encore en l\'air !'}],
        powerUps:[{x:110, y:306, type:'doubleJump'}],
        checkpoints:[],   // drapeau retiré : il était juste avant la porte, après le passage difficile
        coins:[[270, 206], [420, 190], [530, 150], [640, 150], [775, 170], [870, 150], [990, 100], [1090, 200], [1260, 312], [1340, 312]],
        door:{x:1390, y:300},
      },
      {
        name:'Ressorts',
        height:1080,
        start:{x:30, y:1020},
        platforms:[
          {x:0, y:1060, w:640, h:20},
          {x:0, y:880, w:180, h:24, solid:true, opt:true},
          {x:260, y:880, w:180, h:24, solid:true},
          {x:200, y:700, w:440, h:24, solid:true},
          {x:0, y:520, w:440, h:24, solid:true},
          {x:200, y:340, w:440, h:24, solid:true},
          {x:0, y:160, w:440, h:24, solid:true},
          {x:50, y:790, w:90},
          {x:60, y:430, w:80, crumble:true},
        ],
        springs:[{x:520, y:1060}, {x:575, y:700}, {x:575, y:340}],
        enemies:[
          {on:0, from:120, to:400, speed:1.1},
          {on:3, from:40, to:300, speed:1.3},
          {on:4, from:100, to:260, speed:1.2},
        ],
        bats:[{x:540, y:240, ax:50, ay:40, speed:0.03}], signs:[{x:430, y:1060, text:'Les ressorts propulsent très haut'}],
        checkpoints:[{x:396, y:520}],
        coins:[[150, 1030], [530, 960], [350, 850], [90, 850], [95, 760], [300, 670], [590, 600], [200, 490], [100, 400], [420, 310], [590, 240], [220, 130]],
        door:{x:40, y:120},
      },
      {
        name:'Les Fondations',
        width:1920,
        start:{x:30, y:300},
        platforms:[
          {x:0, y:340, w:280, h:20},
          {x:340, y:280, w:60, h:100, solid:true},
          {x:500, y:180, w:70},
          {x:660, y:150, w:60, h:230, solid:true},
          {x:850, y:225, w:80, move:{axis:'x', min:840, max:900, speed:0.8}},
          {x:1060, y:290, w:70, h:90, solid:true},
          {x:1260, y:220, w:70},
          {x:1420, y:170, w:60, h:210, solid:true},
          {x:1610, y:240, w:70},
          {x:1780, y:160, w:140, h:220, solid:true},
          // v60 : gemme secrète — le rebord qui dépasse en haut de l'écran (y −6) au-dessus du 2e pilier, puis le chemin caché hors champ, vers la gauche
          {x:620, y:-6, w:90},                          // on n'en voit que 8 px : double saut depuis le pilier pour s'y poser
          {x:710, y:-44, w:14, h:30, solid:true},       // butée hors écran à droite du rebord : on ne tombe pas dans le trou sans le vouloir
          {x:150, y:-48, w:470, h:42, solid:true},      // chemin caché (hors écran) : on le longe à l'aveugle vers la gauche ; son flanc droit empêche de tomber du rebord
        ],
        enemies:[{on:9, from:10, to:70, speed:0.9}], bats:[{x:1190, y:170, ax:70, ay:30, speed:0.035}], signs:[{x:200, y:340, text:'Plus de sol : reste en hauteur !'}],
        powerUps:[{x:160, y:-74, type:'gem'}],   // au bout du chemin caché ; les pièces à y −62 tintent pour dire qu'on est sur la bonne voie
        checkpoints:[{x:1075, y:290}],
        coins:[[370, 250], [535, 150], [610, 140], [690, 110], [880, 195], [1000, 240], [1095, 260], [1295, 190], [1370, 170], [1450, 140], [1645, 210], [1730, 190], [1820, 130], [520, -62], [400, -62], [280, -62]],
        door:{x:1870, y:120},
      },
    ],
  },
  {
    name:'Les Grottes', color:'#b48cff', sky:['#0e0b1f', '#2b2050'], deco:'cave', tint:'#1a1433', grants:{dj:true},
    rooms:[
      {
        name:'Pointes',
        width:1920,
        start:{x:30, y:300},
        platforms:[
          {x:0, y:340, w:1920, h:20},
          {x:575, y:262, w:70},
          {x:1065, y:250, w:60},
          {x:1500, y:262, w:60},
          {x:1670, y:150, w:46, crumble:true},   // v60 : gemme secrète — pierre fissurée au-dessus des pointes : double saut à droite jusque sur le toit du rocher (hors écran)
        ],
        walls:[{x:1760, y:0, w:100, h:268}],
        spikes:[
          {x:250, y:340, w:80},
          {x:470, y:340, w:320},
          {x:950, y:340, w:300},
          {x:1400, y:340, w:320},
        ],
        enemies:[
          {on:0, from:345, to:455, speed:1.2},
          {on:0, from:805, to:935, speed:1.3},
          {on:0, from:1262, to:1388, speed:1.4},
          {on:0, from:1735, to:1840, speed:1.1},
        ],
        checkpoints:[{x:1262, y:340}],
        bats:[{x:1095, y:170, ax:80, ay:25, speed:0.035}, {x:1560, y:175, ax:76, ay:25, speed:0.04}], signs:[{x:120, y:340, text:'Attention aux pointes !'}],
        npcs:[{who:'gaston', x:186, y:340}],
        powerUps:[{x:1832, y:-26, type:'gem'}],   // v60 : sur le toit du rocher qui pend du plafond (hors écran) ; seuls indices : la pierre fissurée et les 2 pièces qui montent vers la droite
        coins:[[150, 312], [290, 280], [400, 312], [520, 280], [610, 232], [740, 280], [1000, 280], [1095, 220], [1200, 280], [1450, 280], [1530, 232], [1660, 280], [1810, 312], [1693, 112], [1730, 44]],
        door:{x:1870, y:300},
      },
      {
        name:'Effondrement',
        width:1560,
        start:{x:30, y:300},
        platforms:[
          {x:0, y:340, w:160, h:20},
          {x:1460, y:340, w:100, h:20},
          {x:300, y:300, w:60, crumble:true},
          {x:480, y:240, w:60, crumble:true},
          {x:660, y:300, w:60, crumble:true},
          {x:840, y:240, w:100},
          {x:1070, y:300, w:60, crumble:true},
          {x:1240, y:240, w:60, crumble:true},
        ],
        bats:[{x:600, y:190, ax:110, ay:20, speed:0.022}, {x:1160, y:180, ax:100, ay:25, speed:0.026}], signs:[{x:40, y:340, text:'Le sol fissuré s\'effondre : vite !'}],
        powerUps:[{x:880, y:126, type:'life'}],
        checkpoints:[{x:880, y:240}],
        coins:[[230, 280], [330, 270], [420, 230], [510, 210], [600, 240], [690, 270], [780, 230], [890, 210], [1010, 250], [1100, 270], [1180, 230], [1270, 210], [1380, 280], [1490, 312]],
        door:{x:1515, y:300},
      },
      {
        name:'La Descente',
        height:1080,
        start:{x:30, y:100},
        platforms:[
          {x:0, y:140, w:440, h:24, solid:true},
          {x:200, y:310, w:440, h:24, solid:true},
          {x:0, y:480, w:440, h:24, solid:true},
          {x:200, y:650, w:440, h:24, solid:true},
          {x:0, y:820, w:440, h:24, solid:true},
          {x:0, y:1000, w:640, h:80},
        ],
        spikes:[
          {x:250, y:140, w:70},
          {x:330, y:310, w:80},
          {x:180, y:480, w:90},
          {x:380, y:650, w:90},
          {x:200, y:820, w:80},
          {x:260, y:1000, w:120},
        ],
        enemies:[
          {on:1, from:20, to:110, speed:1.2},
          {on:2, from:300, to:420, speed:1.1},
          {on:3, from:20, to:160, speed:1.4},
          {on:4, from:300, to:420, speed:1.2},
          {on:5, from:420, to:600, speed:1.3},
        ],
        bats:[
          {x:540, y:420, ax:60, ay:40, speed:0.035},
          {x:100, y:740, ax:60, ay:40, speed:0.04},
          {x:540, y:900, ax:50, ay:40, speed:0.035},
        ],
        signs:[],
        checkpoints:[{x:30, y:480}],
        coins:[[200, 110], [285, 110], [540, 230], [370, 280], [100, 400], [225, 450], [540, 560], [425, 620], [100, 740], [240, 790], [540, 920], [320, 970], [160, 970]],
        door:{x:60, y:960},
      },
      {
        name:'Le Roi Gluant',
        label:'Combat de boss',
        start:{x:30, y:300},
        platforms:[
          {x:0, y:340, w:640, h:20},
          // v51 : plus de plateformes en l'air (elles ne servaient pas) ; cœur et pièces à hauteur d'un saut
        ],
        signs:[{x:80, y:340, text:'Saute-lui sur la tête !'}],
        powerUps:[{x:310, y:255, type:'life'}],
        coins:[[105, 265], [535, 265]],
        boss:{mode:'slime', name:'Le Roi Gluant', hp:3, hp2:5, x:420, y:292, w:64, h:48},
        needsBoss:true,
        glueDJ:true,   // le Roi Gluant englue le double saut pendant le combat (05d_gelee_gluant.js)
        door:{x:600, y:300},
      },
    ],
  },
  {
    name:'La Tour', color:'#7fb8ff', sky:['#08081f', '#3b2a6c'], deco:'tower', tint:'#1b1440', grants:{dj:true},
    rooms:[
      {
        name:'Le Pied de la Tour',
        width:1920,
        start:{x:30, y:300},
        platforms:[
          {x:0, y:340, w:420, h:20},
          {x:1060, y:340, w:440, h:20},
          {x:1580, y:340, w:340, h:20},
          {x:470, y:285, w:70},
          {x:640, y:200, w:70},
          {x:850, y:270, w:70},
          {x:1390, y:255, w:60},
        ],
        walls:[{x:980, y:150, w:80, h:210}, {x:1500, y:160, w:80, h:200}], turrets:[{x:1280, y:316, dir:'aim', rate:140}, {x:1470, y:316, dir:'left', rate:115}], enemies:[{on:1, from:40, to:240, speed:1.3}, {on:2, from:40, to:220, speed:1.4}], bats:[{x:760, y:150, ax:60, ay:35, speed:0.04}, {x:1700, y:200, ax:70, ay:30, speed:0.035}], signs:[{x:1110, y:340, text:'Les tourelles tirent : saute par-dessus !'}],
        checkpoints:[{x:1078, y:340}],
        npcs:[{who:'olivia', x:250, y:340}],
        coins:[[200, 312], [505, 255], [580, 220], [675, 170], [760, 220], [885, 240], [950, 200], [1020, 125], [1150, 312], [1350, 312], [1420, 225], [1480, 140], [1680, 312], [1790, 312]],
        door:{x:1860, y:300},
      },
      {
        name:'L\'Escalier',
        height:1180,
        start:{x:60, y:1100},
        platforms:[
          {x:0, y:1140, w:640, h:40},
          {x:200, y:1060, w:90},
          {x:340, y:980, w:90},
          {x:480, y:880, w:90},
          {x:0, y:800, w:400, h:24, solid:true},
          {x:130, y:600, w:70, move:{axis:'y', min:540, max:770, speed:1}},
          {x:240, y:520, w:400, h:24, solid:true},
          {x:0, y:280, w:440, h:24, solid:true},
          {x:40, y:195, w:70, crumble:true},
          {x:0, y:110, w:200},
        ],
        springs:[{x:575, y:520}],
        spikes:[{x:240, y:800, w:60}],
        turrets:[{x:240, y:496, dir:'right', rate:150}],
        enemies:[{on:7, from:90, to:300, speed:1.1}],
        signs:[],        checkpoints:[{x:360, y:800}],
        coins:[[245, 1030], [385, 950], [525, 850], [320, 770], [165, 700], [165, 620], [300, 490], [430, 490], [590, 400], [330, 250], [200, 250], [75, 165], [120, 80]],
        door:{x:40, y:70},
      },
      {
        name:'Les Remparts',
        width:2400,
        start:{x:30, y:300},
        platforms:[
          {x:0, y:340, w:300, h:20},
          {x:380, y:240, w:80, h:140, solid:true},
          {x:560, y:180, w:70},
          {x:760, y:220, w:240, h:160, solid:true},
          {x:1130, y:250, w:60, crumble:true},
          {x:1300, y:200, w:180, h:180, solid:true},
          {x:1560, y:250, w:70, move:{axis:'x', min:1540, max:1680, speed:1.3}},
          {x:1820, y:190, w:160, h:190, solid:true},
          {x:2100, y:230, w:60, crumble:true},
          {x:2290, y:180, w:110, h:200, solid:true},
        ],
        spikes:[{x:840, y:220, w:70}], turrets:[{x:976, y:196, dir:'left', rate:105}, {x:1940, y:166, dir:'aim', rate:130}], enemies:[{on:5, from:30, to:160, speed:1.4}, {on:9, from:10, to:60, speed:1}], bats:[{x:1190, y:150, ax:55, ay:25, speed:0.035}, {x:2130, y:140, ax:70, ay:30, speed:0.04}], signs:[],
        powerUps:[{x:1600, y:140, type:'life'}],
        checkpoints:[{x:775, y:220}, {x:1835, y:190}],
        coins:[[150, 312], [340, 250], [595, 150], [690, 170], [790, 190], [835, 170], [930, 190], [1040, 210], [1160, 220], [1245, 200], [1370, 170], [1520, 210], [1600, 220], [1720, 180], [1900, 160], [2050, 200], [2130, 200], [2180, 170], [2330, 150]],
        door:{x:2340, y:140},
      },
      {
        name:'Le Chemin de Ronde',
        width:2100,
        start:{x:30, y:300},
        platforms:[
          {x:0, y:340, w:320, h:20},
          {x:400, y:270, w:60, crumble:true},
          {x:530, y:210, w:60, crumble:true},
          {x:660, y:150, w:60, crumble:true},
          {x:790, y:200, w:220, h:180, solid:true},
          {x:1090, y:260, w:70, move:{axis:'x', min:1060, max:1240, speed:1.2}},
          {x:1320, y:200, w:200, h:180, solid:true},
          {x:1590, y:250, w:60, crumble:true},
          {x:1690, y:230, w:60, crumble:true},
          {x:1790, y:220, w:310, h:160, solid:true},
        ],
        spikes:[{x:1400, y:200, w:50}],
        turrets:[{x:2076, y:196, dir:'left', rate:130}],
        enemies:[{on:4, from:40, to:180, speed:1.2}],
        bats:[{x:1150, y:170, ax:50, ay:25, speed:0.035}],
        signs:[],
        powerUps:[{x:680, y:-50, type:'gem'}],   // au-dessus de l'écran : double saut tout droit depuis la 3e pierre ; la pièce à y 30 est le seul indice (abaissée de 18 px : avant, il ne restait que 9 px de marge)
        checkpoints:[{x:1336, y:200}],
        coins:[[150, 312], [430, 240], [560, 180], [690, 120], [690, 30], [850, 170], [950, 170], [1125, 220], [1240, 200], [1370, 170], [1425, 150], [1620, 220], [1720, 200], [1860, 190], [1940, 190]],
        door:{x:1980, y:180},
      },
      {
        name:'Le Gardien',
        label:'Combat de boss',
        start:{x:30, y:300},
        platforms:[
          {x:0, y:340, w:640, h:20},
          {x:66, y:250, w:118, p2crumble:true},
          {x:456, y:250, w:118, p2crumble:true},
          {x:262, y:176, w:116},
        ],
        signs:[{x:30, y:340, text:'Il s\'écrase ? Saute-lui dessus ! Il rase le sol ? Monte sur une plateforme !'}],
        powerUps:[{x:310, y:146, type:'life'}],
        coins:[[125, 220], [515, 220]],
        boss:{mode:'swoop', name:'Le Gardien', hp:5, hp2:5, x:300, y:55, w:56, h:40},
        needsBoss:true,
        bossReward:'shoot',   // v55 : le Gardien vaincu laisse tomber l'arme (la porte attend qu'on la prenne)
        door:{x:600, y:300},
      },
    ],
  },
  {
    name:'La Forteresse', color:'#ff6b5c', sky:['#16070f', '#5a1a2a'], deco:'fortress', tint:'#2a0d17', grants:{dj:true, shoot:true},
    rooms:[
      {
        name:'Les Portes',
        width:1920,
        start:{x:30, y:300},
        platforms:[
          {x:0, y:340, w:530, h:20},
          {x:1170, y:340, w:210, h:20},
          {x:1460, y:340, w:460, h:20},
          {x:610, y:285, w:70},
          {x:790, y:215, w:60, crumble:true},
          {x:990, y:285, w:70},
          {x:1290, y:262, w:60},
        ],
        // v63 : on apprend le tir en deux temps, au calme avant la lave :
        //   1. une porte en bois qu'un seul tir ouvre (x 294) ;
        //   2. derrière, une porte au cadenas (x 494) : un tir normal rebondit (« tink » + bulle « garde la touche »),
        //      seul un super tir (touche de tir gardée) la casse (05e_cadenas.js)
        walls:[
          {x:290, y:-200, w:40, h:400},
          {x:294, y:200, w:32, h:140, hp:1},
          {x:490, y:-200, w:40, h:400},
          {x:494, y:200, w:32, h:140, hp:1, lock:true},
          {x:1380, y:180, w:80, h:180},
          {x:1690, y:-200, w:40, h:390},
          {x:1694, y:190, w:32, h:150, hp:4},
        ],
        spikes:[{x:530, y:345, w:640, lava:true}], turrets:[{x:1408, y:156, dir:'aim', rate:110, hp:2}, {x:1860, y:316, dir:'left', rate:95, hp:2}], enemies:[{on:2, from:20, to:210, speed:1.5}], bats:[{x:880, y:160, ax:90, ay:30, speed:0.04}],
        signs:[
          {x:110, y:340, text:'{shoot} pour tirer : tourelles et portes en bois y passent !'},
        ],
        checkpoints:[{x:1200, y:340}],
        coins:[[100, 312], [440, 312], [645, 255], [720, 230], [820, 185], [920, 230], [1025, 255], [1110, 280], [1320, 232], [1420, 126], [1560, 312], [1650, 312], [1780, 312]],
        door:{x:1800, y:300},
      },
      {
        name:'Les Cachots',
        width:1920,
        start:{x:30, y:300},
        platforms:[
          {x:0, y:340, w:220, h:20},
          {x:1700, y:340, w:220, h:20},
          {x:350, y:285, w:60, crumble:true},
          {x:540, y:230, w:70},
          {x:740, y:280, w:60, move:{axis:'x', min:740, max:820, speed:1.2}},
          {x:1010, y:225, w:70},
          {x:1210, y:285, w:60, crumble:true},
          {x:1400, y:240, w:60, move:{axis:'y', min:210, max:290, speed:1}},
          {x:1000, y:80, w:60, crumble:true},   // v60 : gemme secrète — pierre fragile dans la fente du plafond, au-dessus de la plateforme du drapeau
        ],
        // v60 : le plafond est percé d'une fente (x 1000-1060) ; derrière une porte en bois, un couloir mène à une cheminée qui monte hors de l'écran
        walls:[
          {x:240, y:-200, w:760, h:290},             // plafond, à gauche de la fente
          {x:1000, y:-200, w:60, h:210},             // haut de la fente (y 10)
          {x:1060, y:20, w:24, h:60, hp:1},          // porte en bois : 1 tir depuis la pierre fragile (avec 2 tirs, la pierre tombait avant qu'on ait le temps d'entrer)
          {x:1060, y:80, w:180, h:10},               // sol du couloir caché
          {x:1060, y:-200, w:120, h:220},            // toit du couloir (y 20)
          {x:1180, y:-200, w:60, h:50},              // haut de la cheminée (y −150)
          {x:1240, y:-200, w:440, h:290},            // plafond, à droite
        ],
        spikes:[
          {x:220, y:345, w:1480, lava:true},
          {x:520, y:90, w:160, down:true},
          {x:1180, y:90, w:150, down:true},
        ],
        turrets:[{x:1820, y:316, dir:'left', rate:85, hp:2}], bats:[{x:690, y:175, ax:70, ay:22, speed:0.035}, {x:1310, y:175, ax:70, ay:22, speed:0.04}],
        powerUps:[{x:1200, y:-110, type:'gem'}],   // en haut de la cheminée (hors écran) : double saut depuis le sol du couloir (abaissée de 26 px : l'ancienne place demandait un double saut parfait au pixel près)
        checkpoints:[{x:1025, y:225}],
        npcs:[{who:'levain', x:132, y:340}],
        coins:[[100, 312], [290, 270], [380, 255], [460, 220], [575, 200], [680, 230], [790, 250], [920, 230], [1045, 195], [1150, 240], [1240, 255], [1330, 240], [1430, 200], [1560, 260], [1640, 300], [1780, 312], [1130, 60], [1210, 50], [1210, -20], [1210, -60]],
        door:{x:1760, y:300},
      },
      {
        name:'Le Seigneur Pourpre',
        label:'Boss, phase 1',
        start:{x:24, y:300},
        platforms:[
          {x:0, y:340, w:150, h:20},
          {x:460, y:340, w:180, h:20},
          {x:170, y:270, w:60, move:{axis:'x', min:170, max:400, speed:1.2}},
          {x:210, y:190, w:200},
        ],
        enemies:[{on:3, from:90, to:200, speed:1.2}],
        powerUps:[{x:220, y:164, type:'shoot'}],
        coins:[[60, 312], [330, 162], [560, 312]],
        boss:{mode:'arena', name:'Le Seigneur Pourpre', hp:8, x:520, y:130, w:40, h:40, minX:450, maxX:590, minY:100, maxY:220},
        door:null,
      },
      {
        name:'L\'Ascension',
        label:'Boss, phase 2',
        height:1100, sky:['#1a0505', '#4a120c'], deco:'ascent', tint:'#2a0a08', armed:true, shootUp:true, finale:true,
        // v63 : plus de calme au départ (delay 20 → 0) : la lave part à 3,4 px/image et retombe à 1,35 en ~1 s
        lava:{start:1150, speed:1.35, min:160, delay:0, surge:3.4, surgeT:24},
        barrierY:770,
        hotFloor:{y:1080, x0:0, x1:640, lava:true},
        launchTo:{x:365, y:805},
        keySpot:{x:300, y:84},
        start:{x:309, y:982},
        platforms:[
          {x:0, y:1080, w:640, h:20},
          {x:80, y:985, w:90},
          // v48 : pendant le combat, seulement gauche / milieu / droite (plus de plateformes en l'air) ;
          // celle-ci (y 805) est l'endroit où la lave propulse XELIAX après la victoire (launchTo)
          {x:330, y:805, w:70},
          {x:150, y:700, w:90, move:{axis:'x', min:100, max:260, speed:1.3}},
          {x:20, y:625, w:80},
          {x:170, y:550, w:80},
          {x:300, y:475, w:90, move:{axis:'x', min:300, max:420, speed:1.5}},
          {x:540, y:400, w:80},
          {x:400, y:325, w:80},
          {x:150, y:250, w:90, move:{axis:'x', min:120, max:260, speed:1.4}},
          {x:20, y:175, w:90},
          {x:180, y:100, w:240},
          {x:470, y:985, w:90},
          {x:290, y:1010, w:60},
        ],
        enemies:[
          {on:7, from:0, to:80, speed:1.5},
          {on:11, from:0, to:150, speed:1.8},
        ],
        powerUps:[{x:50, y:598, type:'life'}],
        coins:[[165, 970], [515, 955], [210, 520], [580, 370], [440, 295], [60, 145]],
        boss:{mode:'ascent', name:'Le Seigneur Pourpre', hp:12, x:300, y:900, w:40, h:40},
        door:null,
      },
    ],
  },
  {
    name:'Les Étoiles', color:'#ffd54a', sky:['#070b26', '#2a1f5c'], deco:'night', tint:'#14103a', bonus:true, parTime:70000, grants:{dj:true, shoot:true},
    rooms:[
      {
        name:'La Course des Étoiles',
        // v63 : la course utilise tout ce que XELIAX a (double saut et tir) :
        //   1. le couloir au plafond piquant se ferme sur une porte en bois : un tir en courant l'ouvre ;
        //   2. la Tour (x 2705) : trop haute pour un saut simple, il faut le double saut ;
        //   3. une tourelle garde le bord du grand écart (x 3052) : on l'abat en courant (2 tirs, ou un super tir),
        //      puis double saut au-dessus du vide où vole la chauve-souris (un tir, ou on l'évite) ;
        //   4. la dernière porte a un cadenas doré : seul un super tir le casse. On commence à charger
        //      (touche de tir gardée) sur la plate-forme du panneau, on traverse les piliers en chargeant,
        //      et on lâche en arrivant : la porte saute sans qu'on s'arrête.
        width:6560,
        start:{x:24, y:300},
        platforms:[
          {x:0, y:340, w:180, h:20, solid:true},
          {x:290, y:290, w:44, crumble:true},
          {x:455, y:245, w:44, crumble:true},
          {x:620, y:290, w:44, crumble:true},
          {x:785, y:250, w:44, crumble:true},
          {x:990, y:300, w:120, h:60, solid:true},
          {x:1200, y:280, w:50, move:{axis:'y', min:200, max:300, speed:1.8}},
          {x:1370, y:230, w:50, move:{axis:'y', min:160, max:290, speed:2}},
          {x:1530, y:340, w:520, h:20, solid:true},
          {x:1530, y:-300, w:520, h:536, solid:true},      // plafond du couloir : monte haut, on ne passe pas par-dessus
          {x:2180, y:300, w:50, h:60, solid:true},
          {x:2355, y:250, w:50, h:110, solid:true},
          {x:2530, y:300, w:50, h:60, solid:true},
          {x:2705, y:160, w:60, h:200, solid:true},         // la Tour : 140 px plus haut que le pilier d'avant = double saut
          {x:2940, y:300, w:140, h:60, solid:true},
          {x:3295, y:300, w:100, h:60, solid:true},
          {x:3610, y:270, w:100, h:90, solid:true},
          {x:3770, y:300, w:50, move:{axis:'x', min:3750, max:3970, speed:2.2}},
          {x:4110, y:270, w:50, move:{axis:'x', min:4070, max:4310, speed:2.4}},
          {x:4070, y:0, w:300, h:150, solid:true},
          {x:4410, y:340, w:160, h:20, solid:true},
          {x:4640, y:300, w:44, crumble:true},
          {x:4760, y:250, w:44, crumble:true},
          {x:4880, y:200, w:44, crumble:true},
          {x:5000, y:150, w:44, crumble:true},
          {x:5180, y:200, w:120, h:20},
          {x:5450, y:260, w:46, h:100, solid:true},
          {x:5636, y:300, w:46, h:60, solid:true},
          {x:5832, y:250, w:46, h:110, solid:true},
          {x:6038, y:290, w:46, h:70, solid:true},
          {x:6214, y:340, w:346, h:20, solid:true},
        ],
        walls:[
          // fin du couloir : une porte en bois sous le plafond (un tir)
          {x:1990, y:236, w:32, h:104, hp:1},
          // la dernière porte : un mur jusqu'en haut, et en bas une porte au cadenas (super tir seulement, 05e_cadenas.js)
          {x:6326, y:-200, w:40, h:400},
          {x:6330, y:200, w:32, h:140, hp:1, lock:true},
        ],
        spikes:[
          {x:1530, y:236, w:460, down:true},
          {x:4070, y:150, w:300, down:true},
        ],
        turrets:[{x:3052, y:276, dir:'left', rate:130, hp:2}],
        enemies:[{on:8, from:150, to:300, speed:1.6}],
        bats:[{x:3190, y:230, ax:30, ay:40, speed:0.06}],
        signs:[
          {x:1550, y:340, text:'Plafond piquant : petits sauts, et tire sur la porte !'},
          {x:5200, y:200, text:'Garde {shoot} en courant : un super tir pour le cadenas !'},
        ],
        checkpoints:[{x:1550, y:340}, {x:3650, y:270}],
        coins:[[90, 310], [312, 260], [477, 215], [642, 260], [807, 220], [1050, 270], [1225, 170], [1395, 130], [1790, 310], [1940, 310], [2205, 270], [2380, 220], [2555, 270], [2650, 170], [2735, 130], [2985, 270], [3190, 200], [3345, 270], [3505, 200], [3660, 240], [3860, 260], [4190, 230], [4490, 310], [4662, 270], [4782, 220], [4902, 170], [5022, 120], [5240, 170], [5473, 230], [5659, 270], [5855, 220], [6061, 260], [6260, 310], [6420, 310]],
        door:{x:6470, y:300},
      },
      {
        // v63 : refaite : une tour de 8 étages séparés par des dalles percées d'un trou, chaque étage demande un pouvoir.
        // giftAll : à l'entrée, XELIAX récupère tous les pouvoirs (double saut, tir et super tir, murs, dash et dash en biais).
        //   1. double saut (plateforme mobile, plateforme fragile)        5. cadenas doré (super tir), chauve-souris, plateformes fragiles
        //   2. ennemi à abattre, puis cheminée (sauts de mur)              6. orbe rose : on tombe vers le haut, un rideau rose ramène sur la corniche
        //   3. couloir au plafond piquant : dash au-dessus du trou,       7. ennemi qui marche, ascenseur, plateforme fragile
        //      dash dans la vitre, puis montée en biais (▲ + dash)        8. sol piquant, plateformes fragiles, rocher, sommet et ficelle dorée
        //   4. porte en bois (2 tirs), double saut, plateforme fragile
        // Les dalles bouchent les raccourcis ; les gros blocs à côté des portes sont glissants (on ne les escalade pas).
        name:'Le Grand Sommet',
        giftAll:true,   // tous les pouvoirs rendus en entrant (05f_cadeau_pouvoirs.js)
        height:3280,
        finale:true,
        gold:'gold',
        lava:{start:3400, speed:1.15, min:190, delay:150},
        keySpot:{x:400, y:134},
        start:{x:520, y:3220},
        platforms:[
          {x:0, y:3260, w:640, h:20, solid:true},                                        // 0  sol
          // étage 1 : double saut
          {x:420, y:3110, w:110},                                                         // 1
          {x:220, y:3040, w:64, move:{axis:'x', min:170, max:270, speed:1.5}},            // 2
          {x:20, y:3000, w:80, crumble:true},                                             // 3  sous le trou de la dalle
          {x:100, y:2860, w:540, h:20, solid:true},                                       // 4  dalle 1 (trou x 0-100)
          // étage 2 : cheminée de 70 px (x 545-615)
          {x:505, y:2460, w:40, h:340, solid:true},                                       // 5
          {x:615, y:2440, w:25, h:360, solid:true},                                       // 6
          // étage 3 : couloir de dash sous un plafond piquant, puis montée en biais
          {x:0, y:2440, w:250, h:20, solid:true},                                         // 7  dalle 2 (gauche)
          {x:335, y:2440, w:210, h:20, solid:true},                                       // 8  dalle 2 (droite) ; trou à piques x 250-335
          {x:250, y:2470, w:85, h:20, solid:true},                                        // 9  fond du trou (piques)
          {x:150, y:2120, w:330, h:250, solid:true, slick:true},                          // 10 gros bloc au-dessus du couloir
          {x:0, y:2240, w:90},                                                            // 11 corniche : saut + double saut + dash en biais
          {x:90, y:2100, w:550, h:20, solid:true},                                        // 12 dalle 3 (trou x 0-90)
          // étage 4 : porte en bois, double saut
          {x:296, y:1720, w:36, h:260, solid:true, slick:true},                           // 13 au-dessus de la porte
          {x:390, y:1970, w:70},                                                          // 14
          {x:545, y:1830, w:75, crumble:true},                                            // 15 sous le trou
          {x:0, y:1700, w:540, h:20, solid:true},                                         // 16 dalle 4 (trou x 540-640)
          // étage 5 : cadenas doré (super tir)
          {x:296, y:1340, w:36, h:240, solid:true, slick:true},                           // 17 au-dessus du cadenas
          {x:160, y:1580, w:64, crumble:true},                                            // 18
          {x:10, y:1460, w:70, crumble:true},                                             // 19 sous le trou
          {x:90, y:1320, w:550, h:20, solid:true},                                        // 20 dalle 5 (trou x 0-90)
          // étage 6 : orbe rose
          {x:0, y:880, w:560, h:20, solid:true},                                          // 21 dalle 6 (trou x 560-640) : on marche dessous, tête en bas
          {x:460, y:1020, w:180, h:20, solid:true},                                       // 22 corniche où l'on retombe (pleine : on ne la traverse pas tête en bas)
          // étage 7 : ennemi, ascenseur
          {x:30, y:810, w:70, move:{axis:'y', min:640, max:810, speed:2.2}},              // 23 ascenseur
          {x:200, y:620, w:110, crumble:true},                                            // 24 sous le trou
          {x:0, y:480, w:220, h:20, solid:true},                                          // 25 dalle 7 (gauche)
          {x:310, y:480, w:330, h:20, solid:true},                                        // 26 dalle 7 (droite) ; trou x 220-310
          // étage 8 : le sommet
          {x:410, y:410, w:44, crumble:true},                                             // 27
          {x:500, y:370, w:44, crumble:true},                                             // 28
          {x:580, y:280, w:60, h:200, solid:true},                                        // 29 rocher
          {x:300, y:150, w:200, h:20, solid:true},                                        // 30 sommet : la ficelle dorée
        ],
        walls:[
          {x:165, y:2370, w:16, h:70, glass:true},          // vitre au bout du couloir : dash !
          {x:300, y:1980, w:28, h:120, hp:2},               // porte en bois : 2 tirs
          {x:300, y:1580, w:28, h:120, hp:1, lock:true},    // porte au cadenas : un super tir (garder la touche de tir)
        ],
        // orbe : on tombe vers le haut, jusque sous la dalle 6. Rideau (de la dalle 6 à la corniche) : il remet la tête en haut,
        // on retombe sur la corniche. Un rideau et pas une 2e orbe : on ne peut pas le sauter (pas de passage tête en bas vers le trou)
        flips:[{x:300, y:1295}, {x:520, y:900, w:24, h:120, set:1}],
        spikes:[
          {x:250, y:2470, w:85},
          {x:150, y:2370, w:330, down:true},
          {x:370, y:480, w:200},
        ],
        enemies:[{on:4, from:120, to:400, speed:1.5}, {on:21, from:230, to:430, speed:1.4}],   // étages 2 et 7
        bats:[{x:380, y:1674, ax:50, ay:8, speed:0.04}],   // étage 5 : entre l'arrivée et le cadenas : on l'abat d'un tir
        signs:[
          {x:440, y:2440, text:'{dash} : saute le trou, casse la vitre !'},
          {x:120, y:2440, text:'▲ + {dash} : dash en biais !'},
          {x:200, y:1320, text:'Orbe rose : tu tombes vers le haut !'},
        ],
        checkpoints:[{x:130, y:2100}, {x:520, y:880}],
        // les pièces montrent le chemin (celles du couloir sont à hauteur de dash)
        coins:[[475, 3070], [250, 3005], [60, 2965], [60, 2850], [200, 2830], [580, 2780], [580, 2650], [580, 2520], [440, 2425], [292, 2425], [210, 2425], [110, 2330], [45, 2200], [200, 2070], [425, 1935], [582, 1790], [520, 1670], [420, 1680], [192, 1550], [45, 1430], [45, 1340], [250, 1295], [300, 1100], [400, 925], [600, 990], [330, 850], [65, 700], [255, 590], [432, 385], [522, 345], [610, 250], [340, 120]],
        door:null,
      },
    ],
  },
