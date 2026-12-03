const fs = require('fs'); let s = fs.readFileSync('parcours.js', 'utf8');
if(!s.includes('window.hurt')) s = s.replace("if(chapter.bonus){ timerRunning = true; }", "if(chapter.bonus){ timerRunning = true; }\n      window.hurt = () => {}; window.killPlayer = () => {}; window.die = () => {}; window.srDeath = () => {};");
fs.writeFileSync('parcours.js', s);
