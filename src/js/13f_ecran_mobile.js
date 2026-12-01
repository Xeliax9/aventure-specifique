// =====================================================================
//  v63 : PAS DE JEU SUR TÉLÉPHONE NI TABLETTE
//  Le jeu se joue sur ordinateur, au clavier ou à la manette. Sur un appareil
//  tactile sans souris, on montre dès l'ouverture un écran qui le dit, avec
//  l'adresse à ouvrir sur un ordinateur (#mobile dans page.html) ; le jeu ne démarre
//  pas derrière (start, dans 14_cartes_controles_boucle.js).
// =====================================================================
const SITE_URL = 'https://xeliax9.github.io/aventure-specifique/';
function isMobileDevice(){
  const mm = q => { try{ return !!(window.matchMedia && matchMedia(q).matches); }catch(e){ return false; } };
  const nav = window.navigator || {}, ua = nav.userAgent || '';
  // l'appareil le dit lui-même (Chrome, Edge…) ou son nom le trahit
  if(nav.userAgentData && nav.userAgentData.mobile) return true;
  if(/Android|iPhone|iPad|iPod|Mobile|Silk|Kindle|BlackBerry|Opera Mini|IEMobile|webOS/i.test(ua)) return true;
  // iPad récent : il se présente comme un Mac, mais un Mac n'a pas d'écran tactile
  if(/Macintosh/.test(ua) && (nav.maxTouchPoints || 0) > 1) return true;
  // écran tactile seulement : un doigt (pointeur grossier), pas de survol, et aucune souris ni pavé tactile branché
  return mm('(pointer: coarse)') && mm('(hover: none)') && !mm('(any-pointer: fine)') && !mm('(any-hover: hover)');
}
const MOBILE = isMobileDevice();
if(MOBILE) document.documentElement.classList.add('mobile');

// l'écran pour téléphone : un panneau en bois avec l'adresse, XELIAX qui fait coucou à côté (dessiné par le jeu lui-même),
// et un seul bouton, « M'envoyer le lien » : le menu de partage du téléphone, sinon une copie dans le presse-papiers
function showMobileScreen(){
  const el = document.getElementById('mobile');
  if(!el) return;
  el.hidden = false;
  // police du texte : Atkinson Hyperlegible Next (très lisible), chargée seulement ici, car sur téléphone on est en ligne ;
  // sans réseau, la police du système prend le relais (--font-texte dans style.css)
  try{ const l = document.createElement('link'); l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible+Next:wght@400;700&display=swap'; document.head.appendChild(l); }catch(e){}
  const btn = el.querySelector('.m-envoi'), etat = el.querySelector('.m-etat'), cv = el.querySelector('.m-hero');
  const say = (t, ko) => { if(etat){ etat.textContent = t; etat.classList.toggle('ko', !!ko); } };
  const copy = async () => {
    try{ await navigator.clipboard.writeText(SITE_URL); return true; }catch(e){}
    try{   // vieux navigateurs : on passe par une zone de texte cachée
      const t = document.createElement('textarea'); t.value = SITE_URL; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.appendChild(t); t.select(); const ok = document.execCommand('copy'); t.remove(); return ok;
    }catch(e){ return false; }
  };
  if(btn) btn.addEventListener('click', async () => {
    say('');
    if(navigator.share){
      try{ await navigator.share({title:'L\'aventure spécifique', text:'Le jeu à ouvrir sur un ordinateur :', url:SITE_URL}); return; }
      catch(e){ if(e && e.name === 'AbortError') return; }   // menu fermé sans rien choisir : rien à dire ; autre refus : on copie
    }
    if(await copy()) say('Lien copié');
    else say('Copie impossible : recopie l\'adresse du panneau.', true);
  });
  if(!cv || !cv.getContext) return;
  const g = cv.getContext('2d'), hero = makeCharAnim();
  const paint = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 3), r = cv.getBoundingClientRect();
    const w = Math.max(1, Math.round((r.width || 96) * dpr)), h = Math.max(1, Math.round((r.height || 96) * dpr));
    if(cv.width !== w || cv.height !== h){ cv.width = w; cv.height = h; }
    frame++;
    stepCharAnim(hero, {vx:0, vy:0, onGround:true, facing:-1, wave:REDUCED || (frame % 300) < 150});
    const prev = ctx;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h);
    ctx = g;
    // debout dans l'herbe : les pieds en bas du petit canvas (120 unités de côté)
    try{ const k = w / 120; g.setTransform(k, 0, 0, k, 0, 0); drawHero(hero, 60, 117, 2.4, {}); }
    catch(e){}
    finally{ ctx = prev; }
    if(!REDUCED) requestAnimationFrame(paint);
  };
  requestAnimationFrame(paint);
}
