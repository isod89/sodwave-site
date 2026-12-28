// Main 3D : maillage anatomique (handmesh.js), peau texturée, squelette et cinématique inverse.
// Repère de repos : X index->auriculaire, Y dos de la main, Z vers le bout des doigts. Unités : cm.
THREE.ColorManagement.legacyMode = false;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), v3 = a => V3(a[0], a[1], a[2]);
const FCOL = [null, '#ffd23f', '#ff6fa3', '#4fc3ff', '#a4e24a'];
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const sstep = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const HAND = (() => {
  const H = { mcp: [], splay: [], len: [], d: [], n: [], j: [], rad: [[.95, .84, .74, .56], [.97, .86, .76, .56], [.94, .82, .73, .55], [.8, .68, .6, .44]] };
  HANDMESH.fingers.forEach((f, i) => {
    const p = f.map(v3), d = [0, 1, 2].map(k => p[k + 1].clone().sub(p[k])), l = d.map(v => v.length()); d.forEach(v => v.normalize()); const A = d[0].clone().cross(d[1]).add(d[1].clone().cross(d[2])).normalize();
    H.mcp.push(p[0]); H.j.push(p); H.d.push(d); H.n.push(d.map(v => v.clone().cross(A).normalize())); H.len.push([l[0], l[1], l[2] - H.rad[i][3] * 1.05]); H.splay.push(Math.asin(d[0].x));
  });
  const p = HANDMESH.thumb.map(v3), d = [0, 1, 2].map(k => p[k + 1].clone().sub(p[k])), l = d.map(v => v.length()); d.forEach(v => v.normalize()); const N = v3(HANDMESH.nails[4]);
  H.th = { cmc: p[0], j: p, d, dir: d[0], len: [l[0], l[1], l[2] - .68], n: d.map(v => N.clone().addScaledVector(v, -N.dot(v)).normalize()) }; return H;
})();
// Os : 0 main ; pour chaque doigt mcp½, P1, pip½, P2, dip½, P3 ; 25-29 pouce méta, ½, P1, ½, P2 ; 30 avant-bras, 31 poignet ½, 32 base du pouce ½
const FB = i => 1 + i * 6, TH = 25, NB = 33;
const _m = new THREE.Matrix4(), _x = V3();
const frame = (out, p, d, n) => { _x.crossVectors(n, d).normalize(); return out.makeBasis(_x, n, d).setPosition(p); };
const midF = (out, p, d1, n1, d2, n2) => { const d = d1.clone().add(d2).normalize(), n = n1.clone().add(n2); n.addScaledVector(d, -n.dot(d)).normalize(); return frame(out, p, d, n); };

const HandGeo = (() => { let g; return { get geo() { if (g) return g;
  const s = atob(HANDMESH.b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); const { nv, ni } = HANDMESH, B = u.buffer; let o = 0;
  const P = new Float32Array(new Int16Array(B, o, nv * 3)).map(x => x / 1000); o += nv * 6; const N = new Float32Array(new Int16Array(B, o, nv * 3)).map(x => x / 32000); o += nv * 6; const T = new Float32Array(new Uint16Array(B, o, nv * 2)).map(x => x / 65535); o += nv * 4; const I = new Uint16Array(new Uint8Array(B, o, nv * 4)); o += nv * 4; const Wt = new Float32Array(new Uint8Array(B, o, nv * 4)).map(x => x / 255); o += nv * 4; const X = new Uint16Array(B, o, ni);
  g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(T, 2)); g.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(Wt, 4)); g.setIndex(new THREE.BufferAttribute(X, 1)); return g; } }; })();

