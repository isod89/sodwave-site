// Calcul des positions de main gauche : la main cherche elle-même la posture la plus confortable pour chaque doigté.
const qEuler = (pitch, yaw, roll) => new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, roll, yaw, 'ZXY'));
const NECKZ = [-2.45, .32];
const boxDist = (p, hw) => { const dy = Math.max(Math.abs(p.y) - hw, 0), dz = Math.max(NECKZ[0] - p.z, p.z - NECKZ[1], 0); if (dy || dz) return Math.hypot(dy, dz); return -Math.min(hw - Math.abs(p.y), NECKZ[1] - p.z, p.z - NECKZ[0]); };
const PALM = [[V3(-2.9, -.5, 8), 1.05], [V3(-1.9, -.8, 5.4), 1.2], [V3(1, -.7, 7.4), 1.05], [V3(2.5, -.8, 6.6), 1], [V3(-3.2, -1.3, 5), 1]];
const poseCache = new Map();
// shape : {doigt: {s, f, s2?}} ; pos : case de l'index ; ry : corde de référence quand rien n'est appuyé
function lhPose(shape, pos, refS = 3) {
  const key = JSON.stringify([shape, pos, refS, SCALE, NS]); let hit = poseCache.get(key); if (hit) return hit;
  const T = [], W = [], B = [], used = [1, 2, 3, 4].filter(g => shape[g]);
  let ys = 0; used.forEach(g => ys += strY(shape[g].s, 10)); const yr = used.length ? ys / used.length : strY(refS, 10);
  // doigts serrés dans la même case : on les répartit
  const ext = SCALE > 80 && pos < 5 ? [0, 0, 1, 1.55, 2] : [0, 0, 1, 2, 3]; const by = {}; used.forEach(g => { if (shape[g].s2 == null) (by[shape[g].f] = by[shape[g].f] || []).push(g); });
  for (let g = 1; g <= 4; g++) {
    const a = shape[g], r = HAND.rad[g - 1][3];
    if (a && a.o) { T.push(V3(fretX(a.f), strY(a.s, fretX(a.f)), r + .4)); W.push(1); B.push(null); }
    else if (a) {
      const gap = fretX(a.f) - fretX(a.f - 1); let x = fretX(a.f) - Math.min(.95, gap * .33); const grp = by[a.f];
      if (a.s2 != null) { const xx = x + .1; T.push(V3(xx, strY(a.s2, xx) - .2, r + PRZ + .06)); B.push(a); }
      else { if (grp && grp.length > 1) { const k = grp.indexOf(g), n = grp.length, near = grp.some(h => h != g && Math.abs(shape[h].s - a.s) < 2); if (near) x = fretX(a.f) - .55 - (n - 1 - k) * Math.min(.85, (gap - 1.1) / (n - 1)); } T.push(V3(x, strY(a.s, x), r + PRZ)); B.push(null); }
      W.push(1);
    } else { const c = Math.max(1, pos + ext[g]); let x = fretX(c) - Math.min(1.1, (fretX(c) - fretX(c - 1)) * .4); if (used.length > 1) { const u = used.reduce((a, b) => Math.abs(b - g) < Math.abs(a - g) ? b : a); x = fretX(shape[u].f) - .9 + (g - u) * 2; } T.push(V3(x, clamp(yr + .35, .2 - SA, SA + .3) , 1.75 + (g == 4 ? .25 : 0))); W.push(.22); B.push(null); }
  }
  const mx = (T[1].x + T[2].x) / 2, barre = B.find(b => b);
  const f = v => {
    const q = qEuler(v[3], v[4], v[5]), L = V3(1, 0, 0).applyQuaternion(q), D = V3(0, 1, 0).applyQuaternion(q), F = V3(0, 0, 1).applyQuaternion(q), p = V3(v[0], v[1], v[2]), org = HAND.mcp[1].clone().applyQuaternion(q).multiplyScalar(-1).add(p); let c = 0;
    for (let i = 0; i < 4; i++) {
      const M = HAND.mcp[i].clone().applyQuaternion(q).add(org), s = solveFinger(i, M, L, F, D, T[i]), w = W[i];
      c += w * s.over * s.over * 60 + w * (s.abd - HAND.splay[i]) ** 2 * 2.2; const fl = s.flex; c += w * (Math.max(0, -.15 - fl) ** 2 * 6 + Math.max(0, fl - 1.35) ** 2 * 6);
      if (B[i]) { c += s.pip * s.pip * 5; const n = 6; for (let k = 0; k <= n; k++) { const t = k / n * 3, a = Math.min(2, Math.floor(t)), pt = s.P[a].clone().lerp(s.P[a + 1], t - a); if (pt.y < halfW(pt.x) + .2) c += (pt.z - .72) ** 2 * 2.5; } }
      else if (w == 1) { c += Math.max(0, .82 + s.d[2].z) ** 2 * 3 + Math.max(0, s.pip - 1.75) ** 2 * 5 + Math.max(0, .5 - s.pip) ** 2 * 3; }
      else c += Math.max(0, .5 - s.pip) ** 2 * .6 + Math.max(0, s.pip - 1.5) ** 2 * .6;
      const hw = halfW(T[i].x), r = HAND.rad[i];
      if (!B[i]) [[0, 1, .35, r[0]], [0, 1, .7, r[1]], [1, 2, 0, r[1]], [1, 2, .5, r[2]], [2, 3, 0, r[2]], [2, 3, .5, r[3]]].forEach(([a, b, t, rr], k) => { const d = boxDist(s.P[a].clone().lerp(s.P[b], t), hw) - rr * (k > 3 ? .7 : 1); if (d < 0) c += d * d * 14 * (.4 + w); });
    }
    const hw = halfW(v[0]); PALM.forEach(([a, r]) => { const d = boxDist(a.clone().applyQuaternion(q).add(org), hw) - r; if (d < 0) c += d * d * 12; });
    c += (v[0] - mx + .2) ** 2 * .03 + (v[3] - .5) ** 2 * .35 + (v[4] + .12) ** 2 * 1.1 + v[5] ** 2 * 1.4 + (v[1] - 4.2) ** 2 * .02 + (v[2] - .6) ** 2 * .02; return c;
  };
  let best = null; for (const s of [[mx, 4.6, .6, .5, -.12, 0], [mx, 5, -1, .15, -.2, 0], [mx + 1, 5.2, .8, .9, -.35, .1]]) {
    let v = s.slice(), c = f(v), st = [.8, .8, .8, .25, .2, .15]; for (let k = 0; k < 34; k++) { let imp = false; for (let i = 0; i < 6; i++) for (const sg of [1, -1]) { const u = v.slice(); u[i] += sg * st[i]; const d = f(u); if (d < c) { c = d; v = u; imp = true; break; } } if (!imp) st = st.map(x => x * .55); if (st[0] < .015) break; }
    if (!best || c < best.c) best = { c, v };
  }
  const v = best.v, tx = clamp(v[0] - 1.2, -1, 60);
  const r = { p: V3(v[0], v[1], v[2]), q: qEuler(v[3], v[4], v[5]), T, th: V3(tx, barre ? .1 : -.55, NECKZ[0] - .62), c: best.c, v, press: [0, 1, 2, 3].map(i => shape[i + 1] || null) };
  poseCache.set(key, r); return r;
}
