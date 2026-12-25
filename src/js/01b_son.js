// =====================================================================
//  SON : la musique est fabriquée par le code (Web Audio) ; les bruitages sont de vrais sons libres de droits
//  (v64, src/sons/*.mp3), intégrés en base64 par le build : le jeu reste un seul fichier HTML, jouable hors ligne.
//
//  Mixage :  effets  -> compresseur doux ─┐
//            musique -> compresseur -> filtre (pause) -> volume ─┼─> volume général -> limiteur -> haut-parleurs
//            réverbération (salle fabriquée par le code) ─────────┘
//  Deux volumes (Paramètres > Son, et Réglages dans la pause) : sons + voix (VOL) et musique (VOLM) ; « Effets sonores » coupe les bruitages,
//  « Musique » coupe la musique. Rien ne démarre avant le premier clic ou la première touche
//  (règle des navigateurs) : initAudio() est appelé par les gestes du joueur.
// =====================================================================
const AU = {};   // les nœuds du mixage (remplis par buildAudio)
if(SET.music == null) SET.music = SET.sound !== false;   // ancienne sauvegarde : la musique suit l'ancien réglage du son

// prepare = vrai : appelé pendant les crédits du démarrage (13h), avant tout geste. Ouvrir la sortie son de l'ordinateur
// fige la page de 0,3 s à plus d'une seconde : mieux vaut sur un texte immobile que sur la première touche. Le son
// reste en veille (AU.geste) jusqu'au vrai geste du joueur, et les bruitages sont déjà décodés à ce moment-là.
function initAudio(prepare = false){
  if(!prepare) AU.geste = true;
  if(ac){ if(ac.state === 'suspended' && !document.hidden) auSync(); return; }   // v63 (perf) : par auSync (une demande à la fois)
  try{ ac = new (window.AudioContext || window.webkitAudioContext)(); }catch(e){ ac = null; return; }
  try{ buildAudio(); }catch(e){ ac = null; }
}
// un compresseur réglé en une ligne
function auComp(th, knee, ratio, att, rel){
  const c = ac.createDynamicsCompressor();
  c.threshold.value = th; c.knee.value = knee; c.ratio.value = ratio; c.attack.value = att; c.release.value = rel;
  return c;
}
function auGain(v){ const g = ac.createGain(); g.gain.value = v; return g; }
function auFilter(type, f, q){ const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q == null ? 0.7 : q; return b; }
// la réverbération : un bruit qui s'éteint doucement et devient plus sourd en s'éteignant (une petite salle de pierre)
function auImpulse(sec){
  const r = ac.sampleRate, n = Math.floor(r * sec), buf = ac.createBuffer(2, n, r);
  for(let ch = 0; ch < 2; ch++){
    const d = buf.getChannelData(ch); let lp = 0;
    for(let i = 0; i < n; i++){
      const k = i / n, x = Math.random() * 2 - 1;
      lp += (x - lp) * (0.18 + 0.7 * (1 - k));        // plus on avance, plus le filtre coupe les aigus
      const fadeIn = i < r * 0.006 ? i / (r * 0.006) : 1; // pas de clic au début
      d[i] = lp * Math.pow(1 - k, 3) * fadeIn;
    }
  }
  return buf;
}
function buildAudio(){
  const lim = auComp(-2, 0, 20, 0.002, 0.12);          // limiteur final : jamais de saturation
  AU.master = auGain(0); AU.master.connect(lim); lim.connect(ac.destination);
  // effets
  AU.sfx = auGain(1);
  const sc = auComp(-16, 12, 3, 0.003, 0.18);
  AU.sfxV = auGain(VOL);                               // le volume des sons, après le compresseur
  AU.sfx.connect(sc); sc.connect(AU.sfxV); AU.sfxV.connect(AU.master);
  // musique
  AU.mus = auGain(1);
  const mc = auComp(-20, 10, 2.5, 0.01, 0.25);
  AU.musF = auFilter('lowpass', 18000, 0.5);           // se ferme pendant la pause (son étouffé)
  AU.musV = auGain(0);
  AU.mus.connect(mc); mc.connect(AU.musF); AU.musF.connect(AU.musV); AU.musV.connect(AU.master);
  // réverbération partagée
  AU.verb = ac.createConvolver(); AU.verb.buffer = auImpulse(1.9);
  const vr = auGain(0.3); AU.verb.connect(vr); vr.connect(AU.master);
  const s1 = auGain(0.12); AU.sfxR = auGain(VOL); AU.sfx.connect(s1); s1.connect(AU.sfxR); AU.sfxR.connect(AU.verb);
  const s2 = auGain(0.2 / MUS_LEVEL); AU.musV.connect(s2); s2.connect(AU.verb);   // après le volume : musique à 0 = plus d'écho non plus
  // une réserve de bruit blanc (souffles, caisses claires, cymbales…)
  const n = Math.floor(ac.sampleRate * 2);
  AU.noise = ac.createBuffer(1, n, ac.sampleRate);
  const d = AU.noise.getChannelData(0); for(let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  AU.lastM = -1; AU.lastS = -1; AU.lastMV = -1; AU.lastF = -1;
  drumKit();   // la batterie est calculée ici (pendant les crédits), pas au milieu d'une partie
  sndLoad();   // v64 : les vrais bruitages (intégrés au fichier) sont décodés maintenant, une fois
}
// onglet caché : on met le son en veille (la musique reprend où elle en était)
// v63 (perf) : allers-retours d'onglet rapides : un resume() arrivé pendant un suspend() pas encore fini était perdu et
// le son restait muet. On n'envoie qu'une demande à la fois ; quand elle se termine, si l'onglet a changé entre-temps
// (le dernier état voulu gagne), on renvoie la bonne.
let auBusy = false;
let QUITTE = false;   // écran « À bientôt ! » (13) : plus de son
function auSync(){
  if(!ac || auBusy || !AU.geste) return;   // pas encore de geste du joueur : une demande resterait en attente
  const want = !document.hidden && !QUITTE;
  if(want ? ac.state === 'running' : ac.state !== 'running') return;
  let p = null;
  try{ p = want ? ac.resume() : ac.suspend(); }catch(e){ return; }
  if(!p || !p.then) return;
  auBusy = true;
  const done = () => { auBusy = false; auSync(); };
  p.then(done, done);
}
document.addEventListener('visibilitychange', auSync);

// ---------------------------------------------------------------------
//  Briques de base : enveloppes sans clic (on part toujours de 0)
// ---------------------------------------------------------------------
// enveloppe percussive : montée en a secondes, puis extinction en dec secondes ; renvoie l'heure de fin
function envPerc(g, t, a, dec, peak){
  const p = g.gain;
  p.setValueAtTime(0, t); p.linearRampToValueAtTime(peak, t + a);
  p.exponentialRampToValueAtTime(0.0001, t + a + dec);
  return t + a + dec + 0.03;
}
// enveloppe ADSR : attaque, déclin vers le maintien (s = part du pic), tenue jusqu'à t + len, relâche en r
function envADSR(g, t, a, d, s, len, r, peak){
  const p = g.gain, sus = Math.max(peak * s, 0.0001);
  a = Math.min(a, len * 0.8); d = Math.max(0.005, Math.min(d, len - a));
  p.setValueAtTime(0, t); p.linearRampToValueAtTime(peak, t + a);
  p.exponentialRampToValueAtTime(sus, t + a + d);
  p.setValueAtTime(sus, t + Math.max(len, a + d));
  p.exponentialRampToValueAtTime(0.0001, t + Math.max(len, a + d) + r);
  return t + Math.max(len, a + d) + r + 0.03;
}
function auOsc(type, f, t, end, det){
  const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
  if(det) o.detune.setValueAtTime(det, t);
  o.start(t); o.stop(end);
  return o;
}
// hasard à part pour la musique : jamais Math.random (les robots rejouent la partie, le hasard du jeu ne doit pas bouger)
let auSeed = 20261225;
function auR(){ auSeed = (Math.imul(auSeed, 1664525) + 1013904223) >>> 0; return auSeed / 4294967296; }
// une source de bruit blanc, prise à un endroit au hasard de la réserve
function auNoise(t, end){
  const s = ac.createBufferSource(); s.buffer = AU.noise;
  const len = end - t, room = AU.noise.duration - len - 0.05;
  s.start(t, room > 0 ? auR() * room : 0); s.stop(end);
  return s;
}
// vibrato tardif (seulement sur les notes longues) : un petit oscillateur propre à la note
function auVibrato(o, t, end, cents){
  if(end - t < 0.35) return;
  const l = auOsc('sine', 5.4, t, end), g = ac.createGain();
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(cents, t + 0.3);
  l.connect(g); g.connect(o.detune);
}
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

// ---------------------------------------------------------------------
//  BRUITAGES
// ---------------------------------------------------------------------
const sOn = () => !muted && ac && VOL > 0 && AU.sfx && ac.state !== 'closed';
const sT = (d = 0) => ac.currentTime + 0.004 + d;
const pv = (s = 0.05) => 1 + (Math.random() * 2 - 1) * s;   // petite variation de hauteur : le même bruit ne se répète jamais à l'identique
// un oscillateur d'effet : glissé de f à f2, enveloppe percussive, filtre doux pour les ondes dures
function sv(type, f, f2, t, dur, peak, o){
  o = o || {};
  const a = o.a || 0.004, x = ac.createOscillator(), g = ac.createGain();
  x.type = type; x.frequency.setValueAtTime(f, t);
  if(f2) x.frequency.exponentialRampToValueAtTime(f2, t + (o.glide || dur));
  if(o.det) x.detune.setValueAtTime(o.det, t);
  const end = envPerc(g, t, a, dur, peak);
  let n = x;
  if(o.lp || type === 'square' || type === 'sawtooth'){
    const fl = auFilter('lowpass', o.lp || Math.min(9000, Math.max(1500, f * 6)), o.q || 0.7);
    x.connect(fl); n = fl;
  }
  n.connect(g); g.connect(o.out || AU.sfx);
  x.start(t); x.stop(end);
}
// un bruit filtré (souffle, choc, éclat) : filtre de type ftype qui glisse de f à f2
function sn(t, dur, peak, ftype, f, f2, q, a){
  a = a || 0.003;
  const g = ac.createGain(), end = envPerc(g, t, a, dur, peak);
  const src = auNoise(t, end), fl = auFilter(ftype, f, q == null ? 1 : q);
  if(f2 && f2 !== f) fl.frequency.exponentialRampToValueAtTime(f2, t + a + dur);
  src.connect(fl); fl.connect(g); g.connect(AU.sfx);
}
// l'ancien petit bip, gardé pour tous les sons des cinématiques, des voix et du coin de XELIAX :
// même signature, mais attaque sans clic, filtre doux et passage dans le mixage
function tone(f, d, type = 'square', v = 0.05, f2 = null, delay = 0){
  if(!sOn()) return;
  sv(type, f, f2, sT(delay), d, v * 1.1);
}
// v64 : ces bruitages fabriqués par le code ne servent plus que de REPLI (son absent ou impossible à décoder) :
// les vrais sons (src/sons/*.mp3, libres de droits, voir src/sons/LICENCES.md) sont joués par smp() plus bas.
const SFX_SYN = {
  jump(){ if(!sOn()) return; const t = sT(), p = pv(0.06);
    sv('triangle', 330 * p, 720 * p, t, 0.14, 0.08); sv('sine', 660 * p, 1440 * p, t, 0.08, 0.022);
    sn(t, 0.09, 0.03, 'bandpass', 1200 * p, 3200 * p, 1.2); },
  flip(){ if(!sOn()) return; const t = sT(), p = pv(0.05);
    sv('triangle', 520 * p, 1250 * p, t, 0.17, 0.065); sv('sine', 1040 * p, 2500 * p, t + 0.02, 0.1, 0.02);
    sn(t, 0.16, 0.035, 'bandpass', 1800, 6000, 1.5, 0.02); },
  coin(){ if(!sOn()) return; const t = sT(), k = pv(0.004);   // la pièce reste juste (presque pas de variation)
    sv('square', 988 * k, null, t, 0.07, 0.03, {lp:5000}); sv('square', 1319 * k, null, t + 0.06, 0.16, 0.03, {lp:5000});
    sv('sine', 2638 * k, null, t + 0.06, 0.13, 0.014); },
  stomp(){ if(!sOn()) return; const t = sT(), p = pv(0.07);
    sv('sine', 240 * p, 55, t, 0.14, 0.12); sn(t, 0.07, 0.07, 'lowpass', 1600, 300, 0.8);
    sv('triangle', 620 * p, 300 * p, t, 0.05, 0.035); },
  hurt(){ if(!sOn()) return; const t = sT(), p = pv(0.05);
    sv('sawtooth', 260 * p, 70, t, 0.3, 0.05, {lp:1400, det:-10}); sv('sawtooth', 260 * p, 70, t, 0.3, 0.04, {lp:1400, det:12});
    sn(t, 0.14, 0.05, 'bandpass', 1100, 500, 1.2); sv('sine', 120, 50, t, 0.25, 0.07); },
  shoot(){ if(!sOn()) return; const t = sT(), p = pv(0.04);
    sv('square', 920 * p, 300 * p, t, 0.08, 0.028, {lp:3200}); sn(t, 0.04, 0.025, 'highpass', 3500, null, 0.7);
    sv('sine', 1800 * p, 600 * p, t, 0.05, 0.014); },
  bossHit(){ if(!sOn()) return; const t = sT();
    sv('sine', 170, 45, t, 0.3, 0.14); sn(t, 0.22, 0.09, 'lowpass', 2400, 200, 0.8);
    sv('triangle', 620, null, t, 0.07, 0.05); sv('square', 1240, 900, t, 0.05, 0.02, {lp:4000}); },
  bossShot(){ if(!sOn()) return; const t = sT(), p = pv(0.06);
    sv('triangle', 200 * p, 420 * p, t, 0.12, 0.055); sn(t, 0.1, 0.03, 'bandpass', 700, 1400, 1.5); },
  bossFlee(){ if(!sOn()) return; const t = sT(), p = pv(0.03);
    sv('sawtooth', 180 * p, 900 * p, t, 0.7, 0.04, {lp:2200, det:-8}); sv('sawtooth', 180 * p, 900 * p, t, 0.7, 0.032, {lp:2200, det:9});
    sn(t, 0.65, 0.05, 'bandpass', 300, 2600, 1.8, 0.08); },
  turret(){ if(!sOn()) return; const t = sT(), p = pv(0.05);
    sv('triangle', 500 * p, 250 * p, t, 0.07, 0.025); sn(t, 0.03, 0.012, 'highpass', 4000, null, 0.7); },
  ting(){ if(!sOn()) return; const t = sT(), p = pv(0.02);
    sv('sine', 1800 * p, 1760 * p, t, 0.3, 0.035); sv('sine', 1800 * 2.76 * p, null, t, 0.09, 0.011); },
  // fin de la saison 1 (05c) : le cœur, la tension qui monte, le choc quand la pie vole la ficelle, la déception
  finCoeur(k = 1){ if(!sOn()) return; const t = sT();
    for(const [d, v] of [[0, 1], [0.15, 0.7]]){ sv('sine', 74, 42, t + d, 0.2, 0.2 * k * v); sv('triangle', 150, 78, t + d, 0.09, 0.06 * k * v); } },
  finTension(n = 0, d = 1.5){ if(!sOn()) return; const t = sT(), f = [73.4, 82.4, 98][n] || 98, v = 0.6 + 0.3 * n, o = {a:d, glide:d};
    sv('sawtooth', f, f * 1.02, t, 0.12, 0.034 * v, {...o, lp:520}); sv('sawtooth', f * 1.5, f * 1.53, t, 0.12, 0.022 * v, {...o, lp:700, det:7});
    sv('triangle', f * 4, f * (n > 1 ? 8 : 4.5), t, 0.1, 0.016 * v, o);
    if(n > 1){ sv('sine', f * 8.5, f * 12, t, 0.08, 0.012, o); sn(t, 0.08, 0.035, 'bandpass', 300, 3600, 1.2, d); } },
  finChoc(){ if(!sOn()) return; const t = sT();
    sv('sine', 105, 28, t, 1.3, 0.26); sn(t, 0.5, 0.12, 'lowpass', 900, 90, 0.8); sn(t, 1.1, 0.03, 'highpass', 5000, null, 0.7);
    for(const f of [98, 116.5, 138.6, 196, 277.2]) sv('sawtooth', f, f * 0.97, t, 1.1, 0.034, {lp:1500}); },
  finTriste(){ if(!sOn()) return; const t = sT();
    [[311, 0], [293.7, 0.34], [277.2, 0.68], [261.6, 1.02]].forEach(([f, d], i) => { const L = i === 3 ? 1 : 0.3;
      sv('triangle', f, f * (i === 3 ? 0.9 : 0.985), t + d, L, 0.055); sv('sawtooth', f / 2, f / 2 * (i === 3 ? 0.9 : 0.985), t + d, L, 0.022, {lp:900}); }); },
  spring(q = 1){ if(!sOn()) return; const t = sT(), p = pv(0.05) * q;
    sv('triangle', 200 * p, 900 * p, t, 0.26, 0.07, {glide:0.18}); sv('sine', 204 * p, 910 * p, t, 0.26, 0.035, {glide:0.2});
    sn(t, 0.05, 0.02, 'bandpass', 2500, null, 2); },
  crumble(){ if(!sOn()) return; const t = sT(), p = pv(0.1);
    sn(t, 0.3, 0.06, 'lowpass', 900 * p, 200, 0.8);
    for(let k = 0; k < 3; k++) sn(t + 0.04 + k * 0.06 + Math.random() * 0.03, 0.03, 0.03, 'bandpass', 1500 + Math.random() * 1800, null, 3);   // petits cailloux
    sv('sawtooth', 120 * p, 60, t, 0.2, 0.025, {lp:600}); },
  checkpoint(){ if(!sOn()) return; const t = sT();
    [660, 880, 1100].forEach((f, i) => { sv('triangle', f, null, t + i * 0.06, 0.22, 0.05); sv('sine', f * 2, null, t + i * 0.06, 0.12, 0.014); }); },
  thud(){ if(!sOn()) return; const t = sT(), p = pv(0.08);
    sv('sine', 95 * p, 35, t, 0.32, 0.15); sn(t, 0.16, 0.08, 'lowpass', 380, 120, 0.8); },
  land(){ if(!sOn()) return; const t = sT(), p = pv(0.1);
    sn(t, 0.08, 0.07, 'lowpass', 500 * p, 160, 0.8); sv('sine', 140 * p, 60, t, 0.09, 0.08); },
  warn(){ if(!sOn()) return; const t = sT();
    [0, 0.12].forEach(d => { sv('square', 700, null, t + d, 0.08, 0.03, {lp:2400}); sv('sine', 1400, null, t + d, 0.06, 0.012); }); },
  power(){ if(!sOn()) return; const t = sT();
    [523, 659, 784, 1047].forEach((f, i) => { sv('triangle', f, null, t + i * 0.07, 0.2, 0.05); sv('sine', f * 2, null, t + i * 0.07, 0.15, 0.015); });
    sn(t, 0.4, 0.022, 'highpass', 2000, 8000, 0.7, 0.15); sv('sine', 2093, null, t + 0.28, 0.5, 0.018); },
  key(){ if(!sOn()) return; const t = sT();
    [784, 988, 1319].forEach((f, i) => { sv('triangle', f, null, t + i * 0.08, 0.24, 0.055); sv('sine', f * 3, null, t + i * 0.08, 0.1, 0.011); }); },
  door(){ if(!sOn()) return; const t = sT();
    sv('triangle', 440, 880, t, 0.22, 0.05); sn(t, 0.3, 0.03, 'bandpass', 300, 1200, 1.5, 0.05); sv('sine', 110, 90, t, 0.3, 0.06); },
  bloop(){ if(!sOn()) return; const t = sT(), p = pv(0.06);
    sv('sine', 260 * p, 720 * p, t, 0.15, 0.075); sv('sine', 130 * p, 360 * p, t, 0.12, 0.03); },
  splat(){ if(!sOn()) return; const t = sT(), p = pv(0.07);
    sn(t, 0.22, 0.08, 'lowpass', 1800 * p, 200, 1); sv('sawtooth', 180 * p, 50, t, 0.2, 0.035, {lp:900});
    sv('triangle', 90, null, t + 0.05, 0.25, 0.05); },
  // v63 : on entre dans le jeu depuis l'écran titre : un souffle grave, puis quatre notes pincées qui montent (sol do mi sol)
  ouverture(){ if(!sOn()) return; const t = sT();
    sv('sine', 110, 72, t, 0.55, 0.06); sn(t, 0.4, 0.022, 'bandpass', 500, 2200, 1.2, 0.04);
    [392, 523, 659, 784].forEach((f, i) => { sv('triangle', f, null, t + 0.06 + i * 0.075, 0.32, 0.045); sv('sine', f * 2, null, t + 0.06 + i * 0.075, 0.12, 0.012); }); },
  menu(){ if(!sOn()) return; const t = sT(), p = pv(0.015);
    sv('triangle', 660 * p, null, t, 0.06, 0.04); sv('sine', 1320 * p, null, t, 0.03, 0.011); },
  crack(){ if(!sOn()) return; const t = sT();
    sn(t, 0.05, 0.08, 'bandpass', 3200, 1800, 1); sv('square', 1400, 300, t, 0.05, 0.035, {lp:5000});
    sv('sine', 90, 40, t + 0.03, 0.28, 0.12); sn(t + 0.03, 0.3, 0.06, 'lowpass', 1200, 200, 0.8);
    sv('triangle', 520, 180, t + 0.1, 0.12, 0.035); },
  win(){ if(!sOn()) return; const t = sT();
    [523, 659, 784, 1047, 784, 1047].forEach((f, i) => { const d = i === 5 ? 0.55 : 0.16;
      sv('square', f, null, t + i * 0.12, d, 0.022, {lp:2600}); sv('triangle', f, null, t + i * 0.12, d, 0.05); });
    [262, 330, 392].forEach(f => sv('triangle', f, null, t + 0.6, 0.9, 0.02, {a:0.02})); },   // un accord pour finir
  over(){ if(!sOn()) return; const t = sT();
    [392, 330, 262, 196].forEach((f, i) => { sv('triangle', f, null, t + i * 0.2, 0.32, 0.06); sv('sawtooth', f / 2, null, t + i * 0.2, 0.3, 0.014, {lp:700}); }); },
  walljump(){ if(!sOn()) return; const t = sT(), p = pv(0.06);
    sn(t, 0.05, 0.06, 'lowpass', 900, 300, 0.7); sv('triangle', 300 * p, 640 * p, t, 0.1, 0.06);
    sv('square', 520 * p, null, t + 0.03, 0.06, 0.022); },
  dash(){ if(!sOn()) return; const t = sT(), p = pv(0.05);
    sn(t, 0.22, 0.09, 'bandpass', 500 * p, 3500 * p, 1.4, 0.01); sv('sawtooth', 160 * p, 700 * p, t, 0.15, 0.03, {lp:1800});
    sv('sine', 1300 * p, 500 * p, t + 0.02, 0.09, 0.022); },
  // dash en diagonale : le souffle du dash, mais la note monte (▲) ou plonge (▼)
  dashDiag(up){ if(!sOn()) return; const t = sT(), p = pv(0.05);
    sn(t, 0.22, 0.09, 'bandpass', (up ? 700 : 400) * p, (up ? 5000 : 1500) * p, 1.4, 0.01);
    sv('sawtooth', (up ? 220 : 150) * p, (up ? 1200 : 480) * p, t, 0.15, 0.03, {lp:1800});
    sv('sine', (up ? 1500 : 900) * p, (up ? 900 : 300) * p, t + 0.02, 0.09, 0.022); },
  gravity(g){ if(!sOn()) return; const t = sT(), up = g < 0;
    sv('sine', up ? 420 : 840, up ? 1100 : 300, t, 0.22, 0.06); sv('triangle', up ? 630 : 1260, up ? 1600 : 500, t + 0.04, 0.14, 0.03);
    sn(t, 0.25, 0.022, 'bandpass', up ? 1500 : 4000, up ? 5000 : 1200, 2); },
  heart(i){ if(!sOn()) return; const t = sT(), f = 587 * Math.pow(1.122, i);   // un cœur se remplit (la note monte à chaque cœur)
    sv('triangle', f, f * 1.5, t, 0.1, 0.05); sv('sine', f * 2, null, t + 0.04, 0.09, 0.022); },
  glass(){ if(!sOn()) return; const t = sT();
    sn(t, 0.18, 0.06, 'highpass', 5000, 3000, 0.7); sv('square', 2200, 900, t, 0.09, 0.022, {lp:6000});
    for(let k = 0; k < 4; k++) sv('sine', 3000 + Math.random() * 3000, null, t + 0.02 + k * 0.03, 0.08 + Math.random() * 0.1, 0.014);   // les éclats
    sv('triangle', 1400, 300, t + 0.03, 0.2, 0.03); },
  // v64 : anciens petits tone() du jeu, devenus des bruitages nommés (même son qu'avant en repli)
  glisse(){ sv('triangle', 170 + Math.random() * 40, null, sT(), 0.05, 0.013); },                 // glissade le long d'un mur
  charge(){ sv('triangle', 880, 1320, sT(), 0.12, 0.044); },                                       // super tir prêt
  superTir(){ SFX_SYN.shoot(); sv('sawtooth', 220, 90, sT(), 0.2, 0.044); },                       // super tir lâché
  planche(lift){ sv(lift ? 'triangle' : 'sawtooth', lift ? 260 : 140, lift ? 200 : 90, sT(), 0.12, 0.033); },   // une planche lâche
  tick(){ sv('triangle', 1100, null, sT(), 0.025, 0.022); },                                       // survol discret dans les menus
  fusee(){ sv('triangle', 320 + Math.random() * 200, 900, sT(), 0.18, 0.017); },                    // feu d'artifice : la fusée monte
  petard(){ sv('sawtooth', 150 + Math.random() * 60, 60, sT(), 0.25, 0.028); },                     // feu d'artifice : il éclate
  // mécanismes (05g_mecanismes.js)
  dalle(){ sv('square', 320, 160, sT(), 0.08, 0.033); },                                           // dalle-bouton enfoncée
  declic(){ SFX_SYN.door(); },                                                                     // un mécanisme se déclenche
  tic(fast){ sv('square', fast ? 1250 : 980, null, sT(), 0.04, 0.015); },                           // tic-tac du minuteur
  ticFin(){ sv('triangle', 420, 200, sT(), 0.18, 0.033); },                                         // fin du minuteur
  herseMonte(){ sv('sawtooth', 220, 330, sT(), 0.25, 0.022); },
  herseBloque(){ sv('square', 150, null, sT(), 0.06, 0.017); },                                     // la herse bute sur XELIAX
  herseTombe(){ SFX_SYN.thud(); },
  pontLeve(){ sv('sawtooth', 260, 150, sT(), 0.3, 0.022); },
  pontPose(){ SFX_SYN.thud(); },
  poulie(){ sv('triangle', 190 + Math.random() * 40, 140, sT(), 0.12, 0.02); },                     // contrepoids : la poulie grince
  cible(){ SFX_SYN.ting(); },                                                                      // cible touchée
  grondement(){ sv('sawtooth', 80, 55, sT(), 0.5, 0.033); },                                       // mâchicoulis : grondement
  coulee(){ sv('sawtooth', 160, 90, sT(), 0.35, 0.033); },                                         // mâchicoulis : la lave coule
};

// ---------------------------------------------------------------------
//  v64 : VRAIS SONS (libres de droits, CC0 : src/sons/LICENCES.md)
//  Le build (outils/build.js) intègre src/sons/*.mp3 en base64 à la place de SONS_B64 ; au premier geste du joueur
//  (initAudio → buildAudio), chacun est décodé une fois en AudioBuffer. Jouer = une AudioBufferSourceNode, avec une
//  petite variation de hauteur et de volume (le même bruit ne se répète jamais à l'identique), dans le même mixage que
//  le reste (effets → compresseur → volume général ; « Effets sonores » coupé = rien). Un son absent ou qui ne se
//  décode pas : l'ancien son fabriqué par le code (SFX_SYN) le remplace.
//  Fabriquer / remplacer un son : outils/sons/preparer.js (recettes dans outils/sons/choix.json).
// ---------------------------------------------------------------------
const SONS_B64 = /*@SONS*/null;
// volume de chaque son dans le jeu. Les fichiers sont tous égalisés au même niveau (RMS max sur 20 ms = -12 dBFS) ;
// ces volumes ont été calés sur le niveau mesuré des anciens sons du code (rendus hors ligne), puis un peu retouchés
// (alertes et sons longs mécaniques plus présents). Monter un nombre = son plus fort (0,1 ≈ -32 dB, 0,2 ≈ -26 dB).
const SON_VOL = {
  jump:0.16, flip:0.15, walljump:0.12, dash:0.09, land:0.16, glisse:0.04, coin:0.12, key:0.14, power:0.16, checkpoint:0.13,
  heart:0.1, ting:0.1, win:0.22, over:0.16, ouverture:0.18, stomp:0.26, hurt:0.25, shoot:0.09, superTir:0.14, charge:0.09,
  turret:0.05, bossShot:0.11, bossHit:0.32, bossFlee:0.17, warn:0.12, thud:0.32, crack:0.28, crumble:0.08, glass:0.11,
  splat:0.14, spring:0.2, gravity:0.15, door:0.18, bloop:0.18, menu:0.08, tick:0.03, dalle:0.09, declic:0.16, tic:0.04,
  ticFin:0.08, herseMonte:0.08, herseBloque:0.05, herseTombe:0.3, pontLeve:0.08, pontPose:0.26, poulie:0.06, cible:0.12,
  grondement:0.14, coulee:0.08, planche:0.07, fusee:0.04, petard:0.08,
};
// variantes : un même son joué plus aigu ou plus grave selon la situation ; pv:0 = jamais désaccordé (petits airs)
const SON_VAR = {
  dashDiag:up => ['dash', {rate:up ? 1.18 : 0.86}],
  gravity:g => ['gravity', {rate:g < 0 ? 1.12 : 0.84}],
  heart:i => ['heart', {rate:Math.pow(1.122, i || 0), pv:0}],
  tic:fast => ['tic', {rate:fast ? 1.25 : 1}],
  planche:lift => ['planche', {rate:lift ? 1.35 : 1}],
  win:() => ['win', {pv:0}], over:() => ['over', {pv:0}], power:() => ['power', {pv:0}], ouverture:() => ['ouverture', {pv:0}],
  key:() => ['key', {pv:0.01}], checkpoint:() => ['checkpoint', {pv:0.01}], coin:() => ['coin', {pv:0.025}],
};
const SND = {buf:{}, off:{}, bad:{}, wait:0, started:false};
// décode chaque son une fois (appelé par buildAudio, donc après le premier geste du joueur)
function sndLoad(){
  if(SND.started || !SONS_B64 || !ac) return;
  SND.started = true;
  for(const k in SONS_B64){
    let bytes;
    try{ const s = atob(SONS_B64[k]); bytes = new Uint8Array(s.length); for(let i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i); }
    catch(e){ SND.bad[k] = 1; continue; }
    SND.wait++;
    let fini = false;
    const ok = b => {
      if(fini) return; fini = true; SND.wait--;
      if(!b || !b.length){ SND.bad[k] = 1; return; }
      // un MP3 peut commencer par quelques millisecondes de blanc (retard du codeur) : on démarre au premier vrai son
      const d = b.getChannelData(0); let pk = 0;
      for(let i = 0; i < d.length; i++) pk = Math.max(pk, Math.abs(d[i]));
      let i = 0; while(i < d.length && Math.abs(d[i]) < pk * 0.02) i++;
      SND.off[k] = Math.max(0, i / b.sampleRate - 0.002);
      SND.buf[k] = b;
    };
    const ko = () => { if(fini) return; fini = true; SND.wait--; SND.bad[k] = 1; };
    try{ const p = ac.decodeAudioData(bytes.buffer, ok, ko); if(p && p.catch) p.catch(ko); }catch(e){ ko(); }
  }
}
// joue un son ; renvoie false s'il n'est pas (encore) là, pour que l'appelant prenne le repli
function smp(k, o){
  const b = SND.buf[k];
  if(!b) return false;
  o = o || {};
  const t = sT(o.delay || 0), s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = b;
  s.playbackRate.value = (o.rate || 1) * pv(o.pv == null ? 0.04 : o.pv);
  g.gain.value = (SON_VOL[k] || 0.3) * (o.vol || 1) * (1 + (Math.random() * 2 - 1) * 0.06);
  s.connect(g); g.connect(AU.sfx);
  s.onended = () => { try{ g.disconnect(); }catch(e){} };
  s.start(t, SND.off[k] || 0);
  return true;
}
// SFX.nom(…) : le vrai son s'il est là, sinon l'ancien son fabriqué par le code
const SFX = {};
for(const k in SFX_SYN) SFX[k] = function(a){
  if(!sOn()) return;
  const v = SON_VAR[k] ? SON_VAR[k](a) : [k, null];
  if(smp(v[0], v[1])) return;
  SFX_SYN[k](a);
};

// ---------------------------------------------------------------------
//  MUSIQUE : un thème par monde, par boss et pour le menu
//  Chaque thème : tempo, tonique (note MIDI de la mélodie), gamme, 8 accords (degrés de la gamme),
//  mélodie A (et B) en croches : 0-9 puis a, b, c… = degrés au-dessus de la tonique, A, B, C… = en dessous,
//  « - » = la note continue, « . » = silence. Les boucles tombent juste (tout est compté en doubles croches).
// ---------------------------------------------------------------------
const SCALES = {
  maj:[0, 2, 4, 5, 7, 9, 11], min:[0, 2, 3, 5, 7, 8, 10], dor:[0, 2, 3, 5, 7, 9, 10], mix:[0, 2, 4, 5, 7, 9, 10],
  hmin:[0, 2, 3, 5, 7, 8, 11], phr:[0, 1, 3, 5, 7, 8, 10], lyd:[0, 2, 4, 6, 7, 9, 11],
};
// rythmes sur 16 doubles croches : x = coup, o = coup léger
// k grosse caisse, s caisse claire, c claquement de mains, h charleston fermé, o charleston ouvert (contretemps), t toms
const DRUMS = {
  doux:  {k:'x.........x.....', s:'................', h:'..o...o...o...o.'},
  douxB: {k:'x.........x.....', s:'....o.......o...', h:'x.o.x.o.x.o.x.o.'},
  groove:{k:'x.....x.x.......', s:'....x.......x..o', h:'x.o.x.o.x.oox.o.', o:'..............o.'},
  pop:   {k:'x.....x.x.x.....', s:'....x.......x..o', h:'x.oox.oox.oox.oo', o:'......x.......x.'},
  danse: {k:'x...x...x...x...', s:'....x.......x...', c:'....x.......x...', h:'xooox.oxxooox.ox', o:'..x...x...x...x.'},
  etoile:{k:'x...x...x...x.x.', s:'....x..o....x..o', c:'....x.......x...', h:'xoxoxoxoxoxoxoxo', o:'..x...x...x...x.'},
  march: {k:'x..x..x.x...x...', s:'....x.oo....x.oo', h:'x.o.x.o.x.o.x.o.', o:'......x.......x.'},
  half:  {k:'x.....x.....x...', s:'........x......o', h:'x.oox.oox.oox.oo', t:'...o..........o.'},
  tribal:{k:'x..x..x.x..x..x.', s:'....x..o....x...', h:'x.x.x.x.x.x.x.x.', t:'..o..o....x.o.xo'},
  boss:  {k:'x..x..x.x..x..x.', s:'....x..o....x..o', h:'xoxoxoxoxoxoxoxo', o:'..............x.'},
  bossB: {k:'x...x..xx...x.x.', s:'....x.......x..o', c:'....x.......x...', h:'xoxoxoxoxoxoxoxo', o:'..x...x...x...x.'},
  // v63 : la fuite : grosse caisse à chaque temps, charleston en doubles croches, toms qui poussent en fin de mesure
  run:   {k:'x...x...x...x.x.', s:'....x..o....x.o.', c:'....x.......x...', h:'xxoxxxoxxxoxxxox', o:'..x...x...x...x.', t:'..........o.x.xx'},
};
// relances à la fin de chaque partie (caisse claire, toms), prises à tour de rôle
const FILLS = [
  {s:'....x...x.x.xxxx', t:'................'},
  {s:'....x..x..x.x.xx', t:'......x..x...x..'},
  {s:'....x.xx....xxxx', t:'........xxxx....'},
];
// basse : r = fondamentale, o = octave, 5 = quinte, - = tenue
const BASSES = {
  calm:'r-----r-5---o-5-', pop:'r..r..r.o..r..5.', drive:'r.o.r.o.r.o.r.o.', walk:'r..rr.o.5..5o.r.',
  boss:'rrorrrorrrorro5o', half:'r--r----5-----o-', danse:'r.ror.rorro.r.o5',
  gallop:'r.rrr.rrr.rrr.o5',   // v63 : la fuite, un galop qui ne s'arrête jamais
};
// arpèges : 0 1 2 = notes de l'accord, 3 = la fondamentale une octave plus haut
// accroches : un petit motif par mesure, en degrés à partir de l'accord (il suit donc l'harmonie)
const HOOKS = {
  sautille:'..4.7...4.2.4...', cloche:'7...4..7..4.2...', ronde:'0..2..4.7..4..2.', appel:'....7.7.4.......', pousse:'0.0.2.0.4.0.2.0.',
  etoile:'7..4..7.9..7..4.', serre:'0.2.0.4.0.2.4.7.', glace:'..7...9...7..4..', marche:'4..4..2.4...7...',
};
const ARPS = { up:'0123012301230123', eighth:'0.1.2.3.2.1.0.1.', sparse:'0...2...3...2...' };

const MUSIC = {
  menu:   {bpm:98, root:67, sc:'maj', prog:[0, 5, 3, 4, 0, 5, 1, 4], lead:'flute', pad:'warm', bass:'calm', bassI:'sub', dr:'groove', drB:'danse', hook:'sautille', hookI:'pluck', arp:'eighth', arpI:'bell',
           A:'0-2-4--- 5-4-2--- 3-2-1-3- 1------- 0-2-4-7- 9-7-5--- 8-7-5-3- 4---1---',
           B:'7-7-9-7- 5---4--- 5-3-5-7- 6---4--- 7-9-b-9- 7---5--- 3-5-4-3- 1---4---'},
  hills:  {bpm:138, vol:0.86, root:72, sc:'maj', prog:[0, 3, 4, 0, 5, 3, 1, 4], lead:'pulse', pad:'warm', bass:'danse', bassI:'saw', dr:'pop', drB:'danse', hook:'ronde', hookI:'bell', stab:true, arp:'up', arpI:'pluck',
           A:'4.4.5-4- 5-3-0--- 6-4-1-4- 0---2-4- 7-7-5-7- 8-7-5-3- 3-5-8-7- 6---4.4.',
           B:'9-7-4-7- a---8-7- 8-6-4-6- 7------- 9-9-7-5- a-9-8-7- 8-a-8-7- 4-5-6-8-'},
  cave:   {bpm:104, vol:0.76, root:62, sc:'dor', prog:[0, 3, 0, 3, 6, 2, 3, 4], lead:'bell', pad:'dark', bass:'walk', bassI:'sub', dr:'half', drB:'groove', hook:'glace', hookI:'pluck', dv:0.9, arp:'sparse', arpI:'bell',
           A:'0---2-4- 3---5-4- 2-0-A-0- 3------- 6---8-6- 7-6-4-2- 3-5-7-5- 4-------',
           B:'7---9-b- a---c-b- 9-7-6-7- a------- d-a-8-a- e-d-b-9- a-c-e-c- b-------'},
  tower:  {bpm:122, vol:0.82, root:69, sc:'min', prog:[0, 5, 2, 6, 0, 5, 3, 4], lead:'saw', pad:'warm', bass:'drive', bassI:'saw', dr:'march', drB:'danse', hook:'marche', hookI:'brass', stab:true, arp:'eighth', arpI:'pluck',
           A:'4---2-3- 5-4-2-0- 2-4-6-4- 6-3-1-3- 7-6-4-2- 5-4-5-7- 7-5-3-5- 4---4.4.',
           B:'9-8-7-4- 7-9-c-9- b-9-6-9- a---8--- b-a-9-7- 9-7-5-7- a-9-7-5- 6---8---'},
  fortress:{bpm:130, root:64, sc:'hmin', prog:[0, 0, 5, 4, 0, 0, 3, 4], lead:'brass', pad:'dark', bass:'drive', bassI:'saw', dr:'danse', drB:'bossB', hook:'serre', hookI:'pluck', stab:true, arp:'up', arpI:'pluck',
           A:'0---4-2- 3-2-1-0- 5---4-2- 4---6--- 7-6-7-4- 5-4-3-2- 3-5-7-5- 6-------',
           B:'4-4-5-4- 3-2-1-0- 2-4-5-7- 6---4--- 7-6-7-9- 8-7-6-4- 3-5-7-a- 6---6.6.'},
  ascent: {bpm:157, vol:0.92, root:62, sc:'hmin', prog:[0, 5, 0, 5, 3, 4, 5, 4], lead:'saw', pad:null, bass:'drive', bassI:'saw', dr:'boss', drB:'bossB', hook:'pousse', hookI:'brass', stab:true, br:2, arp:'up', arpI:'pluck', arpA:true,
           A:'4.4.2.0. 5.5.4.2. 4.4.7.4. 5-4-2-0- 3.3.5.7. 6.6.4.1. 5.5.7.9. 8---6---'},
  // v63 : « Ascension (la fuite) » : la musique de la lave qui monte. Même tonalité que L'Ascension, mais plus
  // rapide (176), un galop à la basse, l'arpège tout le temps et une mélodie qui grimpe d'une marche à chaque
  // mesure. Elle démarre d'un coup (sting : coup de grosse caisse + cymbale + accord de cuivres, puis un roulement).
  escape: {bpm:180, root:62, sc:'hmin', prog:[0, 0, 5, 5, 3, 3, 4, 4], lead:'brass', pad:'dark', bass:'gallop', bassI:'saw', dr:'run', drB:'run', hook:'appel', hookI:'saw', stab:true, br:0, lift:1, arp:'up', arpI:'pluck', arpA:true, av:0.4,
           fadeIn:0.01, sting:true,
           A:'0.0.4.0. 5.4.2.4. 1.1.5.1. 6.5.4.5. 2.2.6.2. 7.6.5.6. 4.5.6.7. 8-7-6-4-'},
  // « Les Étoiles » : la musique du défi final, tout le monde encourage XELIAX : refrain martelé (B), et un ton plus haut un tour sur deux
  night: {bpm:150, vol:0.93, root:72, sc:'lyd', prog:[0, 1, 0, 1, 5, 2, 1, 4], lead:'star', pad:'warm', bass:'danse', bassI:'saw', dr:'danse', drB:'etoile', hook:'etoile', hookI:'pluck', stab:true, harm:true, lift:2, br:4, arp:'up', arpI:'bell', arpA:true,
           A:'4-2-4-7- 8-5-3-1- 2-4-7-9- 8------- 7-5-2-5- 6-4-2-4- 5-3-5-8- 6---4---',
           B:'4.4.4-7- 5.5.5-8- 7.7.7-9- 8-7-5-8- 9-7-5-7- 6-4-6-9- 8.8.7.5. 6.6.8-b-'},
  sky:    {bpm:118, root:62, sc:'lyd', prog:[0, 1, 5, 4, 0, 1, 2, 4], lead:'flute', pad:'glass', bass:'calm', bassI:'sub', dr:'pop', drB:'danse', hook:'cloche', hookI:'pluck', dv:0.85, arp:'eighth', arpI:'bell',
           A:'4---7-6- 5-4-3-1- 2-0-5--- 4---6-8- 9-7-4-7- 8-a-8-5- 6-4-2-4- 1-------',
           B:'b-9-7-4- a-8-5-8- 9-7-5-2- 8-6-4-6- 7-9-b-e- c-b-a-8- 9-b-d-b- 8-------'},
  canyon: {bpm:114, vol:0.7, root:64, sc:'mix', prog:[0, 6, 3, 0, 0, 6, 4, 4], lead:'flute', pad:'warm', bass:'pop', bassI:'saw', dr:'tribal', drB:'tribal', hook:'appel', hookI:'brass', stab:true, arp:'sparse', arpI:'pluck',
           A:'4---7--- 6-5-3-1- 3---5-7- 4------- 4-7-9-7- 8-6-5-3- 4-6-8-6- 4---1---'},
  ice:    {bpm:110, root:71, sc:'min', prog:[0, 3, 5, 6, 0, 3, 4, 4], lead:'bell', pad:'glass', bass:'half', bassI:'sub', dr:'half', drB:'pop', hook:'glace', hookI:'pluck', dv:0.9, arp:'up', arpI:'bell', arpA:true,
           A:'7---4--- 5-4-3--- 2---4-5- 6---8--- 9---7--- a-9-8-7- 8-6-4-6- 4-------'},
  nest:   {bpm:126, vol:0.8, root:67, sc:'hmin', prog:[0, 3, 0, 4, 5, 3, 4, 4], lead:'pulse', pad:'warm', bass:'walk', bassI:'saw', dr:'pop', drB:'danse', hook:'marche', hookI:'bell', stab:true, arp:'eighth', arpI:'pluck', swing:0.14,
           A:'4.2.4.7. 5-4-3--- 2.0.2.4. 6---1--- 5.7.9.7. a-9-8-7- 8-6-4-6- 6-------'},
  boss:   {bpm:150, root:64, sc:'hmin', prog:[0, 0, 5, 5, 3, 3, 4, 4], lead:'brass', pad:'dark', bass:'boss', bassI:'saw', dr:'boss', drB:'bossB', hook:'serre', hookI:'saw', stab:true, br:2, arp:'up', arpI:'pluck', arpA:true,
           A:'0-4-2-0- 1-2-3-4- 5-4-2--- 0-2-4-5- 3-5-7--- 8-7-5-3- 4-6-8-6- 4---4.4.'},
  lord:   {bpm:156, root:62, sc:'phr', prog:[0, 1, 0, 1, 5, 6, 5, 1], lead:'brass', pad:'dark', bass:'boss', bassI:'saw', dr:'boss', drB:'bossB', hook:'pousse', hookI:'saw', stab:true, br:2, arp:'up', arpI:'pluck', arpA:true,
           A:'0.0.1.0. 3.1.5.3. 2.0.4.2. 5---1--- 5-7-9-7- 6-8-a-8- 9-7-5-4- 8-------'},
  boss2:  {bpm:145, root:64, sc:'dor', prog:[0, 0, 6, 6, 3, 3, 4, 4], lead:'saw', pad:'dark', bass:'boss', bassI:'saw', dr:'boss', drB:'bossB', hook:'marche', hookI:'brass', stab:true, br:2, arp:'up', arpI:'pluck', arpA:true,
           A:'0.2.4.2. 7-6-4--- 6.5.3.1. 3---6--- 3.5.7.5. a-9-7--- 8.6.4.6. 4---8---'},
  magpie: {bpm:166, root:67, sc:'hmin', prog:[0, 5, 3, 4, 0, 5, 1, 4], lead:'pulse', pad:'dark', bass:'boss', bassI:'saw', dr:'boss', drB:'bossB', hook:'sautille', hookI:'pluck', stab:true, br:2, arp:'up', arpI:'bell', arpA:true,
           A:'4.4.7.4. 5.7.9.7. a.9.7.5. 6---8--- 7.4.2.0. 2.0.B.0. 1.3.5.8. 6-------'},
  results:{bpm:88, root:72, sc:'maj', prog:[0, 3, 0, 4, 5, 3, 1, 4], lead:'bell', pad:'warm', bass:'calm', bassI:'sub', dr:'doux', drB:'douxB', hook:'cloche', hookI:'bell', br:0, douce:true, arp:'sparse', arpI:'pluck', fadeIn:3.5, lv:0.8,
           A:'4---2--- 5---3--- 4-2-0--- 1------- 7---5--- 8-7-5--- 3-5-8-7- 6-------'},
};

// degré de la gamme -> note MIDI
function degMidi(m, d, base){
  const sc = SCALES[m.sc], o = Math.floor(d / 7), i = ((d % 7) + 7) % 7;
  return base + sc[i] + 12 * o;
}
function melDeg(c){
  if(c >= '0' && c <= '9') return c.charCodeAt(0) - 48;
  if(c >= 'a' && c <= 'z') return c.charCodeAt(0) - 87;
  return -(c.charCodeAt(0) - 64);   // A = -1, B = -2…
}
const degChar = d => d < 0 ? String.fromCharCode(64 - d) : d < 10 ? String(d) : String.fromCharCode(87 + d);
// préparation : on enlève les espaces ; un thème sans partie B reçoit une variation de A une octave plus haut
// (ou plus bas s'il est déjà aigu), avec l'arpège en plus : la boucle dure deux fois plus longtemps
for(const id in MUSIC){
  const m = MUSIC[id]; m.A = m.A.replace(/ /g, '');
  if(m.B){ m.B = m.B.replace(/ /g, ''); continue; }
  let hi = -99; for(const c of m.A) if(c !== '.' && c !== '-') hi = Math.max(hi, degMidi(m, melDeg(c), m.root));
  const sh = hi + 12 <= 93 ? 7 : -7;
  m.B = [...m.A].map(c => c === '.' || c === '-' ? c : degChar(melDeg(c) + sh)).join('');
}
// on ramène une note dans [lo, lo + 12[
const fold = (n, lo) => { while(n < lo) n += 12; while(n >= lo + 12) n -= 12; return n; };

// ---- les instruments (out = la sortie du thème, t = heure de début, len = durée, v = force)
const LEADS = {
  pulse(out, t, f, len, v){   // deux ondes carrées un peu désaccordées, filtrées : un chiptune adouci
    const g = ac.createGain(), end = envADSR(g, t, 0.008, 0.12, 0.55, len, 0.12, v * 0.05), lp = auFilter('lowpass', Math.min(7000, f * 5), 0.8);
    for(const d of [-7, 7]){ const o = auOsc('square', f, t, end, d); auVibrato(o, t, end, 10); o.connect(lp); }
    lp.connect(g); g.connect(out);
  },
  saw(out, t, f, len, v){     // deux dents de scie, filtre qui se referme
    const g = ac.createGain(), end = envADSR(g, t, 0.01, 0.2, 0.6, len, 0.15, v * 0.042), lp = auFilter('lowpass', f * 8, 2);
    lp.frequency.setValueAtTime(Math.min(12000, f * 8), t); lp.frequency.exponentialRampToValueAtTime(Math.min(8000, f * 3), t + 0.25);
    for(const d of [-9, 9]){ const o = auOsc('sawtooth', f, t, end, d); auVibrato(o, t, end, 8); o.connect(lp); }
    lp.connect(g); g.connect(out);
  },
  star(out, t, f, len, v){    // v0.10 : l'hymne des Étoiles : deux dents de scie larges, l'octave grave et une clochette à l'attaque
    const g = ac.createGain(), end = envADSR(g, t, 0.008, 0.18, 0.65, len, 0.16, v * 0.04), lp = auFilter('lowpass', Math.min(9000, f * 6), 1);
    for(const d of [-11, 11]){ const o = auOsc('sawtooth', f, t, end, d); auVibrato(o, t, end, 9); o.connect(lp); }
    const sub = auOsc('square', f / 2, t, end), sg = auGain(0.35); sub.connect(sg); sg.connect(lp);
    lp.connect(g); g.connect(out);
    const s = ac.createGain(), se = envPerc(s, t, 0.002, 0.35, v * 0.02), so = auOsc('sine', f * 2, t, se); so.connect(s); s.connect(out);
  },
  flute(out, t, f, len, v){   // triangle + harmonique douce + un souffle à l'attaque
    const g = ac.createGain(), end = envADSR(g, t, 0.04, 0.2, 0.75, len, 0.2, v * 0.06), lp = auFilter('lowpass', Math.min(9000, f * 4), 0.5);
    const o = auOsc('triangle', f, t, end); auVibrato(o, t, end, 14); o.connect(lp);
    const h = auOsc('sine', f * 2, t, end), hg = auGain(0.22); auVibrato(h, t, end, 14); h.connect(hg); hg.connect(lp);
    lp.connect(g); g.connect(out);
    const bg = ac.createGain(), be = envPerc(bg, t, 0.01, 0.08, v * 0.018), bn = auNoise(t, be), bf = auFilter('bandpass', Math.min(9000, f * 2), 3);
    bn.connect(bf); bf.connect(bg); bg.connect(out);
  },
  bell(out, t, f, len, v){    // cloche FM : une sinusoïde qui en module une autre, le timbre s'adoucit en s'éteignant
    const g = ac.createGain(), end = envPerc(g, t, 0.003, Math.min(1.6, len * 2 + 0.35), v * 0.07);
    const c = auOsc('sine', f, t, end), m = auOsc('sine', f * 2, t, end), mg = ac.createGain();
    mg.gain.setValueAtTime(f * 1.6, t); mg.gain.exponentialRampToValueAtTime(f * 0.15, t + 0.6);
    m.connect(mg); mg.connect(c.frequency); c.connect(g); g.connect(out);
    const s = ac.createGain(), se = envPerc(s, t, 0.002, 0.3, v * 0.012), so = auOsc('sine', f * 4.01, t, se); so.connect(s); s.connect(out);
  },
  pluck(out, t, f, len, v){   // corde pincée : filtre qui se ferme très vite
    const g = ac.createGain(), end = envPerc(g, t, 0.003, Math.min(0.5, len + 0.2), v * 0.05), lp = auFilter('lowpass', f * 10, 1.5);
    lp.frequency.setValueAtTime(Math.min(12000, f * 10), t); lp.frequency.exponentialRampToValueAtTime(Math.max(200, f * 1.2), t + 0.15);
    auOsc('sawtooth', f, t, end).connect(lp); auOsc('square', f, t, end, -12).connect(lp);
    lp.connect(g); g.connect(out);
  },
  brass(out, t, f, len, v){   // cuivres : le filtre s'ouvre à l'attaque (le « wouah »)
    const g = ac.createGain(), end = envADSR(g, t, 0.03, 0.15, 0.7, len, 0.12, v * 0.045), lp = auFilter('lowpass', f * 1.2, 1.2);
    lp.frequency.setValueAtTime(f * 1.2, t); lp.frequency.exponentialRampToValueAtTime(Math.min(9000, f * 5), t + 0.06);
    lp.frequency.exponentialRampToValueAtTime(Math.min(7000, f * 3), t + 0.3);
    for(const d of [-6, 6]){ const o = auOsc('sawtooth', f, t, end, d); auVibrato(o, t, end, 9); o.connect(lp); }
    const sub = auOsc('square', f / 2, t, end), sg = auGain(0.3); sub.connect(sg); sg.connect(lp);
    lp.connect(g); g.connect(out);
  },
};
const PADS = {
  warm:{type:'sawtooth', lp:800, v:0.014, det:10},
  glass:{type:'triangle', lp:3200, v:0.016, det:6},
  dark:{type:'sawtooth', lp:450, v:0.022, det:12},
};
function playPad(out, kind, t, notes, len){
  const P = PADS[kind], g = ac.createGain(), end = envADSR(g, t, 0.35, 0.5, 0.8, len - 0.1, 0.7, P.v), lp = auFilter('lowpass', P.lp, 0.6);
  for(const n of notes){ const f = mtof(n); for(const d of [-P.det, P.det]){ const o = auOsc(P.type, f, t, end, d); o.connect(lp); } }
  lp.connect(g); g.connect(out);
}
function playBass(out, kind, t, n, len, v){
  const f = mtof(n), g = ac.createGain();
  if(kind === 'sub'){
    const end = envADSR(g, t, 0.006, 0.12, 0.7, len * 0.92, 0.07, v * 0.075), lp = auFilter('lowpass', 500, 0.7);
    auOsc('triangle', f, t, end).connect(lp); auOsc('sine', f, t, end).connect(lp); lp.connect(g);
  } else {
    const end = envADSR(g, t, 0.004, 0.1, 0.7, len * 0.9, 0.05, v * 0.06), lp = auFilter('lowpass', f * 6, 3);
    lp.frequency.setValueAtTime(Math.min(4000, f * 6), t); lp.frequency.exponentialRampToValueAtTime(f * 2, t + 0.12);
    auOsc('sawtooth', f, t, end).connect(lp);
    const s = auOsc('sine', f, t, end), sg = auGain(0.8); s.connect(sg); sg.connect(g);
    lp.connect(g);
  }
  g.connect(out);
}
// accord bref à contretemps
function playStab(out, t, notes, len, v){
  const g = ac.createGain(), end = envPerc(g, t, 0.004, len, v * 0.026), lp = auFilter('lowpass', 3200, 1.2);
  lp.frequency.setValueAtTime(3200, t); lp.frequency.exponentialRampToValueAtTime(700, t + len);
  for(const n of notes) auOsc('sawtooth', mtof(n), t, end).connect(lp);
  lp.connect(g); g.connect(out);
}
// la batterie, entièrement synthétisée : chaque coup est calculé UNE fois dans un tampon gardé en mémoire (crête 1, début
// et fin à zéro), puis rejoué : deux nœuds par coup au lieu de quatre à sept, pour laisser le processeur au dessin
let KIT = null;
function drumKit(){
  if(KIT) return KIT;
  const r = 44100, k = {}; let z = 987654321;
  const nz = () => { z ^= z << 13; z ^= z >>> 17; z ^= z << 5; return (z >>> 0) / 2147483648 - 1; };
  const mk = (nom, sec, fn) => {
    const n = Math.floor(r * sec), b = ac.createBuffer(1, n, r), d = b.getChannelData(0); let pk = 1e-6;
    for(let i = 0; i < n; i++){ const t = i / r; d[i] = fn(t) * Math.min(1, i / 20) * Math.min(1, (n - 1 - i) / 300); pk = Math.max(pk, Math.abs(d[i])); }
    for(let i = 0; i < n; i++) d[i] /= pk;
    k[nom] = b;
  };
  // filtres à un pôle : pb = passe-bas, ph = passe-haut
  const pb = f => { const a = 1 - Math.exp(-2 * Math.PI * f / r); let y = 0; return x => y += (x - y) * a; };
  const ph = f => { const l = pb(f); return x => x - l(x); };
  const sweep = (f0, f1, tau) => { let a = 0; return t => { a += 2 * Math.PI * (f1 + (f0 - f1) * Math.exp(-t / tau)) / r; return Math.sin(a); }; };
  { const o = sweep(210, 48, 0.028), h = ph(2500); mk('kick', 0.34, t => Math.tanh(1.8 * o(t) * Math.exp(-t / 0.075)) + 0.3 * h(nz()) * Math.exp(-t / 0.004)); }
  { const o = sweep(270, 178, 0.02), h = ph(1100), l = pb(7500); mk('snare', 0.24, t => 0.75 * l(h(nz())) * Math.exp(-t / 0.05) + 0.7 * o(t) * Math.exp(-t / 0.035)); }
  { const h = ph(900), l = pb(3200); mk('clap', 0.22, t => { const u = t < 0.03 ? t % 0.01 : t - 0.03; return l(h(nz())) * Math.exp(-u / (t < 0.03 ? 0.004 : 0.045)); }); }
  { const h = ph(7000), g = ph(7000); mk('hat', 0.06, t => g(h(nz())) * Math.exp(-t / 0.013)); }
  { const h = ph(6500), g = ph(6500); mk('open', 0.22, t => g(h(nz())) * Math.exp(-t / 0.06)); }
  { const o = sweep(190, 88, 0.06); mk('tom', 0.28, t => o(t) * Math.exp(-t / 0.09)); }
  { const h = ph(4200), g = ph(3000); mk('crash', 1.5, t => g(h(nz())) * (0.6 * Math.exp(-t / 0.08) + 0.4 * Math.exp(-t / 0.42))); }
  { let y = 0; const h = ph(300); mk('rise', 2, t => { y += (nz() - y) * (0.03 + 0.6 * Math.pow(t / 2, 2)); return h(y) * Math.pow(t / 2, 1.6); }); }
  return KIT = k;
}
function dHit(out, nom, t, v, rate){
  const s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = drumKit()[nom]; if(rate) s.playbackRate.value = rate;
  g.gain.value = v; s.connect(g); g.connect(out);
  s.onended = () => { try{ s.disconnect(); g.disconnect(); }catch(e){} };
  s.start(t);
}
const dKick = (out, t, v) => dHit(out, 'kick', t, v * 0.36), dSnare = (out, t, v) => dHit(out, 'snare', t, v * 0.3);
const dClap = (out, t, v) => dHit(out, 'clap', t, v * 0.18), dHat = (out, t, v) => dHit(out, 'hat', t, v * 0.085);
const dOpen = (out, t, v) => dHit(out, 'open', t, v * 0.09), dTom = (out, t, v) => dHit(out, 'tom', t, v * 0.3);
const dCrash = (out, t, v) => dHit(out, 'crash', t, v * 0.13);

// ---- le lecteur : programme les notes un peu en avance (0,25 s), ce qui donne un tempo parfaitement régulier
const MUS = {cur:null, old:[], want:undefined};
const MUS_LEVEL = 0.3;   // la musique reste sous les bruitages (mesuré : crête ~0,2, les effets ~0,1 à 0,3)
function musStart(id){
  const m = MUSIC[id], now = ac.currentTime, out = ac.createGain();
  out.gain.setValueAtTime(0, now); out.gain.linearRampToValueAtTime(m.vol || 1, now + (m.fadeIn || 1));
  out.connect(AU.mus);
  // v63 : un thème à « sting » commence par un coup marqué, et la mélodie part juste après
  const t0 = now + 0.06, lead = m.sting ? musSting(m, out, t0) : 0;
  // la « pompe » : nappes, arpèges et accords se creusent à chaque grosse caisse, puis reviennent
  const pompe = ac.createGain(); pompe.connect(out);
  return {id, m, out, pompe, step:0, t:t0 + lead, end:null};
}
// v63 : l'entrée de la musique de fuite : BOUM (grosse caisse doublée + cymbale + accord de cuivres sur la
// tonique), un souffle qui monte, puis un roulement de caisse claire sur un temps, au tempo du thème :
// la musique part pile sur le temps suivant. Renvoie la durée (en secondes) avant la première note.
function musSting(m, out, t){
  const st = 60 / m.bpm / 4;
  dKick(out, t, 1.3); dKick(out, t + 0.012, 0.8); dTom(out, t, 1.1);
  // la cymbale : un bruit aigu qui s'éteint lentement
  const cg = ac.createGain(), ce = envPerc(cg, t, 0.002, 1.3, 0.16), cn = auNoise(t, ce), ch = auFilter('highpass', 5200, 0.6);
  cn.connect(ch); ch.connect(cg); cg.connect(out);
  // l'accord de cuivres (tonique, quinte, octave), court et appuyé
  for(const d of [0, 4, 7]) LEADS.brass(out, t, mtof(degMidi(m, d, m.root - 12)), st * 6, 1.1);
  playBass(out, 'saw', t, m.root - 24, st * 6, 1.3);
  // le souffle qui monte jusqu'au départ du thème
  const rise = st * 8, rg = ac.createGain(), rn = auNoise(t + st * 2, t + st * 2 + rise + 0.05), rf = auFilter('bandpass', 400, 1.6);
  rf.frequency.setValueAtTime(400, t + st * 2); rf.frequency.exponentialRampToValueAtTime(6000, t + st * 2 + rise);
  rg.gain.setValueAtTime(0, t + st * 2); rg.gain.linearRampToValueAtTime(0.09, t + st * 2 + rise); rg.gain.linearRampToValueAtTime(0, t + st * 2 + rise + 0.05);
  rn.connect(rf); rf.connect(rg); rg.connect(out);
  // le roulement : quatre doubles croches de plus en plus fortes
  for(let k = 0; k < 4; k++) dSnare(out, t + st * (6 + k), 0.45 + k * 0.18);
  return st * 10;
}
function musStop(p, sec){
  const now = ac.currentTime, g = p.out.gain;
  g.cancelScheduledValues(now); g.setValueAtTime(g.value, now); g.linearRampToValueAtTime(0, now + sec);
  p.end = now + sec;
  MUS.old.push(p);
}
// Une musique avance par « tours » (partie A puis partie B). Tour 0 : A simple, l'accroche arrive à mi-chemin, B plus dense.
// Ensuite : un tour sur deux commence par une respiration de m.br mesures (sans grosse caisse, roulement et souffle qui
// montent) puis tout repart d'un coup ; la mélodie est doublée à la tierce dans B. Rien ne se répète avant deux tours.
function musStep(p, t){
  const m = p.m, s = p.step, i = s % 16, nb = m.prog.length, bars = nb * 2;
  const mes = Math.floor(s / 16), tour = Math.floor(mes / bars), b = mes % bars, part = Math.floor(b / nb), cb = b % nb, last = cb === nb - 1;
  const st = 60 / m.bpm / 4, out = p.out, pompe = p.pompe, cd = m.prog[cb], hum = () => 0.94 + auR() * 0.12;
  const br = m.br == null ? 4 : m.br, souffle = tour % 2 === 1 && part === 0 && cb < br;   // la respiration
  const root = m.root + (tour % 2 ? m.lift || 0 : 0);   // m.lift : un tour sur deux joué plus haut
  const plein = part === 1 || tour > 0;                  // arrangement complet
  // accord tenu sur toute la mesure
  if(i === 0 && m.pad) playPad(pompe, m.pad, t, [0, 2, 4].map(k => fold(degMidi(m, cd + k, root), root - 15)), st * 16);
  // basse
  const bp = BASSES[m.bass], bc = bp[i];
  if(souffle){ if(i === 0) playBass(out, m.bassI, t, fold(degMidi(m, cd, root), root - 29), st * 12, 0.7); }
  else if(bc !== '.' && bc !== '-'){
    let n = 1; while(i + n < 16 && bp[i + n] === '-') n++;
    let note = fold(degMidi(m, cd, root), root - 29);
    if(bc === '5') note = fold(degMidi(m, cd + 4, root), root - 29);
    if(bc === 'o') note += 12;
    playBass(out, m.bassI, t, note, st * n, hum());
  }
  const accroche = m.hook && (part === 0 ? tour > 0 || cb >= nb / 2 : cb % 2);
  // arpège (dans la partie B, ou tout le temps si arpA) ; il laisse la place à l'accroche
  if(m.arp && !accroche && (part === 1 || m.arpA)){
    const ac2 = ARPS[m.arp][i];
    if(ac2 !== '.'){
      const tones = [0, 2, 4].map(k => fold(degMidi(m, cd + k, root), root - 8)).sort((x, y) => x - y);
      const n = ac2 === '3' ? tones[0] + 12 : tones[+ac2];
      LEADS[m.arpI](pompe, t, mtof(n), st * 0.9, (m.av || 0.45) * hum());
    }
  }
  // l'accroche : à mi-chemin de la première partie, puis à chaque partie A et une mesure sur deux dans B
  if(accroche){
    const h = HOOKS[m.hook][i];
    if(h !== '.') LEADS[m.hookI](pompe, t, mtof(fold(degMidi(m, cd, root), root - 8) + degMidi(m, cd + +h, 0) - degMidi(m, cd, 0)), st * 0.9, 0.42 * hum());
  }
  // accords brefs à contretemps
  if(m.stab && plein && !souffle && i % 4 === 2) playStab(pompe, t, [0, 2, 4].map(k => fold(degMidi(m, cd + k, root), root - 5)), st * 1.6, hum());
  // mélodie (une note par croche)
  if(i % 2 === 0){
    const mel = part === 1 ? m.B : m.A, k = cb * 8 + i / 2, c = mel[k];
    if(c && c !== '.' && c !== '-'){
      let n = 1; while(k + n < mel.length && mel[k + n] === '-') n++;
      const d = melDeg(c), len = st * 2 * n - 0.02, v = (m.lv || 1) * (i % 8 === 0 ? 1.06 : 0.92);
      LEADS[m.lead](out, t, mtof(degMidi(m, d, root)), len, v);
      if(part === 1 && (tour > 0 || m.harm)) LEADS[m.lead](pompe, t, mtof(degMidi(m, d - 2, root)), len, v * 0.38);
    }
  }
  // batterie
  const D = DRUMS[part ? m.drB : m.dr], dv = m.dv == null ? 1 : m.dv, F = last && !m.douce ? FILLS[(tour * 2 + part) % FILLS.length] : D;
  const hit = (pat, fn, k) => { const c = pat && pat[i]; if(c === 'x') fn(out, t, dv * k * hum()); else if(c === 'o') fn(out, t, dv * k * 0.42 * hum()); };
  if(i === 0 && !souffle && !m.douce && (cb === 0 && s > 0 || cb === br && tour % 2 === 1 && part === 0)) dCrash(out, t, dv);
  // le souffle qui monte : dernière mesure de chaque partie et de la respiration
  const monte = souffle ? cb === br - 1 : last && !m.douce;
  if(monte && i === 0) dHit(out, 'rise', t, 0.07 * dv, 2 / (16 * st));
  if(souffle){
    if(monte){ if(i < 8 ? i % 4 === 0 : i < 12 ? i % 2 === 0 : true) dSnare(out, t, dv * (0.3 + 0.045 * i)); }   // roulement serré
    else { hit(D.c || D.s, dClap, 0.8); hit(D.h, dHat, 0.8); }
    return;
  }
  if(D.k[i] === 'x'){
    dKick(out, t, dv * hum());
    if(!m.douce){ const g = pompe.gain; g.setTargetAtTime(0.5, t, 0.006); g.setTargetAtTime(1, t + 0.05, 0.07); }
  } else hit(D.k, dKick, 1);
  hit(F.s, dSnare, 1);
  hit(D.c, dClap, 1);
  hit(D.h, dHat, 1);
  hit(D.o, dOpen, 1);
  hit(F.t, dTom, 1);
}
function musSchedule(p, now){
  if(p.t < now - 0.2) p.t = now + 0.05;   // retour de veille : on ne rattrape pas les notes perdues
  while(p.t < now + 0.25 && (p.end == null || p.t < p.end)){
    const m = p.m, st = 60 / m.bpm / 4;
    // swing : les doubles croches impaires arrivent un peu en retard
    const sw = (p.step % 2) ? (m.swing || 0) * st : 0;
    musStep(p, p.t + sw);
    p.t += st; p.step++;
  }
}
// quelle musique pour ce qu'on voit à l'écran ?
function musWant(){
  if(!SET.music || VOLM <= 0) return null;
  switch(state){
    case 'title': return 'menu';
    case 'intro': return INTRO.prem && INTRO.phase === TITLE_SCREEN ? 'menu' : null;   // v63 : crédits et écran titre en silence ; la musique du menu part quand on entre (13h_demarrage.js)
    case 'chapter': case 'win': case 'ending': return 'results';
    case 'over': case 'pet': return null;   // « perdu » : silence ; coin de XELIAX : il chante lui-même
    case 'opening': return OP.go || OP.t >= OP_T.go ? 'hills' : null;   // l'ouverture a ses propres bruits ; la musique part avec la course et continue dans la salle
    case 'annonce': return ANN.t >= ANN_END ? 'results' : null;   // v0.10 : la scène a ses propres sons, la musique douce au tableau final
  }
  if(!room || !chapter) return 'menu';
  if(finaleT > 0 || (steal && chIndex === STORY_END)) return null;   // fin de la saison 1 : la scène a ses propres bruits
  // v63 : le Seigneur Pourpre vaincu : silence pendant son cri, puis la musique de fuite dès que la lave
  // se met à monter (ses bras levés, ASCENT_LAVA), jusqu'à la ficelle aux olives
  if(room.boss && boss && boss.mode === 'ascent' && (boss.dying || !boss.alive)) return boss.dying && boss.dying < ASCENT_LAVA ? null : 'escape';
  if(room.boss && boss && boss.alive){
    const md = boss.mode;
    if(md === 'arena') return 'lord';
    if(md === 'ascent') return 'ascent';
    if(md === 'magpie') return 'magpie';
    return chapter.season === 2 ? 'boss2' : 'boss';
  }
  const d = decoOf();
  return MUSIC[d] ? d : chapter.season === 2 ? 'sky' : 'hills';
}
function audioTick(){
  if(!ac || !AU.master || ac.state !== 'running') return;
  const now = ac.currentTime;
  // volumes : sons et musique (Paramètres > Son), musique baissée et étouffée en pause, un peu baissée dans les dialogues
  const mv = 0.9;
  if(mv !== AU.lastM){ AU.master.gain.setTargetAtTime(mv, now, 0.05); AU.lastM = mv; }
  if(VOL !== AU.lastS){ for(const n of [AU.sfxV, AU.sfxR]) n.gain.setTargetAtTime(VOL, now, 0.03); AU.lastS = VOL; }
  const regle = state === 'pause' && PAUSE.page === 'reglages';   // on règle les volumes : la musique comme en jeu
  const duck = regle ? 1 : state === 'pause' ? 0.32 : state === 'talk' || steal ? 0.6 : 1, musV = MUS_LEVEL * duck * VOLM;
  if(musV !== AU.lastMV){ AU.musV.gain.setTargetAtTime(musV, now, 0.15); AU.lastMV = musV; }
  const lf = state === 'pause' && !regle ? 900 : 18000;
  if(lf !== AU.lastF){ AU.musF.frequency.setTargetAtTime(lf, now, 0.12); AU.lastF = lf; }
  // changement de musique : fondu enchaîné
  const want = musWant(), cur = MUS.cur;
  if(want !== (cur ? cur.id : null)){
    // v63 : fondus courts autour de la fuite : la musique du combat se coupe vite au coup final, et le sting
    // de la fuite ne doit pas être noyé sous l'ancienne musique
    const sec = want && MUSIC[want].sting ? 0.25 : !want && cur && (cur.id === 'escape' || bossOutro()) ? 0.7 : want ? 1.2 : 1.6;
    if(cur) musStop(cur, sec);
    MUS.cur = want ? musStart(want) : null;
  }
  if(MUS.cur) musSchedule(MUS.cur, now);
  for(const p of MUS.old) musSchedule(p, now);
  MUS.old = MUS.old.filter(p => { if(now > p.end + 0.1){ setTimeout(() => { try{ p.out.disconnect(); }catch(e){} }, 2500); return false; } return true; });
}
setInterval(() => { try{ audioTick(); }catch(e){} }, 50);
