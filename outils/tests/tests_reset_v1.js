// v63 : à la sortie de la version 1.0.0, la sauvegarde est remise à zéro une seule fois (save.resetV1) ;
// en 0.9.x rien ne change. On charge une copie de dist/aventure.html où VERSION = 'v0.10.01', puis le jeu tel quel (1.0.0 ou plus).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), os = require('os');
(async()=>{
  const src = path.resolve(__dirname, '../../dist/aventure.html');
  const html = fs.readFileSync(src, 'utf8');
  const m = html.match(/const VERSION = '([^']*)'/);
  const v0File = path.join(os.tmpdir(), 'aventure_v0_test.html');
  fs.writeFileSync(v0File, html.replace(/const VERSION = '[^']*'/, "const VERSION = 'v0.10.01'"));
  const b = await chromium.launch();
  const o = []; const ok = (c, msg) => o.push((c ? 'PASS ' : 'FAIL ') + msg);
  const old = {unlocked:5, unlocked2:3, bank:777, owned:{nuit:true}, gems:[true,true], s2Done:true, nuitPaid:true,
    settings:{vol:3, sound:false, keys:{jump:'KeyZ'}, padKeys:{jump:5, dash:0}, skin:'nuit', creator:true, reduced:true}};
  async function open(file, store){
    const ctx = await b.newContext(); const p = await ctx.newPage();
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(st => { if(st && !sessionStorage.getItem('done')){ localStorage.clear(); localStorage.setItem('platformer_save_v2', st); sessionStorage.setItem('done', '1'); } }, store);
    await p.goto(require('url').pathToFileURL(file).href); await p.waitForTimeout(500);
    return {ctx, p, errs};
  }
  // 1. version actuelle (0.9.x) : la sauvegarde reste
  ok(m && /^v[1-9]/.test(m[1]), 'le jeu est sorti (' + (m && m[1]) + ')');
  let {ctx, p, errs} = await open(v0File, JSON.stringify(old));
  let r = await p.evaluate(() => ({bank:save.bank, u:save.unlocked, nuit:!!save.owned.nuit, skin:SET.skin, flag:!!save.resetV1}));
  ok(r.bank === 777 && r.u === 5 && r.nuit && r.skin === 'nuit' && !r.flag, 'en 0.9.x : rien n\'est effacé (' + JSON.stringify(r) + ')');
  ok(!errs.length, 'pas d\'erreur (0.9.x) ' + errs.join(' | ')); await ctx.close();
  // 2. version 1.0.0 : remise à zéro, réglages de confort gardés
  ({ctx, p, errs} = await open(src, JSON.stringify(old)));
  r = await p.evaluate(() => ({bank:save.bank, u:save.unlocked, u2:save.unlocked2, nuit:!!save.owned.nuit, s2:!!save.s2Done, gems:save.gems.some(g => g), skin:SET.skin, creator:SET.creator, vol:SET.vol, sound:SET.sound, keys:SET.keys && SET.keys.jump, pad:JSON.stringify(SET.padKeys), reduced:SET.reduced, flag:!!save.resetV1, v:VERSION}));
  ok(r.v === m[1] && r.bank === 0 && r.u === 1 && r.u2 === 1 && !r.nuit && !r.s2 && !r.gems && r.flag, 'en 1.0.0 : toute la progression est effacée (' + JSON.stringify(r) + ')');
  ok(r.skin === 'indigo' && !r.creator, 'couleur remise à Indigo, mode créateur coupé');
  ok(r.vol === 3 && r.sound === false && r.keys === 'KeyZ' && r.reduced === true, 'volume, son, touches et animations réduites gardés');
  ok(r.pad === JSON.stringify({jump:5, shoot:2, dash:0, talk:3, pause:9}), 'boutons de la manette gardés (' + r.pad + ')');
  // 3. on joue un peu en 1.0.0, on relance : plus de remise à zéro
  await p.evaluate(() => { save.bank = 42; save.unlocked = 2; persist(); });
  await p.reload(); await p.waitForTimeout(500);
  r = await p.evaluate(() => ({bank:save.bank, u:save.unlocked, flag:!!save.resetV1}));
  ok(r.bank === 42 && r.u === 2 && r.flag, 'relancer en 1.0.0 ne remet plus à zéro (' + JSON.stringify(r) + ')');
  // 4. « tout effacer » dans les Paramètres, on rejoue, on relance : la nouvelle progression reste
  await p.evaluate(() => { menu.resetT = 1; resetProgress(); save.bank = 13; save.unlocked = 3; persist(); });
  await p.reload(); await p.waitForTimeout(500);
  r = await p.evaluate(() => ({bank:save.bank, u:save.unlocked}));
  ok(r.bank === 13 && r.u === 3, 'après « tout effacer », la nouvelle progression est gardée (' + JSON.stringify(r) + ')');
  ok(!errs.length, 'pas d\'erreur (1.0.0) ' + errs.join(' | ')); await ctx.close();
  await b.close(); fs.unlinkSync(v0File);
  console.log(o.join('\n')); console.log(o.some(l => l.startsWith('FAIL')) ? 'SOME FAIL' : 'ALL PASS');
  if(o.some(l => l.startsWith('FAIL'))) process.exitCode = 1;
})();
