// =====================================================================
//  LA VOIX DE XELIAX (v0.10.01) : les enregistrements de l'utilisateur, src/sons/voix_<moment><n>.mp3 (outils/sons/voix.js).
//  Allumée au départ (choix de l'utilisateur, 25 décembre 2026) ; interrupteur dans Paramètres > Couleur de XELIAX (SET.voix). Une seule réplique à la fois : une plus
//  importante coupe celle en cours, une moins importante se tait. Suit « Effets sonores » et le volume. Hasard à part.
// =====================================================================
const VOIX_RANG = {saut:1, coup:2, couleur:2, touche:3, parle:3, telOui:4, telNon:4, telHesite:4, telBeurk:4, chapitre:4, combat:4, lave:4, mort:5, fin:6, ficelle:6, oiseau:7, etoiles:7};
const VOIX = {src:null, gain:null, q:'', rang:0, fin:0, dernier:{}, quand:{}, h:7, debut:false, etoiles:false};
const VOIX_VOL = 0.42;
const VOIX_FORCE = {saut:0.9, coup:0.45};   // « coup » (monstre battu) : plus discret, demande de l'utilisateur
function voixCles(q){ return Object.keys(SND.buf).filter(k => k.startsWith('voix_' + q) && /^\d+$/.test(k.slice(5 + q.length))).sort(); }
function voixTais(){
  if(!VOIX.src) return;
  try{ VOIX.gain.gain.setTargetAtTime(0, ac.currentTime, 0.015); VOIX.src.stop(ac.currentTime + 0.08); }catch(e){}
  VOIX.src = null; VOIX.fin = 0;
}
// pause : silence d'au moins tant de secondes depuis la même réplique ; retard : elle part un peu plus tard (secondes)
function voixDit(q, pause = 0, retard = 0){
  if(!SET.voix || !ac || !sOn()) return false;
  const t = ac.currentTime, rang = VOIX_RANG[q] || 1, occupe = VOIX.src && t < VOIX.fin;
  const dessus = q === 'saut' && occupe && VOIX.q !== 'saut';   // un saut s'entend toujours : par-dessus la réplique en cours, sans la couper
  if(occupe && !dessus && (rang < VOIX.rang || (rang === VOIX.rang && q !== 'couleur' && q !== 'saut'))) return false;
  if(pause && t < (VOIX.quand[q] ?? -1e9) + pause) return false;
  const cles = voixCles(q); if(!cles.length) return false;
  if(!dessus) voixTais();
  VOIX.h = (VOIX.h * 1103515245 + 12345) & 0x7fffffff;
  let i = (VOIX.h >> 8) % cles.length; if(cles.length > 1 && cles[i] === VOIX.dernier[q]) i = (i + 1) % cles.length;   // jamais deux fois la même de suite
  const k = cles[i], b = SND.buf[k], s = ac.createBufferSource(), g = ac.createGain(), off = SND.off[k] || 0;
  s.buffer = b; g.gain.value = VOIX_VOL * (VOIX_FORCE[q] || 1); s.connect(g); g.connect(AU.sfx);
  s.onended = () => { try{ g.disconnect(); }catch(e){} if(VOIX.src === s) VOIX.src = null; };
  s.start(t + retard, off);
  if(dessus){ g.gain.value *= 0.75; VOIX.dernier[q] = k; return true; }
  VOIX.src = s; VOIX.gain = g; VOIX.q = q; VOIX.rang = rang; VOIX.fin = t + retard + b.duration - off; VOIX.dernier[q] = k; VOIX.quand[q] = t;
  return true;
}
// un saut : sa voix toute seule, à chaque saut (demande de l'utilisateur) ; le bruitage seulement quand la voix est coupée
function sonSaut(bruit){ player.saute = true; if(SET.voix && voixCles('saut').length) voixDit('saut'); else SFX[bruit](); }
// la réception d'un saut : muette aussi avec la voix (« seulement ma voix ») ; une chute sans avoir sauté, un ressort gardent leur bruit
function sonReception(){ if(!(player.saute && SET.voix && voixCles('saut').length)) SFX.land(); }
// un monstre abattu, un coup réussi sur un boss : pas à chaque fois quand ils s'enchaînent
const voixCoup = () => voixDit('coup', 3);
function voixTick(){
  // début de chapitre : quand on voit enfin la salle (après l'ouverture et le chargement), pas sous le noir
  if(VOIX.debut && state === 'play' && !cine && fade < 0.3 && !DECOR.t0){ VOIX.debut = false; voixDit('chapitre'); }
  // les trois étoiles : une fois les résultats affichés (après l'indice de la suite ou l'annonce de la saison 2)
  const bilan = (state === 'chapter' || state === 'win') && !!clearInfo && !clearInfo.teaser && !clearInfo.defi && fadeDir <= 0;
  if(VOIX.etoiles && bilan && stateT >= 24){ VOIX.etoiles = false; voixDit('etoiles'); }
  if(!VOIX.src) return;
  // le son coupé en route, l'écran des résultats ou la scène de la ficelle quittés : la longue réplique s'arrête
  if(!sOn() || (VOIX.q === 'etoiles' && !bilan) || ((VOIX.q === 'ficelle' || VOIX.q === 'oiseau') && (!finaleT || state === 'ending' || state === 'title'))) voixTais();
}
function voixBascule(){
  setSetting('voix', !SET.voix); initAudio();
  if(SET.voix){
    if(!SET.sound){ setSetting('sound', true); }
    if(!voixDit('parle')) SFX.menu();
    titleHero.hop = 1; setFace(titleHero, 'open', 50);
  } else { voixTais(); SFX.menu(); }
}
