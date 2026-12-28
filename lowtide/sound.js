// All of Low Tide's sound, made in code: the sea, and a note for each card that climbs as a run grows.
(function (root) {
'use strict';
const KEY = { beach: { base: 261.63, steps: [0, 2, 4, 7, 9], sea: 620, room: .22 }, night: { base: 220, steps: [0, 3, 5, 7, 10], sea: 330, room: .5 }, harbour: { base: 196, steps: [0, 2, 3, 7, 9], sea: 460, room: .3 } };
class Sound {
  constructor() { this.look = 'beach'; this.on = true; this.x = null; }
  // Browsers only allow sound after a tap, so this is called from one.
  wake() {
    if (this.x) { if (this.x.state === 'suspended' && this.on) this.x.resume(); return; } const C = root.AudioContext || root.webkitAudioContext; if (!C || !this.on) return; const x = this.x = new C(), out = this.out = x.createGain(), cp = x.createDynamicsCompressor(); cp.threshold.value = -14; cp.ratio.value = 5; out.gain.value = .8; out.connect(cp).connect(x.destination);
    const n = x.sampleRate * 4, b = this.noise = x.createBuffer(1, n, x.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const ir = x.createBuffer(2, x.sampleRate * 2.2, x.sampleRate); for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / q.length, 3.2); } const cv = x.createConvolver(); cv.buffer = ir; this.wet = x.createGain(); this.wet.connect(cv).connect(out);
    const s = x.createBufferSource(); s.buffer = b; s.loop = true; this.seaF = x.createBiquadFilter(); this.seaF.type = 'lowpass'; const g = x.createGain(); g.gain.value = .05; for (const [f, a, to] of [[.11, .032, g.gain], [.07, 170, this.seaF.frequency]]) { const l = x.createOscillator(), k = x.createGain(); l.frequency.value = f; k.gain.value = a; l.connect(k).connect(to); l.start(); } s.connect(this.seaF).connect(g).connect(out); s.start(); this.set(this.look);
  }
  set(look) { this.look = look; if (this.x) { this.seaF.frequency.setTargetAtTime(KEY[look].sea, this.x.currentTime, .4); this.wet.gain.setTargetAtTime(KEY[look].room, this.x.currentTime, .2); } }
  mute(m) { this.on = !m; if (this.x) m ? this.x.suspend() : this.x.resume(); else if (!m) this.wake(); }
  ok() { return this.on && this.x && this.x.state === 'running'; }
  tone(f, at, dur, vol, type = 'sine', to) { const x = this.x, o = x.createOscillator(), g = x.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + dur); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + .004); g.gain.exponentialRampToValueAtTime(.0004, at + dur); o.connect(g); g.connect(this.out); g.connect(this.wet); o.start(at); o.stop(at + dur + .02); }
  hiss(at, dur, vol, type, f, to, q = .8, rise = .005) { const x = this.x, s = x.createBufferSource(), b = x.createBiquadFilter(), g = x.createGain(); s.buffer = this.noise; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, at); b.frequency.exponentialRampToValueAtTime(to, at + dur); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + rise); g.gain.exponentialRampToValueAtTime(.0004, at + dur); s.connect(b).connect(g); g.connect(this.out); g.connect(this.wet); s.start(at, Math.random() * 3); s.stop(at + dur + .02); }
  note(n, at, vol = 1) { const K = KEY[this.look], i = Math.min(n, 14 + n % 2), f = K.base * 2 ** ((K.steps[i % 5] + 12 * (i / 5 | 0)) / 12);
    if (this.look === 'beach') { this.tone(f, at, .75, .24 * vol); this.tone(f * 3.98, at, .11, .10 * vol); this.hiss(at, .02, .10 * vol, 'bandpass', 2400, 1500); }
    else if (this.look === 'night') { this.tone(f, at, 1.9, .15 * vol); this.tone(f * 2.01, at, 1.2, .05 * vol); this.tone(f * 5.4, at, .28, .025 * vol); }
    else { this.tone(f, at, .5, .20 * vol, 'triangle'); this.tone(f * 2.9, at, .07, .10 * vol); this.tone(95, at, .09, .30 * vol, 'sine', 55); } }
  play(run) { if (!this.ok()) return; const t = this.x.currentTime; this.hiss(t, .05, .13, 'highpass', 2600, 1700); this.note(run - 1, t + .045); }
  turn() { if (!this.ok()) return; const t = this.x.currentTime; this.hiss(t, .09, .22, 'bandpass', 1300, 3600, 1.2, .03); this.hiss(t + .13, .035, .22, 'bandpass', 900, 500); }
  swap() { if (!this.ok()) return; const t = this.x.currentTime; for (const d of [0, .07]) this.hiss(t + d, .06, .16, 'bandpass', 1900, 1000, 1.2, .015); }
  no() { if (!this.ok()) return; const t = this.x.currentTime; this.tone(120, t, .1, .22, 'triangle', 80); }
  flood() { if (!this.ok()) return; const t = this.x.currentTime, b = KEY[this.look].base; this.hiss(t, 1.7, .55, 'lowpass', 280, 1500, .5, .5); this.hiss(t + .45, 1.3, .12, 'highpass', 3800, 1900, .5, .2); this.tone(b / 2, t, 1.5, .20, 'sine', b / 2.67); }
  drain() { if (!this.ok()) return; const t = this.x.currentTime; this.hiss(t, 1.1, .36, 'lowpass', 1500, 190, .6, .08); for (let i = 0; i < 7; i++) this.tone(260 + Math.random() * 260, t + .12 + i * .085, .07, .07, 'sine', 620 + Math.random() * 300); this.note(4, t + .1, .6); this.note(7, t + .22, .6); }
  win() { if (!this.ok()) return; const t = this.x.currentTime + .25; [0, 2, 4, 5, 7, 9, 10, 12].forEach((n, i) => this.note(n, t + i * .11, .9)); for (const n of [0, 2, 4, 7]) this.note(n, t + 1.05, .7); }
  lose() { if (!this.ok()) return; const t = this.x.currentTime + .2; this.flood(); [6, 4, 2, 0].forEach((n, i) => this.note(n, t + .3 + i * .24, .6)); }
}
root.Sound = Sound;
})(window);
