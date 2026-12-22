// Importer dans le jeu les salles exportées par l'éditeur (bouton « Exporter » → dossier Téléchargements).
//
//   node outils/niveaux/importer.js            cherche dans Téléchargements (+ salles_a_importer/ du projet)
//   node outils/niveaux/importer.js a.json b/   fichiers ou dossiers précis
//   options : --essai (montre sans rien changer), --sans-git (pas de commit), --avec-push (envoie aussi sur GitHub : INTERDIT avant la v1.0.0, le dépôt est public)
//
// Ce qu'il fait, sans rien perdre :
//   1. lit chaque .json qui est une salle ({version, id, chapter:"s1-2", room:{…}}) ;
//   2. pour une même salle exportée plusieurs fois (« 02-effondrement(1).json »…), garde la plus récente ;
//   3. refuse un export plus ancien que la salle déjà dans levels/ (pas d'écrasement d'un travail plus récent) ;
//   4. écrit levels/<chapitre>/<fichier>.json (nouvelle salle : ajoutée à la fin de chapitre.json) ;
//   5. vérifie que tous les niveaux se chargent (sinon tout est remis comme avant) ;
//   6. range TOUS les exports lus dans perso/salles_importees/<date>/ (copie gardée, Téléchargements vidé) ;
//   7. reconstruit le jeu, le moteur de l'éditeur et la démo, lance tests_levels ;
//   8. commit local « Salles importées : … » (jamais de push sans --avec-push) ; l'ancienne version reste dans l'historique git.
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const N = require('./charger.js');
const ROOT = N.ROOT, LEVELS = N.LEVELS;
const args = process.argv.slice(2), opt = a => args.includes(a);
const ESSAI = opt('--essai'), SANS_GIT = opt('--sans-git') || ESSAI, AVEC_PUSH = opt('--avec-push');
const rel = f => path.relative(ROOT, f).replace(/\\/g, '/');

// ---------------------------------------------------------------- où chercher
const sources = args.filter(a => !a.startsWith('--'));
if(!sources.length){
  for(const d of [path.join(os.homedir(), 'Downloads'), path.join(os.homedir(), 'Téléchargements'), path.join(ROOT, 'salles_a_importer')])
    if(fs.existsSync(d) && !sources.includes(d)) sources.push(d);
}
const fichiers = [];
for(const s of sources){
  if(!fs.existsSync(s)){ console.log('Introuvable : ' + s); continue; }
  if(fs.statSync(s).isDirectory()) for(const f of fs.readdirSync(s)) { if(/\.json$/i.test(f)) fichiers.push(path.join(s, f)); }
  else fichiers.push(s);
}

// ---------------------------------------------------------------- lire les exports
const index = JSON.parse(fs.readFileSync(path.join(LEVELS, 'index.json'), 'utf8'));
const chapIds = new Set(index.chapters.map(c => c.id));
const salles = new Map();   // id -> [{file, text, doc, mtime}]
for(const f of fichiers){
  let text, doc;
  try{ text = fs.readFileSync(f, 'utf8').replace(/^﻿/, ''); doc = JSON.parse(text); }catch(e){ continue; }
  if(!doc || doc.version !== 1 || typeof doc.chapter !== 'string' || !doc.room || typeof doc.room !== 'object') continue;
  if(!chapIds.has(doc.chapter)){ console.log('Ignoré (chapitre inconnu « ' + doc.chapter + ' ») : ' + f); continue; }
  const id = doc.id || doc.chapter + '-?' + path.basename(f);
  if(!salles.has(id)) salles.set(id, []);
  salles.get(id).push({file:f, text, doc, mtime:fs.statSync(f).mtimeMs});
}
if(!salles.size){ console.log('Aucune salle exportée trouvée dans : ' + sources.join(', ')); process.exit(0); }

