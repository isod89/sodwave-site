// Scène, caméras et animation des deux mains.
const $ = i => document.getElementById(i);
const W = { root: null, G: {}, kind: 'elec', view: 'yeux', orb: { a: 0, b: 0, z: 1 }, hx: 8, lefty: false, marks: [] };
function initScene() {
  const st = $('stage'), R = W.R = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  R.outputEncoding = THREE.sRGBEncoding; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; st.prepend(R.domElement);
  const S = W.S = new THREE.Scene(); S.background = new THREE.Color('#0f3d4a'); S.fog = new THREE.Fog('#0f3d4a', 90, 230); S.environment = envMap(R);
  const root = W.root = new THREE.Group(); S.add(root);
  const k = W.key = new THREE.DirectionalLight('#fff0dc', 1.35); k.castShadow = true; k.shadow.mapSize.set(2048, 2048); Object.assign(k.shadow.camera, { left: -26, right: 34, top: 26, bottom: -26, near: 10, far: 150 }); k.shadow.bias = -.0005; k.shadow.normalBias = .05; k.shadow.radius = 3; root.add(k, k.target);
  root.add(new THREE.HemisphereLight('#d8eef2', '#8a6a58', .28)); const und = new THREE.DirectionalLight('#ffe2c8', .55); und.position.set(-10, -30, -40); root.add(und);
  const rim = new THREE.DirectionalLight('#8fd8ff', .5); rim.position.set(20, 50, 20); root.add(rim);
  // tapis et jambe
  const rug = new THREE.Mesh(new THREE.CircleGeometry(120, 90), new THREE.MeshStandardMaterial({ roughness: 1, map: canvasTex(1024, 1024, (g, w) => { const c = ['#124653', '#164f5d', '#124653', '#1b5a69', '#134855', '#0f3d4a']; for (let i = 0; i < 6; i++) { g.fillStyle = c[i]; g.beginPath(); g.arc(w / 2, w / 2, w / 2 * (1 - i * .15), 0, 7); g.fill(); } }) })); rug.position.set(25, 62, -52); rug.lookAt(25, 62 - 80, -52 + 60); rug.receiveShadow = false; root.add(rug);
  const den = new THREE.MeshStandardMaterial({ color: '#2b4a68', roughness: .95 }), shoe = new THREE.MeshStandardMaterial({ color: '#f1efe9', roughness: .8 }), o = V3(0, .6, .8), gv = V3(0, .8, -.6);
  const leg = W.leg = new THREE.Group(); root.add(leg); const limb = (a, b, r1, r2) => { const d = b.clone().sub(a), l = d.length(), g = new THREE.CylinderGeometry(r2, r1, l, 28, 1), m = mesh(g, den); m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); leg.add(m); const k = mesh(new THREE.SphereGeometry(r2, 28, 20), den); k.position.copy(b); leg.add(k); };
  [[66, 61, 20]].forEach(([x0, x1, y]) => { const c = V3(x1, y + 5, -9), hip = c.clone().addScaledVector(o, -30), kn = c.clone().addScaledVector(o, 20); hip.x = x0; const ft = kn.clone().addScaledVector(gv, 42).addScaledVector(o, 3); limb(hip, kn, 8.8, 7); limb(kn, ft, 6.8, 5); const s = mesh(new THREE.SphereGeometry(5, 24, 16), shoe); s.scale.set(.95, 1, 2.5); s.position.copy(ft).addScaledVector(o, 6).addScaledVector(gv, 2); s.quaternion.setFromUnitVectors(V3(0, 0, 1), o); leg.add(s); });
  W.L = new Hand3D({ numbers: true }); W.H = new Hand3D({ numbers: false }); W.H.g.scale.x = -1; root.add(W.L.g, W.H.g);
  // médiator
  { const s = new THREE.Shape(); s.moveTo(0, -.05); s.bezierCurveTo(.35, .3, 1.35, 1.6, 1.15, 2.3); s.bezierCurveTo(.9, 2.75, -.9, 2.75, -1.15, 2.3); s.bezierCurveTo(-1.35, 1.6, -.35, .3, 0, -.05); const g = new THREE.ExtrudeGeometry(s, { depth: .06, bevelEnabled: true, bevelSize: .03, bevelThickness: .02, bevelSegments: 2 }); g.rotateX(Math.PI / 2); W.pick = mesh(g, new THREE.MeshPhysicalMaterial({ color: '#ffd23f', roughness: .25, clearcoat: .8 })); root.add(W.pick); }
  W.cam = new THREE.PerspectiveCamera(40, 1, 1, 600); setKind('elec');
  // pastilles sur le manche
  W.disc = new THREE.CircleGeometry(.43, 28); W.pool = Array.from({ length: 130 }, () => { const m = new THREE.Mesh(W.disc, new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, depthWrite: false })); m.visible = false; m.renderOrder = 2; root.add(m); return m; });
  W.ring = new THREE.Mesh(new THREE.RingGeometry(.44, .62, 36), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, toneMapped: false, depthWrite: false })); W.ring.renderOrder = 3; W.ring.visible = false; root.add(W.ring);
  const ro = new ResizeObserver(size); ro.observe(st); size();
  let dn = null, pts = new Map(), pd = 0; const el = R.domElement;
  el.addEventListener('pointerdown', e => { el.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); dn = [e.clientX, e.clientY, 0]; });
  el.addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY]); if (dn) dn[2] += Math.abs(dx) + Math.abs(dy); if (pts.size == 1) { W.orb.a = clamp(W.orb.a - dx * .006, -2.6, 2.6); W.orb.b = clamp(W.orb.b + dy * .006, -1.3, 1.3); } else { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pd) W.orb.z = clamp(W.orb.z * pd / d, .4, 2.6); pd = d; } });
  const up = e => { pts.delete(e.pointerId); pd = 0; if (dn && dn[2] < 6 && e.type == 'pointerup') tapBoard(e); dn = null; }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('wheel', e => { e.preventDefault(); W.orb.z = clamp(W.orb.z * Math.exp(e.deltaY * .0012), .4, 2.6); }, { passive: false });
  el.addEventListener('dblclick', () => W.orb = { a: 0, b: 0, z: 1 });
}
function size() { const s = $('stage'), w = s.clientWidth, h = s.clientHeight; if (!w || !h) return; W.R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); W.R.setSize(w, h, false); W.cam.aspect = w / h; W.cam.updateProjectionMatrix(); }
function setKind(k, n) { // n : nombre de cordes de la basse
  const bs = k == 'bass', ns = bs ? clamp(n || 4, 4, 6) : 6, id = bs ? k + ns : k; setGeo(ns, bs); NF = bs ? 21 : k == 'aco' ? 20 : 22; if (!W.G[id]) { W.G[id] = bs ? buildBass(ns) : buildGuitar(k); W.root.add(W.G[id]); } for (const x in W.G) W.G[x].visible = x == id;
  if ((W.kind == 'bass') != bs) { cur.init = 0; P.tx = P.py = P.tsy = P.rb = null; if (cs.p) W.snap = 1; } W.kind = k; W.g = W.G[id]; W.leg.position.x = bs ? 17 : 0; for (let s = 1; s <= NS; s++) W.g.strings[s].key = '';
}
function setLefty(v) { W.lefty = v; W.root.scale.x = v ? -1 : 1; W.pool.forEach(m => m.scale.x = v ? -1 : 1); }
const texC = {}; function discTex(t, c, ring) { const k = t + c + (ring || ''); if (texC[k]) return texC[k]; return texC[k] = canvasTex(96, 96, g => { g.beginPath(); g.arc(48, 48, 44, 0, 7); g.fillStyle = c; g.fill(); if (ring) { g.lineWidth = 7; g.strokeStyle = ring; g.beginPath(); g.arc(48, 48, 42, 0, 7); g.stroke(); } g.fillStyle = c == '#ff5a3c' || c == '#10282f' ? '#fff' : '#10282f'; g.font = `800 ${t.length > 2 ? 36 : t.length > 1 ? 42 : 54}px Archivo,Arial,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 48, 52); }); }
// liste : {s,f,t,c,o}
function showMarks(list) { W.pool.forEach((m, i) => { const a = list[i]; m.visible = !!a; if (!a) return; const x = a.f ? fretX(a.f) - Math.min(.95, (fretX(a.f) - fretX(a.f - 1)) * .42) : -1.05; m.position.set(x, strY(a.s, Math.max(0, x)), a.f ? .085 : .34); m.material.map = discTex(a.t || '', a.c || '#ffffff', a.r); m.material.opacity = a.o || .95; m.material.needsUpdate = true; }); }

/* ---- main droite, dans son repère miroir (x' = -x) ---- */
const rhF = V3(.56, .76, -.33).normalize(), rhD0 = V3(.16, .22, .96);
const rhQ = (roll, F = rhF, D0 = rhD0) => { const D = D0.clone().addScaledVector(F, -D0.dot(F)).normalize(), L = D.clone().cross(F); const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(L, D, F)); return roll ? q.premultiply(new THREE.Quaternion().setFromAxisAngle(F, roll)) : q; };
// posture de slap cherchée par calcul d'après les méthodes : c'est le côté de l'articulation du pouce qui frappe, au-dessus de la dernière frette,
// pouce tendu et presque parallèle aux cordes, poignet dans l'axe ; ud = direction de la dernière phalange, p = paume par rapport au point d'impact
const SLP = (() => { const F = V3(0.8926, 0.4508, 0).normalize(), D = V3(0.391, -0.7743, 0.4976); D.addScaledVector(F, -D.dot(F)).normalize(); return { p: V3(-0.625, 0.9844, 4.6534), ud: V3(0.9829, 0.1817, 0.0297).normalize(), arm: V3(-.74, -.6, .3).normalize(), q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(D.clone().cross(F), D, F)) }; })();
function rightHand(o) { // o : {mode, y, z, x, fl:[4], th}
  const H = W.H;
  if (o.mode == 'pick') {
    const P = V3(-o.x, o.y, .22 + o.z), q = rhQ(o.roll || 0), L = V3(1, 0, 0).applyQuaternion(q), D = V3(0, 1, 0).applyQuaternion(q), F = V3(0, 0, 1).applyQuaternion(q);
    const at = (l, d, f) => P.clone().addScaledVector(L, l).addScaledVector(D, d).addScaledVector(F, f);
    const p = at(2.35, 3.55, -4.07), tips = [at(.53, 1.27, .12), at(2.6, 1.5, -.6), at(4.3, 1.5, -1.3), at(5.8, 1.6, -2.2)];
    H.pose(p, q, tips, at(-.1, 1.15, -.53), D.clone().multiplyScalar(.86).addScaledVector(L, -.51).normalize(), V3(-.72, -.62, .3));
    W.pick.visible = true; W.pick.position.set(o.x, o.y, .2 + o.z); W.pick.rotation.set(-.12 + (o.roll || 0) * .4, .2, .22);
  } else if (o.mode == 'tap') {
    const F = V3(.3, .9, -.35).normalize(), q = rhQ(0, F, V3(.1, .3, .95)), x = -o.x, y = o.y, p = V3(x - 1.5, y - 5.2, 4.6), L = V3(1, 0, 0).applyQuaternion(q);
    const tips = [V3(x + 2.0, y - .9, 2.4), V3(x, y, .72 + o.z), V3(x - 2.0, y - .6, 2.3), V3(x - 3.6, y - 1.4, 2.6)]; H.pose(p, q, tips, V3(x + 3.2, y - 4.6, 1.6), V3(.4, 0, 1).normalize(), V3(-.5, -.8, .35)); W.pick.visible = false;
  } else if (o.mode == 'bass') { // pouce posé sur le micro, ou sur la corde grave quand on joue les cordes aiguës (il l'étouffe) ; index et majeur en alternance, buté sur la corde voisine
    const x = -o.x, F = V3(.3, .84, -.46).normalize(), q = rhQ(0, F, V3(.12, .46, .88)), p = V3(x - .5, o.hy * .55 - 4.9, 5.3), c = o.tips;
    H.pose(p, q, [V3(x + 1.0, c[0][0], c[0][1]), V3(x - 1.05, c[1][0], c[1][1]), V3(x - 3.0, o.hy * .5 + .1, 2.5), V3(x - 4.5, o.hy * .5 - .7, 3.1)], V3(x + 3.6, strY(NS, o.x) - 1.0, .5).lerp(V3(x + 3.3, strY(NS, o.x) - .3, 1.18), o.ta || 0), V3(.35, -.35, .9).normalize(), V3(-.62, -.7, .36)); W.pick.visible = false;
  } else if (o.mode == 'slap') { // pouce droit : c'est l'avant-bras qui pivote et fait rebondir le pouce ; l'index en crochet tire les cordes aiguës
    const C = V3(-o.x, o.ty, 1.12), p0 = C.clone().add(SLP.p), o0 = p0.clone().sub(HAND.mcp[1].clone().applyQuaternion(SLP.q)), R = new THREE.Quaternion().setFromAxisAngle(SLP.arm, .5 * o.lift), tw = v => v.clone().sub(o0).applyQuaternion(R).add(o0);
    const q = R.clone().multiply(SLP.q), p = tw(p0), hk = (k, d, f) => V3(0, -d, f).applyQuaternion(q).add(HAND.mcp[k].clone().sub(HAND.mcp[1]).applyQuaternion(q)).add(p);
    H.pose(p, q, [hk(0, 5.2, 3.6).lerp(V3(-o.x - .2, o.iy, o.iz), o.pk), hk(1, 5.3, 2.7), hk(2, 5, 2.2), hk(3, 4, 1.9)], tw(C.clone().addScaledVector(SLP.ud, HAND.th.len[2])), HAND.th.n[2].clone().applyQuaternion(q), SLP.arm); W.pick.visible = false;
  } else {
    const x = -(o.x - 1.5), F = V3(.42, .72, -.38).normalize(), q = rhQ(0, F, V3(.1, .42, .9)), p = V3(x - .6, -2.7, 5.2), f = o.fl;
    const yy = s => strY(s, 54), tips = [V3(x + 1.5, yy(3) - f[0] * .9, .68 + f[0] * .8), V3(x + .1, yy(2) - f[1] * .9, .68 + f[1] * .8), V3(x - 1.4, yy(1) - f[2] * .9, .66 + f[2] * .8), V3(x - 3.0, yy(1) - .3, 1.6)];
    H.pose(p, q, tips, V3(x + 4.4, strY(o.ts || 5, 54) + o.th * .8 - .1, .85 + o.th * .5), V3(.35, -.35, .9).normalize(), V3(-.62, -.7, .36)); W.pick.visible = false;
  }
}

const VIEWS = { // position relative à la main, cible, focale
  yeux: ['Mes yeux', h => [[h + 7, -20, 25], [h + 2.4, 2.6, 0], 35]],
  gauche: ['Main gauche', h => [[h + 2.6, -19, 20], [h - 1.4, 2.3, .6], 36]],
  deux: ['Deux mains', h => [[31, -40, 47], [29, 1, 0], 50]],
  droite: ['Main droite', () => [[50, -24, 27], [54, .5, 0], 40]],
  face: ['Prof en face', h => [[h + 1, 9, 36], [h + 1, 3, 0], 38]],
  dessous: ['Pouce', h => [[h - 4, -17, -21], [h + 1, 1, -1.5], 40]]
};
const BVIEW = { yeux: h => [[h + 8, -22.5, 28], [h + 3, 2.6, 0], 36], gauche: h => [[h + 3, -21, 22.5], [h - 1.2, 2.3, .6], 37], deux: () => [[42, -50, 58], [40, 1, 0], 52], droite: () => [[64, -27, 30], [68.5, .5, 0], 42] };
const cs = { p: null, l: V3(), f: 40, u: V3(0, .75, .65) };
function camera(dt) {
  const bz = W.kind == 'bass', [p0, l0, f0] = (bz && BVIEW[W.view] || VIEWS[W.view][1])(W.hx), p = V3(...p0), l = V3(...l0), asp = W.cam.aspect, wide = W.view == 'deux' ? 1.75 : 1.5; let d = p.clone().sub(l).multiplyScalar(W.orb.z * Math.max(1, wide / asp));
  const u = W.view == 'dessous' ? V3(0, 0, 1) : W.view == 'face' ? V3(0, -1, .2) : V3(0, .75, .65); if (W.view == 'face') d.y *= 1;
  const right = u.clone().cross(d).normalize(); d.applyAxisAngle(u.clone().normalize(), W.orb.a); right.applyAxisAngle(u.clone().normalize(), W.orb.a); d.applyAxisAngle(right, -W.orb.b);
  p.copy(l).add(d); if (!cs.p || W.snap) { W.snap = 0; cs.p = p.clone(); cs.l.copy(l); cs.f = f0; } const k = 1 - Math.exp(-dt * 6); cs.p.lerp(p, k); cs.l.lerp(l, k); cs.f += (f0 - cs.f) * k; cs.u.lerp(u, k).normalize();
  const m = W.lefty ? -1 : 1, c = W.cam; c.position.set(cs.p.x * m, cs.p.y, cs.p.z); c.up.set(cs.u.x * m, cs.u.y, cs.u.z); c.lookAt(cs.l.x * m, cs.l.y, cs.l.z); if (Math.abs(c.fov - cs.f) > .01) { c.fov = cs.f; c.updateProjectionMatrix(); }
  const kx = W.view == 'droite' ? (bz ? 66 : 50) : W.view == 'deux' ? (bz ? 42 : 30) : W.hx + 5; W.key.position.set(kx - 16, -40, 66); W.key.target.position.set(kx, 0, 0); W.key.target.updateMatrixWorld();
}
const ray = new THREE.Raycaster();
function tapBoard(e) { const r = W.R.domElement.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), W.cam); const o = ray.ray.origin, d = ray.ray.direction, t = (.1 - o.z) / d.z; if (t < 0) return; const x = (o.x + d.x * t) * (W.lefty ? -1 : 1), y = o.y + d.y * t; if (x < -2.4 || x > SCALE || Math.abs(y) > halfW(Math.max(0, x)) + .3) return; let f = 0; while (f < NF && fretX(f) < x) f++; if (x < 0) f = 0; if (x > fretX(NF)) f = 0; let s = 1, bd = 9; for (let i = 1; i <= NS; i++) { const q = Math.abs(strY(i, Math.max(0, x)) - y); if (q < bd) { bd = q; s = i; } } onTap(s, f); }
