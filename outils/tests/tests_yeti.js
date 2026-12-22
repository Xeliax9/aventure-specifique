// Le Yéti des Glaces (saison 2, salle 3-5) : il monte souvent sur les plateformes, l'atterrissage est toujours
// annoncé par une ombre, et un robot simple (seulement les touches : gauche, droite, saut, tir, dash) gagne le combat.
// Mesure : part du temps passée en hauteur par le Yéti, par phase (affichée dans le rapport).
const { chromium } = require('playwright');
(async()=>{
  const b = await chromium.launch(); const p = await b.newPage({viewport:{width:1280,height:800}});
  const errs=[]; p.on('pageerror',e=>errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
  await p.goto(require('url').pathToFileURL(process.env.GAME || require('path').resolve(__dirname, '../../dist/aventure.html')).href); await p.waitForTimeout(500);
  await p.evaluate(()=>{ window.requestAnimationFrame = () => 0; localStorage.clear(); save.demoSeen = {slime:1, swoop:1, arena:1, ascent:1, gecko:1, yeti:1, magpie:1}; });
  const out = await p.evaluate(()=>{
    const o=[]; const ok=(c,m)=>o.push((c?'PASS ':'FAIL ')+m);
    try{
    const clean = () => { fade=0; fadeDir=0; pendingAction=null; };
    const enter = () => {
      newRun(7); clean(); loadRoom(7, CHAPTERS[7].rooms.length - 1); setState('play');
      hasDJ = true; canShoot = true; hasDash = true; lives = 99; powerUps = [];
      for(let i = 0; i < 1200 && cine; i++) step();   // présentation + « Prêt ? »
    };
    const pc = () => player.x + player.w / 2, bc = () => boss.x + boss.w / 2;
    const high = () => boss.y + boss.h < FLOOR - 4;      // le Yéti est en hauteur (en saut ou sur une plateforme)
    const onPlat = q => q && pc() > q.x && pc() < q.x + q.w && Math.abs(player.y + player.h - q.y) < 6;
    // la plateforme visée par un saut en cours (ou null si c'est le sol)
    const target = () => (boss.state === 'crouch' || boss.state === 'jump') && !boss.ldown ? platforms.find(q => Math.abs(q.y - (boss.ly1 + boss.h)) < 2 && boss.lx1 + boss.w / 2 > q.x && boss.lx1 + boss.w / 2 < q.x + q.w) : null;

    // ---- le robot : une décision par image, seulement avec les touches
    let goal = null, lastShot = 0, hurtN = 0, fled = 0;
    const bot = f => {
      input.left = input.right = false; input.jumpHeld = player.vy < 0 && !player.onGround;
      const x = pc(), s = boss.state, dx = bc() - x;
      const go = tx => { if(x < tx - 6) input.right = true; else if(x > tx + 6) input.left = true; };
      const t = target();
      if(t && onPlat(t)){
        // l'ombre du Yéti est sous nos pieds : on quitte la plateforme par le bord le plus proche
        fled++;
        go(x < t.x + t.w / 2 ? t.x - 40 : t.x + t.w + 40);
        return;
      }
      if(s === 'dizzy'){
        // côté ouvert (loin du mur), on casse le bouclier de ce côté au tir, puis dash
        const open = bc() < W / 2 ? 1 : -1, sh = open > 0 ? boss.shR : boss.shL;
        const tx = open > 0 ? boss.x + boss.w + 70 : boss.x - 70;
        if(Math.abs(x - tx) > 10 || !player.onGround || player.y + player.h < FLOOR - 4){ go(tx); return; }
        player.facing = -open;
        if(sh > 0){ if(f - lastShot > 14){ input.shootPressed = true; lastShot = f; } }
        else { if(open > 0) input.left = true; else input.right = true; input.dashPressed = true; }
        return;
      }
      if(s === 'charge'){
        const coming = Math.sign(-dx) === boss.cdir;
        if(coming && Math.abs(dx) < 95 && player.onGround && player.y + player.h >= FLOOR - 4){ input.jumpPressed = true; input.jumpHeld = true; }
        if(!player.onGround) input.jumpHeld = true;
        return;
      }
      // sinon : rester au sol, à bonne distance du Yéti (et pas juste sous lui quand il est perché)
      const far = x < W / 2 ? W - 120 : 120;
      if(Math.abs(dx) < 150 || (high() && Math.abs(dx) < 70)) goal = bc() < W / 2 ? W - 110 : 110;
      if(goal !== null){ go(goal); if(Math.abs(x - goal) < 8) goal = null; }
      if(player.onGround && player.y + player.h < FLOOR - 4) go(far);   // descendre d'une plateforme
    };

    // ---- 1) mesure : part du temps en hauteur, par phase, avec le robot qui joue (sans le laisser gagner)
    enter();
    const air = {1:[0,0], 2:[0,0]}, visits = {}, seq = [];
    let prevState = boss.state, landWarn = [], warnStart = -1;
    const realDamage = bossDamage;
    bossDamage = function(){ return 0; };   // on ne touche pas aux PV pendant la mesure
    for(let ph = 1; ph <= 2; ph++){
      if(ph === 2){ boss.phase = 2; boss.hp = boss.maxHp = room.boss.hp2; }
      for(let f = 0; f < 6000; f++){
        lives = 99; bot(f); step();
        if(cine){ finishCine(); continue; }
        air[ph][1]++; if(high()) air[ph][0]++;
        if(boss.state !== prevState){
          if(boss.state === 'crouch'){ warnStart = frame; }
          if(prevState === 'jump' && (boss.state === 'perch' || boss.state === 'walk')){
            if(warnStart >= 0) landWarn.push(frame - warnStart);
            warnStart = -1;
            if(boss.state === 'perch'){ const q = platforms.find(q => Math.abs(q.y - (boss.y + boss.h)) < 2 && bc() > q.x && bc() < q.x + q.w); const k = q ? q.x : '?'; visits[k] = (visits[k] || 0) + 1; seq.push(k); }
          }
          prevState = boss.state;
        }
      }
    }
    // même mesure, phase 2, XELIAX qui reste posé sur la plateforme de gauche (seul cas où l'ancien Yéti sautait)
    enter(); boss.phase = 2; boss.hp = boss.maxHp = room.boss.hp2;
    { const q = platforms.find(q => !q.solid && q.y < FLOOR - 40 && q.x < W / 2); let up = 0, n = 0;
      for(let f = 0; f < 6000; f++){
        lives = 99; player.invuln = 99; input.left = input.right = false;
        if(f % 30 === 0){ player.x = q.x + 4; player.y = q.y - player.h; player.vy = 0; }
        step(); if(cine){ finishCine(); continue; }
        n++; if(high()) up++;
      }
      o.push(`MESURE phase 2, XELIAX posé sur une plateforme : ${Math.round(100 * up / n)} % du temps en hauteur`); }
    bossDamage = realDamage;
    const pct = ph => Math.round(100 * air[ph][0] / Math.max(1, air[ph][1]));
    o.push(`MESURE temps en hauteur : phase 1 ${pct(1)} %, phase 2 ${pct(2)} % ; visites des plateformes ${JSON.stringify(visits)}`);
    ok(pct(1) >= 20 && pct(2) >= 25, `the yeti spends a good part of the fight up high (${pct(1)} % / ${pct(2)} %)`);
    ok(Object.keys(visits).length >= 2, 'it visits several platforms');
    let rep = 0; for(let i = 2; i < seq.length; i++) if(seq[i] === seq[i - 1] && seq[i] === seq[i - 2]) rep++;
    ok(seq.length >= 6 && rep === 0, `never the same platform three times in a row (${seq.length} landings)`);
    ok(landWarn.length > 0 && Math.min(...landWarn) >= 60, `every landing is announced at least 1 s before (min ${Math.min(...landWarn)} images)`);

    // ---- 2) équité : XELIAX est sur la plateforme visée ; il réagit 15 images après l'ombre et s'en va
    enter();
    for(let tryN = 0; tryN < 8; tryN++){
      const q = platforms.find(q => !q.solid && q.y < FLOOR - 40 && q.x < W / 2);
      boss.phase = 2; boss.state = 'walk'; boss.y = FLOOR - boss.h; boss.x = 450; boss.stT = 9999; boss.jumpCD = 0;
      player.x = q.x + q.w / 2 - player.w / 2; player.y = q.y - player.h; player.vy = 0; player.onGround = true; player.invuln = 0;
      let seen = -1, hurtB = lives, f = 0;
      for(; f < 400; f++){
        input.left = input.right = false;
        if(boss.state === 'crouch' && seen < 0) seen = f;
        if(seen >= 0 && f - seen > 15){ if(tryN % 2 === 0) input.left = true; else input.right = true; }
        const lv = lives; step(); if(cine) finishCine();
        if(lives < lv) o.push(`  (touché image ${f - seen} après l'ombre : Yéti ${boss.state} x ${Math.round(boss.x)} y ${Math.round(boss.y)}, XELIAX x ${Math.round(player.x)} y ${Math.round(player.y)}, tirs ${bullets.map(q => q.kind).join(',')})`);
        if(boss.state === 'perch') break;
      }
      ok(seen >= 0 && boss.state === 'perch' && Math.abs(boss.y + boss.h - q.y) < 2, `yeti jumps onto XELIAX's platform (${boss.state})`);
      ok(lives === hurtB, `leaving after 15 frames is enough, ${tryN % 2 ? 'to the right' : 'to the left'} (no heart lost)`);
      for(let i = 0; i < 300 && boss.state !== 'walk'; i++){ input.left = input.right = false; step(); if(cine) finishCine(); }
    }

    // ---- 3) le robot gagne le combat (lives = 99 : on compte les cœurs perdus)
    enter();
    let f = 0, livesLost = 0, last = lives, hitsS = 0; const hist = {};
    for(; f < 30000 && boss.alive && !boss.dying; f++){
      const st0 = boss.state; bot(f); step();
      if(boss.state === 'dizzy' && st0 !== 'dizzy') hitsS++;
      hist[boss.state] = (hist[boss.state] || 0) + 1;
      if(lives < last) livesLost += last - lives;
      last = lives = Math.max(lives, 50);
      if(cine) for(let i = 0; i < 1500 && cine; i++) step();
    }
    for(let i = 0; i < 400 && boss.alive; i++) step();
    ok(!boss.alive, `a simple robot beats the yeti (${Math.round(f / 60)} s, ${livesLost} hearts lost, ${hitsS} dizzy windows for 8 hits)`);
    o.push(`MESURE combat du robot : ${Math.round(f / 60)} s, ${livesLost} cœurs perdus, ${hitsS} étourdissements pour 8 coups ; images par état ${JSON.stringify(hist)}`);
    } catch(e){ o.push('FAIL exception ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
    return o;
  });
  console.log(out.join('\n'));
  if(errs.length) console.log('PAGE ERRORS', errs);
  if(errs.length || out.some(l => l.startsWith("FAIL"))) process.exitCode = 1;   // un échec se voit aussi au code de sortie
  await b.close();
})();
