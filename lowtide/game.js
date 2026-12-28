// Low Tide's play and movement. Rules are in rules.js, drawing in look.js, sound in sound.js.
{
const $ = id => document.getElementById(id), L = LT, table = $('table'), PI = Math.PI, NAMES = ['ace', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'jack', 'queen', 'king'], SUIT = ['spades', 'hearts', 'clubs', 'diamonds'], say = c => `${NAMES[c % 13]} of ${SUIT[c / 13 | 0]}`, still = matchMedia('(prefers-reduced-motion: reduce)');
const cols = []; for (let i = 0; i < 7; i++) { const b = document.createElement('button'); b.className = 'col'; b.addEventListener('click', () => tapCol(i)); table.append(b); cols.push(b); }
// Saved on this device only; the game still works where saving is blocked. The Android app offers Phone for saving, vibration and the back gesture.
const app = window.Phone; let mem = {}; try { mem = JSON.parse((app ? app.load() : localStorage.getItem('lowtide')) || '{}'); } catch {} const keep = () => { try { const t = JSON.stringify(mem); app ? app.save(t) : localStorage.setItem('lowtide', t); } catch {} };
const openDialog = id => { $(id).showModal(); app?.dialog(true); };
// Each tab keeps its own game in progress. Older saves held only one.
mem.games ||= {}; if (mem.game && L.LEVELS[mem.game.level]) mem.games[mem.game.level] = mem.game; delete mem.game; mem.days ||= {};
const TABS = ['today', 'calm', 'normal', 'storm'], look = 'harbour';
let S, seed, tab = TABS.includes(mem.tab) ? mem.tab : 'today', level = tab === 'today' ? 'normal' : tab, day = '', past = [], undoRec = null, hand = [], moves = 0, time = 0, last = 0, replay = false, over = false, log = '', quiet = true, G = null, T = 0, z = 0;
const rec = () => (mem[level + 'Rec'] ||= { played: 0, won: 0, streak: 0, best: 0, time: 0 }), snd = new Sound(); snd.on = !mem.mute; snd.look = look;
const buzz = p => { if (!mem.mute && !quiet && app) app.buzz(String(p)); else if (!mem.mute && !quiet && navigator.userActivation?.hasBeenActive !== false) try { navigator.vibrate?.(p); } catch {} };
let view = null; try { view = new Look($('sea')); } catch (e) { $('nogl').hidden = false; console.warn(e.message); }

// ---- movement: every card has a place it is going to ----
const card = Array.from({ length: 52 }, (_, id) => ({ id, x: 0, y: 0, w: 1, h: 1, k: 1, rot: 0, up: 0, flip: 1, ring: 0, br: 1, z: 0, t: 1, dur: 1, wait: 0, to: null, from: null, zone: '', nudge: 0 }));
const tilt = c => (Math.sin(c * 12.9898) * 43758.5453 % 1) * .022, rip = new Float32Array(32), drops = [], hgt = new Float32Array(7), vel = new Float32Array(7), goal = new Float32Array(7), damp = new Float32Array(7); let rn = 0;
function send(c, zone, x, y, k, rot, flip, opt = {}) {
  const a = card[c]; if (a.zone === zone && a.to && Math.abs(a.to.x - x) + Math.abs(a.to.y - y) + Math.abs(a.to.k - k) < .01) return; const jump = opt.jump || still.matches || !a.to;
  a.zone = zone; a.to = { x, y, k, rot, flip }; a.from = { x: a.x, y: a.y, k: a.k, rot: a.rot, flip: a.flip }; a.t = jump ? 1 : 0; a.dur = opt.dur || .3; a.wait = opt.wait || 0; a.arc = opt.arc ?? 11; if (jump) Object.assign(a, a.to, { up: 0 });
}
const ripple = (x, y, s) => { rip.set([x, y, 0, s], rn * 4); rn = (rn + 1) % 8; };
function splash(x, y, w, n, v) { if (still.matches) return; for (let i = 0; i < n; i++) { const a = -PI / 2 + (Math.random() - .5) * 2.2, q = v * (.35 + Math.random()); drops.push({ x: x + (Math.random() - .5) * w, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, s: 2 + Math.random() * 4, life: .35 + Math.random() * .55, t: 0 }); } }
const cx = i => G.ox + G.x0 + i * (G.cw + G.gap) + G.cw / 2;

// ---- days: the daily deal follows the date on this device ----
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const dayNo = k => { const [y, m, d] = k.split('-').map(Number); return Date.UTC(y, m - 1, d) / 864e5; };
// Days solved in a row up to today. Today still to play does not break it.
function streak() { const has = new Set(Object.keys(mem.days).filter(k => mem.days[k].solved).map(dayNo)); let k = dayNo(today()), n = 0; if (!has.has(k)) k--; while (has.has(k)) { n++; k--; } return n; }

// ---- play ----
const sfx = (n, ...a) => { if (!quiet) snd[n](...a); }, many = (n, w) => `${n} ${w}${n === 1 ? '' : w === 'try' ? '' : 's'}`.replace(/(\d+) try$/, (m, k) => k === '1' ? m : k + ' tries');
function begin(s) {
  seed = s; S = L.deal(s, L.LEVELS[level]); hand = [S.top]; past = []; undoRec = null; log = ''; moves = time = last = 0; over = false; z = 0; $('end').hidden = true;
  if (G) for (const a of card) { a.zone = ''; a.to = null; send(a.id, 'pile', G.ox + G.px, G.oy + G.hy, G.k, 0, 1, { jump: true }); a.z = 0; } card[S.top].z = ++z; draw(true); if (!quiet) for (let i = 0; i < 5; i++) setTimeout(() => sfx('turn'), i * 110);
}
function start(same) {
  if (S && !over && moves > 3 && !replay) score(false); // walking away from a deal counts as a game played
  let s; if (tab === 'today') { day = today(); const l = LT_DEALS.daily; s = l[dayNo(day) % l.length]; replay = !!mem.days[day]?.solved; }
  else if (same) { s = seed; replay = true; } else { const list = LT_DEALS[level], q = mem[level + 'At'] ??= Math.random() * list.length | 0; mem[level + 'At'] = (q + 1) % list.length; s = list[q]; replay = false; }
  mem.games[tab] = null; keep(); begin(s);
}
// Opens a tab where it was left, by playing its saved moves again without sound or movement.
function open(t) {
  tab = t; level = t === 'today' ? 'normal' : t; mem.tab = t; S = null; const g = mem.games[t]; if (!g || t === 'today' && g.day !== today()) return start();
  const q = quiet; quiet = true; begin(g.seed); day = g.day || ''; const { time: was, replay: again } = g; for (const k of String(g.log)) k === 't' ? turn() : k === 'p' ? swap() : tapCol(k - 1); replay = again; time = was; last = 0; save(); draw(); quiet = q;
}
const save = () => { mem.games[tab] = { seed, level, log, time, replay, day }; keep(); };
const tick = k => { const n = Date.now(); if (last) time += Math.min(20000, n - last); last = n; if (k !== 't') past.push({ S: L.copy(S), hand: hand.slice(), log, moves }); else past = []; moves++; log += k; save(); }; // a long break counts as 20 seconds
function toHand(c) { hand.push(c); card[c].z = ++z; }
function tapCol(i) {
  if (over) return; if (!L.plays(S).includes(i)) { if (S.cols[i].length) { card[S.cols[i].at(-1)].nudge = 1; sfx('no'); if (S.wet[i] && G) ripple(cx(i), G.oy + G.boardH * .4, .5); } return; }
  tick(i + 1); const f = L.play(S, i); toHand(S.top); sfx('play', S.run); buzz(8); if (f >= 0) { sfx('drain'); buzz([12, 40, 12]); if (G) { ripple(cx(f), G.oy + G.boardH * .5, 1.2); splash(cx(f), G.oy + G.boardH - 40, G.cw, quiet ? 0 : 16, 120); } } after();
}
function turn() {
  if (over || !S.stock.length) return; tick('t'); const f = L.draw(S); toHand(S.top); sfx('turn'); if (f >= 0) { sfx('flood'); buzz([30, 30, 60]); if (G && !quiet) for (let k = 0; k < 4; k++) setTimeout(() => { if (G) { ripple(cx(f), G.oy + G.boardH - G.low - k * G.boardH * .24, 1); splash(cx(f), G.oy + G.boardH - G.low - k * G.boardH * .24, G.cw, 12, 170); } }, k * 110); } after();
}
function swap() { if (over) return; tick('p'); hand.pop(); card[S.top].z = ++z; L.swap(S); toHand(S.top); sfx('swap'); buzz(6); after(); }
// Goes back one step, as far as the last turned card: taking a turn back would show what is in the pile.
function undo() {
  if (!past.length || L.won(S)) return; if (over) { over = false; $('end').hidden = true; if (undoRec) { const u = JSON.parse(undoRec); if (tab === 'today') { if (u.day) mem.days[day] = u.day; else delete mem.days[day]; } else mem[level + 'Rec'] = u.rec; } undoRec = null; }
  const p = past.pop(); S = p.S; hand = p.hand; log = p.log; moves = p.moves; hand.forEach(c => { card[c].z = ++z; }); save(); sfx('swap'); buzz(6); draw();
}
function after() { draw(); if (L.won(S)) finish(true); else if (L.lost(S)) finish(false); }
// Returns true when a win beats the best score so far.
function score(win) {
  const n = L.score(S), run = best(); if (tab === 'today') { const d = mem.days[day] ||= { tries: 0, solved: false, score: 0 }; d.tries++; if (win) { d.solved = true; d.score = n; mem.bestDaily = Math.max(mem.bestDaily || 0, streak()); } keep(); return false; }
  const r = rec(), top = win && n > (r.score || 0); r.played++; r.time += time; r.run = Math.max(r.run || 0, run); if (win) { r.won++; r.streak++; r.best = Math.max(r.best, r.streak); r.fast = Math.min(r.fast || 1e9, time); if (top) r.score = n; } else r.streak = 0; keep(); return top && r.won > 1;
}
// The longest run of this game, read from its moves.
const best = () => log.split('t').reduce((m, q) => Math.max(m, q.replace(/p/g, '').length), 0);
const clock = ms => `${ms / 60000 | 0}:${String((ms / 1000 | 0) % 60).padStart(2, '0')}`;
function finish(win) {
  over = true; undoRec = replay ? null : JSON.stringify({ day: mem.days[day], rec: tab === 'today' ? null : rec() }); mem.games[tab] = null; const top = !replay && score(win); keep(); draw(); const n = L.left(S), id = S, pts = L.score(S).toLocaleString('en-GB'), daily = tab === 'today', d = mem.days[day];
  $('endh').textContent = win ? daily ? 'Solved' : 'All clear' : n <= 5 ? `So close: ${n} left` : `${n} cards left`;
  $('endp').textContent = win ? daily ? `${pts} points${replay ? '' : `, ${many(d.tries, 'try')}`}. Streak: ${many(streak(), 'day')}. New deal tomorrow.` : `${pts} points${top ? ', your best yet' : ''}, in ${clock(time)}${!replay && rec().streak > 1 ? `. ${rec().streak} wins in a row` : ''}.` : (S.stock.length ? 'The tide took every column you had left.' : 'The pile ran out.') + ' This deal can be won.';
  const b = win ? daily ? [['again', 'Play again'], ['free', 'Free play']] : [['same', 'Same deal'], ['next', 'New deal']] : [...(past.length ? [['undo', 'Undo']] : []), ...(daily ? [['free', 'Free play'], ['again', 'Try again']] : [['same', 'Same deal'], ['next', 'New deal']])];
  $('endb').replaceChildren(...b.map(([k, t], i) => { const e = document.createElement('button'); e.dataset.a = k; e.textContent = t; if (i === b.length - 1) e.className = 'main'; return e; }));
  if (win) { sfx('win'); buzz([20, 60, 20, 60, 50]); if (G) for (let i = 0; i < 7; i++) setTimeout(() => { if (S === id && G) { ripple(cx(i), G.oy + G.boardH - 20, 1.6); splash(cx(i), G.oy + G.boardH - 20, G.cw, 22, 330); } }, 200 + i * 90); } else { sfx('lose'); buzz(90); }
  setTimeout(() => { if (S === id && over) $('end').hidden = false; }, win ? 1100 : 1300);
}
function results() {
  const k = dayNo(today()), n = streak(), d = mem.days[today()]; $('dayline').textContent = `${d?.solved ? `Today: solved in ${many(d.tries, 'try')}, ${d.score.toLocaleString('en-GB')} points.` : d ? `Today: ${many(d.tries, 'try')} so far.` : 'Today: not played yet.'} Streak: ${many(n, 'day')}, best ${Math.max(n, mem.bestDaily || 0)}.`;
  $('week').replaceChildren(...Array.from({ length: 7 }, (_, i) => { const t = new Date((k - 6 + i) * 864e5), q = mem.days[t.toISOString().slice(0, 10)], e = document.createElement('li'); e.className = q?.solved ? 'won' : q ? 'tried' : ''; e.textContent = t.toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'UTC' }); const m = document.createElement('span'); m.textContent = q?.solved ? 'Won' : q ? 'Tried' : '–'; e.append(m); return e; }));
  const L3 = ['calm', 'normal', 'storm'].map(l => mem[l + 'Rec'] || {}), row = (t, f) => { const e = document.createElement('tr'); [t, ...L3.map(f)].forEach((v, i) => { const c = document.createElement(i ? 'td' : 'th'); c.textContent = v; e.append(c); }); return e; };
  $('table3').replaceChildren(row('Won / played', r => `${r.won || 0} / ${r.played || 0}`), row('Streak', r => r.streak || 0), row('Best streak', r => r.best || 0), row('Best score', r => (r.score || 0).toLocaleString('en-GB')), row('Longest run', r => r.run || 0), row('Fastest win', r => r.fast ? clock(r.fast) : '–')); openDialog('scores');
}

