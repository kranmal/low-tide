// Writes lowtide/deals.js: deals for each level whose win was found and then replayed. node pick.js <how many>
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads'), fs = require('fs'), path = require('path');
const L = require('../lowtide/rules.js'), T = require('./deals.js');
const optOf = name => L.LEVELS[name === 'daily' ? 'normal' : name]; // the daily deal is played on Normal
if (isMainThread) {
  const n = +process.argv[2] || 300, out = {}, names = [...Object.keys(L.LEVELS), 'daily']; let done = 0;
  names.forEach((name, k) => new Worker(__filename, { workerData: { name, n: name === 'daily' ? 730 : n, from: 20000000 + k * 1000000 } }).on('message', m => { out[name] = m.seeds; console.log(`${name}: ${m.seeds.length} deals from ${m.tried} tried`); if (++done === names.length) fs.writeFileSync(path.join(__dirname, '../lowtide/deals.js'), '// Deals with a known win, for each level. Made by lowtide_test/pick.js.\nconst LT_DEALS = ' + JSON.stringify(Object.fromEntries(names.map(q => [q, out[q]]))) + ';\n'); }).on('error', e => { console.log('ERROR', e.message); process.exitCode = 1; }));
} else {
  const { name, n, from } = workerData, opt = optOf(name), seeds = []; let tried = 0;
  while (seeds.length < n) { const seed = from + tried++, way = T.solve(seed, opt, 60); if (!way) continue; const g = L.deal(seed, opt); for (const m of way) { if (m === 'd') L.draw(g); else { if (m !== 99 && !L.plays(g).includes(m)) throw new Error('illegal ' + seed); T.step(g, m); } } if (!L.won(g)) throw new Error('not a win ' + seed); seeds.push(seed); }
  parentPort.postMessage({ name, seeds, tried });
}
