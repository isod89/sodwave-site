// Calcul des positions de main gauche : la main cherche elle-même la posture la plus confortable pour chaque doigté.
const qEuler = (pitch, yaw, roll) => new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, roll, yaw, 'ZXY'));
const WORLD = () => W;
const UPT = V3(-.45, 0, -1).normalize();
// corps de l'instrument, là où la main et l'avant-bras peuvent le toucher : bord gauche selon la hauteur (échancrure comprise), puis z min et z max
const BODYB = { elec: { x: y => y < 3.6 ? 41.8 : y < 8 ? 44.2 : y < 13 ? 41.1 : 45.6, m: 41.1, y: 2.4, z0: -5.95, z1: -1.35 }, aco: { x: y => y < 3.6 ? 37 : y < 8 ? 44.1 : y < 14 ? 42.1 : 46.6, m: 37, y: 2.7, z0: -11, z1: -.56 }, bass: { x: y => y < 4 ? 56.2 : y < 8.2 ? 58 : y < 13.4 ? 54.6 : 58.2, m: 54.6, y: 2.8, z0: -5.95, z1: -1.35 } };
// distance au manche (négative à l'intérieur) : touche plate devant, dos arrondi
const neckB = x => (SCALE > 80 ? 1.63 : 1.55) + .4 * clamp(x / (SCALE * .62), 0, 1);
function neckD(x, y, z) {
  const h = halfW(Math.max(0, x)); if (z > -.55) { const dy = Math.abs(y) - h, dz = z - .3; return dy > 0 && dz > 0 ? Math.hypot(dy, dz) : Math.max(dy, dz); }
  const b = neckB(x), u = -z - .55, k = Math.hypot(y / h, u / b); return k < 1e-4 ? -h : (k - 1) * Math.hypot(y, u) / k;
}
const bodyD = (B, x, y, z) => -Math.min(x - B.x(y), y - B.y, z - B.z0, B.z1 - z);
const backZ = (x, y) => -.55 - neckB(x) * Math.sqrt(Math.max(0, 1 - (y / halfW(Math.max(0, x))) ** 2));
// points de peau de la paume, pris sur le vrai maillage, pour que rien ne traverse le manche
const PALMP = (() => { let L; return () => { if (L) return L; const g = HandGeo.geo, P = g.attributes.position.array, I = g.attributes.skinIndex.array, w = g.attributes.skinWeight.array, C = []; for (let i = 0; i < P.length / 3; i += 3) { let q = 0; for (let k = 0; k < 4; k++) if (I[i * 4 + k] == 0) q += w[i * 4 + k]; if (q > .55) C.push([P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]); } L = [C[0]]; const D = C.map(() => 1e9); while (L.length < 44) { const a = L[L.length - 1]; let b = 0; C.forEach((c, i) => { const d = (c[0] - a[0]) ** 2 + (c[1] - a[1]) ** 2 + (c[2] - a[2]) ** 2; if (d < D[i]) D[i] = d; if (D[i] > D[b]) b = i; }); L.push(C[b]); } return L; }; })();
// avant-bras : du poignet vers le coude, sous le manche et près du buste. Le coude n'est pas fixe : comme un vrai joueur, on l'écarte
// ou on le rentre de quelques centimètres pour garder le poignet dans l'axe. _w.x = flexion (+) ou extension (-), _w.y = déviation cubitale (+) ou radiale (-)
const _e = V3(), _w = V3(), _wl = V3(), _wd = V3(), WMAX = .6;
function armDir(p, q) {
  const f0 = V3(0, 0, 1).applyQuaternion(q), L = _wl.set(1, 0, 0).applyQuaternion(q), D = _wd.set(0, 1, 0).applyQuaternion(q), o = HAND.mcp[1].clone().applyQuaternion(q).negate().add(p), ey = 27 - o.y, ez = -18 - o.z, x0 = 17 + .46 * p.x, ex = o.x - (ey * L.y + ez * L.z) / Math.max(.5, L.x), a = _e.set(x0 + 8 * Math.tanh((ex - x0) / 8) - o.x, ey, ez).normalize().clone();
  const f = f0.clone().negate(), g = a.angleTo(f), r = g > WMAX ? f.multiplyScalar(Math.sin(g - WMAX)).addScaledVector(a, Math.sin(WMAX)).normalize() : a; _w.g = g; const c = -a.dot(f0); _w.x = Math.atan2(-a.dot(D), c); _w.y = Math.atan2(a.dot(L), c); return r;
}
const SEG = [[0, .35, 0], [0, .7, 1], [1, 0, 1], [1, .5, 2], [2, 0, 2], [2, .5, 3]];
const poseCache = new Map(), _b = V3(), SF = [];
// deux doigts voisins ne peuvent pas occuper la même place : somme des chevauchements au carré, avec un peu de souplesse pour la chair
function clash(A, B, i) {
  let c = 0; const ra = HAND.rad[i], rb = HAND.rad[i + 1];
  for (let k = 1; k <= 6; k++) { const t = k * .5, a = Math.min(2, Math.floor(t)), u = t - a, P = A.P[a], Q = A.P[a + 1], x = P.x + (Q.x - P.x) * u, y = P.y + (Q.y - P.y) * u, z = P.z + (Q.z - P.z) * u, r = ra[a] + (ra[a + 1] - ra[a]) * u; let m = 1e9;
    for (let b = k < 3 ? 1 : 0; b < 3; b++) { const S = B.P[b], E = B.P[b + 1], dx = E.x - S.x, dy = E.y - S.y, dz = E.z - S.z, h = clamp(((x - S.x) * dx + (y - S.y) * dy + (z - S.z) * dz) / (dx * dx + dy * dy + dz * dz), 0, 1), d = Math.hypot(S.x + dx * h - x, S.y + dy * h - y, S.z + dz * h - z) - r - rb[b] - (rb[b + 1] - rb[b]) * h; if (d < m) m = d; }
    if (m < -.18) c += (m + .18) ** 2; }
  return c;
}
// shape : {doigt: {s, f, s2?}} ; pos : case de l'index ; ry : corde de référence quand rien n'est appuyé
function lhPose(shape, pos, refS = 3) {
  const W0 = WORLD();
  const key = JSON.stringify([shape, pos, refS, W0.kind, NS]); let hit = poseCache.get(key); if (hit) return hit;
  const T = [], W = [], B = [], used = [1, 2, 3, 4].filter(g => shape[g]);
  let ys = 0; used.forEach(g => ys += strY(shape[g].s, 10)); const yr = used.length ? ys / used.length : strY(refS, 10);
  // doigts serrés dans la même case : on les répartit
  const ext = SCALE > 80 && pos < 5 ? [0, 0, 1, 1.55, 2] : [0, 0, 1, 2, 3]; const by = {}; used.forEach(g => { if (shape[g].s2 == null) (by[shape[g].f] = by[shape[g].f] || []).push(g); });
  for (let g = 1; g <= 4; g++) {
    const a = shape[g], r = HAND.rad[g - 1][3];
    if (a && a.o) { T.push(V3(fretX(a.f), strY(a.s, fretX(a.f)), r + .4)); W.push(1); B.push(null); }
    else if (a) {
      const gap = fretX(a.f) - fretX(a.f - 1); let x = fretX(a.f) - Math.min(.95, gap * .33); const grp = by[a.f];
      if (a.s2 != null) { const xx = x + .1; T.push(V3(xx, strY(a.s2, xx) - .2, r + PRZ + .14)); B.push(a); }
      else { if (grp && grp.length > 1) { const k = grp.indexOf(g), n = grp.length, near = grp.some(h => h != g && Math.abs(shape[h].s - a.s) < 3); if (near) x = fretX(a.f) - .55 - (n - 1 - k) * Math.min(.85, Math.max(.32, gap - 1.1) / (n - 1)); } T.push(V3(x, strY(a.s, x), r + PRZ)); B.push(null); }
      W.push(1);
    } else { const c = Math.max(1, pos + ext[g]); let x = fretX(c) - Math.min(1.1, (fretX(c) - fretX(c - 1)) * .4); if (used.length) { const lo = used.filter(u => u < g).pop(), hi = used.find(u => u > g), X = u => fretX(shape[u].f) - .8, w = clamp((fretX(c) - fretX(c - 1)) * .95, 2, 2.9); x = lo && hi ? X(lo) + (X(hi) - X(lo)) * (g - lo) / (hi - lo) : lo ? X(lo) + (g - lo) * w : X(hi) - (hi - g) * w; } T.push(V3(x, clamp(yr + .35, .2 - SA, SA + .3) , 1.75 + (g == 4 ? .25 : 0))); W.push(.22); B.push(null); }
  }
  const mx = (T[1].x + T[2].x) / 2, barre = B.find(b => b), BB = BODYB[W0.kind], PP = PALMP(), H = HAND.th, tl = H.len[0] + H.len[1] + H.len[2], tx0 = (T[0].x + T[1].x) / 2 + .1, free = mx > (W0.kind == 'aco' ? 30 : SCALE * .6), hd = (x, y, z, r) => { const d = neckD(x, y, z) - r; return d < 0 ? d * d : 0; }, bd = (x, y, z, r) => { const d = bodyD(BB, x, y, z) - r; return d < 0 && x > BB.m - r ? d * d * (free ? 14 : 4) : 0; };
  const f = v => {
    const q = qEuler(v[3], v[4], v[5]), L = V3(1, 0, 0).applyQuaternion(q), D = V3(0, 1, 0).applyQuaternion(q), F = V3(0, 0, 1).applyQuaternion(q), p = V3(v[0], v[1], v[2]), org = HAND.mcp[1].clone().applyQuaternion(q).multiplyScalar(-1).add(p); let c = 0;
    for (let i = 0; i < 4; i++) {
      const M = HAND.mcp[i].clone().applyQuaternion(q).add(org), s = SF[i] = solveFinger(i, M, L, F, D, T[i]), w = W[i];
      c += w * s.over * s.over * 60 + w * (s.abd - HAND.splay[i]) ** 2 * 2.2; const fl = s.flex; c += w * (Math.max(0, -.15 - fl) ** 2 * 6 + Math.max(0, fl - 1.35) ** 2 * 6);
      if (B[i]) { const b = B[i], y1 = strY(b.s, T[i].x) + .25, full = b.s2 - b.s > 2, R = HAND.rad[i]; c += s.pip * s.pip * (full ? 4 : 1); for (let k = 2; k <= 12; k++) { const t = k / 4, a = Math.min(2, Math.floor(t)), pt = _b.copy(s.P[a]).lerp(s.P[a + 1], t - a), rr = R[a] + (R[a + 1] - R[a]) * (t - a); if (pt.y < y1) c += (pt.z - rr - PRZ - .14) ** 2 * 9 + Math.max(0, Math.abs(pt.x - T[i].x) - .12) ** 2 * 14; else c += hd(pt.x, pt.y, pt.z, rr) * 6; } }
      else if (w == 1) { c += Math.max(0, .82 + s.d[2].z) ** 2 * 3 + Math.max(0, s.pip - 1.75) ** 2 * 5 + Math.max(0, .5 - s.pip) ** 2 * 3; }
      else c += Math.max(0, .5 - s.pip) ** 2 * .6 + Math.max(0, s.pip - 1.5) ** 2 * .6;
      const r = HAND.rad[i]; if (!B[i]) for (let k = 0; k < 6; k++) { const S = SEG[k], P = s.P[S[0]], Q = s.P[S[0] + 1], t = S[1], x = P.x + (Q.x - P.x) * t, y = P.y + (Q.y - P.y) * t, z = P.z + (Q.z - P.z) * t; c += (hd(x, y, z, r[S[2]] * (k > 3 ? .7 : 1)) + bd(x, y, z, r[S[2]])) * 34 * (.5 + w); }
      c += (hd(M.x, M.y, M.z, 1.12) + bd(M.x, M.y, M.z, 1.1)) * 14;
    }
    for (let i = 0; i < 3; i++) c += clash(SF[i], SF[i + 1], i) * (W[i] == 1 && W[i + 1] == 1 ? 5 : 9);
    const ox = org.x, oy = org.y, oz = org.z; for (const a of PP) { const x = L.x * a[0] + D.x * a[1] + F.x * a[2] + ox, y = L.y * a[0] + D.y * a[1] + F.y * a[2] + oy, z = L.z * a[0] + D.z * a[1] + F.z * a[2] + oz; c += (hd(x, y, z, .1) + bd(x, y, z, .1)) * 10; }
    const arm = armDir(p, q); c += Math.max(0, _w.g - .4) ** 2 * (free ? 1.6 : 3) + (free ? 2.7 : 9) * (Math.max(0, -_w.x - .3) ** 2 + Math.max(0, _w.x - .4) ** 2 + Math.max(0, _w.y - .14) ** 2 + Math.max(0, -_w.y - .22) ** 2); for (let k = 0; k < 4; k++) { const x = ox + arm.x * k * 4, y = oy + arm.y * k * 4, z = oz + arm.z * k * 4, r = 2.2 + k * .55; c += (hd(x, y, z, r) + bd(x, y, z, r)) * 5; }
    // pouce : pulpe au dos du manche, presque tendu, en face de l'index et du majeur
    const tx = v[6], ty = v[7], tz = backZ(tx, ty) - .76, C = _b.copy(H.cmc).applyQuaternion(q).add(org), dx = tx - C.x, dy = ty - C.y, dz = tz - C.z, ds = Math.hypot(dx, dy, dz), ra = ds / tl, kt = free ? .25 : 1; c += (Math.max(0, ra - .97) ** 2 * 260 + Math.max(0, .93 - ra) ** 2 * 60) * kt + (tx - tx0) ** 2 * .1 + (ty - .1) ** 2 * .22 + Math.max(0, Math.abs(ty) - 1.2) ** 2 * 6 + Math.max(0, tx - (BB.m - 1.5)) ** 2 * 3;
    for (let k = 0; k < 3; k++) { const t = .3 + k * .22; c += hd(C.x + dx * t, C.y + dy * t, C.z + dz * t, 1.02 - k * .08) * 16; }
    const dr = H.dir.clone().applyQuaternion(q), an = Math.acos(clamp((dr.x * dx + dr.y * dy + dr.z * dz) / ds, -1, 1)); c += Math.max(0, an - .6) ** 2 * 1.5;
    c += (v[0] - mx + .2) ** 2 * .03 + (v[3] - (free ? .5 : .7)) ** 2 * .35 + (v[4] + .12) ** 2 * 1.1 + v[5] ** 2 * 1.4 + (v[1] - 4.2) ** 2 * .02 + (v[2] - .6) ** 2 * .02; return c;
  };
  let best = null; for (const s of [[mx, 4.8, .6, .5, -.12, 0], [mx, 5.4, -1, .15, -.2, 0], [mx + 1, 5.4, .8, .9, -.35, .1], ...(free ? [[mx - 2, 6, 2.2, .7, .25, 0], [mx - 1.5, 7, .6, .2, .2, 0], [mx - 2.5, 5.6, 0, .4, .35, 0], [mx - 2.5, 5.6, 0, .4, -.5, 0], [mx - 3.5, 6.4, 3.2, .1, .1, 0], [mx - 5, 5.2, 2.4, .2, .55, 0], [mx - 1, 6.8, 3.6, -.1, -.2, 0]] : [])]) {
    let v = s.concat(tx0, 0), c = f(v), st = [.8, .8, .8, .25, .2, .15, .8, .5]; for (let k = 0; k < 44; k++) { let imp = false; for (let i = 0; i < 8; i++) for (const sg of [1, -1]) { const u = v.slice(); u[i] += sg * st[i]; const d = f(u); if (d < c) { c = d; v = u; imp = true; break; } } if (!imp) st = st.map(x => x * .5); if (st[0] < .02) break; }
    if (!best || c < best.c) best = { c, v };
  }
  const v = best.v, r = { p: V3(v[0], v[1], v[2]), q: qEuler(v[3], v[4], v[5]), T, th: V3(v[6], v[7], backZ(v[6], v[7]) - .76), c: best.c, v, press: [0, 1, 2, 3].map(i => shape[i + 1] || null) };
  poseCache.set(key, r); return r;
}