// ---------------------------------------------------------------- comparer avec levels/
const egal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const gitTime = f => { try{ return 1000 * +cp.execSync('git log -1 --format=%ct -- "' + rel(f) + '"', {cwd:ROOT}).toString().trim() || 0; }catch(e){ return 0; } };
const sauvegarde = new Map();   // chemin -> ancien texte (null = fichier nouveau), pour tout remettre en cas d'erreur
const ecrire = (f, t) => { if(!sauvegarde.has(f)) sauvegarde.set(f, fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null); if(!ESSAI) fs.writeFileSync(f, t); };
const eolDe = t => /\r\n/.test(t) ? '\r\n' : '\n';
const lus = [], changees = [];
for(const [id, liste] of salles){
  liste.sort((a, b) => b.mtime - a.mtime);
  lus.push(...liste.map(x => x.file));
  const neuf = liste[0], doc = neuf.doc, chDir = path.join(LEVELS, doc.chapter);
  const chFile = path.join(chDir, 'chapitre.json'), chText = fs.readFileSync(chFile, 'utf8'), ch = JSON.parse(chText);
  // quel fichier ? d'abord la salle qui a le même id, sinon le nom de l'export (sans « (1) »)
  let nom = ch.chapter.rooms.find(r => { try{ return JSON.parse(fs.readFileSync(path.join(chDir, r + '.json'), 'utf8')).id === doc.id; }catch(e){ return false; } });
  const nouvelle = !nom;
  if(nouvelle) nom = path.basename(neuf.file).replace(/\.json$/i, '').replace(/\s*\(\d+\)$/, '');
  const cible = path.join(chDir, nom + '.json');
  const ancien = fs.existsSync(cible) ? fs.readFileSync(cible, 'utf8') : null;
  const titre = (doc.room.name || nom) + ' (' + doc.chapter + ')';
  if(ancien && egal(JSON.parse(ancien).room, doc.room)){ console.log('Déjà à jour : ' + titre); continue; }
  if(ancien){
    const repo = Math.max(gitTime(cible), fs.statSync(cible).mtimeMs);
    if(neuf.mtime < repo){ console.log('PAS importé, l’export est plus ancien que levels/ : ' + titre + ' (' + path.basename(neuf.file) + ')'); continue; }
  }
  const eol = eolDe(ancien || chText);
  let t = neuf.text.replace(/\r?\n/g, eol); if(!t.endsWith(eol)) t += eol;
  ecrire(cible, t);
  if(nouvelle){
    ch.chapter.rooms.push(nom);
    const avant = '"rooms": [', i = chText.indexOf(avant);
    // même mise en forme : on réécrit seulement la liste des salles
    const liste = '"rooms": [' + eol + ch.chapter.rooms.map(r => '      "' + r + '"').join(',' + eol) + eol + '    ]';
    ecrire(chFile, i < 0 ? JSON.stringify(ch, null, 2).replace(/\n/g, eol) + eol : chText.replace(/"rooms": \[[\s\S]*?\]/, liste));
  }
  changees.push({titre, cible, nouvelle, versions:liste.length});
  console.log((nouvelle ? 'Nouvelle salle : ' : 'Mise à jour : ') + titre + ' → ' + rel(cible) + (liste.length > 1 ? '  (la plus récente de ' + liste.length + ' exports)' : ''));
}

// ---------------------------------------------------------------- vérifier que tout se charge
const remettre = () => { for(const [f, t] of sauvegarde){ if(t === null) fs.rmSync(f, {force:true}); else fs.writeFileSync(f, t); } };
if(changees.length && !ESSAI){
  try{ N.charger(); }
  catch(e){ remettre(); console.log('\nERREUR, rien n’a été changé : ' + e.message); process.exit(1); }
}

// ---------------------------------------------------------------- ranger les exports (copie gardée)
if(!ESSAI && lus.length){
  const jour = new Date(), p2 = n => String(n).padStart(2, '0');
  const dossier = path.join(ROOT, 'perso', 'salles_importees', jour.getFullYear() + '-' + p2(jour.getMonth() + 1) + '-' + p2(jour.getDate()) + '_' + p2(jour.getHours()) + 'h' + p2(jour.getMinutes()));
  fs.mkdirSync(dossier, {recursive:true});
  for(const f of lus){
    let dest = path.join(dossier, path.basename(f)), k = 2;
    while(fs.existsSync(dest)) dest = path.join(dossier, path.basename(f).replace(/\.json$/i, '') + '_' + k++ + '.json');
    fs.copyFileSync(f, dest); fs.rmSync(f);
  }
  console.log('\n' + lus.length + ' export(s) rangé(s) dans ' + rel(dossier));
}
if(!changees.length){ console.log('\nRien de nouveau à mettre dans le jeu.'); process.exit(0); }
if(ESSAI){ console.log('\n(essai : rien n’a été écrit)'); process.exit(0); }

// ---------------------------------------------------------------- reconstruire + tests
const run = (cmd, montrer) => { console.log('> ' + cmd); const r = cp.spawnSync(cmd, {cwd:ROOT, shell:true, encoding:'utf8'}); if(montrer || r.status) process.stdout.write((r.stdout || '') + (r.stderr || '')); return r.status === 0; };
let ok = run('node outils/build.js') && run('node outils/build.js --editeur') && run('node outils/build.js --demo --out dist/demo.html');
ok = ok && run('node outils/tests/tests_levels.js', true);
if(!ok){ console.log('\nLes salles sont dans levels/ mais la construction ou tests_levels a échoué : rien n’est commité. Demande à Claude.'); process.exit(1); }

// ---------------------------------------------------------------- git
if(SANS_GIT){ console.log('\nFait (sans git).'); process.exit(0); }
const msg = 'Salles importées de l’éditeur : ' + changees.map(c => c.titre).join(', ');
const fichiersGit = [...sauvegarde.keys()].map(f => '"' + rel(f) + '"').join(' ');
if(run('git add ' + fichiersGit) && run('git commit -q -m "' + msg.replace(/"/g, "'") + '" -- ' + fichiersGit)){
  console.log('Commit fait : ' + msg);
  if(AVEC_PUSH && !run('git push -q')) console.log('Le push a échoué (pas de connexion ?) : le commit est gardé, relance « git push » plus tard.');
}
console.log('\nFait. Recharge l’éditeur (F5) et le jeu : les salles sont à jour.');
