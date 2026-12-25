// =====================================================================
//  LA VOIX DE XELIAX (v0.10.01) : les enregistrements de l'utilisateur, src/sons/voix_<moment><n>.mp3 (outils/sons/voix.js).
//  Coupée au départ ; interrupteur dans Paramètres > Couleur de XELIAX (SET.voix). Une seule réplique à la fois : une plus
//  importante coupe celle en cours, une moins importante se tait. Suit « Effets sonores » et le volume. Hasard à part.
// =====================================================================
const VOIX_RANG = {saut:1, couleur:2, touche:3, parle:3, chapitre:4, combat:4, mort:5, fin:6};
const VOIX = {src:null, gain:null, rang:0, fin:0, dernier:{}, h:7, debut:false};
const VOIX_VOL = 0.42;
function voixCles(q){ return Object.keys(SND.buf).filter(k => k.startsWith('voix_' + q) && /^\d+$/.test(k.slice(5 + q.length))).sort(); }
function voixTais(){
  if(!VOIX.src) return;
  try{ VOIX.gain.gain.setTargetAtTime(0, ac.currentTime, 0.015); VOIX.src.stop(ac.currentTime + 0.08); }catch(e){}
  VOIX.src = null; VOIX.fin = 0;
}
function voixDit(q){
  if(!SET.voix || !ac || !sOn()) return false;
  const t = ac.currentTime, rang = VOIX_RANG[q] || 1, occupe = VOIX.src && t < VOIX.fin;
  if(occupe && (rang < VOIX.rang || (rang === VOIX.rang && q !== 'couleur'))) return false;
  if(q === 'saut' && t < VOIX.fin + 0.25) return false;   // pas un cri collé au précédent
  const cles = voixCles(q); if(!cles.length) return false;
  voixTais();
  VOIX.h = (VOIX.h * 1103515245 + 12345) & 0x7fffffff;
  let i = (VOIX.h >> 8) % cles.length; if(cles.length > 1 && cles[i] === VOIX.dernier[q]) i = (i + 1) % cles.length;   // jamais deux fois la même de suite
  const k = cles[i], b = SND.buf[k], s = ac.createBufferSource(), g = ac.createGain(), off = SND.off[k] || 0;
  s.buffer = b; g.gain.value = VOIX_VOL * (q === 'saut' ? 0.75 : 1); s.connect(g); g.connect(AU.sfx);
  s.onended = () => { try{ g.disconnect(); }catch(e){} if(VOIX.src === s) VOIX.src = null; };
  s.start(t, off);
  VOIX.src = s; VOIX.gain = g; VOIX.rang = rang; VOIX.fin = t + b.duration - off; VOIX.dernier[q] = k;
  return true;
}
// début de chapitre : quand on voit enfin la salle (après l'ouverture et le chargement), pas sous le noir
function voixTick(){ if(VOIX.debut && state === 'play' && !cine && fade < 0.3 && !DECOR.t0){ VOIX.debut = false; voixDit('chapitre'); } }
function voixBascule(){
  setSetting('voix', !SET.voix); initAudio();
  if(SET.voix){
    if(!SET.sound){ setSetting('sound', true); }
    if(!voixDit('parle')) SFX.menu();
    titleHero.hop = 1; setFace(titleHero, 'open', 50);
  } else { voixTais(); SFX.menu(); }
}
