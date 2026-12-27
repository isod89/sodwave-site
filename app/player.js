// Lecture : horloge, son, doigts, tablature, écoute au micro.
const P = { it: null, on: false, abs: 0, bpm: 80, A: 0, B: 4, loop: 'all', beat: 'click', step: 0, cyc: 0, sched: 0, wait: false, wi: 0, vis: -1, hit: {}, playSec: 0, count: 0 };
const EL = () => W.kind == 'elec';
const swg = (t, on) => { if (!on) return t; const i = Math.floor(t + 1e-6), f = t - i; return i + (f < .5 ? f * 4 / 3 : 2 / 3 + (f - .5) * 2 / 3); };
function loadItem(it, o = {}) {
  stop(); if (it.sw && !it.swd) { it.ev.forEach(e => { const a = swg(e.t, 1), b = swg(e.t + e.d, 1); e.t = a; e.d = b - a; }); it.swd = 1; }
  setTune(it.tun || null); P.ratio = 1; P.pre = 0; P.mind = it.ev.length > 1 ? Math.min(...it.ev.slice(1).map((e, i) => e.t - it.ev[i].t).filter(z => z > .01), 4) : 1; if (it.song) P.mind = Math.max(P.mind, .125); P.pmA = it.ev.some(z => /m/.test(z.n[0].x)); P.it = it; P.tap = it.ev.some(e => e.n.some(n => /t/.test(n.x))); it.ev.forEach(e => { if (e.sh && !e.pose) e.pose = null; }); const z = o.keepZ && P.Z; P.Z = z && z[1] <= it.len + .01 ? z : null; if (typeof ZN != 'undefined' && !o.keepZ) ZN.msg = ''; P.A = P.Z ? P.Z[0] : 0; P.B = P.Z ? P.Z[1] : it.len; P.abs = 0; P.vis = -1; P.wi = 0; P.hits = 0;
  setBpm(o.bpm || it.bpm || 80); setLoop(P.loop); if (o.kind) { const T = TONES[it.tone] || null; Snd.tone = T || (it.drive ? TONES.rock : [0]); Snd.drive = EL() && (T ? T[0] > 0 : !!it.drive); } else if (it.drive != null) Snd.drive = !!it.drive && EL(); syncUI(); P.mk = ''; P.dirty = true;
}
function setBpm(v) { v = clamp(Math.round(v), 30, 220); if (P.on && !P.wait) { P.abs = nowAbs(); P.b0 = P.abs; P.t0 = clock(); } P.bpm = v; }
const clock = () => Snd.now - (Snd.ac && Snd.ac.outputLatency || 0);
const nowAbs = () => P.b0 + (clock() - P.t0) * P.bpm / 60;
const span = () => P.B - P.A;
const posOf = a => a < 0 ? P.A : P.loop == 'off' ? Math.min(P.A + a, P.B) : P.A + (a % span() + span()) % span();
const barI = pos => { const b = P.it.bars; let lo = 0, hi = b.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; b[m] <= pos + 1e-4 ? lo = m : hi = m - 1; } return lo; };
function setLoop(v) { const pos = P.it ? posOf(P.abs) : 0; P.loop = v; if (!P.it) return; const s = P.it.sig, n = +v, bz = P.it.bars; if (n && bz) { const i = barI(pos); P.A = bz[i]; P.B = bz[i + n] || P.it.len; if (P.Z && pos < P.Z[1]) P.B = Math.min(P.B, P.Z[1]); } else if (n) { P.A = Math.min(Math.floor(pos / s + 1e-6) * s, Math.max(0, P.it.len - s)); P.B = Math.min(P.A + n * s, P.Z ? P.Z[1] : P.it.len); } else { P.A = P.Z ? P.Z[0] : 0; P.B = P.Z ? P.Z[1] : P.it.len; } const was = P.on; if (was) stop(1); P.abs = clamp(pos - P.A, 0, span() - .001); if (was) play(); }
function seek(pos) { const was = P.on; if (was) stop(1); if (pos < P.A || pos >= P.B) { if (P.Z && (pos < P.Z[0] || pos >= P.Z[1])) P.Z = null; P.A = P.Z ? P.Z[0] : 0; P.B = P.Z ? P.Z[1] : P.it.len; if (+P.loop) { P.abs = pos; setLoop(P.loop); } } P.abs = clamp(pos - P.A, 0, span() - .001); P.vis = -1; P.dirty = true; if (was) play(1); }
function play(nocount) {
  Snd.init(); if (P.loop == 'off' && P.abs >= span() - .01) P.abs = 0; P.on = true; P.vis = -1;
  if (P.wait) { const E = P.it.ev; P.wi = Math.max(0, idx(posOf(P.abs))); if (E[P.wi].t < P.A - 1e-6 && E[P.wi + 1]) P.wi++; if (E[P.wi].t < P.A - 1e-6 || E[P.wi].t >= P.B) { P.on = false; syncUI(); $('hn').textContent = '–'; $('hs').textContent = 'Aucune note dans ce passage'; return; } P.wt = performance.now(); P.lastT = -1; P.anim = null; }
  else { const c = nocount || P.beat == 'off' && !P.it.jam ? 0 : P.it.sig; P.b0 = P.abs - c; P.start = P.abs; P.t0 = clock() + .12; P.sched = P.b0; P.cnt0 = P.abs; P.cyc = Math.floor(P.abs / span()); } syncUI();
}
function stop(q) { if (P.on && !P.wait) P.abs = Math.max(0, nowAbs()); if (P.on) P.abs = P.loop == 'off' ? Math.min(P.abs, span()) : ((P.abs % span()) + span()) % span(); P.on = false; if (!q || 1) Snd.hush(); if (P.it) syncUI(); }
const idx = pos => { const e = P.it.ev; let i = -1; while (i + 1 < e.length && e[i + 1].t <= pos + 1e-4) i++; return i; };
function stepNote(d) { if (P.on && P.wait && d > 0) { P.skip = 1; return; } if (P.on) stop(); const e = P.it.ev; if (!e.length) return; const pos = posOf(P.abs); let i = idx(pos); i = d > 0 ? i + 1 : e[i] && pos - e[i].t > .05 ? i : i - 1; i = (i + e.length) % e.length; if (e[i].t < P.A - 1e-6 || e[i].t >= P.B) { P.A = P.Z ? P.Z[0] : 0; P.B = P.Z ? P.Z[1] : P.it.len; P.loop = 'all'; $('loop').value = 'all'; if (e[i].t < P.A - 1e-6 || e[i].t >= P.B) { const u = e.findIndex(v => v.t >= P.A - 1e-6), w = idx(P.B - 1e-3); if (u < 0 || w < u) return; i = d > 0 ? u : w; } } P.abs = e[i].t - P.A; P.dirty = true; Snd.init(); sound(e[i], Snd.now + .02, 1, true); strike(e[i]); }
/* ---- son ---- */
function sound(e, t, vel = 1, solo) {
  const sp = 60 / P.bpm, el = EL(), dr = Snd.drive && el, arr = P.it.ev, i = arr.indexOf(e); if (e.n.length == 1 && /\//.test(e.n[0].x) && !solo) return;
  const st = e.strum ? Math.min(.016, .11 / e.n.length) : 0; let d = e.d * sp;
  if (e.ring && P.it.chords) { const c = P.it.chords.find(c => e.t >= c.t && e.t < c.t + c.d); if (c) d = (c.t + c.d - e.t) * sp; } else if (e.strum) { d = (P.it.short && !solo ? Math.min(e.d, .28) : e.d) * sp; }
  if (solo) d = Math.max(d, .9);
  e.n.forEach((n, k) => {
    if (!solo && k == 0 && e.n.length > 1 && /\//.test(n.x)) return; const x = n.x, tt = t + k * st, o = { s: n.s, f: n.f, t: tt, d: (n.d && !solo ? n.d * sp : d) * (e.strum ? 1 : .99), el, vel: vel * (e.strum ? (e.acc ? .62 : .46) : e.n.length > 1 ? .55 : .72) * (e.dir == 'U' ? .85 : 1) * (dr && e.n.length > 2 ? .7 : 1), pm: /m/.test(x), dead: e.dead || /x/.test(x) };
    if (/[hp]/.test(x)) { o.soft = 1; o.vel *= .72; } if (/o/.test(x)) { o.harm = { 12: 12, 7: 19, 5: 24 }[n.f] || 12; o.d = d * 1.6; }
    const pts = []; if (!solo || /[bd~]/.test(x)) {
      if (!solo && !e.strum) { let j = i + 1, base = 0, end = e.t + e.d; while (arr[j] && arr[j].n[0].s == n.s && /\//.test(arr[j].n[0].x) && Math.abs(arr[j].t - end) < .01) { const a = arr[j], g = Math.min(.22, (a.t - arr[j - 1].t) * sp * .45), T = tt + (a.t - e.t) * sp; if (!pts.length) pts.push([tt, 0]); pts.push([T - g, base], [T, a.n[0].f - n.f]); base = a.n[0].f - n.f; o.d += a.d * sp; end = a.t + a.d; j++; } }
      const am = /b/.test(x) ? 2 : /d/.test(x) ? 1 : 0; if (am) pts.push([tt, 0], [tt + .06, 0], [tt + .3, am]);
      if (/~/.test(x)) { const v0 = tt + (am ? .4 : .18); pts.push([v0, am]); for (let u = 0; u < o.d - .2; u += .045) pts.push([v0 + u, am + .28 * Math.min(1, u * 4) * Math.sin(u * 34)]); }
    }
    Snd.note(o); if (pts.length) Snd.bend(n.s, pts);
  });
}
function groove(b, t) { // b : temps absolu entier de demi-temps
  const s = P.it.sig, bz = P.it.bars, bar = bz && b >= P.start - 1e-6 && b >= 0 ? Math.floor(b - bz[barI(b)] + 1e-4) : ((Math.floor(b + 1e-6) % s) + s) % s, half = Math.abs(b % 1) > .1; if (P.beat == 'click' || b < P.start - 1e-6) { if (!half) Snd.tick(t, bar == 0); return; } if (P.beat == 'off' || P.it.back && P.beat == 'band') return;
  Snd.drum('h', t); if (!half) { if (s == 3) Snd.drum(bar == 0 ? 'k' : 's', t); else Snd.drum(bar % 2 ? 's' : 'k', t); } else if (s == 4 && bar == 2) Snd.drum('k', t);
}
let bandC = null; const bandOf = it => { if (it.bandC) return it.bandC; let t = 0; const o = []; if (it.bk) for (let k = 0; t < it.len; k = (k + 1) % it.bk.length) { const [n, b] = it.bk[k]; o.push({ t, d: b * 4, c: C(n) }); t += b * 4; } else if (it.chords) it.chords.forEach(c => o.push({ t: c.t, d: c.d, c: c.c })); return it.bandC = o; };
function schedule() {
  if (!P.on || P.wait) return; const to = nowAbs() + Math.max(.16, .2) * P.bpm / 60, L = span(), at = a => P.t0 + (a - P.b0) * 60 / P.bpm + (Snd.ac.outputLatency || 0); const from = Math.max(P.sched, nowAbs() - .5); if (to <= from) return;
  const gv = P.it.gv && GV[P.it.gv] && P.it.sig != 3 && (P.beat == 'drum' || P.beat == 'band' && !P.it.back) && GV[P.it.gv], lim = P.start - 1e-6;
  if (gv) { const st = 4 / gv.n; for (let h = Math.ceil(Math.max(from, P.start) / st - 1e-6); h * st < to - 1e-6; h++) { const a = h * st; if (a < from - 1e-6 || P.loop == 'off' && a >= L) continue; const q = P.A + (a % L), k = Math.round(q / st) % gv.n; for (const z of 'ksghor') if (gv[z] && gv[z].includes(k)) Snd.drum(z, at(gv.n == 16 && P.it.sw ? swg(a, 1) : a)); } }
  for (let h = Math.ceil(from * 2 - 1e-6); h / 2 < to; h++) { const a = h / 2; if (a < from - 1e-6 || P.loop == 'off' && a >= L) continue; if (gv && a > lim) continue; const q = a < P.start ? a : P.A + (a % L); groove(q, at(swg(a, P.it.sw && P.it.sig == 4))); }
  for (let c = Math.floor(from / L); c * L < to; c++) { if (c < 0 || P.loop == 'off' && c > 0) continue;
    P.it.ev.forEach(e => { if (e.t < P.A - 1e-6 || e.t >= P.B - 1e-6) return; const a = c * L + e.t - P.A; if (a >= from - 1e-6 && a < to - 1e-6 && a >= P.start - 1e-6) sound(e, at(a)); });
    const KX = P.beat == 'band' && (P.it.back || P.it.extra); if (KX) { const K = KX; let lo = 0, hi = K.length; const x0 = P.A + (from - c * L) - 1e-6; while (lo < hi) { const m = (lo + hi) >> 1; K[m].t < x0 ? lo = m + 1 : hi = m; } for (; lo < K.length; lo++) { const z = K[lo], a = c * L + z.t - P.A; if (a >= to - 1e-6 || z.t >= P.B - 1e-6) break; if (z.t < P.A - 1e-6 || a < P.start - 1e-6) continue; const sp = 60 / P.bpm; if (z.k == 'b') Snd.bass(z.m, at(a), Math.min(3, z.d * sp)); else if (z.k == 'n') Snd.comp(z.m, at(a), Math.min(3, z.d * sp), z.pm); else if (z.k) Snd.drum(z.k, at(a)); } }
    if (!(P.it.back && P.beat == 'band') && (P.beat == 'band' || P.it.jam && P.beat != 'click' && P.beat != 'off')) bandOf(P.it).forEach(b => { if (gv && gv.b) { const iv = QUAL[b.c.q][2], th = iv.includes(3) ? 3 : iv.includes(4) ? 4 : 7, sv = iv.includes(11) ? 11 : 10, r = 28 + ((b.c.root - 4 + 12) % 12), dg = { 1: 0, 3: th, 5: iv.includes(6) ? 6 : iv.includes(8) ? 8 : 7, 6: 9, 7: sv, 8: 12 }, sp = 60 / P.bpm; for (let m = Math.floor(b.t / 4) * 4; m < b.t + b.d; m += 4) gv.b.forEach(([o, g, d]) => { const q = m + o; if (q < b.t - 1e-6 || q >= b.t + b.d - 1e-6 || q < P.A - 1e-6 || q >= P.B - 1e-6) return; const a = c * L + q - P.A; if (a >= from - 1e-6 && a < to - 1e-6 && a > lim) Snd.bass(r + dg[g], at(P.it.sw ? swg(a, 1) : a), sp * d); }); if (P.it.jam && b.t >= P.A - 1e-6 && b.t < P.B - 1e-6) { for (let m = b.t; m < b.t + b.d; m += 4) { const a = c * L + m - P.A; if (a >= from - 1e-6 && a < to - 1e-6 && a > lim) Snd.pad(iv.map(z => 52 + ((b.c.root + z - 4 + 12) % 12)), at(a), sp * Math.min(4, b.t + b.d - m)); } } return; } for (let k = 0; k < b.d; k++) { const q = b.t + k; if (q < P.A - 1e-6 || q >= P.B - 1e-6) continue; const a = c * L + q - P.A; if (a < from - 1e-6 || a >= to - 1e-6 || a < P.start - 1e-6) continue; const r = 28 + ((b.c.root - 4 + 12) % 12), sp = 60 / P.bpm, iv = QUAL[b.c.q][2], w = [0, iv[iv.length > 2 ? 1 : 0], 7, iv.length > 3 ? iv[3] : 7][k % 4]; Snd.bass(r + (P.it.sw ? w : k % 4 == 2 ? 7 : 0), at(a), sp * .9); if (P.it.jam && k % 4 == 0) Snd.pad(iv.map(z => 52 + ((b.c.root + z - 4 + 12) % 12)), at(a), sp * Math.min(4, b.d - k)); } }); }
  P.sched = to;
}
setInterval(schedule, 40);
/* ---- images clés ---- */
const poseOf = e => e.pose || (e.pose = lhPose(e.sh, e.pos, e.n[0].s));
const cur = { p: V3(), q: new THREE.Quaternion(), T: [V3(), V3(), V3(), V3()], th: V3(), init: 0 };
function strike(e) { const now = performance.now(); if (/\//.test(e.n[0].x)) return; e.n.forEach((n, k) => setTimeout(() => { const st = W.g.strings[n.s]; st.amp = (e.dead ? .05 : /m/.test(n.x) ? .07 : e.strum ? .12 : .15) * (n.s > 3 ? 1.15 : .85); st.mute = /m/.test(n.x) || e.dead; }, e.strum ? k * 14 : 0)); e.n.forEach(n => P.hit[n.s] = now); P.hitE = e; P.hitT = now; }
function hands(dt, time) {
  const it = P.it, E = it.ev, pos = P.on || !P.frz ? posOf(P.abs) : 0; let i = idx(pos), j = i + 1, L = span(), a, b, tb, playing = P.on;
  if (!E.length) { const mk = it.marks && it.marks.length ? Math.max(1, Math.min(...it.marks.map(m => m.f))) : 1, w = Math.sin(time * .7) * .5 + .5; a = b = lhPose({}, mk || 1, 2 + Math.round(w * 2)); if (P.jf != a) { P.jf = a; } i = -1; }
  else { if (i < 0) i = P.loop == 'off' ? 0 : E.length - 1; a = E[i]; if (j >= E.length || E[j].t >= P.B) { if (P.loop == 'off' || !playing) j = i; else { j = E.findIndex(e => e.t >= P.A - 1e-6); } } b = E[j]; tb = b.t > pos ? b.t : b.t + (P.loop == 'off' ? 0 : L); if (b == a) tb = pos + 99; }
  let A = E.length ? poseOf(a) : a, B = E.length ? poseOf(b) : b, e = 0; const bs = P.bpm / 60, sl = E.length && /\//.test(b.n[0].x);
  if (E.length && playing) { if (P.wait) { if (P.anim) { const u = (performance.now() - P.anim.t) / 170; if (u >= 1) { P.anim = null; } A = P.anim ? P.anim.from : A; B = poseOf(E[P.wi]); e = P.anim ? sstep(0, 1, u) : 1; } else { A = B = poseOf(E[P.wi]); } a = b = E[P.wi]; i = j = P.wi; }
    else { const gap = Math.max(.01, tb - (a.t > pos ? pos : a.t)), ld = Math.min(gap * (sl ? .45 : .62), (sl ? .22 : .32) * bs), u = (pos - (tb - ld)) / ld; e = sl ? clamp(u, 0, 1) : sstep(0, .92, u); } }
  const same = k => A.T[k].distanceToSquared(B.T[k]) < .02, p = A.p.clone().lerp(B.p, e), q = A.q.clone().slerp(B.q, e), T = A.T.map((t, k) => { const r = t.clone().lerp(B.T[k], e); if (!sl && e > 0 && e < 1 && !same(k)) r.z += Math.sin(Math.PI * e) * Math.min(1.0, .4 + t.distanceTo(B.T[k]) * .2); return r; }), th = A.th.clone().lerp(B.th, e);
  // cordes appuyées
  const S = W.g.strings; for (let s = 1; s <= 6; s++) { S[s].press = null; S[s].dy = 0; }
  const press = (O, k) => { const z = O.press[k]; if (!z || z.o) return; for (let s = z.s; s <= (z.s2 || z.s); s++) { const o = S[s].press; if (!o || o.f < z.f) S[s].press = { f: z.f, x: T[k].x }; } };
  if (E.length) for (let k = 0; k < 4; k++) { const x = A.press[k], y = B.press[k]; if (sl && e > 0 && e < 1 && x && y) { let f = 1; while (fretX(f) < T[k].x) f++; S[x.s].press = { f, x: T[k].x }; } else if (x && (e < .22 || y && same(k) && x.f == y.f)) press(A, k); else if (y && e > .82) press(B, k); }
  // bend et vibrato
  if (E.length && a.n[0] && /[bd~]/.test(a.n[0].x) && e < .3) { const n = a.n[0], ts = playing && !P.wait ? (pos - a.t) / bs : (performance.now() - (P.hitT || 0)) / 1000, am = (/b/.test(n.x) ? 1 : /d/.test(n.x) ? .55 : 0) * sstep(.06, .3, ts); let dy = am * .95; if (/~/.test(n.x) && ts > .18) dy += .13 * Math.sin(ts * 34) * Math.min(1, (ts - .18) * 4); dy *= n.s <= 3 ? -1 : 1; dy *= 1 - e / .3; S[n.s].dy = dy; const y0 = strY(n.s, 10) + dy; for (let s = 1; s <= 6; s++) if (s != n.s) { const yy = strY(s, 10); if ((yy - strY(n.s, 10)) * dy > 0 && Math.abs(dy) > Math.abs(yy - strY(n.s, 10)) - .1) S[s].dy = Math.sign(dy) * (Math.abs(dy) - Math.abs(yy - strY(n.s, 10)) + .1); } A.press.forEach((z, k) => { if (z) T[k].y += dy; }); p.y += dy * .35; q.premultiply(new THREE.Quaternion().setFromAxisAngle(V3(1, 0, 0), dy * .07)); }
  const kf = playing && !P.dirty2 ? 1 : 1 - Math.exp(-dt * 11); if (!cur.init) { cur.p.copy(p); cur.q.copy(q); T.forEach((t, k) => cur.T[k].copy(t)); cur.th.copy(th); cur.init = 1; } cur.p.lerp(p, kf); cur.q.slerp(q, kf); T.forEach((t, k) => cur.T[k].lerp(t, kf)); cur.th.lerp(th, kf);
  if (playing && P.soft > 0) P.soft -= dt;
  const br = Math.sin(time * 1.3) * .02; const pp = cur.p.clone(); pp.z += br; W.L.pose(pp, cur.q, cur.T, cur.th, V3(-.45, 0, -1).normalize(), V3(.16, .78, -.6));
  W.hx += (cur.p.x - W.hx) * (1 - Math.exp(-dt * 2.6));
  // main droite
  const now = performance.now(); if (P.tap) { const nx = E.findIndex((z, k) => k >= Math.max(0, i) && /t/.test(z.n[0].x)), tE = E[nx < 0 ? E.findIndex(z => /t/.test(z.n[0].x)) : nx], hitA = /t/.test(a.n[0].x), dt1 = hitA ? (playing ? (pos - a.t) / bs : 0) : 9, till = (((tE.t - pos) % L + L) % L) / bs; const n = hitA ? a.n[0] : tE.n[0]; const z = hitA && dt1 < .1 ? 0 : 1.3 * Math.min(sstep(0, .09, till), hitA ? sstep(.08, .16, dt1) : 1); P.tx = P.tx == null ? fretX(n.f) - .7 : P.tx + (fretX(n.f) - .7 - P.tx) * .3; rightHand({ mode: 'tap', x: P.tx, y: strY(n.s, 32), z }); }
  else if (it.style == 'fingers') { const f = [3, 2, 1].map(s => { const h = (now - (P.hit[s] || 0)) / 1000; return h < .3 ? Math.sin(Math.PI * clamp((h + .03) / .33, 0, 1)) : 0; }); let ts = P.ts || 5; [4, 5, 6].forEach(s => { if (now - (P.hit[s] || 0) < 60) ts = P.ts = s; }); if (playing && !P.wait && b && tb - pos < .8 * bs) { const n = b.n.find(n => n.s > 3); if (n && now - (P.hit[ts] || 0) > 120) ts = P.ts = n.s; } P.tsy = P.tsy == null ? ts : P.tsy + (ts - P.tsy) * .25; const h = (now - (P.hit[ts] || 0)) / 1000; rightHand({ mode: 'fing', x: EL() ? 54 : 52, fl: f, th: h < .3 ? Math.sin(Math.PI * clamp((h + .03) / .33, 0, 1)) : 0, ts: P.tsy }); }
  else { const px = P.pmA ? 57.5 : EL() ? 55 : 52.5; let y = strY(4, px), z = .5, roll = 0; if (E.length) { const key = v => { const ys = v.n.map(n => strY(n.s, px)), lo = Math.min(...ys), hi = Math.max(...ys), m = v.strum ? .75 : .34; return v.dir == 'U' ? [hi + m, lo - m] : [lo - m, hi + m]; }; const nx = (() => { for (let k = 0; k < E.length; k++) { const v = E[(Math.max(0, i) + 1 + k) % E.length]; if (v.dir) return v; } return a; })(), lst = (() => { for (let k = 0; k < E.length; k++) { const v = E[(i - k + E.length * 2) % E.length]; if (v.dir) return v; } return a; })(); const hw = (lst.strum ? .06 : .03) * bs, K = key(lst), N = key(nx); let since = ((pos - lst.t) % L + L) % L, till = ((nx.t - pos) % L + L) % L; if (!playing || P.wait) { since = (now - (P.hitT || 0)) / 1000 * bs; till = 9; } if (nx == lst && playing) till = L - since; if (since < hw) { y = K[0] + (K[1] - K[0]) * (.5 + .5 * since / hw); z = 0; } else if (till < hw) { y = N[0] + (N[1] - N[0]) * (.5 - .5 * till / hw); z = 0; } else { const u = playing && !P.wait ? sstep(0, 1, (since - hw) / Math.max(.001, since + till - 2 * hw)) : 0; y = K[1] + (N[0] - K[1]) * u; z = Math.abs(N[0] - K[1]) > .3 ? Math.sin(Math.PI * u) * .75 : 0; } roll = (y) * .07; } P.py = P.py == null ? y : P.py + (y - P.py) * (playing ? .8 : .3); rightHand({ mode: 'pick', x: px, y: P.py, z, roll }); }
  // indications
  const cI = E.length ? E.indexOf(a) : -1, key = it.id + '|' + cI + '|' + (b ? E.indexOf(b) : 0) + S0.nn + (e > .5) + W.kind; if (key != P.mk) { P.mk = key; marks(a, b, cI); }
  if (W.ring.visible) { const s = 1 + .12 * Math.sin(time * 9); W.ring.scale.set(s, s, 1); }
}
const S0 = { nn: false };
function marks(a, b, ci) {
  const it = P.it, L = [], nt = n => Tl(nName(TUNE[n.s] + n.f)); W.ring.visible = false; if (P.quiz) { showMarks(P.quiz.marks || []); return; }
  if (it.marks) it.marks.forEach(m => L.push({ ...m, t: S0.nn || it.jam ? nt(m) : m.g ? '' + m.g : 'O', c: m.root ? '#ff5a3c' : m.iv == 6 && it.scale[1] == 'bl' ? '#4fc3ff' : '#ffffff', o: .93 }));
  if (ci >= 0) {
    if (a.c) { a.c.fr.forEach((f, i) => { const s = 6 - i; if (f == null) L.push({ s, f: 0, t: '×', c: '#10282f' }); else if (!f) L.push({ s, f: 0, t: S0.nn ? nt({ s, f }) : 'O', c: '#ffffff' }); else if (S0.nn || S0.thin) L.push({ s, f, t: S0.nn ? nt({ s, f }) : '' + a.c.fg[i], c: FCOL[a.c.fg[i]] }); }); if (b.c && b.c != a.c && b.t - posOf(P.abs) < 2.2) b.c.fr.forEach((f, i) => { if (f && !L.some(z => z.s == 6 - i && z.f == f)) L.push({ s: 6 - i, f, t: '' + b.c.fg[i], c: FCOL[b.c.fg[i]], o: .5 }); }); }
    else { if (!it.marks) a.n.forEach(n => (S0.nn || S0.thin || !n.f || !n.g) && L.push({ s: n.s, f: n.f, t: S0.nn || !n.g ? nt(n) : '' + n.g, c: n.g ? FCOL[n.g] : '#ffffff' })); const n = b.n[0]; if (b != a && n.f && !(n.s == a.n[0].s && n.f == a.n[0].f)) { const x = fretX(n.f) - Math.min(.95, (fretX(n.f) - fretX(n.f - 1)) * .42); W.ring.position.set(x, strY(n.s, x), .09); W.ring.material.color.set(n.g ? FCOL[n.g] : '#fff'); W.ring.visible = true; } }
  }
  showMarks(L); caption(a, ci);
}
const EFX = [[/h/, 'hammer-on : frappe sans médiator'], [/p/, 'pull-off : tire la corde en partant'], [/\//, 'slide : glisse sans relâcher'], [/b/, 'bend : pousse d’un ton'], [/d/, 'bend d’un demi-ton'], [/~/, 'vibrato'], [/m/, 'palm mute : paume au chevalet'], [/t/, 'tapping : majeur droit'], [/o/, 'harmonique : effleure la frette']];
function caption(a, ci) {
  const it = P.it; $('nt').translate = !(ci < 0 && it.song); if (ci < 0) { $('nt').textContent = it.title; $('ns').textContent = it.jam ? 'Appuie sur Jouer et improvise dans les points. Rouge : fondamentale.' : ''; $('fing').textContent = ''; return; }
  if (a.c) { $('nt').textContent = a.c.name; $('ns').textContent = a.c.fr_name + (a.c.tag ? ', ' + a.c.tag : ''); $('fing').innerHTML = [1, 2, 3, 4].filter(g => a.c.sh[g]).map(g => { const z = a.c.sh[g]; return `<span data-g="${g}" style="background:${FCOL[g]}"><u>${FIN[g]} : </u>case ${z.f}, ${z.s2 ? 'barré ' + z.s2 + '→' + z.s : 'corde ' + z.s}</span>`; }).join(''); }
  else { const n = a.n[0], f = EFX.find(z => z[0].test(n.x)); $('nt').textContent = a.n.length > 1 ? a.n.map(n => nName(TUNE[n.s] + n.f)).join(' + ') : nName(TUNE[n.s] + (/o/.test(n.x) ? { 12: 12, 7: 19, 5: 24 }[n.f] : n.f)); $('ns').textContent = f ? f[1][0].toUpperCase() + f[1].slice(1) : 'Corde ' + STRN[n.s]; $('fing').innerHTML = a.n.filter(n => n.g).map(n => `<span data-g="${n.g}" style="background:${FCOL[n.g]}"><u>${FIN[n.g]} : </u>case ${n.f}, corde ${n.s}</span>`).join('') || `<span style="background:#fff">${/t/.test(n.x) ? 'Main droite : case ' + n.f : 'Corde à vide'}</span>`; }
}
/* ---- tablature ---- */
const LN = { c: null }; const cssv = n => getComputedStyle(LN.k || (LN.k = $('deck'))).getPropertyValue(n);
function colr() { const d = document.createElement('i'); $('deck').append(d); const g = v => { d.style.color = `var(${v})`; return getComputedStyle(d).color; }; LN.col = { bg: g('--bg'), ink: g('--ink'), mute: g('--mute'), line: g('--line'), soft: g('--soft'), hot: '#ff5a3c' }; d.remove(); }
function lane() {
  const c = $('lane'), w = c.clientWidth, h = c.clientHeight, dp = Math.min(devicePixelRatio || 1, 2); if (!w) return; if (c.width != Math.round(w * dp) || c.height != Math.round(h * dp)) { c.width = Math.round(w * dp); c.height = Math.round(h * dp); } if (!LN.col) colr(); const g = c.getContext('2d'), K = LN.col, it = P.it; g.setTransform(dp, 0, 0, dp, 0, 0); g.fillStyle = K.bg; g.fillRect(0, 0, w, h);
  const mind = P.mind, ppb = LN.p = clamp(26 / mind, w < 600 ? 60 : 74, 128), x0 = LN.x = Math.round(w * .24), top = 24, bot = h - 27, sp = (bot - top) / 5, a = P.on && !P.wait ? P.abs : P.abs, L = span(), pos = a < 0 ? P.A + a : posOf(a), yy = s => top + (s - 1) * sp;
  g.lineWidth = 1; for (let s = 1; s <= 6; s++) { g.strokeStyle = K.line; g.globalAlpha = 1; g.beginPath(); g.moveTo(0, yy(s) + .5); g.lineTo(w, yy(s) + .5); g.stroke(); }
  g.textAlign = 'center'; g.textBaseline = 'middle'; const rep = P.loop == 'off' ? [0] : [-1, 0, 1, 2, 3], r = Math.min(sp * .56, 10.5), dn = P.loop == 'off';
  rep.forEach(k => { const ox = x0 + (k * L - pos) * ppb, vis = t => { const x = ox + t * ppb; return x > -40 && x < w + 40; }; if (ox + P.B * ppb < -40 || ox + P.A * ppb > w + 40) return;
    const BL = it.bars ? it.bars.filter(b => b >= P.A && b <= P.B && vis(b)) : []; if (!it.bars) for (let m = Math.ceil(P.A / it.sig) * it.sig; m <= P.B; m += it.sig) BL.push(m); for (const m of BL) { const x = Math.round(ox + m * ppb) - 7.5; if (x < -5 || x > w) continue; g.strokeStyle = m == P.A ? K.hot : K.mute; g.lineWidth = m == P.A ? 3 : 1; g.beginPath(); g.moveTo(x, top); g.lineTo(x, bot); g.stroke(); if (barsOf(it).length > 1) { g.font = '600 11px Archivo,Arial'; g.fillStyle = K.mute; g.textAlign = 'right'; const bn = barAt(m + .001) + 1; if (m < P.B - 1e-3) g.fillText(bn, x - 3, h - 8); g.textAlign = 'center'; } }
    const ch = it.chords || (it.bk ? bandOf(it).map(b => ({ t: b.t, d: b.d, name: b.c.name })) : null); if (ch) ch.forEach(q => { if (q.t < P.A || q.t >= P.B || !vis(q.t) && !(vis(q.t + q.d))) return; g.font = '800 15px Archivo,Arial'; g.fillStyle = K.ink; g.textAlign = 'left'; const xx = ox + q.t * ppb - 5, nx = xx + q.d * ppb; g.fillText(q.name, xx < 6 && nx > 60 ? 6 : xx, 10); g.textAlign = 'center'; });
    it.ev.forEach(e => { if (e.t < P.A - 1e-6 || e.t >= P.B - 1e-6 || !vis(e.t)) return; const x = ox + e.t * ppb, act = k == 0 && pos >= e.t - .01 && pos < e.t + Math.max(.12, e.d); g.globalAlpha = x < x0 - 6 && !act ? .45 : 1;
      if (e.dir) { g.fillStyle = K.mute; const y = h - 9; g.beginPath(); if (e.dir == 'D') { g.moveTo(x - 5, y - 4); g.lineTo(x + 5, y - 4); g.lineTo(x, y + 5); } else { g.moveTo(x - 5, y + 4); g.lineTo(x + 5, y + 4); g.lineTo(x, y - 5); } g.fill(); }
      e.n.forEach(n => { const y = yy(n.s) + .5; g.beginPath(); g.arc(x, y, act ? r + 2 : r, 0, 7); g.fillStyle = e.dead ? K.soft : n.g ? FCOL[n.g] : K.soft; g.fill(); if (act) { g.lineWidth = 2.5; g.strokeStyle = K.hot; g.stroke(); } g.fillStyle = n.g && !e.dead ? '#10282f' : K.ink; g.font = `800 ${Math.min(14, sp * .82)}px Archivo,Arial`; g.fillText(e.dead || /x/.test(n.x) ? '×' : n.f, x, y + .5); });
      const q = e.n[0].x; if (q) { const z = q.includes('h') ? 'H' : q.includes('p') ? 'P' : q.includes('/') ? 'sl.' : q.includes('b') ? 'bend 1' : q.includes('d') ? 'bend ½' : q.includes('m') ? 'PM' : q.includes('t') ? 'T' : q.includes('o') ? 'harm.' : ''; g.font = '700 13px Archivo,Arial'; g.fillStyle = K.ink; g.fillText(z + (q.includes('~') ? ' vib.' : ''), x, ch ? top + 0 - 9 : 11); } g.globalAlpha = 1; }); });
  g.fillStyle = K.hot; g.fillRect(x0 - 1, 0, 2, h); if (P.on && !P.wait && a < 0) { g.font = '800 34px Archivo,Arial'; g.fillText(Math.max(1, Math.ceil(-a)), x0 - 34, h / 2); }
}
/* ---- écoute ---- */
const tpl = ns => { const v = new Float32Array(12); ns.forEach(m => [[0, 1], [12, .6], [19, .45], [24, .3], [28, .2]].forEach(([d, w]) => v[(m + d) % 12] += w)); return v.map(Math.sqrt); };
const cosi = (a, b) => { let d = 0, x = 0, y = 0; for (let i = 0; i < 12; i++) { d += a[i] * b[i]; x += a[i] * a[i]; y += b[i] * b[i]; } return x && y ? d / Math.sqrt(x * y) : 0; };
let RIV = null; // l'accord attendu doit ressembler au son ET battre les accords voisins
function chordOk(e, c) {
  if (!RIV) RIV = NOTES.flatMap((_, r) => ['maj', 'min'].map(k => { const v = voicings(r, k)[0]; return tpl(v.fr.map((f, i) => f == null ? null : STDT[6 - i] + f).filter(x => x != null)); }));
  const h = c.map(Math.sqrt), T = tpl(e.n.map(n => TUNE[n.s] + n.f)), s = cosi(h, T); P.sim = s; if (s < .86) return false; return RIV.every(t => cosi(t, T) > .88 || cosi(h, t) < s * 1.005);
}
function listen() {
  if (!Snd.mic.on) return; const e = P.on && P.wait && P.it.ev[P.wi], M = Snd.listen(!!(e && e.n.length > 1)), now = performance.now(); if (P.tuner) P.tuner(M);
  if (!e) return; const h = $('heard'); $('hn').textContent = M.midi ? nName(Math.round(M.midi)) : '…'; if (P.anim || now - P.wt < 90) return; let ok = false;
  if (e.n.length == 1) { const n = e.n[0], T = TUNE[n.s] + (/o/.test(n.x) ? { 12: 12, 7: 19, 5: 24 }[n.f] : n.f + (/b/.test(n.x) ? 2 : /d/.test(n.x) ? 1 : 0)); ok = e.dead || M.midi && Math.abs(M.midi - T) < .5 && (T != P.lastT || M.onset > P.wt); $('hs').textContent = M.midi ? (Math.abs(M.midi - T) < .5 ? 'Oui !' : M.midi < T ? 'Plus aigu' : 'Plus grave') : 'Attendu : ' + nName(T); if (ok) P.lastT = T; }
  else { ok = M.rms > .008 && M.onset > P.wt && now - M.onset > 70 && (e.dead || chordOk(e, M.chroma)); $('hs').textContent = 'Attendu : ' + (e.c ? e.c.name : 'les notes affichées'); if (ok) P.lastT = -1; }
  if (P.skip) { ok = true; P.skip = 0; P.hits--; }
  h.classList.toggle('ok', ok || now - (P.okT || 0) < 250); if (ok) { P.okT = now; strike(e); P.hits++; const E = P.it.ev, from = poseOf(e); let k = P.wi + 1; if (k >= E.length || E[k].t >= P.B) { onPass(); k = E.findIndex(z => z.t >= P.A - 1e-6); if (P.loop == 'off') { stop(); return; } } P.wi = k; P.anim = { t: now, from }; P.wt = now; }
}
/* ---- boucle d'image ---- */
let lt = 0; function loop(ts) {
  requestAnimationFrame(loop); const dt = Math.min(.05, (ts - lt) / 1000 || .016); lt = ts; if (!P.it) return;
  if (P.on) { if (P.wait) { const t = P.it.ev[P.wi].t - P.A; P.abs += (t - P.abs) * Math.min(1, dt * 14); if (Math.abs(t - P.abs) > 2) P.abs = t; }
    else { P.abs = nowAbs(); P.playSec += dt; tickTime(dt); const cy = Math.floor(P.abs / span()); if (P.abs >= 0 && cy > P.cyc) { P.cyc = cy; onPass(); if (P.loop != 'off' && P.step) { const v = Math.min(P.goal || 220, P.bpm + P.step); if (v != P.bpm) { setBpm(v); syncUI(); } } } if (P.loop == 'off' && P.abs >= span()) { P.abs = span() - .001; stop(); } else if (P.it.ev.length && P.abs >= P.start - .01) { const i = idx(posOf(P.abs)); if (i != P.vis && i >= 0) { P.vis = i; const e = P.it.ev[i]; if (e.t >= P.A) strike(e); } } } }
  { const E = P.it.ev; let k = P.pre; while (k < E.length && E[k].pose) k++; P.pre = k; const near = P.on ? E.findIndex((e, i) => i > P.vis && !e.pose) : k; if (E[near] && (!P.on || near - P.vis < 24)) poseOf(E[near]); }
  if (P.it.tmap && P.it.tmap.length > 1 && !P.wait) { const p = posOf(P.abs), M = P.it.tmap; let v = M[0].v; for (const z of M) if (z.t <= p + 1e-3) v = z.v; else break; if (v != P.tv) { P.tv = v; setBpm(v * P.ratio); syncUI(); } }
  listen(); hands(dt, ts / 1000); W.L.g.visible = W.H.g.visible = !P.quiz; if (P.quiz) { W.hx = 15; W.pick.visible = false; for (let s = 1; s <= 6; s++) W.g.strings[s].press = null; } W.g.update(ts / 1000, dt); camera(dt); W.R.render(W.S, W.cam); lane(); mapDraw();
}
