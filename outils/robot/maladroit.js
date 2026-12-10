// Robot maladroit : rejoue des tronçons avec des gestes décalés au hasard (comme un joueur), et compte les réussites :
// un passage qui tombe à 10 % avec sigma 3 est un saut au pixel près. Complète route2 (planches, contrepoids, cibles).
// node outils/robot/maladroit.js outils/robot/parcours/equite-s2.json [filtre, ex. 1-4 ou 4-2#4] [essais] [sigma en images]
const path=require('path');const {chromium}=require('playwright');
const R=path.resolve(__dirname,'../..');
const P=require(path.resolve(process.argv[2]));const filt=process.argv[3]||'';const N=+process.argv[4]||100;const S=process.argv[5]===undefined?3:+process.argv[5];
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:720}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto(require('url').pathToFileURL(process.env.GAME||path.join(R,'dist/aventure.html')).href+'?skipIntro=1');await p.waitForTimeout(500);
await p.evaluate(()=>{window.requestAnimationFrame=()=>0;save.demoSeen={slime:1,swoop:1,arena:1,ascent:1,gecko:1,yeti:1,magpie:1};});
for(const s of P)for(const [k,seg] of s.segments.entries()){const tag=`${s.num||4}-${s.ri+1}#${k+1}`;if(filt&&!filt.split(',').some(f=>tag.startsWith(f)))continue;
 let cp=seg.start||null;if(!cp&&seg.cp){const m=/checkpoint\.x === (\d+)/.exec(s.segments[k-1].expect);const x=+m[1];cp=x}
 const res=await p.evaluate(([num,ri,cp,cmds,expect,N,S,maxF,setup])=>{
  const ci=CHAPTERS.findIndex(c=>c.season===2&&c.num===num);const out={ok:0,dead:{},hit:{},fail:{},frames:[]};
  let seed=777;const rnd=()=>((seed=(seed*1103515245+12345)&0x7fffffff)/0x80000000);Math.random=rnd;
  const gauss=()=>Math.sqrt(-2*Math.log(rnd()+1e-9))*Math.cos(6.283*rnd());
  newRun(ci);
  for(let n=0;n<N;n++){startChapter(ci,false);loadRoom(ci,ri);fade=0;fadeDir=0;setState('play');if(cine&&typeof finishCine==='function')finishCine();
   if(typeof cp==='number'){const c=checkpoints.find(c=>c.x===cp);checkpoint=c.ceil?{x:c.x,y:c.y+1,g:-1}:{x:c.x,y:c.y-player.h-1,g:1};resetPlayer();snapCamera()}
   else if(cp){checkpoint={x:cp[0],y:cp[1],g:cp[2]||1};resetPlayer();snapCamera()}
   if(setup)eval(setup);
   lives=99;player.invuln=0;for(let i=0;i<3+Math.floor(rnd()*200);i++)step();
   if(player.dead||lives<99){out.fail['début']=(out.fail['début']||0)+1;continue}
   const PL=player,cx=()=>PL.x+PL.w/2;let pc=0,t=0,dir=0,bad=null,lag=0,tx=0,fresh=true,f=0,hits=0;input.jumpHeld=input.shootHeld=input.up=input.down=false;
   for(;f<maxF&&pc<cmds.length;f++){const c=cmds[pc],k=c[0];let next=false;
    input.jumpPressed=input.dashPressed=input.shootPressed=false;
    if(fresh){fresh=false;t=0;tx=((k==='walk'||k==='steer')?clamp(gauss()*S*2,-8,8):0);lag=['jump','dj','dash','shoot'].includes(k)?Math.min(3*S,Math.abs(Math.round(gauss()*S))):0}
    if(lag>0){lag--}
    else{if(pc>0&&cmds[pc-1][0]==='dash'&&k!=='dash'&&t===0)input.up=input.down=false;
     if(k==='walk'){const d=c[1]+tx-cx();if(Math.abs(d)<3&&PL.onGround){dir=0;next=true}else dir=Math.abs(d)<3?0:Math.sign(d);if(++t>500){bad='bloqué';break}}
     else if(k==='go'){dir=Math.sign(c[1]-cx());if(Math.abs(c[1]-cx())<4)next=true;if(++t>300){bad='bloqué';break}}
     else if(k==='steer'){const d=c[1]+tx-cx();dir=Math.abs(d)<5?0:Math.sign(d);if(PL.onGround&&t++>1)next=true}
     else if(k==='hold'||k==='air'){dir=c[1];if(++t>=c[2])next=true}
     else if(k==='wait'){dir=0;if(++t>=c[1])next=true}
     else if(k==='jump'||k==='dj'){input.jumpPressed=true;input.jumpHeld=true;next=true}
     else if(k==='release'){input.jumpHeld=false;next=true}
     else if(k==='dir'){dir=c[1];next=true}
     else if(k==='dash'){dir=c[1];input.up=c[2]<0;input.down=c[2]>0;input.dashPressed=true;next=true}
     else if(k==='shoot'){input.shootPressed=true;next=true}
     else if(k==='face'){PL.facing=c[1];next=true}
     else if(k==='charge'){dir=0;input.shootHeld=++t<c[1];if(t>=c[1]+1)next=true}
     else if(k==='land'){dir=c[1];if(PL.onGround&&t++>1)next=true}
     else if(k==='apex'){dir=c[1];if(PL.vy*gdir>=-(c[2]||0))next=true}
     else if(k==='until'){dir=c[2]||0;if(eval(c[1]))next=true;else if(++t>(c[3]||600)){bad='attente sans fin';break}}
     else throw new Error(k)}
    input.left=dir<0;input.right=dir>0;if(next){pc++;fresh=true}
    const lv=lives,was=PL.dead;step();
    if(lives<lv&&!PL.dead){hits++;const z=pc+':'+(PL.x/20|0)*20+','+(PL.y/20|0)*20;out.hit[z]=(out.hit[z]||0)+1}
    if(PL.dead){const z=pc+':'+(PL.x/20|0)*20+','+(PL.y/20|0)*20;out.dead[z]=(out.dead[z]||0)+1;bad='mort';break}
    if(exitT>0)break}
   input.left=input.right=input.jumpHeld=input.shootHeld=input.up=input.down=false;
   const good=!bad&&!!eval(expect);if(good){out.ok++;out.frames.push(f)}else if(bad!=='mort'){const z=(bad||'raté')+' '+pc+':'+(PL.x|0)+','+(PL.y|0);out.fail[z]=(out.fail[z]||0)+1}
  }
  out.frames.sort((a,b)=>a-b);out.med=out.frames[out.frames.length>>1];delete out.frames;return out},[s.num||4,s.ri,cp,seg.cmds,seg.expect,N,S,seg.max||4000,seg.setup]);
 const top=o=>Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,7).map(([a,b])=>a+' ×'+b).join(' ; ');
 console.log(`${tag} ${seg.nom.slice(0,60)}\n   réussi ${res.ok}/${N} (médiane ${res.med} im.)  morts: ${top(res.dead)}\n   touché: ${top(res.hit)}\n   ratés: ${top(res.fail)}`)}
await b.close()})();
