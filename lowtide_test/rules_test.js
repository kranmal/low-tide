// Checks each rule by hand-made positions, that wins can be replayed, and that no player peeks at the stock.
const A = require('assert'), L = require('../lowtide/rules.js'), T = require('./deals.js');
const pos = (cols, top, more = {}) => ({ o: { ...L.BASE }, cols, wet: cols.map(() => false), top, pocket: 30, stock: [1, 2, 3, 4, 5, 6], run: 0, next: 0, clock: 0, ...more });
// One higher or lower, any suit, ace next to king
A(L.fits(0, 14, true) && L.fits(0, 12, true) && L.fits(25, 13, true) && !L.fits(0, 13, true) && !L.fits(0, 2, true) && !L.fits(0, 12, false));
// Tide: comes on the third turn that counts, then moves along
let s = pos([[7], [8], [9]], 20); A.deepEqual([L.draw(s), L.draw(s), L.draw(s), L.draw(s), L.draw(s), L.draw(s)], [-1, -1, 0, -1, -1, 1]); A.deepEqual(s.wet, [true, true, false]);
// A run of two stops the clock for one turn; a run of one does not
s = pos([[7, 20, 19], [8]], 18, { clock: 2 }); L.play(s, 0); L.play(s, 0); A.equal(L.draw(s), -1); A.equal(s.clock, 2); A.equal(L.draw(s), 0);
s = pos([[7, 19], [8]], 18, { clock: 2 }); L.play(s, 0); A.equal(L.draw(s), 0);
// A flooded column cannot be played; emptying one drains the fullest flooded one
s = pos([[7], [8, 9], [1, 2, 3]], 6, { wet: [false, true, true] }); A.deepEqual(L.plays(s), [0]); A.equal(L.play(s, 0), 2); A.deepEqual(s.wet, [false, true, false]);
// Swapping keeps the run and can save a lost-looking position
s = pos([[7]], 0, { stock: [], pocket: 8, run: 3 }); A(!L.plays(s).length && L.swapHelps(s) && !L.lost(s)); L.swap(s); A(s.top === 8 && s.pocket === 0 && s.run === 3); L.play(s, 0); A(L.won(s) && !L.lost(s));
A(L.lost(pos([[7]], 0, { stock: [], pocket: 0 }))); A(L.lost(pos([[7]], 0, { wet: [true], pocket: 0 })));
// Same number, same deal
A.deepEqual(L.deal(5), L.deal(5)); A.notDeepEqual(L.deal(5).cols, L.deal(6).cols);
// Wins found by the solver really are wins when replayed
let wins = 0; for (let i = 0; i < 40; i++) { const way = T.solve(9e6 + i, {}, 40); if (!way) continue; const g = L.deal(9e6 + i); for (const m of way) { if (m === 'd') L.draw(g); else { if (m !== 99) A(L.plays(g).includes(m)); T.step(g, m); } } A(L.won(g)); wins++; }
// Reordering the unseen cards must not change any player's decision
let same = 0; for (let i = 0; i < 40; i++) { const a = L.deal(8e6 + i), b = L.copy(a); b.stock = a.stock.slice().reverse(); for (const who in T.PLAYERS) { A.deepEqual(T.PLAYERS[who](a, L.rng(i)), T.PLAYERS[who](b, L.rng(i)), who); same++; } }
console.log(`rules right; ${wins} solver wins replayed; ${same} decisions unchanged when the unseen cards are reordered`);
