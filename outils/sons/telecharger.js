// Télécharge les paquets de sons libres (outils/sons/paquets.json) dans outils/sons/telecharges/<paquet>/ (pas dans git)
// et extrait les archives (.zip, .7z) avec tar (celui de Windows, C:\Windows\System32\tar.exe, lit les deux).
// usage : node outils/sons/telecharger.js [--force]   (sans --force, un paquet déjà là n'est pas retéléchargé)
const fs = require('fs'), path = require('path'), {execFileSync} = require('child_process');
const DIR = path.join(__dirname, 'telecharges');
const {paquets} = JSON.parse(fs.readFileSync(path.join(__dirname, 'paquets.json'), 'utf8'));
const FORCE = process.argv.includes('--force');
const TAR = fs.existsSync('C:/Windows/System32/tar.exe') ? 'C:/Windows/System32/tar.exe' : 'tar';

(async () => {
  for(const [id, p] of Object.entries(paquets)){
    const d = path.join(DIR, id);
    if(!FORCE && fs.existsSync(path.join(d, '.ok'))){ console.log('déjà là :', id); continue; }
    fs.mkdirSync(d, {recursive:true});
    for(const url of p.fichiers){
      const name = decodeURIComponent(url.split('/').pop()), file = path.join(d, name);
      const r = await fetch(url);
      if(!r.ok) throw new Error(`${id} : ${url} → ${r.status}`);
      fs.writeFileSync(file, Buffer.from(await r.arrayBuffer()));
      if(/\.(zip|7z)$/i.test(name)){ execFileSync(TAR, ['-xf', name], {cwd:d}); fs.unlinkSync(file); }
    }
    fs.writeFileSync(path.join(d, '.ok'), new Date().toISOString());
    console.log('ok :', id, '(' + p.licence + ', ' + p.auteur + ')');
  }
})().catch(e => { console.error(e.message); process.exit(1); });