const SKIN = (() => { const L = new THREE.TextureLoader(), t = {}, w = []; for (const k of ['c', 'n', 'r']) w.push(new Promise(ok => { t[k] = L.load('skin_' + k + '.webp', ok, undefined, ok); if (k == 'c') t[k].encoding = THREE.sRGBEncoding; t[k].anisotropy = 8; })); t.ready = Promise.race([Promise.all(w), new Promise(r => setTimeout(r, 9000))]); return t; })();
// Vernis à ongles numéroté : contour exact de chaque ongle, mesuré sur le maillage au repos
const NAILF = [[1.25, 2.644, 0, 0.525], [1.305, 2.615, -0.1, 0.49], [1.387, 2.717, -0.08, 0.435], [1.239, 1.999, -0.02, 0.345]];
function paintAtlas() { // quatre ongles côte à côte : couleur du doigt et numéro
  const c = document.createElement('canvas'), N = 256; c.width = N * 4; c.height = N; const g = c.getContext('2d');
  for (let i = 0; i < 4; i++) { g.fillStyle = FCOL[i + 1]; g.fillRect(i * N, 0, N, N); g.fillStyle = '#14252b'; g.font = '800 178px Archivo, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.save(); g.translate(i * N + N / 2, N * .5); g.scale(1.12, .92); g.fillText(i + 1, 0, 10); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t;
}
function skinMaterial(paint) {
  const m = new THREE.MeshStandardMaterial({ color: '#d9977a', map: SKIN.c, normalMap: SKIN.n, roughnessMap: SKIN.r, roughness: 1, metalness: 0, envMapIntensity: .55 }); m.normalScale.set(1, 1);
  if (paint) { const J = HANDMESH.fingers, U = { pOn: { value: 1 }, pFlip: { value: 1 }, pTex: { value: paintAtlas() }, pO: { value: [] }, pD: { value: [] }, pN: { value: [] }, pF: { value: NAILF.map(a => new THREE.Vector4(...a)) } }; J.forEach((f, i) => { U.pO.value.push(v3(f[2])); U.pD.value.push(v3(f[3]).sub(v3(f[2])).normalize()); U.pN.value.push(v3(HANDMESH.nails[i])); }); m.userData.p = U; }
  m.onBeforeCompile = s => {
    if (paint) Object.assign(s.uniforms, m.userData.p);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=position;');
    // lumière diffusée sous la peau : le rouge pénètre plus loin que le vert et le bleu
    const phys = THREE.ShaderChunk.lights_physical_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;', 'vec3 irradiance = dotNL * directLight.color;\n float ndl=dot(geometry.normal,directLight.direction);vec3 wr=vec3(.36,.15,.09);vec3 sssI=clamp((vec3(ndl)+wr)/((1.+wr)*(1.+wr*.35)),0.,1.)*directLight.color;').replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert', 'reflectedLight.directDiffuse += sssI * BRDF_Lambert');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vR;
${paint ? `uniform float pOn,pFlip;uniform sampler2D pTex;uniform vec3 pO[4],pD[4],pN[4];uniform vec4 pF[4];
vec4 paintAt(){if(pOn<.5)return vec4(0.);for(int i=0;i<4;i++){vec3 q=vR-pO[i];vec4 f=pF[i];float u=(dot(q,pD[i])-f.x)/(f.y-f.x),v=(dot(q,cross(pN[i],pD[i]))-f.z)/f.w;if(u>-.15&&u<1.3&&abs(v)<1.25&&dot(q,pN[i])>0.&&dot(q,pN[i])<1.3){float x=clamp(.5+.5*v*pFlip,.01,.99);return vec4(texture2D(pTex,vec2((float(i)+x)*.25,clamp(1.-u,.01,.99))).rgb,1.);}}return vec4(0.);}` : 'vec4 paintAt(){return vec4(0.);}'}
float pk=0.;
float hh(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
      .replace('#include <lights_physical_pars_fragment>', phys)
      .replace('#include <color_fragment>', `#include <color_fragment>
{vec4 pc=paintAt();pk=pc.a*smoothstep(.38,.62,texture2D(roughnessMap,vUv).b);diffuseColor.rgb=mix(diffuseColor.rgb,pow(pc.rgb,vec3(1.35)),pk*.98);}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.2,pk);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
vec4 orm=texture2D(roughnessMap,vUv);
{float h=(ns(vR*31.)*.6+ns(vR*57.)*.4)*.0042*(1.-orm.b);vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);vec3 r1=cross(dy,normal),r2=cross(normal,dx);float det=dot(dx,r1);vec3 gr=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);normal=normalize(abs(det)*normal-gr);}`)
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=orm.r;reflectedLight.indirectSpecular*=orm.r*orm.r;reflectedLight.directDiffuse*=mix(1.,orm.r,.5);')
      .replace('#include <output_fragment>', `{float fr=1.-saturate(dot(normal,normalize(vViewPosition)));outgoingLight+=diffuseColor.rgb*vec3(.42,.10,.05)*fr*fr*fr*.5*(1.-pk);}
#include <output_fragment>`);
  };
  if (paint) m.customProgramCacheKey = () => 'peau-vernis';
  return m;
}
// manche de chemise retroussée : plis souples, tissage fin
function sleeveGeo() {
  const nu = 72, prof = []; const pr = (z, r) => prof.push([z, r]); pr(1.2, .0); pr(.35, .02); pr(0, .16); pr(-.05, .42); pr(.25, .62); pr(.9, .66); pr(2.6, .6); pr(3.05, .56); pr(3.1, .42); pr(3.3, .34); for (let i = 1; i <= 26; i++) pr(3.3 + i * .95, .36 + i * .03);
  const P = [], U = [], I = []; prof.forEach(([z, r], k) => { for (let u = 0; u <= nu; u++) { const a = u / nu * Math.PI * 2, f = sstep(3, 8, z), w = (Math.sin(a * 3 + z * .55) * .5 + Math.sin(a * 5 - z * .9 + 1.3) * .3 + Math.sin(a * 2 + z * 1.7) * .35) * .26 * f + Math.sin(a * 4 + z * 1.1) * .04; const R = r + w + z * .012 + sstep(3.6, 7.5, z) * 1.05; P.push(Math.cos(a) * (3.7 + z * .035 + R), Math.sin(a) * (3.35 + z * .035 + R) - .85 - z * .05, -z); U.push(u / nu * 14, z * .45); } });
  for (let k = 0; k < prof.length - 1; k++) for (let u = 0; u < nu; u++) { const a = k * (nu + 1) + u, b = a + nu + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const n = g.attributes.normal; for (let k = 0; k < prof.length; k++) { const a = k * (nu + 1), b = a + nu; const x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1;[a, b].forEach(i => n.setXYZ(i, x / l, y / l, z / l)); } return g;
}
let _weave; const weave = () => _weave || (_weave = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, 128, 128); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const v = (x + y) % 4 < 2 ? 150 : 104, r = (x * 37 + y * 91) % 17; g.fillStyle = `rgb(${v + r},${v + r},${v + r})`; g.fillRect(x * 4, y * 4, 3.4, 3.4); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); t.anisotropy = 8; return t; })());

