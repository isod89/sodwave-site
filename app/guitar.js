// Guitares, cordes animées et décor. X : sillet -> chevalet, Y : corde grave (-) -> corde aiguë (+), Z : sort de la touche.
const SCALE = 64.8, fretX = n => SCALE * (1 - Math.pow(2, -n / 12));
const NUTW = 4.3, halfW = x => (NUTW + (5.6 - NUTW) * x / 48) / 2;
const strY = (s, x) => { const a = 1.78, b = 2.62; return (3.5 - s) / 2.5 * (a + (b - a) * x / SCALE); }; // s : 1 = mi aigu, 6 = mi grave
const strZ = x => .2 + .3 * x / SCALE;
const TUNE = [0, 64, 59, 55, 50, 45, 40];

function canvasTex(w, h, f, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; if (rep) t.repeat.set(...rep); t.anisotropy = 8; return t; }
let _s = 7; const rnd = () => (_s = (_s * 16807) % 2147483647) / 2147483647;
function wood(base, dark, light, lines, rep, fine) {
  return canvasTex(1024, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < lines; i++) { const y = rnd() * h, a = rnd() * 6, am = 2 + rnd() * 9; g.strokeStyle = rnd() < .55 ? dark : light; g.globalAlpha = .05 + rnd() * .22; g.lineWidth = .5 + rnd() * (fine ? 1.2 : 3); g.beginPath(); for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x / w * 6.283 + a) * am); g.stroke(); }
    if (!fine) for (let i = 0; i < 1500; i++) { g.globalAlpha = .25 + rnd() * .3; g.fillStyle = dark; g.fillRect(rnd() * w, rnd() * h, 5 + rnd() * 26, 1); }
    g.globalAlpha = 1;
  }, rep);
}
const spline = (p, n = 160) => new THREE.Shape(new THREE.CatmullRomCurve3(p.map(a => V3(a[0], a[1], 0)), true, 'centripetal').getPoints(n).map(v => new THREE.Vector2(v.x, v.y)));
function mesh(g, m, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; }
const planarUV = (g, sx, sy) => { const p = g.attributes.position, u = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { u[i * 2] = p.getX(i) / sx; u[i * 2 + 1] = p.getY(i) / sy; } g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); return g; };

