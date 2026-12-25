// =====================================================================
//  LES IMAGES GARDÉES, ET CE QU'ON FAIT QUAND LA CARTE GRAPHIQUE LES PERD (v0.10.01)
// =====================================================================
// Presque tout le jeu est gardé en image (décors, blocs, lueurs, fonds des menus…), dans des toiles que le navigateur range sur la
// carte graphique. Quand elle redémarre (panne du pilote, parfois une veille), ces toiles se vident d'un coup, mais leurs clés n'ont
// pas changé : le jeu posait alors du vide pour toujours (plus de décor ; dans le coin de XELIAX, des traînées derrière ses bras).
// Le canvas du jeu, s'il est dessiné au processeur, n'est pas perdu, lui : il faut donc écouter TOUTES les toiles.
//   - toute toile gardée prend son contexte par toileCtx (jamais getContext), et chaque cache dit comment s'oublier par
//     toilesGardees(() => …), juste à côté de sa déclaration ; tests_images_perdues.js attrape un oubli ;
//   - une toile perdue → jeteImages() : tout est oublié, donc repeint à l'image suivante ;
//   - une toile témoin est relue de temps en temps (jamais en pleine partie), au cas où le navigateur ne dirait rien ;
//   - les images neuves se vident encore ? Deux échecs de suite, et les toiles suivantes sont dessinées au processeur : plus lent,
//     mais rien ne s'efface (jusqu'au prochain chargement de la page).
const TOILES = {n:0, oublis:[], apres:[], vieilles:[], vives:[], salle:null, compte:0, jeter:false, perdueA:0, jeteeA:-1e9, echecs:0, cpu:false, temoin:null, verif:3000, vu:0, vite:false, jeuA:-1e9}, JEU_CTX = ctx, jeuPerdu = () => !!JEU_CTX.isContextLost && JEU_CTX.isContextLost();
const TOILE_REPRISE = 5000;     // ms : sans nouvelle du navigateur après une perte, on repeint quand même
const TOILE_RECHUTE = 20000;    // ms : une image neuve perdue avant ce délai = un échec
const TOILE_VEILLE = 10000;     // ms entre deux coups d'œil au témoin, hors partie
function toilesGardees(oublie){ TOILES.oublis.push(oublie); }
function toileCtx(c, o){
  if(c._age === undefined){
    c._age = TOILES.n; TOILES.vives.push(new WeakRef(c));
    c.addEventListener('contextlost', toilePerdue); c.addEventListener('contextrestored', toileRendue);
  }
  return c.getContext('2d', TOILES.cpu ? {...o, willReadFrequently:true} : o);
}
// une toile d'avant le dernier grand ménage ne compte plus ; celles de la page (le jeu, les cartes des chapitres) comptent toujours
const toileCompte = c => c === canvas || c.isConnected || c._age === TOILES.n;
function toilePerdue(e){ if(e.target === canvas) TOILES.jeuA = performance.now(); if(toileCompte(e.target) && !TOILES.perdueA) TOILES.perdueA = performance.now(); }
function toileRendue(e){
  const c = e.target;
  if(!toileCompte(c)){ c.width = c.height = 1; return; }   // déjà remplacée : rend la mémoire
  if(c !== canvas && !c.isConnected) TOILES.vieilles.push(c);
  TOILES.jeter = true;
}
canvas.addEventListener('contextlost', toilePerdue); canvas.addEventListener('contextrestored', toileRendue);
// oublie TOUTES les images gardées : chacune sera repeinte quand on en aura besoin
function jeteImages(expres){
  const t = performance.now();
  if(expres) TOILES.echecs = 0;
  else if(t - TOILES.jeteeA > TOILE_RECHUTE) TOILES.echecs = 0;
  else if(t - TOILES.jeteeA > 1000 && ++TOILES.echecs >= 2) TOILES.cpu = true;   // (les suites de la même panne, dans la seconde, ne comptent pas)
  TOILES.n++; TOILES.jeter = false; TOILES.perdueA = 0; TOILES.jeteeA = t; TOILES.temoin = null; TOILES.verif = t + 1500;
  for(const f of TOILES.oublis) f();
  for(const c of TOILES.vieilles) c.width = c.height = 1;   // rend la mémoire (1 et non 0 : poser une toile vide de taille 0 est une erreur)
  TOILES.vieilles.length = 0;
  for(const w of TOILES.vives){ const c = w.deref(); if(c && c !== canvas && !c.isConnected) c.width = c.height = 1; }   // libérées tout de suite, sans attendre le navigateur
  TOILES.vives.length = 0;
  PERF_GRACE = Math.max(PERF_GRACE, 60);   // ces images-là sont lentes : la qualité automatique ne les compte pas
  for(const f of TOILES.apres.splice(0)) f();
}
// le témoin : une petite toile pleine, gardée comme les autres. Vrai s'il est intact. La relecture peut le faire passer au
// processeur (il ne verrait plus rien) : un neuf prend sa place à chaque fois
function toileTemoin(){
  const c = TOILES.temoin;
  let bon = true;
  if(c){
    const p = document.createElement('canvas'); p.width = p.height = 4;
    const g = p.getContext('2d', {willReadFrequently:true}); g.drawImage(c, 0, 0, 4, 4);
    bon = g.getImageData(1, 1, 1, 1).data[3] > 200;
  }
  if(!bon) return false;
  const n = TOILES.temoin = document.createElement('canvas'); n.width = n.height = 160;
  const g = toileCtx(n); g.fillStyle = '#ff8a3c'; g.fillRect(0, 0, 160, 160);
  return true;
}
// LE PLAFOND : Firefox garde au plus 200 toiles de 128 px ou plus sur la carte graphique ; les suivantes sont dessinées au processeur, et
// le jeu tombait à 20 images par seconde après une dizaine de salles (images des salles d'avant jamais rendues). En entrant dans
// une salle (l'écran est noir), si le compte est haut, tout est rendu puis repeint ; en pleine salle, seulement tout près de la limite.
const TOILES_SALLE = 105, TOILES_MAX = 180;
function toilesGrandes(){
  let n = 0; TOILES.vives = TOILES.vives.filter(w => { const c = w.deref(); if(!c) return false; if(c.width >= 128 && c.height >= 128) n++; return true; });
  return n;
}
function toilesPlafond(t){
  const neuve = room !== TOILES.salle;
  if(!neuve && ++TOILES.compte < 90) return false;
  TOILES.salle = room; TOILES.compte = 0;
  const n = toilesGrandes();
  if(n < (neuve ? TOILES_SALLE : TOILES_MAX) || (!neuve && t - TOILES.jeteeA < 20000)) return false;
  jeteImages(true); return true;
}
// à chaque image, avant de dessiner (boucle, 14) ; calme = pas en pleine partie. Vrai : ne rien faire de cette image
function toilesTic(calme){
  const t = performance.now();
  if(TOILES.vu && t - TOILES.vu > 2000) { TOILES.verif = Math.min(TOILES.verif, t + 300); TOILES.vite = true; }   // retour de veille ou d'un autre onglet : coup d'œil bientôt
  TOILES.vu = t;
  if(!TOILES.temoin) toileTemoin();
  // panne en cours : on ne dessine rien (et le jeu attend). Firefox ne rend jamais un canvas dans lequel on continue de dessiner
  if(TOILES.perdueA && !TOILES.jeter && t - TOILES.perdueA < TOILE_REPRISE) return true;
  if(jeuPerdu() && t - TOILES.jeuA < TOILE_REPRISE) return true;
  if(TOILES.jeter || (TOILES.perdueA && t - TOILES.perdueA > TOILE_REPRISE)){ jeteImages(); return false; }
  if(!TOILES.perdueA && toilesPlafond(t)) return false;
  if(t < TOILES.verif || TOILES.perdueA || !(calme || TOILES.vite || t - TOILES.jeteeA < 5000)) return false;
  TOILES.verif = t + TOILE_VEILLE; TOILES.vite = false;
  if(!toileTemoin()) jeteImages();
  return false;
}