class Hand3D {
  constructor({ numbers = true, sleeve = '#c9d6e4' } = {}) {
    this.g = new THREE.Group(); this.mat = skinMaterial(numbers); this.bones = Array.from({ length: NB }, () => { const b = new THREE.Bone(); b.matrixAutoUpdate = false; return b; });
    const inv = [], put = (p, d, n) => inv.push(frame(new THREE.Matrix4(), p, d, n).invert()), Y = V3(0, 1, 0), Z = V3(0, 0, 1), T = HAND.th;
    put(V3(0, 0, 0), Z, Y); const mid = (p, a, b, c, d) => inv.push(midF(new THREE.Matrix4(), p, a, b, c, d).invert());
    for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) { const d = HAND.d[i], n = HAND.n[i]; k ? mid(HAND.j[i][k], d[k - 1], n[k - 1], d[k], n[k]) : put(HAND.j[i][0], d[0], n[0]); put(HAND.j[i][k], d[k], n[k]); }
    put(T.j[0], T.d[0], T.n[0]); mid(T.j[1], T.d[0], T.n[0], T.d[1], T.n[1]); put(T.j[1], T.d[1], T.n[1]); mid(T.j[2], T.d[1], T.n[1], T.d[2], T.n[2]); put(T.j[2], T.d[2], T.n[2]);
    put(V3(0, 0, 0), Z, Y); put(V3(0, 0, 0), Z, Y); put(T.j[0], T.d[0], T.n[0]);
    this.mesh = new THREE.SkinnedMesh(HandGeo.geo, this.mat); this.mesh.bindMode = 'detached'; this.sk = new THREE.Skeleton(this.bones, inv); this.mesh.bind(this.sk, new THREE.Matrix4()); this.mesh.frustumCulled = false; this.mesh.castShadow = this.mesh.receiveShadow = true; this.g.add(this.mesh);
    this.sleeve = new THREE.Mesh(sleeveGeo(), new THREE.MeshStandardMaterial({ color: sleeve, roughness: .92, side: THREE.DoubleSide, bumpMap: weave(), bumpScale: .035, envMapIntensity: .4 })); this.sleeve.castShadow = this.sleeve.receiveShadow = true; this.sleeve.frustumCulled = false; this.g.add(this.sleeve);
    this.tags = []; if (numbers) for (let i = 0; i < 4; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex('' + (i + 1), FCOL[i + 1], '#ffffff'), toneMapped: false, transparent: true, depthWrite: false })); s.scale.set(.72, .72, 1); s.renderOrder = 6; this.tags.push(s); this.g.add(s); }
  }
  // p : articulation du majeur ; q : orientation ; tips : 4 cibles ; thumb : cible du pouce ; tn : normale de l'ongle du pouce ; arm : direction de l'avant-bras
  pose(p, q, tips, thumb, tn, arm) {
    const R = v => v.clone().applyQuaternion(q), L = R(V3(1, 0, 0)), D = R(V3(0, 1, 0)), F = R(V3(0, 0, 1)), b = this.bones, org = R(HAND.mcp[1]).negate().add(p); this.org = org; frame(b[0].matrixWorld, org, F, D); this.j = [];
    for (let i = 0; i < 4; i++) {
      const M = R(HAND.mcp[i]).add(org), s = solveFinger(i, M, L, F, D, tips[i]), o = FB(i); this.j.push(s); let pd = R(HAND.d[i][0]), pn = R(HAND.n[i][0]);
      for (let k = 0; k < 3; k++) { midF(b[o + k * 2].matrixWorld, s.P[k], pd, pn, s.d[k], s.n[k]); frame(b[o + k * 2 + 1].matrixWorld, s.P[k], s.d[k], s.n[k]); pd = s.d[k]; pn = s.n[k]; }
      if (this.tags[i]) this.tags[i].position.copy(s.P[2]).addScaledVector(s.n[1], 1.35).addScaledVector(s.d[1], -.35);
    }
    const t = solveThumb(q, org, thumb, tn); this.t = t; frame(b[TH].matrixWorld, t.P[0], t.d[0], t.n[0]); midF(b[32].matrixWorld, t.P[0], R(HAND.th.d[0]), R(HAND.th.n[0]), t.d[0], t.n[0]);
    for (let k = 1; k < 3; k++) { midF(b[TH + k * 2 - 1].matrixWorld, t.P[k], t.d[k - 1], t.n[k - 1], t.d[k], t.n[k]); frame(b[TH + k * 2].matrixWorld, t.P[k], t.d[k], t.n[k]); }
    const a = (arm ? arm.clone() : F.clone().negate()).normalize(), fw = a.clone().negate(), up = D.clone().addScaledVector(fw, -D.dot(fw)).normalize(); frame(b[30].matrixWorld, org, fw, up); midF(b[31].matrixWorld, org, F, D, fw, up); this.sk.update();
    this.sleeve.position.copy(org).addScaledVector(a, 11.5); this.sleeve.quaternion.setFromRotationMatrix(frame(_m, V3(), fw, up));
  }
}
const flexB = (l, p) => { const q = p * .62; return [l[0] + l[1] * Math.cos(p) + l[2] * Math.cos(p + q), -(l[1] * Math.sin(p) + l[2] * Math.sin(p + q))]; };
function solveFinger(i, M, L, F, D, T) {
  const l = HAND.len[i], v = T.clone().sub(M), dist = v.length() || 1e-3, e1 = v.multiplyScalar(1 / dist), A = L.clone().addScaledVector(e1, -L.dot(e1)).normalize(), e2 = e1.clone().cross(A);
  let lo = 0, hi = 2; for (let k = 0; k < 18; k++) { const m = (lo + hi) / 2, E = flexB(l, m); Math.hypot(E[0], E[1]) > dist ? lo = m : hi = m; }
  const p = lo, q = p * .62, E = flexB(l, p), f0 = -Math.atan2(E[1], E[0]), P = [M.clone()], d = [], n = [];
  [f0, f0 - p, f0 - p - q].forEach((a, k) => { const dd = e1.clone().multiplyScalar(Math.cos(a)).addScaledVector(e2, Math.sin(a)); d.push(dd); n.push(dd.clone().cross(A)); P.push(P[k].clone().addScaledVector(dd, l[k])); });
  return { P, d, n, pip: p, over: Math.max(0, dist - (l[0] + l[1] + l[2])), flex: Math.atan2(-d[0].dot(D), d[0].dot(F)), abd: Math.asin(clamp(d[0].dot(L), -1, 1)) };
}
function solveThumb(q, org, T, tn) {
  const H = HAND.th, l = H.len, P = [H.cmc.clone().applyQuaternion(q).add(org)], r = H.dir.clone().applyQuaternion(q);
  const to = T.clone().sub(P[0]).normalize(), g = r.clone().lerp(to, .35).normalize();
  P.push(P[0].clone().addScaledVector(g, l[0])); P.push(P[1].clone().addScaledVector(g.clone().lerp(to, .5).normalize(), l[1])); P.push(P[2].clone().addScaledVector(to, l[2]));
  const b = P[0].clone();
  for (let k = 0; k < 14; k++) {
    P[3].copy(T); for (let i = 2; i >= 0; i--) P[i].sub(P[i + 1]).setLength(l[i]).add(P[i + 1]);
    P[0].copy(b); for (let i = 1; i < 4; i++) P[i].sub(P[i - 1]).setLength(l[i - 1]).add(P[i - 1]);
  }
  // pli réparti sur les deux articulations, comme un vrai pouce, au lieu de tout mettre dans la dernière phalange
  const e1 = T.clone().sub(P[0]), D = e1.length() || 1e-3; e1.multiplyScalar(1 / D); const e2 = P[1].clone().add(P[2]).multiplyScalar(.5).sub(P[0]); e2.addScaledVector(e1, -e2.dot(e1));
  if (D < l[0] + l[1] + l[2] - .004 && e2.length() > .02) {
    e2.normalize(); const E = f => { const a = .8 * f, c = a + f; return [l[0] + l[1] * Math.cos(a) + l[2] * Math.cos(c), l[1] * Math.sin(a) + l[2] * Math.sin(c)]; }; let lo = 0, hi = 1.7; for (let k = 0; k < 20; k++) { const m = (lo + hi) / 2, z = E(m); Math.hypot(z[0], z[1]) > D ? lo = m : hi = m; }
    const z = E(lo), a0 = Math.atan2(z[1], z[0]); [a0, a0 - .8 * lo, a0 - 1.8 * lo].forEach((a, k) => P[k + 1].copy(P[k]).addScaledVector(e1, l[k] * Math.cos(a)).addScaledVector(e2, l[k] * Math.sin(a)));
  }
  const d = [0, 1, 2].map(i => P[i + 1].clone().sub(P[i]).normalize()), n0 = H.n.map(v => v.clone().applyQuaternion(q));
  const n = [.2, .65, 1].map((w, i) => { const m = n0[i].clone().lerp(tn, w); return m.addScaledVector(d[i], -m.dot(d[i])).normalize(); });
  return { P, d, n };
}