function buildGuitar(kind) {
  const ac = kind == 'aco', G = new THREE.Group(), nf = ac ? 20 : 22, end = fretX(nf) + 1.1;
  const S = o => new THREE.MeshStandardMaterial(o), P = o => new THREE.MeshPhysicalMaterial(o);
  const metal = S({ color: '#d9dcdf', metalness: 1, roughness: .22 }), fretM = S({ color: '#efe9dc', metalness: 1, roughness: .28 }), dark = S({ color: '#1a1c1f', roughness: .45 });
  const board = S({ map: wood('#4a2c20', '#1d0f0a', '#7d5038', 260, [3, 1]), roughness: .62 });
  const neckM = P({ map: ac ? wood('#7a4526', '#4a2412', '#a4683f', 260, [2, 1], 1) : wood('#dcae72', '#b17f45', '#f3d3a0', 220, [2, 1], 1), roughness: .38, clearcoat: .4, clearcoatRoughness: .3 });
  const bone = S({ color: '#f4eddc', roughness: .4 });
  const pearl = P({ color: '#f6f3ec', roughness: .2, clearcoat: 1, metalness: .1 });
  // touche
  { const sh = new THREE.Shape(); sh.moveTo(0, -halfW(0)); sh.lineTo(end, -halfW(end)); sh.lineTo(end, halfW(end)); sh.lineTo(0, halfW(0)); const g = new THREE.ExtrudeGeometry(sh, { depth: .52, bevelEnabled: true, bevelSize: .05, bevelThickness: .04, bevelSegments: 2 }); planarUV(g, 24, 8); g.translate(0, 0, -.56); G.add(mesh(g, board)); }
  for (let i = 1; i <= nf; i++) { const x = fretX(i), w = halfW(x) - .04, g = new THREE.CylinderGeometry(.115, .115, w * 2, 10, 1); const m = mesh(g, fretM, x, 0, .005); m.scale.z = .95; G.add(m); }
  G.add(mesh(new THREE.BoxGeometry(.5, NUTW, .5), bone, -.25, 0, -.03));
  const dot = new THREE.CylinderGeometry(.33, .33, .02, 28); dot.rotateX(Math.PI / 2);
  [3, 5, 7, 9, 12, 15, 17, 19, 21].forEach(f => { if (f > nf) return; const x = (fretX(f) + fretX(f - 1)) / 2; (f == 12 ? [-1.25, 1.25] : [0]).forEach(y => { const m = mesh(dot, pearl, x, y, .001); m.castShadow = false; G.add(m); }); const e = mesh(new THREE.SphereGeometry(.11, 10, 8), ac ? bone : dark, x, -halfW(x) - .045, -.28); G.add(e); });
  // dos du manche
  const join = ac ? fretX(14) : fretX(17) + 1.5;
  { const n = 30, m = 20, p = [], uv = [], ix = []; for (let i = 0; i <= n; i++) { const x = -1.2 + (join + 1.2) * i / n, h = halfW(Math.max(0, x)), dp = 1.55 + .35 * i / n + (i > n - 5 ? (i - n + 5) ** 2 * .06 : 0) + (i < 2 ? .15 : 0); for (let j = 0; j <= m; j++) { const a = Math.PI * j / m; p.push(x, -Math.cos(a) * h, -.55 - Math.pow(Math.sin(a), .8) * dp); uv.push(x / 24, j / m * .8); } } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); const o = mesh(g, neckM.clone()); o.material.side = THREE.DoubleSide; G.add(o); }
  // tête
  const posts = []; { const H = new THREE.Group(); let sh; if (ac) sh = spline([[0, -2.1], [-2.6, -3.1], [-9, -3.6], [-16, -3.9], [-17, -2.6], [-16.2, 0], [-17, 2.6], [-16, 3.9], [-9, 3.6], [-2.6, 3.1], [0, 2.1]]); else sh = spline([[0, -2.1], [-1.6, -2.9], [-3.4, -3.0], [-8.5, -1.65], [-16, .5], [-18.6, 1.9], [-18.9, 3.9], [-16.6, 5], [-13.6, 4.2], [-9, 3.7], [-4.6, 3.6], [-2, 2.9], [0, 2.1]]);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 1.3, bevelEnabled: true, bevelSize: .12, bevelThickness: .12, bevelSegments: 3 }); planarUV(g, 24, 10); g.translate(0, 0, -1.42); H.add(mesh(g, ac ? P({ map: wood('#3a2018', '#150a07', '#6a4030', 200, [2, 1], 1), roughness: .3, clearcoat: .6 }) : neckM));
    for (let s = 6; s >= 1; s--) { let x, y, o; if (ac) { const k = s > 3 ? 6 - s : s - 1; x = -4.6 - k * 4.2; y = s > 3 ? -2.35 : 2.35; o = s > 3 ? -1 : 1; } else { const k = 6 - s; x = -3.4 - k * 2.55; y = strY(s, 0) - .12; o = -1; } const c = new THREE.CylinderGeometry(.3, .34, 1.5, 16); c.rotateX(Math.PI / 2); H.add(mesh(c, metal, x, y, .55)); const w = new THREE.CylinderGeometry(.55, .55, .12, 20); w.rotateX(Math.PI / 2); H.add(mesh(w, metal, x, y, -.02)); const st = mesh(new THREE.CylinderGeometry(.16, .16, 2.2, 8), metal, x, y + o * 2.2, -.9); H.add(st); const b = mesh(new THREE.SphereGeometry(.8, 16, 12), ac ? bone : metal, x, y + o * 3.6, -.9); b.scale.set(1, .8, .45); H.add(b); posts[s] = V3(x, y, .75); }
    const til = ac ? .2 : .07; H.position.set(-.45, 0, -.12); H.rotation.y = -til; H.updateMatrix(); posts.forEach(p => p && p.applyMatrix4(H.matrix)); G.add(H); }
  // corps
  if (ac) {
    const out = [[36, 0], [36.2, -8], [40, -13.2], [47, -14.6], [55, -12.6], [59, -12.3], [66, -15.6], [75, -19.4], [83, -16], [86.6, -7], [87, 0], [86.6, 7], [83, 16], [75, 19.4], [66, 15.6], [59, 12.3], [55, 12.6], [47, 14.6], [40, 13.2], [36.2, 8]];
    const sh = spline(out, 220), hole = new THREE.Path(); hole.absarc(50.6, 0, 5.1, 0, Math.PI * 2, true);
    const side = new THREE.ExtrudeGeometry(sh, { depth: 10.2, bevelEnabled: false, curveSegments: 40 }); planarUV(side, 30, 30); const sm = P({ map: wood('#6b3420', '#32140b', '#93553a', 240, [1, 1], 1), roughness: .25, clearcoat: .8 }); const none = new THREE.MeshBasicMaterial({ visible: false }); const o = mesh(side, [none, sm], 0, 0, -10.95); G.add(o); G.add(mesh(planarUV(new THREE.ShapeGeometry(sh, 40), 30, 30), dark, 0, 0, -10.9));
    const t = sh.clone(); t.holes.push(hole); const tg = new THREE.ExtrudeGeometry(t, { depth: .14, bevelEnabled: true, bevelSize: .12, bevelThickness: .06, bevelSegments: 3, curveSegments: 60 }); planarUV(tg, 34, 34); G.add(mesh(tg, P({ map: wood('#d9a25c', '#a8692c', '#ecc48a', 520, [1, 1], 1), roughness: .32, clearcoat: .7, clearcoatRoughness: .15 }), 0, 0, -.79));
    const tube = pts => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 220, .16, 6, true); const op = sh.getPoints(200).map(p => V3(p.x, p.y, -.72)); op.pop(); G.add(mesh(tube(op), bone));
    [[5.35, 5.5, '#2a1711'], [5.75, 6.25, '#2f7f86'], [6.4, 6.55, '#2a1711'], [6.75, 6.85, '#f2e6cd']].forEach(([a, b, c]) => { const m = mesh(new THREE.RingGeometry(a, b, 90), S({ color: c, roughness: .4 }), 50.6, 0, -.575); m.castShadow = false; G.add(m); });
    const pg = spline([[53.5, 5.3], [56.6, 3.2], [60, 6], [61.5, 9.8], [58.5, 11.2], [52, 10.8], [48.5, 7.6], [50.4, 6.7]]); const pm = mesh(new THREE.ShapeGeometry(pg), P({ color: '#3b1710', roughness: .15, clearcoat: 1 }), 0, 0, -.56); pm.castShadow = false; G.add(pm);
    const br = spline([[63.4, -7.6], [66.2, -7.6], [67, -4], [67, 4], [66.2, 7.6], [63.4, 7.6], [63, 4], [63, -4]]); G.add(mesh(new THREE.ExtrudeGeometry(br, { depth: .7, bevelEnabled: true, bevelSize: .1, bevelThickness: .1 }), board, 0, 0, -.6)); G.add(mesh(new THREE.BoxGeometry(.3, 7.4, .75), bone, SCALE, 0, .12));
    for (let s = 1; s <= 6; s++) G.add(mesh(new THREE.SphereGeometry(.26, 12, 10), bone, 66.3, strY(s, SCALE), .25));
  } else {
    const col = P({ color: '#e8452c', roughness: .22, clearcoat: 1, clearcoatRoughness: .06 });
    const sh = spline([[41.5, -3.4], [39.5, -5.6], [35.4, -8.6], [34.2, -11.2], [37, -12.6], [44, -12.4], [52, -10.9], [58, -11.3], [66, -15.2], [74, -16], [80.5, -11], [82.4, -2], [79.4, 8], [72, 15.4], [64, 16.4], [57, 12.6], [51.5, 11.9], [45.6, 12.6], [41.6, 10.9], [42.4, 8.4], [45.4, 5.4], [44.6, 3.7], [42, 3]], 260);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 3, bevelEnabled: true, bevelSize: .75, bevelThickness: .75, bevelSegments: 8, curveSegments: 40 }); g.translate(0, 0, -5.1); const bd = mesh(g, col); G.add(bd);
    const pg = spline([[43.6, -5.2], [50, -7.2], [58, -7.4], [62, -5.4], [62.2, 0], [62.4, 6.4], [68, 11.6], [66.5, 13.6], [60.5, 11.4], [53.5, 9.4], [47.2, 9.2], [46.8, 5], [46.6, 0], [45, -3.2]], 160); G.add(mesh(new THREE.ExtrudeGeometry(pg, { depth: .16, bevelEnabled: true, bevelSize: .06, bevelThickness: .05 }), P({ color: '#f5f3ee', roughness: .25, clearcoat: .8 }), 0, 0, -1.34));
    [[50.2, 0], [55.7, 0], [61, -.16]].forEach(([x, r]) => { const c = mesh(new THREE.CapsuleGeometry(.85, 6.6, 6, 16), S({ color: '#1b1d20', roughness: .35 }), x, 0, -1.05); c.rotation.z = r; c.scale.z = .75; G.add(c); for (let s = 1; s <= 6; s++) { const p = new THREE.CylinderGeometry(.22, .22, .2, 12); p.rotateX(Math.PI / 2); G.add(mesh(p, metal, x + r * -strY(s, x), strY(s, x), -.38)); } });
    G.add(mesh(new THREE.BoxGeometry(5, 8.2, .3), metal, 66.2, 0, -1.2)); for (let s = 1; s <= 6; s++) { const b = mesh(new THREE.BoxGeometry(2.3, 1.02, .9), metal, 65.7, strY(s, SCALE), -.45); G.add(b); }
    [[69.5, 8.6], [73.4, 6.2], [67, 11.2]].forEach(([x, y]) => { const k = new THREE.CylinderGeometry(.95, 1.15, 1.4, 24); k.rotateX(Math.PI / 2); G.add(mesh(k, bone, x, y, -.6)); });
  }
  // cordes
  const gauge = ac ? [0, .03, .04, .06, .077, .1, .13] : [0, .025, .031, .045, .066, .087, .112], R = 5, N = 48; G.strings = [];
  for (let s = 1; s <= 6; s++) {
    const pos = new Float32Array((N + 3) * R * 3), nor = new Float32Array((N + 3) * R * 3), ix = []; for (let i = 0; i < N + 2; i++) for (let j = 0; j < R; j++) { const a = i * R + j, b = i * R + (j + 1) % R; ix.push(a, b, a + R, b, b + R, a + R); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(ix);
    const wound = s > 3 || (ac && s == 3), m = mesh(g, S({ color: wound ? (ac ? '#c98f4e' : '#b9bbbd') : '#e9edf0', metalness: .95, roughness: wound ? .42 : .2, emissive: '#ffffff', emissiveIntensity: .04 })); m.frustumCulled = false; G.add(m);
    G.strings[s] = { m, g, r: gauge[s] * .75 + .012, amp: 0, t0: 0, press: null, dy: 0, key: '' };
  }
  const setString = (s, st, time) => {
    const { g, r } = st, P = g.attributes.position.array, Q = g.attributes.normal.array, pr = st.press; const fx = pr ? fretX(pr.f) : 0, px = pr ? pr.x : 0, a = st.amp; let k = 0;
    const put = (x, y, z) => { for (let j = 0; j < R; j++) { const an = j / R * 6.2832, c = Math.cos(an), d = Math.sin(an); Q[k] = 0; P[k++] = x; Q[k] = c; P[k++] = y + c * r; Q[k] = d; P[k++] = z + d * r; } };
    put(posts[s].x, posts[s].y, posts[s].z);
    for (let i = 0; i <= N; i++) {
      let x, y, z; if (pr && i < 8) { const t = i / 7; x = px * t; y = strY(s, x) + st.dy * t; z = strZ(0) + (.115 + r - strZ(0)) * Math.pow(t, 1.4); if (i == 7) z = .06 + r; }
      else { const o = pr ? 8 : 0, t = (i - o) / (N - o); x = fx + (SCALE - fx) * t; y = strY(s, x) + st.dy * (1 - t); const z0 = pr ? .12 + r : strZ(0); z = z0 + (strZ(SCALE) - z0) * t; const w = Math.sin(Math.PI * t) * a; if (w > .001) { y += w * Math.sin(time * 95 + s); z += w * .5 * Math.cos(time * 81 + s * 2); } }
      put(x, y, z);
    }
    put(SCALE + (ac ? 1.5 : 1.8), strY(s, SCALE), ac ? .15 : -.3); g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
  };
  G.update = (time, dt) => { for (let s = 1; s <= 6; s++) { const st = G.strings[s]; const key = st.press ? st.press.f + '_' + st.press.x.toFixed(2) + '_' + st.dy.toFixed(3) : 'o'; if (st.amp > .002 || key != st.key || st.live) { st.live = st.amp > .002; setString(s, st, time); st.key = key; } st.amp *= Math.exp(-dt * (st.mute ? 9 : 1.5)); } };
  return G;
}

function envMap(renderer) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'); const l = g.createLinearGradient(0, 0, 0, 256); l.addColorStop(0, '#dfeaf0'); l.addColorStop(.45, '#6d8f99'); l.addColorStop(.6, '#29505b'); l.addColorStop(1, '#11303a'); g.fillStyle = l; g.fillRect(0, 0, 512, 256);
  g.filter = 'blur(6px)'; g.fillStyle = '#fff'; g.fillRect(60, 24, 90, 50); g.fillStyle = '#fff3e2'; g.fillRect(300, 14, 60, 70); g.fillStyle = '#ffd9b8'; g.fillRect(420, 70, 40, 50);
  const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.encoding = THREE.sRGBEncoding; const p = new THREE.PMREMGenerator(renderer), e = p.fromEquirectangular(t).texture; return e;
}
