// Computer players for Low Tide. node deals.js <deals> [file holding a list of rule changes] [first deal]   Six workers.
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const L = require('../lowtide/rules.js'), SWAP = 99;
const key = s => [s.top % 13, s.pocket % 13, Math.min(s.run, s.o.calm), s.clock, s.next, s.stock.length, s.cols.map((c, i) => c.length + (s.wet[i] ? 'w' : '')).join()].join('|');
const step = (s, m) => m === SWAP ? L.swap(s) : L.play(s, m);

// Every position reachable without turning a card, each with the steps to it.
function reachRun(s, cap = 4000) {
  const seen = new Set([key(s)]), out = [{ s, path: [] }];
  for (let k = 0; k < out.length && out.length < cap; k++) { const { s: a, path } = out[k]; for (const m of L.canSwap(a) ? [...L.plays(a), SWAP] : L.plays(a)) { const b = L.copy(a); step(b, m); const q = key(b); if (!seen.has(q)) { seen.add(q); out.push({ s: b, path: [...path, m] }); } } }
  return out;
}
// How good a position looks to someone who counts which cards have not been seen. The order of the stock is never used.
function worth(s) {
  if (L.won(s)) return 1e6; const b = L.buoy(s); if (!s.stock.length || b < 0) return -1e5 - L.left(s) * 100;
  const n = new Array(13).fill(0); for (const c of s.stock) n[c % 13]++;
  let mob = 0, bury = 0; const tops = []; s.cols.forEach((c, i) => { if (!c.length) return; if (s.wet[i]) bury += c.length; else if (i === b) bury += c.length * .8; else tops.push(c[c.length - 1], ...(c.length > 1 ? [c[c.length - 2]] : [])); });
  for (let r = 0; r < 13; r++) if (n[r]) { let h = 0; for (const t of tops) if (L.fits(t, r, s.o.wrap)) h++; mob += n[r] / s.stock.length * (h ? 1 + .3 * Math.min(h, 3) : 0); }
  const dry = s.cols.filter((c, i) => c.length && !s.wet[i]).length; return -L.left(s) * 10 - bury * 2.2 + mob * 9 + dry * 1.5 + s.cols.filter(c => !c.length).length * 2;
}
const best = list => { let b = null, v = -1e18; for (const q of list) { const w = worth(q.s); if (w > v) { v = w; b = q; } } return b; }, orNull = p => p.length ? p : null;
const PLAYERS = {
  careless: (s, r) => { const p = L.plays(s); return p.length ? [p[r() * p.length | 0]] : L.swapHelps(s) ? [SWAP] : null; },
  greedy: s => { let b = [], v = 0; for (const q of reachRun(s)) { const n = L.left(s) - L.left(q.s); if (n > v) { v = n; b = q.path; } } return orNull(b); }, // always the longest run
  careful: s => orNull(best(reachRun(s)).path),
  // Plays each promising position out several times with the unseen cards in a random order, and keeps the best.
  thinker: (s, r) => {
    const all = reachRun(s, 1500).map(q => ({ ...q, w: worth(q.s) })).sort((a, b) => b.w - a.w).slice(0, 6); if (all[0].w >= 1e6 || all.length === 1) return orNull(all[0].path);
    const decks = Array.from({ length: 14 }, () => { const d = s.stock.slice().sort((a, b) => a - b); for (let i = d.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [d[i], d[j]] = [d[j], d[i]]; } return d; }); // sorted first, so the real order cannot leak
    let b = null, v = -1e18; for (const q of all) { let t = q.w * 1e-4; for (const d of decks) { let a = L.copy(q.s); a.stock = d; while (a.stock.length) { L.draw(a); a = L.copy(best(reachRun(a, 60)).s); if (L.won(a) || L.lost(a)) break; } t += L.won(a) ? 1 : -L.left(a) * .012; } if (t > v) { v = t; b = q.path; } } return orNull(b);
  } };
