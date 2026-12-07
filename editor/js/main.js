// Démarrage de l'éditeur : le moteur dans l'iframe (pont), les raccourcis clavier, le test dans le vrai jeu.
'use strict';
(function(){
const $ = id => document.getElementById(id);
const MOTEUR = '../dist/editeur_moteur.html';
const frame = $('moteur');
let vueWin = null, testFrame = null, testWin = null;

// ---------------------------------------------------------------- petits messages
let toastT = 0;
ED.toast = (msg, err) => {
  const t = $('toast'); t.textContent = msg; t.classList.toggle('err', !!err); t.classList.add('vu');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('vu'), err ? 5200 : 3200);
};

// ---------------------------------------------------------------- après chaque modification
let inspT = 0, validT = 0;
ED.sendRoom = () => { ED.roomQ = true; };   // envoyé par la boucle du calque (vue.js), au plus une fois par image
ED.flushRoom = () => { if(vueWin && ED.doc) vueWin.postMessage({pont:'room', doc:ED.doc, chapter:ED.file ? ED.file.chapter : ED.doc.chapter, roomId:ED.file ? ED.file.name : null}, '*'); };
ED.sendCam = () => { if(vueWin) vueWin.postMessage({pont:'cam', x:ED.cam.x, y:ED.cam.y, z:ED.cam.z}, '*'); };
ED.validate = () => { ED.alerts = ED.valider(); ED.showAlerts(ED.alerts); return ED.alerts; };
ED.changed = label => {
  ED.vue.redraw();
  ED.sendRoom();
  clearTimeout(validT); validT = setTimeout(ED.validate, label === 'live' ? 200 : 0);
  if(label === 'live'){ clearTimeout(inspT); inspT = setTimeout(ED.inspect, 120); }
  else ED.inspect();
  if(ED.saveDraft) ED.saveDraft();
  $('nomSalle').textContent = ED.doc ? (ED.doc.room.name || 'Sans nom') : '—';
  $('nomSalle').parentElement.title = ED.file ? 'levels/' + ED.file.chapter + '/' + ED.file.name + '.json' : 'pas encore dans levels/';
  $('modifie').classList.toggle('oui', !!(ED.isDirty && ED.isDirty()));
  $('bAnnuler').disabled = !ED.undo.length; $('bRetablir').disabled = !ED.redo.length;
};
ED.selChanged = live => { ED.vue.redraw(); if(live){ clearTimeout(inspT); inspT = setTimeout(ED.inspect, 80); } else ED.inspect(); };

// ---------------------------------------------------------------- actions sur la sélection
ED.deleteSel = () => {
  if(!ED.sel.length) return;
  let lost = 0;
  ED.mutate(() => { lost = ED.remove(ED.sel.filter(s => s.l !== 'start')); });
  if(lost) ED.toast(lost + (lost > 1 ? ' ennemis supprimés' : ' ennemi supprimé') + ' avec leur plateforme (Ctrl+Z pour annuler).');
};
ED.duplicate = () => {
  const refs = ED.sel.filter(s => !ED.UNIQUES.includes(s.l));
  if(!refs.length) return;
  const d = ED.grid || 10;
  ED.mutate(() => {
    const out = [];
    for(const ref of refs){
      const o = ED.clone(ED.get(ref));
      if(ref.l === 'coins'){ o[0] += d; o[1] += d; }
      else if(ref.l === 'enemies'){ const p = room().platforms[o.on]; if(p){ o.from = Math.min(o.from + d, Math.max(0, p.w - ED.S.enemy.w)); o.to = Math.min(p.w, o.to + d); } }
      else { o.x += d; o.y += d; if(o.move){ const k = o.move.axis === 'x' ? d : d; o.move.min += k; o.move.max += k; } }
      const a = ED.list(ref.l); a.push(o); out.push({l:ref.l, i:a.length - 1});
    }
    ED.sel = out;
  });
};
ED.reorder = dir => {
  const s = ED.sel[0];
  if(ED.sel.length !== 1 || s.l !== 'platforms') return;
  ED.mutate(() => { const j = ED.movePlatformIndex(s.i, s.i + dir); ED.sel = [{l:'platforms', i:j}]; });
};
ED.nudge = (dx, dy) => {
  if(!ED.sel.length) return;
  ED.mutate(() => {
    for(const ref of ED.sel){
      const o = ED.get(ref);
      if(ref.l === 'coins'){ o[0] += dx; o[1] += dy; }
      else if(ref.l === 'lava') o.start += dy;
      else if(ref.l === 'enemies'){ const p = room().platforms[o.on]; if(p){ const span = o.to - o.from; o.from = Math.max(0, Math.min(p.w - ED.S.enemy.w, o.from + dx)); o.to = Math.min(p.w, o.from + span); } }
      else { o.x += dx; o.y += dy; if(typeof o.top === 'number') o.top += dy; if(o.move){ const k = o.move.axis === 'x' ? dx : dy; o.move.min += k; o.move.max += k; } }
    }
  });
};

// ---------------------------------------------------------------- barre du haut
$('bAnnuler').addEventListener('click', () => ED.doUndo());
$('bRetablir').addEventListener('click', () => ED.doRedo());
const gridBtn = () => { $('bGrille').textContent = ED.grid ? 'Grille ' + ED.grid : 'Grille libre'; $('bGrille').classList.toggle('actif', !!ED.grid); ED.vue.redraw(); };
ED.cycleGrid = () => { ED.grid = ED.grid === 10 ? 20 : ED.grid === 20 ? 0 : 10; gridBtn(); };
$('bGrille').addEventListener('click', ED.cycleGrid);
$('bBords').addEventListener('click', () => { ED.edges = !ED.edges; $('bBords').classList.toggle('actif', ED.edges); });
$('bTete').addEventListener('click', () => { ED.upside = !ED.upside; $('bTete').classList.toggle('actif', ED.upside); ED.vue.redraw(); });
$('bValid').addEventListener('click', () => { const a = (ED.alerts || []).find(x => x.lvl === 'error') || (ED.alerts || [])[0]; if(a) ED.goAlert(a); $('alertes').scrollTop = 0; });
let routeRun = null;
$('bRoute').addEventListener('click', () => {
  if(!ED.doc) return;
  if(routeRun){ routeRun.stop(); return; }   // deuxième clic : arrêter
  if(room().boss){ ED.routeMsg = {lvl:'info', msg:'Faisabilité : route2 ne simule pas les boss. À vérifier avec ▶ Tester.'}; ED.validate(); return; }
  ED.routeMsg = {lvl:'info', msg:'Faisabilité : route2 cherche un chemin (copie exacte de la physique)…'}; ED.validate();
  $('bRoute').textContent = 'Arrêter route2';
  const t0 = performance.now();
  routeRun = ED.route2(res => {
    routeRun = null; $('bRoute').textContent = 'Faisabilité (route2)';
    const ab = res.abil ? Object.keys(res.abil).filter(k => res.abil[k]).join(' + ') || 'aucun pouvoir' : '';
    const lim = ' (route2 ne simule ni les planches qui tombent, ni les portes en bois, ni les boss)' + (res.mech ? ' ; mécanismes non simulés : ' + res.mech + ' (herses ouvertes, ponts-levis baissés, contrepoids immobiles, coulées ignorées) : à vérifier avec ▶ Tester' : '');
    if(res.err) ED.routeMsg = {lvl:'warn', msg:'Faisabilité : ' + res.err};
    else if(res.cost < 0) ED.routeMsg = {lvl:'error', msg:'Faisabilité : sortie INATTEIGNABLE avec ' + ab + lim + '.'};
    else ED.routeMsg = {lvl:'ok', msg:'Faisabilité : sortie atteinte en ' + res.cost + ' étapes avec ' + ab + (res.gem >= 0 ? ', gemme en ' + res.gem : '') + ' (' + res.nodes + ' nœuds, ' + ((performance.now() - t0) / 1000).toFixed(1) + ' s)' + lim + '.'};
    ED.validate();
  });
});

// ---------------------------------------------------------------- le moteur (vue) et son catalogue
function loadEngine(){
  vueWin = null;
  frame.src = MOTEUR + '?pont=vue';
  setTimeout(() => { if(!ED.cat){ $('sansMoteur').hidden = false; if(!ED.doc) ED.openDoc(ED.newDoc('s1-1', 'Nouvelle salle', '01-nouvelle-salle', 1), null, null, {savedText:''}); } }, 6000);
}
function applyCatalog(m){
  ED.cat = m; ED.S = m.sizes; ED.W = m.W; ED.H = m.H;
  if(!ED.levels || ED.levelsFrom !== 'dossier'){ ED.levels = m.levels; ED.levelsFrom = 'build'; }
  // les couleurs de l'interface = la palette du jeu (PAL)
  const map = {nuit:'--nuit', prune:'--prune', prune2:'--prune2', ombre:'--ombre', lilas:'--lilas', creme:'--creme', texte2:'--texte2', texte3:'--texte3', mie:'--mie', mieClair:'--mieClair', encre:'--encre', tomate:'--tomate', oliveClair:'--olive', jaune:'--jaune'};
  for(const [k, v] of Object.entries(map)) if(m.pal && m.pal[k]) document.documentElement.style.setProperty(v, m.pal[k]);
  ED.buildPalette();
  $('sansMoteur').hidden = true;
  if(!ED.doc){ if(!ED.loadDraft()){ const c = m.levels.index.chapters[0].id; ED.openRoom(c, m.levels.chapters[c].chapter.chapter.rooms[0]); } }
  else ED.changed('open');
  ED.sendCam();
}
window.addEventListener('message', ev => {
  const m = ev.data;
  if(!m || typeof m !== 'object' || !m.moteur) return;
  if(ev.source === frame.contentWindow){
    if(m.moteur === 'ready'){ vueWin = frame.contentWindow; vueWin.postMessage({pont:'describe'}, '*'); }
    else if(m.moteur === 'describe'){ applyCatalog(m); ED.sendRoom(); }
    else if(m.moteur === 'error'){ ED.toast('Moteur (vue) : ' + m.message, true); }
    return;
  }
  if(testFrame && ev.source === testWin){
    if(m.moteur === 'ready') sendTest();
    else if(m.moteur === 'exit') ED.stopTest(m.reason);
    else if(m.moteur === 'error'){ ED.toast('Test impossible : ' + m.message, true); ED.stopTest('erreur'); }
  }
});

// ---------------------------------------------------------------- ▶ tester le niveau
let testArgs = null;
ED.testing = () => !!testFrame;
ED.startTest = fromCursor => {
  if(!ED.doc || testFrame) return;
  if(!ED.cat){ ED.toast('Le moteur n\'est pas chargé : lance node outils/build.js --editeur.', true); return; }
  const errs = ED.validate().filter(a => a.lvl === 'error');
  if(errs.length) ED.toast(errs.length + ' erreur' + (errs.length > 1 ? 's' : '') + ' dans la salle : le test peut mal se passer.', true);
  const powers = ED.testPowers || ED.powersHere(false);
  const from = fromCursor ? {x:Math.round(ED.mouse.wx - ED.S.player.w / 2), y:Math.round(ED.mouse.wy - ED.S.player.h / 2), g:ED.testUpside ? -1 : 1} : null;
  testArgs = {pont:'test', doc:ED.clone(ED.doc), chapter:ED.file ? ED.file.chapter : ED.doc.chapter, roomId:ED.file ? ED.file.name : null, from, powers};
  $('testInfo').textContent = (room().name || '') + (from ? ' · depuis le curseur' : ' · depuis le départ') + ' · pouvoirs : ' + (Object.keys(powers).filter(k => powers[k]).map(k => ({dj:'double saut', shoot:'tir', wall:'mur', dash:'dash'}[k])).join(', ') || 'aucun');
  $('test').hidden = false;
  $('toast').classList.remove('vu');
  testFrame = document.createElement('iframe');
  testFrame.title = 'Test du niveau dans le moteur du jeu';
  testFrame.src = MOTEUR + '?pont=test';
  $('testCadre').append(testFrame);
  testWin = testFrame.contentWindow;
  testFrame.addEventListener('load', () => { try{ testFrame.focus(); testWin.focus(); }catch(e){} });
};
function sendTest(){ if(testWin && testArgs){ testWin.postMessage(testArgs, '*'); try{ testFrame.focus(); }catch(e){} } }
// arrêt : l'iframe est vidée puis retirée (sa boucle, ses sons, ses écouteurs disparaissent avec elle)
ED.stopTest = reason => {
  if(!testFrame) return;
  const f = testFrame; testFrame = null; testWin = null;
  try{ f.src = 'about:blank'; }catch(e){}
  f.remove();
  $('test').hidden = true;
  $('calque').focus({preventScroll:true});
  ED.toast({porte:'Porte atteinte : fin du test.', fin:'Fin du niveau atteinte : fin du test.', echap:'Test arrêté.', stop:'Test arrêté.', erreur:'Test arrêté (erreur).'}[reason] || 'Test arrêté.');
};
$('bTester').addEventListener('click', e => ED.startTest(e.shiftKey));
$('bStop').addEventListener('click', () => ED.stopTest('stop'));

// ---------------------------------------------------------------- clavier
const typing = e => { const t = e.target; return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT') && t.type !== 'checkbox'; };
window.addEventListener('keydown', e => {
  const k = e.key, ctrl = e.ctrlKey || e.metaKey;
  if(k === 'F5'){ e.preventDefault(); if(!testFrame) ED.startTest(e.shiftKey); return; }
  if(testFrame){ if(k === 'Escape'){ e.preventDefault(); ED.stopTest('echap'); } return; }
  if(ctrl && (k === 's' || k === 'S')){ e.preventDefault(); if(e.shiftKey) $('bExporter').click(); else ED.save(); return; }
  if(typing(e)){ if(k === 'Escape') e.target.blur(); return; }
  if(ctrl && (k === 'z' || k === 'Z')){ e.preventDefault(); if(e.shiftKey) ED.doRedo(); else ED.doUndo(); return; }
  if(ctrl && (k === 'y' || k === 'Y')){ e.preventDefault(); ED.doRedo(); return; }
  if(ctrl && (k === 'd' || k === 'D')){ e.preventDefault(); ED.duplicate(); return; }
  if(ctrl && (k === 'o' || k === 'O')){ e.preventDefault(); $('bOuvrir').click(); return; }
  if(ctrl && (k === 'n' || k === 'N')){ e.preventDefault(); ED.newRoomDialog($('bNouveau')); return; }
  if(ctrl && (k === 'a' || k === 'A')){ e.preventDefault(); ED.sel = ED.all().filter(r => r.l !== 'lava'); ED.selChanged(); return; }
  if(ctrl) return;
  if(k === ' '){ e.preventDefault(); if(!ED.vue.space){ ED.vue.space = true; $('calque').classList.add('pan'); } return; }
  if(k === 'Delete' || k === 'Backspace'){ e.preventDefault(); ED.deleteSel(); return; }
  if(k === 'Escape'){ ED.closePop(); if(ED.tool !== 'select'){ ED.setTool('select'); } else if(ED.sel.length){ ED.sel = []; ED.selChanged(); } return; }
  const low = k.toLowerCase();
  if(low === 'v') ED.setTool('select');
  else if(low === 'b'){ if(!ED.tpl && ED.palette) ED.setTpl(ED.palette[0]); else ED.setTool('place'); }
  else if(low === 'e') ED.setTool('erase');
  else if(low === 'i') ED.setTool('pick');
  else if(low === 'g') ED.cycleGrid();
  else if(k === 'Home' || low === 'h') ED.vue.fit();
  else if(low === 'f' && ED.sel.length){ const b = ED.box(ED.sel[0]); ED.vue.centerOn(b.x + b.w / 2, b.y + b.h / 2); }
  else if(k === 'PageUp') ED.reorder(-1);
  else if(k === 'PageDown') ED.reorder(1);
  else if(k.startsWith('Arrow')){
    e.preventDefault();
    if(!ED.sel.length){   // rien de choisi : les flèches déplacent la vue (Maj = plus vite)
      const p = (e.shiftKey ? 240 : 60) / ED.cam.z;
      ED.cam.x += k === 'ArrowLeft' ? -p : k === 'ArrowRight' ? p : 0; ED.cam.y += k === 'ArrowUp' ? -p : k === 'ArrowDown' ? p : 0;
      ED.vue.camChanged(); return;
    }
    const s = e.shiftKey ? (ED.grid || 10) : 1;
    ED.nudge(k === 'ArrowLeft' ? -s : k === 'ArrowRight' ? s : 0, k === 'ArrowUp' ? -s : k === 'ArrowDown' ? s : 0);
  }
  else if(k === '+' || k === '=') ED.vue.zoomAt(ED.vue.w / 2, ED.vue.h / 2, 1.25);
  else if(k === '-') ED.vue.zoomAt(ED.vue.w / 2, ED.vue.h / 2, 0.8);
});
window.addEventListener('keyup', e => { if(e.key === ' '){ ED.vue.space = false; $('calque').classList.remove('pan'); } });
window.addEventListener('blur', () => { ED.vue.space = false; $('calque').classList.remove('pan'); });

ED.setTool('select');
gridBtn();
loadEngine();
})();
