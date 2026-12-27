// Choix d'un passage : carte du morceau entier, sélection à la souris ou au clavier, recherche du solo, passages gardés.
P.Z = null; const ZN = { c: null, k: '', drag: null, msg: '', ui: '', sol: null, si: -1 };
function barsOf(it) { if (it.brs) return it.brs; const L = it.len; if (it.bars) return it.brs = it.bars.filter(b => b < L - 1e-4); const o = []; for (let t = 0; t < L - 1e-4; t += it.sig) o.push(Math.round(t * 1e4) / 1e4); return it.brs = o; }
const barAt = t => { const b = barsOf(P.it); let i = 0; while (i + 1 < b.length && b[i + 1] <= t + 1e-4) i++; return i; }, barEnd = i => barsOf(P.it)[i + 1] ?? P.it.len;
const zBars = z => [barAt(z[0]) + 1, barAt(z[1] - 1e-3) + 1];
const zones = () => { const it = P.it; return it.song ? it.song.zn || [] : (S.zn || {})[it.id] || []; };
function zonesSet(l) { const it = P.it; if (it.song) { it.song.zn = l; songSave(it.song); } else { S.zn = S.zn || {}; if (l.length) S.zn[it.id] = l; else delete S.zn[it.id]; save(); } }
function setZone(a, b) { // en temps ; sans argument : tout le morceau
  const it = P.it, L = it.len, pos = posOf(P.abs), was = P.on; if (was) stop(1); P.Z = a == null || a < 1e-3 && b > L - 1e-3 ? null : [Math.max(0, a), Math.min(L, b)];
  if (+P.loop) { P.loop = 'all'; $('loop').value = 'all'; } P.A = P.Z ? P.Z[0] : 0; P.B = P.Z ? P.Z[1] : L; P.abs = pos >= P.A && pos < P.B && !P.Z ? pos - P.A : 0; P.vis = -1; P.cyc = 0; P.wi = 0; P.dirty = true; P.mk = ''; if (was) play(); else zoneUI();
}
const setBars = (i, j) => { const n = barsOf(P.it).length; i = clamp(i, 0, n - 1); j = clamp(j, i, n - 1); setZone(barsOf(P.it)[i], barEnd(j)); };
function zoneEdge(k) { ZN.msg = ''; const i = barAt(posOf(P.abs)), z = P.Z && zBars(P.Z), n = barsOf(P.it).length; if (k == 'a') setBars(i, z && z[1] - 1 >= i ? z[1] - 1 : n - 1); else setBars(z && z[0] - 1 <= i ? z[0] - 1 : 0, i); }
function secZone(i) { const s = P.it.sections, a = s[i].t, n = s.slice(i + 1).find(z => z.t > a + .01); return [a, n ? n.t : P.it.len]; }
/* ---- où est le solo ? ---- */
function findSolos(x, ti) {
  const bars = x.bars, B = bars.length, end = i => bars[i + 1] ?? x.len, G = x.play.filter(i => !x.tracks[i].bass), out = []; if (!G.length) return out;
  const val = {}; const score = i => { if (val[i]) return val[i]; const t = x.tracks[i], per = bars.map(() => []); let k = 0; t.ev.forEach(e => { while (k + 1 < B && bars[k + 1] <= e.t + 1e-4) k++; per[k].push(e); }); const h = per.map((l, b) => l.map(e => Math.round((e.t - bars[b]) * 12) + e.n.map(n => n.s + '.' + n.f).join()).join('|')), cnt = {}; h.forEach(z => cnt[z] = (cnt[z] || 0) + 1);
    return val[i] = per.map((l, b) => { if (!l.length) return 0; const one = l.filter(e => e.n.length == 1 || e.n.length == 2 && /[b\/~]/.test(e.n[0].x + e.n[1].x)), r = one.length / l.length; if (r < .5) return 0; const m = one.reduce((a, e) => a + t.tun[e.n[0].s] + e.n[0].f, 0) / one.length, ex = l.filter(e => e.n.some(n => /[bdhpt~\/]/.test(n.x))).length / l.length, open = one.filter(e => !e.n[0].f).length / one.length, hi = one.reduce((a, e) => a + e.n[0].f, 0) / one.length;
      return r * Math.min(1, .35 + l.length / 9) * clamp((m - 52) / 14, 0, 1.15) * (1 - .5 * open) * clamp(.55 + hi / 18, .6, 1.25) * (cnt[h[b]] > 1 ? .75 / Math.sqrt(cnt[h[b]]) + .12 : 1) + .3 * ex + (/solo|lead/i.test(t.name) ? .08 : 0); }); };
  const best = (a, b) => G.map(i => [score(i).slice(a, b).reduce((p, v) => p + v, 0), i]).sort((p, q) => q[0] - p[0] || (p[1] == ti ? -1 : 1))[0][1];
  x.sections.forEach((s, i) => { if (!/\bsol[oi]s?\b|\blead\b|solo/i.test(s.n)) return; const n = x.sections.slice(i + 1).find(z => z.t > s.t + .01), a = s.t, b = n ? n.t : x.len, f = t => { let k = 0; while (k + 1 < B && bars[k + 1] <= t + 1e-3) k++; return k; }; out.push({ a, b, ti: best(f(a), f(b - .01) + 1), n: s.n }); }); if (out.length) return out;
  // sinon : la plus longue suite de mesures mélodiques, aiguës, peu répétées
  const C = []; G.forEach(i => { const v = score(i).map(z => z - .5); for (let turn = 0; turn < 2; turn++) { let bs = 0, ba = -1, bb = -1, s = 0, a = 0; v.forEach((z, k) => { if (s <= 0) { s = 0; a = k; } s += z; if (s > bs) { bs = s; ba = a; bb = k; } }); if (ba < 0 || bb - ba < 2) break; const w = score(i).slice(ba, bb + 1).reduce((p, z) => p + z, 0) / (bb - ba + 1); C.push({ a: bars[ba], b: end(bb), ti: i, v: bs * (ba / B > .35 ? 1.25 : 1), w }); for (let k = ba; k <= bb; k++) v[k] = -9; } });
  C.sort((p, q) => q.v - p.v); for (const c of C) if (out.length < 3 && c.v > .9 && !out.some(o => o.a < c.b && c.a < o.b)) out.push(c); return out;
}
async function goSolo() {
  const it = P.it, x = it.raw, r = it.song; if (ZN.sol != x) { ZN.sol = x; ZN.si = -1; ZN.l = findSolos(x, it.ti); } const l = ZN.l; if (!l.length) { ZN.msg = L2('Je ne vois pas de solo évident ici. Glisse sur la carte du morceau pour choisir le passage toi-même.', 'I can’t see an obvious solo here. Drag on the song map to choose the passage yourself.'); zoneUI(1); return; }
  ZN.si = (ZN.si + 1) % l.length; const z = l[ZN.si], sw = z.ti != it.ti; if (sw) { await songOpen(r, { ti: z.ti, keep: 1 }); songSave(r); } setZone(z.a, z.b); const b = zBars([z.a, z.b]), tn = x.tracks[z.ti].name;
  ZN.msg = (z.n ? L2(`Section « ${z.n} » du fichier`, `Section “${z.n}” from the file`) : L2('Ça ressemble à un solo', 'This looks like a solo')) + L2(` : mesures ${b[0]} à ${b[1]}, piste « ${tn} ».`, `: bars ${b[0]} to ${b[1]}, track “${tn}”.`) + (z.n ? '' : L2(' C’est une estimation, ajuste si besoin.', ' It’s a guess, adjust it if needed.')) + (l.length > 1 ? L2(` Touche encore pour voir le suivant (${ZN.si + 1} sur ${l.length}).`, ` Press again for the next one (${ZN.si + 1} of ${l.length}).`) : ''); zoneUI(1);
}
/* ---- panneau ---- */
function zoneCard() {
  const it = P.it, n = barsOf(it).length; if (n < 5) return ''; const sc = it.sections || [], z = P.Z, eq = (a, b) => z && Math.abs(z[0] - a) < .02 && Math.abs(z[1] - b) < .02, zs = zones(), b = z && zBars(z), bg = p => p ? '' : ' style="background:var(--bg)"', ch = (at, on, t) => `<button ${at}${press(on)}${bg(on)}>${t}</button>`;
  return `<div id="zn" class="zn" translate="no"><h4>${L2('Choisir un passage', 'Choose a passage')}</h4><p class="mu">${z ? L2(`Tu travailles les mesures <b>${b[0]} à ${b[1]}</b> sur ${n}.`, `You’re working on bars <b>${b[0]} to ${b[1]}</b> of ${n}.`) : L2('Glisse sur la carte du morceau, au-dessus de la tablature, ou pars d’ici :', 'Drag on the song map above the tab, or start from here:')}</p>
<div class="chips secs">${ch('data-zall="1"', !z, L2('Tout le morceau', 'Whole song'))}${sc.map((s, i) => ch(`data-sec="${i}"`, eq(...secZone(i)), esc((it.song ? s.n : Tl(s.n)).slice(0, 28)))).join('')}${zs.map((s, i) => `<span class="zs">${ch(`data-zi="${i}"`, eq(s.a, s.b), '★ ' + esc(s.n))}<button data-zdel="${i}" aria-label="${L2('Supprimer', 'Delete')} ${esc(s.n)}"${bg(0)}>×</button></span>`).join('')}</div>
<div class="chips">${ch('data-ze="a"', 0, L2('Début ici', 'Start here'))}${ch('data-ze="b"', 0, L2('Fin ici', 'End here'))}${it.song && it.raw.play ? ch('data-zsolo="1"', 0, L2('Trouver le solo', 'Find the solo')) : ''}</div>${ZN.msg ? `<p role="status" class="zm">${esc(ZN.msg)}</p>` : ''}
${z && !zs.some(s => eq(s.a, s.b)) ? `<form id="zf" class="row"><input id="zq" class="sel" maxlength="30" placeholder="${L2('Nom du passage', 'Passage name')}" aria-label="${L2('Nom du passage', 'Passage name')}" value="${esc(L2('Mesures ', 'Bars ') + b[0] + '-' + b[1])}"><button class="btn"${bg(0)}>${L2('Garder', 'Save')}</button></form>` : ''}</div>`;
}
function zoneUI(f) {
  const it = P.it; if (!it) return; const n = barsOf(it).length, b = P.Z ? zBars(P.Z) : [1, n], sh = n >= 5; if ($('zone').hidden == sh) { $('zone').hidden = !sh; ZN.k = ''; }
  for (const [i, v] of [['za', b[0]], ['zb', b[1]]]) { const e = $(i); e.max = n; if (document.activeElement != e || +e.value > n) e.value = v; } $('zx').disabled = !P.Z; const o = $('loop').options[0], t = P.Z ? 'Boucle : le passage' : 'Boucle : tout'; if (o.dataset.z != t) { o.dataset.z = t; o.textContent = t; }
  const k = [it.id, P.Z, zones().length, ZN.msg, LANG, n].join('|'), e = $('zn'); if (e && (f || k != ZN.ui)) e.outerHTML = zoneCard(); ZN.ui = k;
}
$('za').onchange = e => { const z = P.Z ? zBars(P.Z) : [1, barsOf(P.it).length], v = Math.round(+e.target.value) || 1; ZN.msg = ''; e.target.blur(); setBars(v - 1, Math.max(v, z[1]) - 1); };
$('zb').onchange = e => { const z = P.Z ? zBars(P.Z) : [1, 1], v = Math.round(+e.target.value) || 1; ZN.msg = ''; e.target.blur(); setBars(Math.min(v, z[0]) - 1, v - 1); };
$('zx').onclick = () => { ZN.msg = ''; setZone(); };
document.addEventListener('submit', e => { if (e.target.id != 'zf') return; e.preventDefault(); const n = $('zq').value.trim(); if (n && P.Z) { zonesSet([...zones(), { n, a: P.Z[0], b: P.Z[1] }]); zoneUI(1); } });
function zoneClick(d) {
  if (d.zall) { ZN.msg = ''; setZone(); } else if (d.sec) { ZN.msg = ''; setZone(...secZone(+d.sec)); } else if (d.zi) { ZN.msg = ''; const z = zones()[+d.zi]; setZone(z.a, z.b); } else if (d.zdel) { zonesSet(zones().filter((_, i) => i != +d.zdel)); zoneUI(1); } else if (d.ze) zoneEdge(d.ze); else if (d.zsolo) goSolo(); else return false; return true;
}
/* ---- carte du morceau ---- */
const MX = 6; // marge
function mapStatic(w, h, dp) {
  const it = P.it, K = LN.col, c = ZN.c || (ZN.c = document.createElement('canvas')); c.width = w * dp; c.height = h * dp; const g = c.getContext('2d'), W1 = w - 2 * MX, X = t => MX + t / it.len * W1, top = 15, bot = h - 13; g.scale(dp, dp); g.fillStyle = K.soft; g.fillRect(MX, 0, W1, h - 12);
  let lo = 200, hi = 0; const tn = it.tun || (it.ns ? BTUNE[it.ns] : STDT), pit = n => tn[n.s] + n.f; it.ev.forEach(e => e.n.forEach(n => { const p = pit(n); lo = Math.min(lo, p); hi = Math.max(hi, p); })); if (hi - lo < 12) { lo -= 6; hi += 6; } const Y = p => bot - 2 - (p - lo) / (hi - lo) * (bot - top - 4);
  g.fillStyle = K.mute; it.ev.forEach(e => { const x = X(e.t), l = Math.max(1.2, Math.min(e.d / it.len * W1 - .6, 40)); e.n.forEach(n => g.fillRect(x, Y(pit(n)) - 1, l, 2)); });
  const B = barsOf(it), px = W1 / B.length, st = [1, 2, 4, 8, 16, 32, 64, 128].find(k => k * px > 30) || 256; g.font = '600 11px Archivo,Arial'; g.textBaseline = 'alphabetic'; B.forEach((t, i) => { const m = i % st == 0; if (!m && px < 5) return; g.globalAlpha = m ? .7 : .28; g.fillRect(X(t), m ? 12 : 16, 1, h - 24 - (m ? 0 : 4)); if (m) { g.globalAlpha = 1; g.fillText(i + 1, X(t) + (i ? -3 : 0), h - 1); } }); g.globalAlpha = 1;
  let last = -9; (it.sections || []).forEach(s => { const x = X(s.t); g.fillStyle = K.ink; g.fillRect(x, 0, 1.5, h - 12); if (x < last) return; const n = (it.song ? s.n : Tl(s.n)), nx = it.sections.find(z => z.t > s.t + .01), room = (nx ? X(nx.t) : w - MX) - x - 7; let q = n; while (q.length > 1 && g.measureText(q + (q == n ? '' : '…')).width > Math.max(room, 26)) q = q.slice(0, -1); if (q != n) q += '…'; if (q.length < 3 && q != n) return; g.fillText(q, x + 4, 11); last = x + 6 + g.measureText(q).width; });
}
function mapDraw() {
  if ($('zone').hidden) return; const c = $('map'), w = c.clientWidth, h = c.clientHeight, dp = Math.min(devicePixelRatio || 1, 2), it = P.it; if (!w || !LN.col) return; const k = [it.id, w, h, dp, LN.col.bg, LANG, it.ev.length, fontOK].join('|'); if (k != ZN.k) { ZN.k = k; mapStatic(w, h, dp); c.width = w * dp; c.height = h * dp; }
  const g = c.getContext('2d'), K = LN.col, X = t => MX + t / it.len * (w - 2 * MX), d = ZN.drag, z = d && d.z || P.Z; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.drawImage(ZN.c, 0, 0); g.setTransform(dp, 0, 0, dp, 0, 0); const y1 = h - 12;
  if (z) { const a = X(z[0]), b = X(z[1]); g.fillStyle = K.bg; g.globalAlpha = .66; g.fillRect(0, 0, a, y1); g.fillRect(b, 0, w - b, y1); g.globalAlpha = .2; g.fillStyle = K.hot; g.fillRect(a, 0, b - a, y1); g.globalAlpha = 1; g.strokeStyle = K.hot; g.lineWidth = 2; g.strokeRect(a, 1, b - a, y1 - 2); for (const x of [a, b]) { g.fillStyle = K.hot; g.beginPath(); g.roundRect(x - 4, y1 / 2 - 9, 8, 18, 4); g.fill(); g.fillStyle = '#fff'; g.fillRect(x - .75, y1 / 2 - 5, 1.5, 10); }
    if (d && d.z) { const q = zBars(z), s = L2('Mesures ', 'Bars ') + q[0] + (q[1] > q[0] ? ' – ' + q[1] : ''); g.font = '700 13px Archivo,Arial'; const tw = g.measureText(s).width + 14, x = clamp((a + b) / 2 - tw / 2, 2, w - tw - 2); g.fillStyle = K.ink; g.beginPath(); g.roundRect(x, y1 / 2 - 11, tw, 22, 6); g.fill(); g.fillStyle = K.bg; g.textBaseline = 'middle'; g.fillText(s, x + 7, y1 / 2 + 1); } }
  const x = X(posOf(P.abs)); g.fillStyle = K.ink; g.fillRect(x - 1, 0, 2.5, y1); g.beginPath(); g.moveTo(x - 5, 0); g.lineTo(x + 5.5, 0); g.lineTo(x + .25, 7); g.fill();
}
let fontOK = 0; document.fonts && document.fonts.ready.then(() => fontOK = 1);
{ const c = $('map'), T0 = e => clamp((e.clientX - c.getBoundingClientRect().left - MX) / (c.clientWidth - 2 * MX), 0, .99999) * P.it.len, near = e => { if (!P.Z) return -1; const x = e.clientX - c.getBoundingClientRect().left, X = t => MX + t / P.it.len * (c.clientWidth - 2 * MX), r = e.pointerType == 'touch' ? 16 : 8, a = Math.abs(x - X(P.Z[0])), b = Math.abs(x - X(P.Z[1])); return Math.min(a, b) > r ? -1 : a < b ? 0 : 1; };
  c.addEventListener('pointerdown', e => { if (e.button) return; const n = near(e); ZN.drag = { x: e.clientX, i: n < 0 ? barAt(T0(e)) : n ? zBars(P.Z)[0] - 1 : zBars(P.Z)[1] - 1, z: n < 0 ? null : P.Z.slice(), h: n >= 0, t: T0(e) }; try { c.setPointerCapture(e.pointerId); } catch (x) { } });
  c.addEventListener('pointermove', e => { const d = ZN.drag; if (!d) { c.style.cursor = near(e) >= 0 ? 'ew-resize' : 'pointer'; return; } if (!d.z && Math.abs(e.clientX - d.x) < 6) return; d.mv = 1; const j = barAt(T0(e)), a = Math.min(d.i, j), b = Math.max(d.i, j); d.z = [barsOf(P.it)[a], barEnd(b)]; });
  c.addEventListener('pointerup', () => { const d = ZN.drag; ZN.drag = null; if (!d) return; if (d.mv && d.z) { ZN.msg = ''; setZone(...d.z); } else if (!d.h) { seek(barsOf(P.it)[barAt(d.t)]); zoneUI(); } }); c.addEventListener('pointercancel', () => ZN.drag = null); }