function game(seed, opt, who) {
  const s = L.deal(seed, opt), r = L.rng(seed ^ 77), g = { taps: 0, choice: 0, swaps: 0, floods: 0, drains: 0 }; let had = 52; check(s, seed, had);
  while (!L.won(s) && !L.lost(s)) {
    const path = PLAYERS[who](s, r);
    if (path) for (const m of path) { if (m === SWAP) g.swaps++; else { if (L.plays(s).length > 1) g.choice++; if (!L.plays(s).includes(m)) throw new Error('illegal ' + seed); had--; } if (step(s, m) >= 0) g.drains++; g.taps++; check(s, seed, had); }
    else { if (!s.stock.length) break; if (L.draw(s) >= 0) g.floods++; had--; g.taps++; check(s, seed, had); }
    if (g.taps > 200) throw new Error('endless ' + seed);
  }
  g.won = L.won(s); g.left = L.left(s); g.drowned = !g.won && s.stock.length > 0; return g;
}
// Every card is in one place only, and exactly one leaves play with each card played or turned.
function check(s, seed, had) { const all = [...s.cols.flat(), ...s.stock, s.top, ...(s.pocket >= 0 ? [s.pocket] : [])]; if (new Set(all).size !== all.length || all.length !== had) throw new Error('bad cards ' + seed); }
// Sees every card. Returns the steps of a win ('d' turns a card), or null if it finds none: a null deal may still be winnable.
function solve(seed, opt, width) {
  let at = [{ s: L.deal(seed, opt), way: [] }]; for (;;) { const seen = new Map(); for (const a of at) for (const q of reachRun(a.s, 400)) { const way = () => [...a.way, ...q.path]; if (L.won(q.s)) return way(); if (q.s.stock.length && L.buoy(q.s) >= 0) { const k = key(q.s); if (!seen.has(k)) seen.set(k, { s: q.s, way }); } } if (!seen.size) return null;
    at = [...seen.values()].map(q => [worth(q.s), q]).sort((a, b) => b[0] - a[0]).slice(0, width).map(([, q]) => { const b = L.copy(q.s); L.draw(b); return { s: b, way: [...q.way(), 'd'] }; }); }
}
module.exports = { game, solve, step, PLAYERS, reachRun, worth, key };
if (isMainThread && require.main === module) {
  const n = +process.argv[2] || 100, sets = process.argv[3] ? JSON.parse(require('fs').readFileSync(process.argv[3], 'utf8')) : [{}], first = +process.argv[4] || 0, jobs = [], sum = sets.map(() => ({})), t0 = Date.now(); let busy = 0;
  sets.forEach((o, k) => { for (let p = 0; p < 6; p++) jobs.push({ k, o, from: first + (n * p / 6 | 0), to: first + (n * (p + 1) / 6 | 0) }); });
  const more = () => { if (!jobs.length) { if (!busy) end(); return; } busy++; const w = new Worker(__filename, { workerData: jobs.shift() }); w.on('message', ({ k, r }) => { for (const q in r) sum[k][q] = (sum[k][q] || 0) + r[q]; }); w.on('error', e => { console.log('ERROR', e.message); process.exitCode = 1; }); w.on('exit', () => { busy--; more(); }); };
  const end = () => { sets.forEach((o, k) => { const s = sum[k], pc = (a, b = s.n) => (100 * a / b).toFixed(1) + '%', av = a => (a / s.n).toFixed(1); console.log(`${JSON.stringify(o)}  careless ${pc(s.careless)}, greedy ${pc(s.greedy)}, careful ${pc(s.careful)}, thinker ${pc(s.thinker)} | known winnable ${pc(s.can)}; of those: greedy ${pc(s.greedyCan, s.can)}, careful ${pc(s.carefulCan, s.can)}, thinker ${pc(s.thinkerCan, s.can)} | thinker: taps ${av(s.taps)}, real choices ${av(s.choice)}, swaps ${av(s.swaps)}, floods ${av(s.floods)}, drains ${av(s.drains)}, near misses ${pc(s.near)}, lost to the tide ${pc(s.drowned)}`); }); console.log(`${n} deals each from ${first}, ${((Date.now() - t0) / 1000).toFixed(0)} s`); };
  for (let i = 0; i < 6; i++) more();
} else if (!isMainThread && workerData.o) {
  const { k, o, from, to } = workerData, r = {}, add = (q, v) => r[q] = (r[q] || 0) + +v;
  for (let i = from; i < to; i++) { const seed = i * 7919 + 1; add('n', 1); let can = !!solve(seed, o, 60); const w = {}; for (const who of Object.keys(PLAYERS)) { const g = game(seed, o, who); w[who] = g.won; can = can || g.won; add(who, g.won); if (who === 'thinker') { for (const q of ['taps', 'choice', 'swaps', 'floods', 'drains', 'drowned']) add(q, g[q]); add('near', !g.won && g.left <= 5); } } add('can', can); for (const who in w) add(who + 'Can', can && w[who]); }
  parentPort.postMessage({ k, r });
}