// ---- places on the screen, in page pixels ----
function layout() {
  const W = table.clientWidth, H = table.clientHeight, gap = Math.max(4, W * .013), k = 1.3, low = 20; let cw = (W - gap * 6) / 7; cw = Math.min(cw, (H - 96) / 7.4); const ch = cw * 1.4, x0 = (W - cw * 7 - gap * 6) / 2, boardH = H - ch * k - 72, off = Math.min(cw * 1.2, (boardH - ch - low - 30) / 4), r = table.getBoundingClientRect(), s = $('sea').getBoundingClientRect(), w = cw * k;
  G = { buoy: G ? G.buoy : -1, W, H, cw, ch, gap, x0, k, off, boardH, low, ox: r.left - s.left, oy: r.top - s.top, by: boardH + 40, hx: W / 2, px: W * .17, qx: W * .83 }; G.hy = G.by + ch * k / 2; G.rise = Math.max(24, boardH - 4 - off * 4 - ch - low - 26);
  const at = (e, x, y, ww, hh) => { Object.assign(e.style, { left: x + 'px', top: y + 'px', width: ww + 'px', height: hh + 'px' }); }; at($('pile'), G.px - w / 2 - 8, G.by - 6, w + 16, ch * k + 32); at($('pocket'), G.qx - w / 2 - 8, G.by - 6, w + 16, ch * k + 32); [['pilet', G.px], ['handt', G.hx], ['pockett', G.qx]].forEach(([i, x]) => { $(i).style.left = x + 'px'; $(i).style.top = G.by + ch * k + 5 + 'px'; }); $('line').style.top = boardH + 9 + 'px'; $('end').style.minHeight = H - boardH - 4 + 'px'; $('undo').style.top = boardH + 1 + 'px'; cols.forEach((b, i) => at(b, x0 + i * (cw + gap) - gap / 2, 0, cw + gap, boardH));
  if (view) view.size(s.width, s.height, [G.ox + x0 - gap / 2, cw + gap, G.oy + boardH]);
}
function draw(deal) {
  if (!G) return; const ok = over ? [] : L.plays(S), b = L.buoy(S), every = S.o.every, set = new Set(ok.map(i => S.cols[i].at(-1))); for (const a of card) a.ring = 0; const jump = { jump: quiet }; let n = 0;
  if (deal) for (let j = 0; j < 5; j++) for (let i = 0; i < 7; i++) card[S.cols[i][j]].wait = n++ * .016;
  S.cols.forEach((col, i) => col.forEach((c, j) => { const a = card[c], w = a.wait; send(c, 'col', cx(i), G.oy + 4 + j * G.off + G.ch / 2, 1, tilt(c), 0, deal ? { wait: w, dur: .32, jump: quiet } : jump); a.z = j; if (set.has(c)) a.ring = 1; }));
  S.stock.forEach((c, i) => { const d = Math.min(i, 9) * .5; send(c, 'pile', G.ox + G.px - d * .5, G.oy + G.hy - d, G.k, tilt(c) * .5, 1, { jump: true }); card[c].z = i; }); hand.forEach((c, i) => send(c, 'hand', G.ox + G.hx, G.oy + G.hy, G.k, i === hand.length - 1 ? 0 : tilt(c) * 3, 0, { dur: deal ? .4 : .3, arc: 14, jump: quiet, wait: deal ? .62 : 0 })); send(S.pocket, 'pocket', G.ox + G.qx, G.oy + G.hy, G.k, 0, 0, { dur: deal ? .4 : .26, arc: 14, jump: quiet, wait: deal ? .7 : 0 }); if (!over && !ok.length && L.swapHelps(S)) card[S.pocket].ring = 1;
  const lostAll = over && !L.won(S); S.cols.forEach((col, i) => { const wet = S.wet[i] && col.length; goal[i] = lostAll || wet ? G.boardH + 3 : i === b ? G.low + S.clock / (every - 1) * G.rise : G.low; if (quiet || still.matches) { hgt[i] = goal[i]; vel[i] = 0; }
    cols[i].setAttribute('aria-label', `Column ${i + 1}: ${col.length ? `${say(col.at(-1))}, ${col.length} card${col.length > 1 ? 's' : ''}${wet ? ', flooded' : ok.includes(i) ? ', can be played' : ''}` : 'empty'}`); });
  G.buoy = b >= 0 && S.stock.length && !over ? b : -1; const held = S.run >= S.o.calm, k = every - S.clock, line = $('line'); line.className = !S.stock.length ? '' : held ? 'held' : k === 1 ? 'near' : ''; line.textContent = over ? '' : !S.stock.length ? 'Last card: no more turns' : held ? `Run of ${S.run}: the tide waits` : k === 1 ? 'The next turn floods a column' : `Tide floods in ${k} turns`; $('undo').disabled = over || !past.length;
  $('pilet').textContent = S.stock.length ? `Pile: ${S.stock.length}` : 'Empty'; $('pile').setAttribute('aria-label', `Turn a card, ${S.stock.length} left`); $('pocket').setAttribute('aria-label', `Swap with pocket: ${say(S.pocket)}`); $('now').textContent = `Your card: ${say(S.top)}`;
  $('left').textContent = `${L.left(S)} to clear`; $('stats').textContent = `Score ${L.score(S).toLocaleString('en-GB')}`; $('tabs').querySelectorAll('button').forEach(q => q.setAttribute('aria-pressed', q.dataset.t === tab));
}

