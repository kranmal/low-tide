// Low Tide rules. No page or drawing code. A card is 0..51: rank = card % 13 (0 ace, 12 king), suit = card / 13 | 0.
(function (root) {
'use strict';
// every: the tide comes in on every nth turned card that counts. calm: after a run this long the next turn does not count (0: off).
// drain: emptying a column frees the fullest flooded one. pocket: one card held aside. wrap: ace and king are neighbours.
const BASE = { cols: 7, deep: 5, every: 3, calm: 2, drain: true, pocket: true, wrap: true };
const LEVELS = { calm: { every: 4 }, normal: { every: 3 }, storm: { every: 2 } };
const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
function deal(seed, opt = {}) {
  const o = { ...BASE, ...opt }, r = rng(seed), d = Array.from({ length: 52 }, (_, i) => i); for (let i = 51; i > 0; i--) { const j = r() * (i + 1) | 0; [d[i], d[j]] = [d[j], d[i]]; }
  const cols = Array.from({ length: o.cols }, () => d.splice(0, o.deep)), top = d.pop(), pocket = o.pocket ? d.pop() : -1;
  return { o, cols, wet: cols.map(() => false), top, pocket, stock: d, run: 0, next: 0, clock: 0, pts: 0 };
}
const copy = s => ({ ...s, cols: s.cols.map(c => c.slice()), wet: s.wet.slice() }); // the stock is never changed in place
const fits = (a, b, wrap) => { const d = Math.abs(a % 13 - b % 13); return d === 1 || wrap && d === 12; };
const left = s => s.cols.reduce((n, c) => n + c.length, 0);
const open = (s, i) => s.cols[i].length > 0 && !s.wet[i];
// The buoy marks the column the tide takes next: the first dry one with cards from here on, going round.
function buoy(s) { for (let k = 0; k < s.cols.length; k++) { const i = (s.next + k) % s.cols.length; if (open(s, i)) return i; } return -1; }
function flood(s) { const i = buoy(s); if (i >= 0) { s.wet[i] = true; s.next = (i + 1) % s.cols.length; } return i; }
const plays = s => s.cols.map((c, i) => i).filter(i => open(s, i) && fits(s.cols[i][s.cols[i].length - 1], s.top, s.o.wrap));
// Returns the column that drained, or -1.
function play(s, i) {
  s.top = s.cols[i].pop(); s.run++; s.pts += 10 * s.run; if (!s.o.drain || s.cols[i].length) return -1;
  let f = -1; s.cols.forEach((c, k) => { if (s.wet[k] && c.length && (f < 0 || c.length > s.cols[f].length)) f = k; }); if (f >= 0) s.wet[f] = false; return f;
}
// Returns the column that flooded, or -1.
function draw(s) { if (!s.stock.length) return -1; s.top = s.stock[s.stock.length - 1]; s.stock = s.stock.slice(0, -1); const held = s.o.calm && s.run >= s.o.calm; s.run = 0; if (held) return -1; s.clock = (s.clock + 1) % s.o.every; return s.clock ? -1 : flood(s); }
const canSwap = s => s.pocket >= 0;
function swap(s) { const c = s.top; s.top = s.pocket; s.pocket = c; } // the run carries on
const swapHelps = s => { if (!canSwap(s)) return false; swap(s); const n = plays(s).length; swap(s); return n > 0; };
const won = s => left(s) === 0;
// Each card scores ten times its place in the run. A win adds 100 for every card still in the pile.
const score = s => s.pts + (won(s) ? 100 * s.stock.length : 0);
// Lost: nothing to play, and no card left to turn, or every column that still has cards is under water.
const lost = s => !won(s) && !plays(s).length && !swapHelps(s) && (!s.stock.length || buoy(s) < 0);
const api = { BASE, LEVELS, rng, deal, copy, fits, left, buoy, plays, play, draw, canSwap, swap, swapHelps, won, lost, score };
if (typeof module === 'object') module.exports = api; else root.LT = api;
})(this);
