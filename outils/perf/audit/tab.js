const fs = require('fs');
for(const f of ['res_1280.txt', 'res_2560gpu.txt']){
  console.log('## ' + f);
  let row = null, heap = [];
  for(const l of fs.readFileSync(f, 'utf8').split('\n')){
    if(l.startsWith('== ')){ if(row) console.log(row + ` ${heap[0]} → ${heap[heap.length - 1]} |`); row = '| ' + l.slice(3).split(' (canvas')[0] + ' |'; heap = []; }
    const m = l.match(/step ([\d.]+) \| render js ([\d.]+) \| render\+flush ([\d.]+)/);
    if(m) row += ` ${m[1]} / ${m[2]} / ${m[3]} |`;
    const h = l.match(/heapMB=([\d.]+)/); if(h) heap.push(h[1]);
  }
  console.log(row + ` ${heap[0]} → ${heap[heap.length - 1]} |`);
}