// ---- every frame ----
const ease = t => 1 - Math.pow(1 - t, 3); // A phone that can't keep up gets a smaller picture, but only if that really makes it faster.
let since = 0, before = 0, sharp = true; function resize(k, was) { view.q = Math.min(1, (view.q || 1) * k); before = was || 0; since = frames; layout(); const o = quiet; quiet = true; draw(); quiet = o; }
let was = 0, slow = 16, touched = 0, skip = false, frames = 0;
function step(dt) {
  T += still.matches ? 0 : dt; const low = [], top = [];
  for (const a of card) { if (!a.to) continue; if (a.wait > 0) a.wait -= dt; else if (a.t < 1) { a.t = Math.min(1, a.t + dt / a.dur); const e = ease(a.t), f = a.from, o = a.to; a.x = f.x + (o.x - f.x) * e; a.y = f.y + (o.y - f.y) * e; a.k = f.k + (o.k - f.k) * e; a.rot = f.rot + (o.rot - f.rot) * e + Math.sin(a.t * PI) * .10 * Math.sign(o.x - f.x); a.flip = f.flip + (o.flip - f.flip) * Math.min(1, a.t * 1.5); a.up = Math.sin(a.t * PI) * a.arc; if (a.t === 1) { a.up = 0; a.land = 1; } }
    a.nudge = Math.max(0, a.nudge - dt * 4); a.land = Math.max(0, (a.land || 0) - dt * 5); }
  for (const a of card) { if (!a.to) continue; const s = a.k * (1 + a.up * .008); a.w = G.cw * s; a.h = G.ch * s; const c = a.nudge ? { ...a, x: a.x + Math.sin(a.nudge * 22) * 4 * a.nudge } : a; if (a.zone === 'col' && a.t === 1) low.push(c); else if (a.zone === 'pile') { if (a.z >= S.stock.length - 9) top.push(c); } else if (a.zone === 'hand') { if (a.t < 1 || a.z > z - 5) top.push(c); } else top.push(c); }
  low.sort((a, b) => a.z - b.z); const rank = a => (a.t < 1 ? 1000 : 0) + (a.zone === 'pile' ? 0 : a.zone === 'pocket' ? 1 : a.zone === 'hand' ? 10 : 0) + a.z; top.sort((a, b) => rank(a) - rank(b));
  for (let i = 0; i < 7; i++) { vel[i] += ((goal[i] - hgt[i]) * 26 - vel[i] * 8.2) * dt; hgt[i] += vel[i] * dt; damp[i] = Math.max(hgt[i], damp[i] - dt * 55); }
  for (let i = 0; i < 8; i++) { rip[i * 4 + 2] += dt; if (rip[i * 4 + 2] > 2.2) rip[i * 4 + 3] = 0; } for (let i = drops.length; i--;) { const d = drops[i]; d.t += dt; if (d.t > d.life) { drops.splice(i, 1); continue; } d.vy += 620 * dt; d.x += d.vx * dt; d.y += d.vy * dt; }
  const swell = still.matches ? 0 : 1, h = hgt.map((v, i) => v + swell * Math.sin(T * 1.25 + i * .55) * 2.6), b = G.buoy; view.frame({ t: T, low, top, h, wet: damp, base: G.low - 2 + swell * Math.sin(T * 1.1) * 1.5, rip, drops, buoy: b >= 0 ? [cx(b), G.oy + G.boardH - h[b] + 11] : null });
}
// Nothing moving but the water: it drifts slowly, so half the pictures are enough and the phone stays cooler.
const restful = now => now - touched > 1200 && !drops.length && card.every(a => a.t === 1 && !(a.wait > 0) && !a.nudge) && hgt.every((h, i) => Math.abs(goal[i] - h) < .5 && Math.abs(vel[i]) < 2 && damp[i] - h < .5);
let halved = false; function loop(now) { requestAnimationFrame(loop); if (!view || !view.name || !G) return; const idle = now - touched > 25000; const half = idle || still.matches || restful(now), fair = !half && !halved; if (half) { skip = !skip; if (skip) return; } halved = half; const gap = now - was; was = now; frames++; step(Math.min(.04, gap / 1000)); if (fair && gap < 200 && !document.hidden) { slow += (gap - slow) * .03; if (frames > since + 200 && sharp) { if (slow > 21 && !before) resize(.8, slow); else if (before) { if (slow > before * .87) { resize(1.25); sharp = false; } else if (slow > 21 && view.q > .6) resize(.8, slow); else before = 0; } } } }

