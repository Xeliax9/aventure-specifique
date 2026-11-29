// =====================================================================
//  v63 : PAS DE JEU SUR TÉLÉPHONE NI TABLETTE
//  Le jeu se joue sur ordinateur, au clavier ou à la manette. Sur un appareil
//  tactile sans souris, on montre dès l'ouverture un écran qui le dit, avec
//  l'adresse à ouvrir sur un PC (#mobile dans page.html) ; le jeu ne démarre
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

// l'écran pour téléphone : XELIAX qui fait coucou (dessiné par le jeu lui-même), l'adresse et un bouton pour la copier
function showMobileScreen(){
  const el = document.getElementById('mobile');
  if(!el) return;
  el.hidden = false;
  const btn = el.querySelector('.m-copy'), cv = el.querySelector('.m-hero');
  if(btn) btn.addEventListener('click', async () => {
    let ok = false;
    try{ await navigator.clipboard.writeText(SITE_URL); ok = true; }catch(e){}
    if(!ok){   // vieux navigateurs : on passe par une zone de texte cachée
      try{ const t = document.createElement('textarea'); t.value = SITE_URL; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
        document.body.appendChild(t); t.select(); ok = document.execCommand('copy'); t.remove(); }catch(e){}
    }
    btn.textContent = ok ? 'Lien copié ✓' : 'Copie impossible : recopie l\'adresse';
    btn.classList.toggle('done', ok);
  });
  if(!cv || !cv.getContext) return;
  const g = cv.getContext('2d'), hero = makeCharAnim();
  const paint = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 3), r = cv.getBoundingClientRect();
    const w = Math.max(1, Math.round((r.width || 120) * dpr)), h = Math.max(1, Math.round((r.height || 120) * dpr));
    if(cv.width !== w || cv.height !== h){ cv.width = w; cv.height = h; }
    frame++;
    stepCharAnim(hero, {vx:0, vy:0, onGround:true, facing:1, wave:(frame % 300) < 150});
    const prev = ctx;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h);
    ctx = g;
    try{ const k = w / 120; g.setTransform(k, 0, 0, k, 0, 0); drawHero(hero, 60, 114 - (REDUCED ? 0 : Math.abs(Math.sin(frame * 0.05)) * 8), 2.4, {}); }
    catch(e){}
    finally{ ctx = prev; }
    if(!REDUCED) requestAnimationFrame(paint);
  };
  requestAnimationFrame(paint);
}
