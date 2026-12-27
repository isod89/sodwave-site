// Son : cordes par modèle physique (Karplus-Strong), ampli, batterie, micro.
const Snd = (() => {
  let ac, out, voices = [], buses = {}, cache = new Map(), vol = .9, drive = false, pre, md, rg, nl, cl, tn = [0];
  const live = [];
  function init() {
    if (ac) { if (ac.state != 'running') ac.resume(); return ac; }
    const AC = window.AudioContext || window.webkitAudioContext; ac = new AC({ latencyHint: 'interactive' });
    const lim = ac.createDynamicsCompressor(); lim.threshold.value = -10; lim.ratio.value = 6; lim.release.value = .15; out = ac.createGain(); out.gain.value = vol; out.connect(lim); lim.connect(ac.destination);
    const n = ac.sampleRate * 1.3, ir = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.4); }
    const rv = ac.createConvolver(); rv.buffer = ir; rg = ac.createGain(); rg.gain.value = .16; rv.connect(rg); rg.connect(out);
    const eq = (list, src) => list.reduce((p, [t, f, g, q]) => { const b = ac.createBiquadFilter(); b.type = t; b.frequency.value = f; if (g != null) b.gain.value = g; if (q) b.Q.value = q; p.connect(b); return b; }, src);
    const bus = f => { const i = ac.createGain(), o = f(i); o.connect(out); o.connect(rv); return i; };
    buses.aco = bus(i => { const e = eq([['peaking', 105, 5, 1.6], ['peaking', 210, 4, 1.4], ['peaking', 420, -2.5, 1], ['highshelf', 4200, 3]], i); nl = ac.createBiquadFilter(); nl.type = 'lowpass'; nl.frequency.value = 14000; e.connect(nl); return nl; });
    buses.clean = bus(i => { const e = eq([['highpass', 75], ['peaking', 900, -2, .8], ['peaking', 2600, 4, .9]], i); cl = ac.createBiquadFilter(); cl.type = 'lowpass'; cl.frequency.value = 6200; e.connect(cl); return cl; });
    buses.drive = bus(i => { pre = ac.createGain(); pre.gain.value = 9; const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 110; const ws = ac.createWaveShaper(), k = new Float32Array(2048); for (let j = 0; j < 2048; j++) { const x = j / 1024 - 1; k[j] = Math.tanh(x * 2.6 + .12) * .8; } ws.curve = k; ws.oversample = '4x'; i.connect(hp); hp.connect(pre); pre.connect(ws); const m0 = ac.createBiquadFilter(); m0.type = 'peaking'; m0.frequency.value = 650; m0.gain.value = 3; m0.Q.value = .8; md = m0; ws.connect(m0); const e = eq([['highpass', 90], ['peaking', 2500, 4, 1], ['lowpass', 4300], ['lowpass', 5200]], m0), g = ac.createGain(); g.gain.value = .3; e.connect(g); return g; });
    // basse : un peu de compression par saturation douce, pour que les graves s'entendent aussi sur de petits haut-parleurs
    const low = (g0, k, g1, lp) => { const i = ac.createGain(), ws = ac.createWaveShaper(), c = new Float32Array(2048), g = ac.createGain(), sd = ac.createGain(); i.gain.value = g0; for (let j = 0; j < 2048; j++) { const x = j / 1024 - 1; c[j] = Math.tanh(x * k + .06) / Math.tanh(k); } ws.curve = c; ws.oversample = '2x'; const e = eq([['highpass', 32], ['peaking', 90, 2.5, .8], ['peaking', 750, 3, .7], ['lowpass', lp]], ws); i.connect(ws); g.gain.value = g1; e.connect(g); g.connect(out); sd.gain.value = .25; g.connect(sd); sd.connect(rv); return i; };
    buses.bass = low(.9, 1.4, .8, 7500); buses.bassd = low(2.2, 5, .29, 3800);
    setT(); buses.drum = ac.createGain(); buses.drum.gain.value = .8; buses.drum.connect(out);
    if (ac.state != 'running') ac.resume(); return ac;
  }
  function setT() { if (!ac || !pre) return; pre.gain.value = tn[0] || 9; md.gain.value = tn[0] ? tn[1] : 3; rg.gain.value = tn[2] || .16; nl.frequency.value = tn[3] || 14000; cl.frequency.value = tn[4] || 6200; }
  function pluck(f, el, pm, harm) {
    const key = [f.toFixed(2), el, pm, harm].join(); let b = cache.get(key); if (b) return b;
    const sr = ac.sampleRate, dur = pm ? .5 : harm ? 2.6 : 3.2, n = Math.floor(sr * dur); b = ac.createBuffer(1, n, sr); const d = b.getChannelData(0);
    const P = sr / f, bright = el ? .32 : .42, S = pm ? .5 : bright * .5 + .02; // amortissement
    const lpDelay = S, L = Math.floor(P - lpDelay - .3), fr = P - lpDelay - L, C = (1 - fr) / (1 + fr), ln = new Float32Array(L); let lp = 0; const col = el ? .55 : .75;
    for (let i = 0; i < L; i++) { lp += col * ((Math.random() * 2 - 1) - lp); ln[i] = lp; } const pk = Math.floor(L * (el ? .19 : .14)), e = ln.slice(); for (let i = 0; i < L; i++) ln[i] = e[i] - .85 * e[(i - pk + L) % L];
    if (harm) for (let i = 0; i < L; i++) ln[i] = Math.sin(6.2832 * i / L) + .3 * Math.sin(12.566 * i / L);
    const g = Math.pow(.001, 1 / (f * (pm ? .32 : (el ? 7.5 : 5) * Math.pow(110 / f, .45)))); let ix = 0, pv = 0, ax = 0, ay = 0, mx = 1e-6;
    for (let i = 0; i < n; i++) { const x = ln[ix], y = g * ((1 - S) * x + S * pv); pv = x; const o = C * y + ax - C * ay; ax = y; ay = o; ln[ix] = o; ix = ix + 1 == L ? 0 : ix + 1; d[i] = x; const a = Math.abs(x); if (a > mx) mx = a; }
    const fo = Math.floor(sr * .08); for (let i = 0; i < n; i++) { d[i] *= .8 / mx * Math.min(1, i / 40) * (i > n - fo ? (n - i) / fo : 1); }
    cache.set(key, b); if (cache.size > 260) cache.delete(cache.keys().next().value); return b;
  }
  // corde de basse : pincement calculé harmonique par harmonique (k : 1 doigt, 2 médiator, 3 pouce, 4 tirée), puis boucle amortie
  function pluckB(f, k, pm, harm) {
    const key = ['b', f.toFixed(2), k, pm, harm].join(); let b = cache.get(key); if (b) return b; const sr = ac.sampleRate, n = Math.floor(sr * (pm ? .5 : 4.2)), P = sr / f, dp = Math.min(1, Math.pow(41 / f, .4)), a = (pm ? .8 : [0, .6, .5, .34, .3][k]) * dp, dl = a / (1 - a), L = Math.floor(P - dl - .3), fr = P - dl - L, C = (1 - fr) / (1 + fr), ln = new Float32Array(L), pk = [0, .2, .11, .3, .22][k], cut = [0, 1600, 3400, 7000, 8000][k] * (pm ? .5 : 1), ex = [0, .92, .75, .5, .42][k], N = Math.min(harm ? 3 : k > 2 ? 170 : 100, Math.floor(cut * 2.2 / f));
    for (let h = 1; h <= N; h++) { const w = Math.sin(h * Math.PI * pk) * (.35 + Math.abs(Math.sin(h * Math.PI * .13))) / Math.pow(h, ex) / Math.sqrt(1 + (h * f / cut) ** 4), ph = (h * 2.399) % 1 * .9; for (let i = 0; i < L; i++) ln[i] += w * Math.sin(6.28318 * h * i / L + ph); }
    b = ac.createBuffer(1, n, sr); const d = b.getChannelData(0), g = Math.pow(.001, 1 / (f * (pm ? .3 : (k > 2 ? 7 : 8) * Math.pow(41 / f, .35)))); let ix = 0, y1 = 0, ax = 0, ay = 0, mx = 1e-6; for (let i = 0; i < n; i++) { const x = ln[ix]; y1 = (1 - a) * x + a * y1; const y = g * y1, o = C * y + ax - C * ay; ax = y; ay = o; ln[ix] = o; ix = ix + 1 == L ? 0 : ix + 1; d[i] = x; const q = Math.abs(x); if (q > mx) mx = q; }
    const ck = [0, .05, .16, .3, .34][k], cl = sr * (k > 2 ? .012 : .006); let z = 0; for (let i = 0; i < n; i++) { d[i] *= .8 / mx; if (i < cl * 4) { z += .5 * ((Math.random() * 2 - 1) - z); d[i] += z * ck * Math.exp(-i / cl); } d[i] *= Math.min(1, i / 50) * Math.min(1, (n - i) / (sr * .1)); } cache.set(key, b); if (cache.size > 260) cache.delete(cache.keys().next().value); return b;
  }
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  // o : {s, f, t, d, el, vel, pm, harm, dead, glide:[t0,t1,demiTons], bend:[t0,t1,demiTons,vib]}
  function note(o) {
    init(); const t = Math.max(ac.currentTime, o.t || 0), m = TUNE[o.s] + o.f, v = voices[o.s], bs = W.kind == 'bass';
    if (v) { try { v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, .012); v.n.stop(t + .12); } catch (e) { } }
    const n = ac.createBufferSource(), g = ac.createGain(); n.buffer = bs ? pluckB(hz(o.harm ? TUNE[o.s] + o.harm : m), o.bk || 1, !!(o.pm || o.dead), !!o.harm) : pluck(hz(o.harm ? TUNE[o.s] + o.harm : m), o.el, o.pm || o.dead, !!o.harm); if (o.dead && !bs) n.playbackRate.value = .5;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime((o.vel || .7) * (o.dead ? bs ? .8 : .35 : bs ? [1, 1, 1.25, 1.7, 1.6][o.bk || 1] : 1), t + (o.soft ? .008 : .002));
    if (o.d) g.gain.setTargetAtTime(0, t + o.d, o.pm ? .02 : .05);
    n.connect(g); g.connect(buses[bs ? (drive ? 'bassd' : 'bass') : o.el ? (drive ? 'drive' : 'clean') : 'aco']); n.start(t); if (o.d) n.stop(t + o.d + .5); voices[o.s] = { n, g, t }; live.push(voices[o.s]); if (live.length > 60) live.splice(0, 30); return voices[o.s];
  }
  function bend(s, pts) { const v = voices[s]; if (v) pts.forEach(([t, c], i) => i ? v.n.detune.linearRampToValueAtTime(c * 100, t) : v.n.detune.setValueAtTime(c * 100, t)); }
  function hush() { if (!ac) return; const t = ac.currentTime; live.forEach(v => { try { v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, .03); v.n.stop(t + .2); } catch (e) { } }); live.length = 0; voices = []; }
  function tick(t, hi) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = hi ? 1760 : 1175; o.type = 'triangle'; g.gain.setValueAtTime(hi ? .4 : .24, t); g.gain.exponentialRampToValueAtTime(.001, t + .05); o.connect(g); g.connect(buses.drum); o.start(t); o.stop(t + .06); }
  let nz; const noise = (t, d, hp, v) => { if (!nz) { nz = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const a = nz.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; } const n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = nz; f.type = 'highpass'; f.frequency.value = hp; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); n.connect(f); f.connect(g); g.connect(buses.drum); n.start(t, Math.random() * .5); n.stop(t + d + .02); };
  function drum(k, t) { if (k == 'k') { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(44, t + .12); g.gain.setValueAtTime(.95, t); g.gain.exponentialRampToValueAtTime(.001, t + .32); o.connect(g); g.connect(buses.drum); o.start(t); o.stop(t + .35); } else if (k == 's') { noise(t, .17, 1400, .42); const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 190; g.gain.setValueAtTime(.3, t); g.gain.exponentialRampToValueAtTime(.001, t + .1); o.connect(g); g.connect(buses.drum); o.start(t); o.stop(t + .12); } else if (k == 'r') { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'square'; o.frequency.value = 820; g.gain.setValueAtTime(.16, t); g.gain.exponentialRampToValueAtTime(.001, t + .035); o.connect(g); g.connect(buses.drum); o.start(t); o.stop(t + .04); noise(t, .03, 2500, .16); } else if (k == 'g') noise(t, .07, 2200, .1); else noise(t, k == 'o' ? .2 : .045, 7500, .16); }
  function bass(m, t, d) { const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = hz(m); f.type = 'lowpass'; f.frequency.value = 420; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.34, t + .01); g.gain.setTargetAtTime(0, t + d * .85, .04); o.connect(f); f.connect(g); g.connect(buses.drum); o.start(t); o.stop(t + d + .3); live.push({ n: o, g }); }
  function pad(ms, t, d) { ms.forEach(m => { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = hz(m); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.055, t + .06); g.gain.setTargetAtTime(0, t + d * .9, .08); o.connect(g); g.connect(out); o.start(t); o.stop(t + d + .5); live.push({ n: o, g }); }); }
  function comp(m, t, d, pm) { const n = ac.createBufferSource(), g = ac.createGain(); n.buffer = pluck(hz(m), true, pm, false); g.gain.setValueAtTime(.26, t); g.gain.setTargetAtTime(0, t + d, .05); n.connect(g); g.connect(buses.clean); n.start(t); n.stop(t + d + .4); live.push({ n, g }); if (live.length > 90) live.splice(0, 40); }
  // micro
  const mic = { on: false, hz: 0, midi: 0, rms: 0, onset: 0, chroma: new Float32Array(12) }; let ms, an, tb, fb, prev = 0, lastOn = 0;
  async function micOn() { init(); ms = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); const src = ac.createMediaStreamSource(ms); an = ac.createAnalyser(); an.fftSize = 8192; an.smoothingTimeConstant = .3; src.connect(an); tb = new Float32Array(4096); fb = new Float32Array(an.frequencyBinCount); mic.on = true; mic.src = src; }
  function micOff() { if (ms) ms.getTracks().forEach(t => t.stop()); try { mic.src && mic.src.disconnect(); } catch (e) { } mic.on = false; ms = null; }
  function yin(b, sr, low) { const W = low ? 2000 : 1400, mxT = Math.min(b.length - W, Math.floor(sr / (low ? 29 : 68))), mn = Math.floor(sr / 1350), D = new Float32Array(mxT + 1); let run = 0, best = -1; for (let t = 1; t <= mxT; t++) { let s = 0; for (let i = 0; i < W; i += 2) { const d = b[i] - b[i + t]; s += d * d; } run += s; D[t] = run ? s * t / run : 1; } for (let t = mn; t < mxT; t++) if (D[t] < .14) { while (t + 1 < mxT && D[t + 1] < D[t]) t++; best = t; break; } if (best < 1) return 0; const a = D[best - 1], c = D[best + 1], m = D[best], q = a + c - 2 * m; return sr / (best + (q ? (a - c) / (2 * q) : 0)); }
  function listen(chord) {
    if (!mic.on) return mic; an.getFloatTimeDomainData(tb); let s = 0; for (let i = tb.length - 1500; i < tb.length; i++) s += tb[i] * tb[i]; const r = Math.sqrt(s / 1500); const now = performance.now(); if (r > .012 && r > prev * 1.45 && now - lastOn > 90) { mic.onset = now; lastOn = now; } prev = prev * .8 + r * .2; mic.rms = r;
    if (r > .006) { mic.hz = yin(tb, ac.sampleRate, W.kind == 'bass'); mic.midi = mic.hz ? 69 + 12 * Math.log2(mic.hz / 440) : 0; } else { mic.hz = mic.midi = 0; }
    if (chord) { an.getFloatFrequencyData(fb); mic.chroma.fill(0); const bw = ac.sampleRate / an.fftSize; for (let i = Math.ceil(78 / bw); i < 1100 / bw; i++) if (fb[i] > fb[i - 1] && fb[i] >= fb[i + 1] && fb[i] > -75) { const n = 69 + 12 * Math.log2(i * bw / 440); mic.chroma[((Math.round(n) % 12) + 12) % 12] += Math.pow(10, fb[i] / 20); } } return mic;
  }
  return { init, _pluck: pluck, _yin: yin, note, bend, hush, tick, drum, bass, pad, comp, micOn, micOff, listen, mic, get ac() { return ac; }, get now() { return ac ? ac.currentTime : 0; }, set tone(v) { tn = v || [0]; setT(); }, set vol(v) { vol = v; if (out) out.gain.value = v; }, set drive(v) { drive = v; }, get drive() { return drive; }, hz };
})();