// ---- controls ----
const ACT = { undo, same: () => start(true), next: () => start(), again: () => start(), free: () => open('normal') };
$('pile').addEventListener('click', turn); $('pocket').addEventListener('click', swap); $('undo').addEventListener('click', undo); $('endb').addEventListener('click', e => ACT[e.target.dataset.a]?.()); $('help').addEventListener('click', () => openDialog('rules')); $('stat').addEventListener('click', results); document.querySelectorAll('dialog .main').forEach(b => b.addEventListener('click', () => b.closest('dialog').close()));
document.querySelectorAll('dialog').forEach(d => d.addEventListener('close', () => app?.dialog(false)));
$('tabs').addEventListener('click', e => { const t = e.target.dataset.t; if (t && t !== tab) open(t); });
const loud = () => { $('sound').setAttribute('aria-pressed', !mem.mute); $('sound').setAttribute('aria-label', mem.mute ? 'Sound is off' : 'Sound is on'); $('waves').style.display = mem.mute ? 'none' : ''; $('cross').style.display = mem.mute ? '' : 'none'; }; $('sound').addEventListener('click', () => { mem.mute = !mem.mute; keep(); snd.mute(mem.mute); loud(); });
addEventListener('pointerdown', () => { touched = performance.now(); snd.wake(); }, true); addEventListener('click', () => snd.wake(), true); // touch screens only allow sound once the finger lifts
// A new day while the game was out of sight: move on, unless a daily game is under way.
const wakeUp = () => { if (tab === 'today' && day && day !== today() && (over || !moves)) { S = null; start(); } };
document.addEventListener('visibilitychange', () => { if (snd.x) document.hidden || mem.mute ? snd.x.suspend() : snd.x.resume(); if (!document.hidden) wakeUp(); });
addEventListener('keydown', e => { touched = performance.now(); snd.wake(); if (document.querySelector('dialog[open]') || e.ctrlKey || e.metaKey || e.altKey) return; if (e.key >= '1' && e.key <= '7') tapCol(e.key - 1); else if (e.key === 'p') swap(); else if (e.key === 't') turn(); else if (e.key === 'u') undo(); });
layout(); open(tab);
new ResizeObserver(() => { const q = quiet; quiet = true; layout(); draw(); quiet = q; }).observe(table); $('sea').addEventListener('webglcontextlost', () => location.reload()); // the game in progress is saved
loud(); (view ? view.set(look) : Promise.resolve()).then(() => { quiet = false; if (!moves && !over) begin(seed); }); if (!mem.seen) { mem.seen = 1; keep(); openDialog('rules'); } requestAnimationFrame(loop);
window.LTG = { get s() { return S; }, get seed() { return seed; }, get rec() { return rec(); }, get G() { return G; }, get mem() { return mem; }, get tab() { return tab; }, get past() { return past; }, card, cols, view, step, snd, streak, wakeUp };
}
