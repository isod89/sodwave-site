// Contenu pédagogique : accords, gammes, techniques, morceaux, parcours.
const NOTES = ['Do', 'Do♯', 'Ré', 'Mi♭', 'Mi', 'Fa', 'Fa♯', 'Sol', 'La♭', 'La', 'Si♭', 'Si'];
const ANG = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const nName = m => { const k = ((m % 12) + 12) % 12, fl = typeof P != 'undefined' && P.it && P.it.flat; return fl ? NOTES[k] : k == 3 ? 'Ré♯' : k == 8 ? 'Sol♯' : NOTES[k]; };
const STRN = ['', '1re (mi aigu)', '2e (si)', '3e (sol)', '4e (ré)', '5e (la)', '6e (mi grave)'];
const strN = s => typeof BS == 'undefined' || !BS() ? STRN[s] : ['', '1re (sol)', '2e (ré)', '3e (la)', '4e (mi grave)', '5e (si grave)'][NS == 6 ? 0 : s] || ['', '1re (do aigu)', '2e (sol)', '3e (ré)', '4e (la)', '5e (mi grave)', '6e (si grave)'][s];
const FIN = ['', 'Index', 'Majeur', 'Annulaire', 'Auriculaire'];

/* ---------- accords ---------- */
const QUAL = { maj: ['majeur', '', [0, 4, 7]], min: ['mineur', 'm', [0, 3, 7]], '7': ['7', '7', [0, 4, 7, 10]], m7: ['m7', 'm7', [0, 3, 7, 10]], maj7: ['maj7', 'maj7', [0, 4, 7, 11]], '5': ['power 5', '5', [0, 7]], sus2: ['sus2', 'sus2', [0, 2, 7]], sus4: ['sus4', 'sus4', [0, 5, 7]], add9: ['add9', 'add9', [0, 2, 4, 7]], '9': ['9', '9', [0, 2, 4, 10]], m9: ['m9', 'm9', [0, 2, 3, 10]], '13': ['13', '13', [0, 4, 9, 10]], '7#9': ['7♯9', '7♯9', [0, 3, 4, 10]], m7b5: ['m7♭5', 'm7♭5', [0, 3, 6, 10]], dim7: ['dim7', 'dim7', [0, 3, 6, 9]] };
function mkChord(root, q, fr, fg, tag) {
  const sh = {}; fr.forEach((f, i) => { const s = 6 - i, g = fg[i]; if (g && f > 0) { const a = sh[g]; if (!a) sh[g] = { s, f }; else { a.s2 = Math.max(a.s2 || a.s, s); a.s = Math.min(a.s, s); } } });
  const ff = fr.filter(f => f > 0), pos = sh[1] ? sh[1].f : ff.length ? Math.max(1, Math.min(...ff) - (sh[2] ? 1 : 0)) : 1;
  return { root, q, fr, fg, sh, pos, tag, name: ANG[root] + QUAL[q][1], fr_name: NOTES[root] + (q == 'maj' ? '' : ' ' + QUAL[q][0]), low: 6 - fr.findIndex(f => f != null) };
}
const pz = s => [...s].map(c => c == 'x' ? null : +c);
const OPEN = [['C', 'maj', 'x32010', '032010'], ['A', 'maj', 'x02220', '001230'], ['G', 'maj', '320003', '210003'], ['E', 'maj', '022100', '023100'], ['D', 'maj', 'xx0232', '000132'], ['A', 'min', 'x02210', '002310'], ['E', 'min', '022000', '023000'], ['D', 'min', 'xx0231', '000231'], ['C', '7', 'x32310', '032410'], ['A', '7', 'x02020', '002030'], ['G', '7', '320001', '320001'], ['E', '7', '020100', '020100'], ['D', '7', 'xx0212', '000213'], ['B', '7', 'x21202', '021304'], ['C', 'maj7', 'x32000', '032000'], ['A', 'maj7', 'x02120', '002130'], ['D', 'maj7', 'xx0222', '000111'], ['F', 'maj7', 'xx3210', '003210'], ['E', 'maj7', '021100', '031200'], ['G', 'maj7', '320002', '320001'], ['A', 'm7', 'x02010', '002010'], ['E', 'm7', '020000', '020000'], ['D', 'm7', 'xx0211', '000211'], ['A', 'sus2', 'x02200', '001200'], ['A', 'sus4', 'x02230', '001240'], ['D', 'sus2', 'xx0230', '000130'], ['D', 'sus4', 'xx0233', '000134'], ['E', 'sus4', '022200', '023400'], ['C', 'add9', 'x32033', '021034'], ['E', '5', '02xxxx', '01xxxx'], ['A', '5', 'x02xxx', '001xxx'], ['D', '5', 'xx023x', '000130']];
const _ = null;
const MOV = { // corde de la fondamentale, décalages, doigts
  maj: [[6, [0, 2, 2, 1, 0, 0], [1, 3, 4, 2, 1, 1], 'forme de Mi'], [5, [_, 0, 2, 2, 2, 0], [0, 1, 2, 3, 4, 1], 'forme de La']],
  min: [[6, [0, 2, 2, 0, 0, 0], [1, 3, 4, 1, 1, 1], 'forme de Mim'], [5, [_, 0, 2, 2, 1, 0], [0, 1, 3, 4, 2, 1], 'forme de Lam']],
  '7': [[6, [0, 2, 0, 1, 0, 0], [1, 3, 1, 2, 1, 1], 'forme de Mi7'], [5, [_, 0, 2, 0, 2, 0], [0, 1, 3, 1, 4, 1], 'forme de La7']],
  m7: [[6, [0, 2, 0, 0, 0, 0], [1, 3, 1, 1, 1, 1], 'forme de Mim7'], [5, [_, 0, 2, 0, 1, 0], [0, 1, 3, 1, 2, 1], 'forme de Lam7']],
  maj7: [[6, [0, _, 1, 1, 0, _], [1, 0, 3, 4, 2, 0], 'voicing jazz'], [5, [_, 0, 2, 1, 2, 0], [0, 1, 3, 2, 4, 1], 'forme de Lamaj7']],
  '5': [[6, [0, 2, 2, _, _, _], [1, 3, 4, 0, 0, 0], 'fondamentale corde 6'], [5, [_, 0, 2, 2, _, _], [0, 1, 3, 4, 0, 0], 'fondamentale corde 5']],
  sus2: [[5, [_, 0, 2, 2, 0, 0], [0, 1, 3, 4, 1, 1], 'forme de Lasus2']], sus4: [[5, [_, 0, 2, 2, 3, 0], [0, 1, 2, 3, 4, 1], 'forme de Lasus4']],
  add9: [[5, [_, 0, -1, -3, 0, _], [0, 3, 2, 1, 4, 0], 'forme de Do']],
  '9': [[5, [_, 0, -1, 0, 0, _], [0, 2, 1, 3, 4, 0], 'funk']], m9: [[5, [_, 0, -2, 0, 0, _], [0, 2, 1, 3, 4, 0], 'néo-soul']], '13': [[6, [0, _, 0, 1, 2, _], [1, 0, 2, 3, 4, 0], 'jazz']], '7#9': [[5, [_, 0, -1, 0, 1, _], [0, 2, 1, 3, 4, 0], 'blues psychédélique']],
  m7b5: [[5, [_, 0, 1, 0, 1, _], [0, 1, 3, 2, 4, 0], 'jazz']], dim7: [[5, [_, 0, 1, -1, 1, _], [0, 2, 3, 1, 4, 0], 'symétrique, tous les 3 cases']]
};
function voicings(root, q) {
  const r = OPEN.filter(o => ANG.indexOf(o[0]) == root && o[1] == q).map(o => mkChord(root, q, pz(o[2]), pz(o[3]), 'position ouverte'));
  const mv = (MOV[q] || []).map(([s, d, g, tag]) => { let f = ((root - STDT[s]) % 12 + 12) % 12; const mn = Math.min(...d.filter(x => x != null)); while (f + mn < 1) f += 12; return [f, mkChord(root, q, d.map(x => x == null ? null : x + f), g, tag)]; }).filter(a => a[0] < 15).sort((a, b) => a[0] - b[0]).map(a => a[1]);
  return r.concat(mv);
}
const CH = {}; OPEN.forEach(o => { const c = mkChord(ANG.indexOf(o[0]), o[1], pz(o[2]), pz(o[3]), 'position ouverte'); CH[c.name] = c; });
// Accord par nom ; suffixe ! = forme mobile, !5 / !6 = fondamentale sur cette corde
function C(n) { if (CH[n]) return CH[n]; const m = n.match(/^([A-G][♯♭]?)(.*?)(?:!(\d)?)?$/), root = ANG.indexOf(m[1]), q = Object.keys(QUAL).find(k => QUAL[k][1] == m[2]); const v = voicings(root, q).filter(c => c.tag != 'position ouverte'); return CH[n] = (m[3] ? v.find(c => c.low == m[3]) : v[0]) || v[0] || voicings(root, q)[0]; }

/* ---------- fabrique d'événements ---------- */
// jeton : corde.case.doigt + effets  h hammer, p pull-off, / slide, b bend 1 ton, d bend ½ ton, ~ vibrato, m palm mute, t tapping, o harmonique ; :n durée ; + notes simultanées ; - silence
function tab(str, u = .5, o = {}) {
  const ev = []; let t = o.lead || 0, pos = o.pos || 1; const toks = str.trim().split(/\s+/).filter(x => x != '|');
  toks.forEach((k, i) => {
    let [a, l] = k.split(':'); const d = u * (l ? +l : 1); if (a[0] == '-') { t += d; return; }
    const n = a.split('+').map(z => { const m = z.match(/^(\d)\.(\d+)\.?(\d)?(.*)$/); return { s: +m[1], f: +m[2], g: +(m[3] || 0), x: m[4] || '' }; });
    const g = n.find(x => x.g); if (g) pos = Math.max(1, g.f - g.g + 1); else if (!ev.length) { for (let j = i; j < toks.length; j++) { const m = toks[j].match(/^(\d)\.(\d+)\.([1-4])/); if (m) { pos = Math.max(1, m[2] - m[3] + 1); break; } } }
    const x = n[0].x, legato = /[hp\/]/.test(x), st = Math.round(t / (o.pick || u)) % 2; ev.push({ t, d, n, pos: o.fix || pos, dir: legato || /[to]/.test(x) && x[0] == 't' ? null : o.down ? 'D' : st ? 'U' : 'D' }); t += d;
  });
  return finish({ ev, len: o.len || Math.ceil(t / (o.sig || 4) - 1e-6) * (o.sig || 4), ...o });
}
function finish(it) { // doigts tenus : hammer / pull-off gardent le doigt voisin posé
  const e = it.ev; e.forEach((a, i) => { if (a.sh) return; const sh = {}; a.n.forEach(n => { if (n.g) { const q = sh[n.g]; if (q) { q.s2 = Math.max(q.s2 || q.s, n.s); q.s = Math.min(q.s, n.s); } else sh[n.g] = { s: n.s, f: n.f, o: /o/.test(n.x) ? 1 : undefined }; } });
    const n = a.n[0], p = e[i - 1], q = e[i + 1]; if (/h/.test(n.x) && p && p.n[0].s == n.s && p.n[0].g && p.n[0].g < n.g) sh[p.n[0].g] = { s: n.s, f: p.n[0].f };
    if (q && /p/.test(q.n[0].x) && q.n[0].s == n.s && q.n[0].g && !sh[q.n[0].g]) sh[q.n[0].g] = { s: n.s, f: q.n[0].f };
    if (/[bd]/.test(n.x) && n.g > 1) for (let g = Math.max(1, n.g - 2); g < n.g; g++) if (n.f - (n.g - g) > 0 && !sh[g]) sh[g] = { s: n.s, f: n.f - (n.g - g) };
    a.sh = sh; });
  if (it.hold) { const w = {}; e.forEach(a => { const k = Math.floor(a.t / it.hold + 1e-6); (w[k] = w[k] || []).push(a); }); for (const k in w) { const u = {}; let ok = true; w[k].forEach(a => { for (const g in a.sh) { const z = a.sh[g], y = u[g]; if (!y) u[g] = { ...z }; else if (y.f == z.f) { const lo = Math.min(y.s, z.s), hi = Math.max(y.s2 || y.s, z.s2 || z.s); y.s = lo; if (hi > lo) y.s2 = hi; } else ok = false; } }); if (ok) w[k].forEach(a => { a.sh = u; a.ring = 0; }); } }
  // un doigt n'est pas encore posé sur une corde qui doit sonner à vide
  e.forEach(a => { const z = a.n.filter(n => !n.f).map(n => n.s); if (z.length) for (const g in a.sh) { const y = a.sh[g]; if (!y.s2 && z.includes(y.s)) { a.sh = { ...a.sh }; delete a.sh[g]; } } });
  return it; }
function strum(chs, pat, o = {}) { // chs : [[nom, mesures]] ; pat : D U x - sur une mesure
  const ev = [], chords = []; let t = 0; const per = o.beats || 4, u = per / pat.length; chs.forEach(([nm, bars = 1]) => { const c = C(nm), L = bars * per; chords.push({ t, name: c.name, c, d: L }); for (let b = 0; b < L; b += u) { const i = Math.round(b / u) % pat.length, k = pat[i]; if (k == '-') continue; let j = 1; while (j < pat.length - i && pat[i + j] == '-') j++; ev.push(chordEv(c, t + b, Math.min(j * u, L - b), k == 'x' ? 'D' : k, k == 'x', b % 1 == 0 && (b / 1) % 2 == 0)); } t += L; });
  return { ev, chords, len: t, sig: per, ...o };
}
function chordEv(c, t, d, dir, dead, acc) { const n = []; c.fr.forEach((f, i) => { if (f != null) n.push({ s: 6 - i, f, g: c.fg[i], x: '' }); }); if (dir == 'U') n.reverse(); return { t, d, n: dir == 'U' ? n.slice(0, Math.max(3, n.length - 1)) : n, sh: c.sh, pos: c.pos, c, dir, dead, acc, strum: true }; }
function arp(chs, pat, o = {}) { // pat : B = basse, b = basse alternée, chiffres = corde, 'B1' = pincé ensemble
  const ev = [], chords = []; let t = 0; const P = pat.split(' '), per = o.beats || 4, u = per / P.length; chs.forEach(([nm, bars = 1]) => { const c = C(nm); chords.push({ t, name: c.name, c, d: bars * per }); for (let b = 0; b < bars; b++) P.forEach((k, i) => { if (k == '-') return; const n = [...k].map(z => { let s = z == 'B' ? c.low : z == 'b' ? (c.low > 4 ? c.low == 6 ? 4 : 4 : 3) : +z; const f = c.fr[6 - s]; return { s, f, g: c.fg[6 - s], x: '' }; }).filter(n => n.f != null); if (n.length) ev.push({ t: t + b * per + i * u, d: Math.min(per - i * u, 2), n, sh: c.sh, pos: c.pos, c, ring: true, dir: 'D' }); }); t += bars * per; });
  return { ev, chords, len: t, sig: per, style: 'fingers', ...o };
}

/* ---------- gammes ---------- */
const SCALES = {
  pm: ['Pentatonique mineure', [0, 3, 5, 7, 10], 'Rock, blues, metal : la gamme n° 1 du solo'], pM: ['Pentatonique majeure', [0, 2, 4, 7, 9], 'Country, pop, blues lumineux'], bl: ['Blues', [0, 3, 5, 6, 7, 10], 'La penta mineure + la note bleue'],
  maj: ['Majeure (ionien)', [0, 2, 4, 5, 7, 9, 11], 'La référence de toute l’harmonie'], min: ['Mineure naturelle (éolien)', [0, 2, 3, 5, 7, 8, 10], 'Ballades, metal, pop sombre'], dor: ['Dorien', [0, 2, 3, 5, 7, 9, 10], 'Mineur chaleureux : funk, jazz, rock 70'], mix: ['Mixolydien', [0, 2, 4, 5, 7, 9, 10], 'Accords 7 : blues, rock sudiste'],
  phr: ['Phrygien', [0, 1, 3, 5, 7, 8, 10], 'Couleur espagnole et metal'], lyd: ['Lydien', [0, 2, 4, 6, 7, 9, 11], 'Majeur rêveur, musique de film'], hm: ['Mineure harmonique', [0, 2, 3, 5, 7, 8, 11], 'Néoclassique, flamenco, jazz mineur']
};
function scaleBox(root, key, box) {
  const iv = SCALES[key][1], penta = key == 'pm' || key == 'pM' || key == 'bl', src = key == 'bl' ? SCALES.pm[1] : iv, per = penta ? 2 : 3, n = src.length; box %= n; const rows = [];
  let base = (root - 4 + 24) % 12, st = base + src[box]; if (st >= 12) st -= 12; if (st < 1) st += 12;
  let deg = box, pitch = 40 + st; const add = () => { const a = [deg, pitch]; const nx = (deg + 1) % n; pitch += ((src[nx] - src[deg]) + 12) % 12; deg = nx; return a; };
  for (let s = 6; s >= 1; s--) { const r = []; for (let k = 0; k < per; k++) { const [d, p] = add(); r.push({ s, f: p - STDT[s], iv: src[d] }); } rows.push(r); }
  if (key == 'bl') rows.forEach((r, i) => { const a = r[0], b = r[1]; if (a.iv == 5 && b.iv == 7) r.splice(1, 0, { s: a.s, f: a.f + 1, iv: 6 }); else if (b.iv == 5) r.push({ s: b.s, f: b.f + 1, iv: 6 }); });
  if (rows.some(r => r.some(x => x.f < 0))) rows.forEach(r => r.forEach(x => x.f += 12));
  const mn = Math.min(...rows.flat().map(x => x.f));
  rows.forEach(r => { const g = r.map(x => x.f), d = g[1] - g[0]; let F; if (r.length == 2) { const o = g[0] - mn; F = d >= 3 ? [1, 4] : o >= 1 && g[1] - mn >= 3 ? [2, 4] : [1, 3]; } else { const e = g[2] - g[1]; F = d == 1 && e == 1 ? [1, 2, 3] : d == 1 ? [1, 2, 4] : e == 1 ? [1, 3, 4] : [1, 2, 4]; } r.forEach((x, i) => { x.g = x.f == 0 ? 0 : F[i]; x.pos = Math.max(1, Math.min(...g.filter(z => z > 0))); }); });
  return rows.flat();
}
const SEQ = { updown: ['Montée et descente'], trois: ['Par groupes de 3'], quatre: ['Par groupes de 4'], tierces: ['En tierces'] };
function scaleItem(root, key, box, seq = 'updown', bpm = 70, extra = {}) {
  const N = scaleBox(root, key, box), L = N.length; let ix = []; if (seq == 'updown') { for (let i = 0; i < L; i++) ix.push(i); for (let i = L - 2; i >= 0; i--) ix.push(i); }
  else { const k = seq == 'trois' ? [0, 1, 2] : seq == 'quatre' ? [0, 1, 2, 3] : [0, 2], m = Math.max(...k); for (let i = 0; i + m < L; i++) k.forEach(z => ix.push(i + z)); for (let i = L - 1; i - m >= 0; i--) k.forEach(z => ix.push(i - z)); }
  const u = seq == 'trois' ? 1 / 3 : seq == 'quatre' ? .25 : .5; const ev = ix.map((j, i) => { const a = N[j]; return { t: i * u, d: u, n: [{ s: a.s, f: a.f, g: a.g, x: '' }], pos: a.pos, dir: i % 2 ? 'U' : 'D' }; });
  ev[ev.length - 1].d = 1; return finish({ title: `${NOTES[root]} ${SCALES[key][0].toLowerCase()}, position ${box + 1}`, ev, len: Math.ceil((ix.length * u + .25) / 4) * 4, bpm, marks: N.map(a => ({ ...a, root: a.iv == 0 })), scale: [root, key, box], ...extra });
}

/* ---------- morceaux, exercices, techniques ---------- */
const chroma = (from, order, strs) => { let s = ''; strs.forEach(q => order.forEach(g => s += `${q}.${from + g - 1}.${g} `)); return s; };
const spider = () => { let s = ''; for (let q = 6; q > 1; q--) s += `${q}.5.1 ${q - 1}.6.2 ${q}.7.3 ${q - 1}.8.4 `; for (let q = 1; q < 6; q++) s += `${q}.8.4 ${q + 1}.7.3 ${q}.6.2 ${q + 1}.5.1 `; return s; };
const I = {
  /* premiers pas */
  cordes: () => tab('6.0:2 6.0:2 5.0:2 5.0:2 4.0:2 4.0:2 3.0:2 3.0:2 2.0:2 2.0:2 1.0:2 1.0:2 1.0:2 2.0:2 3.0:2 4.0:2', .5, { title: 'Les six cordes à vide', bpm: 60, down: 1, pos: 1, tip: 'Mi La Ré Sol Si Mi, du grave à l’aigu. Le médiator dépasse des doigts d’environ 5 mm, le poignet est souple. Écoute chaque corde mourir avant de penser à la suivante.' }),
  appui: () => tab('1.1.1:2 1.2.2:2 1.3.3:2 1.4.4:2 2.1.1:2 2.2.2:2 2.3.3:2 2.4.4:2 3.1.1:2 3.2.2:2 3.3.3:2 3.4.4:2 3.4.4:2 3.3.3:2 3.2.2:2 3.1.1:2', .5, { title: 'Un doigt par case', bpm: 60, fix: 1, tip: 'Appuie juste derrière la frette, du bout du doigt, avec le minimum de force. Si ça frise : avance vers la frette avant d’appuyer plus fort.' }),
  chro: () => tab(chroma(5, [1, 2, 3, 4], [6, 5, 4, 3, 2, 1]) + chroma(5, [4, 3, 2, 1], [1, 2, 3, 4, 5, 6]), .5, { title: 'Chromatique 1-2-3-4', bpm: 60, fix: 5, tip: 'Laisse chaque doigt posé tant que tu montes sur la corde. Les doigts libres restent à moins d’un centimètre.' }),
  perm: () => tab(chroma(5, [1, 3, 2, 4], [6, 5, 4, 3, 2, 1]) + chroma(5, [1, 4, 2, 3], [1, 2, 3, 4, 5, 6]), .5, { title: 'Permutations 1-3-2-4 et 1-4-2-3', bpm: 60, fix: 5, tip: 'Il y a 24 ordres possibles. Fais-en deux nouveaux par semaine : c’est l’indépendance pure.' }),
  araignee: () => tab(spider(), .5, { title: 'L’araignée', bpm: 55, fix: 5, tip: 'Deux cordes à la fois. Ne lève un doigt que lorsque le suivant est posé.' }),
  saut: () => tab('6.5.1 4.5.1 6.7.3 4.7.3 5.5.1 3.5.1 5.7.3 3.7.3 4.5.1 2.5.1 4.7.3 2.8.4 3.5.1 1.5.1 3.7.3 1.8.4', .5, { title: 'Sauts de cordes', bpm: 65, fix: 5, tip: 'Le médiator doit viser sans toucher la corde du milieu. Regarde la main droite en vue « Main droite ».' }),
  ar16: () => tab('6.5.1 6.5.1 6.5.1 6.5.1 6.8.4 6.8.4 6.8.4 6.8.4 5.5.1 5.5.1 5.5.1 5.5.1 5.7.3 5.7.3 5.7.3 5.7.3 4.5.1 4.5.1 4.5.1 4.5.1 4.7.3 4.7.3 4.7.3 4.7.3 3.5.1 3.5.1 3.5.1 3.5.1 3.7.3 3.7.3 3.7.3 3.7.3', .25, { title: 'Aller-retour en doubles croches', bpm: 70, fix: 5, tip: 'Le mouvement vient du poignet, pas du coude. Amplitude minuscule : la pointe quitte à peine la corde.' }),
  /* accords */
  eam: () => strum([['Em', 2], ['Am', 2]], 'D-D-D-D-', { title: 'Mim → Lam', bpm: 60, tip: 'Majeur et annulaire bougent ensemble, comme un bloc. Pose-les en même temps, pas l’un après l’autre.' }),
  gcd: () => strum([['G', 1], ['C', 1], ['D', 1], ['G', 1]], 'D-D-D-D-', { title: 'Sol → Do → Ré', bpm: 60, tip: 'Commence à bouger sur le dernier temps de la mesure. Mieux vaut un accord incomplet à l’heure qu’un accord parfait en retard.' }),
  aed: () => strum([['A', 1], ['D', 1], ['E', 1], ['A', 1]], 'D-D-D-D-', { title: 'La → Ré → Mi', bpm: 65, tip: 'L’annulaire et l’index servent de guides : cherche le doigt qui se déplace le moins.' }),
  pop: () => strum([['G', 1], ['D', 1], ['Em', 1], ['C', 1]], 'D-DU-UDU', { title: 'Rythmique pop universelle', bpm: 80, tip: 'La main droite descend et remonte sans arrêt, comme un balancier. Elle « rate » volontairement les cordes sur les temps vides.' }),
  folk: () => strum([['C', 1], ['Am', 1], ['Dm', 1], ['G7', 1]], 'D-DUD-DU', { title: 'Folk en Do', bpm: 90, tip: 'Accentue les temps 2 et 4. Relâche un peu la pression entre les accords.' }),
  valse: () => strum([['Am', 1], ['E7', 1], ['Am', 1], ['Dm', 1], ['Am', 1], ['E7', 1], ['Am', 2]], 'D-D-D-', { title: 'Valse mineure (3 temps)', beats: 3, bpm: 100, tip: 'Un temps fort, deux légers : joue le 1 dans les graves, 2 et 3 dans les aigus.' }),
  susp: () => strum([['Dsus2', .5], ['D', .5], ['Dsus4', .5], ['D', .5], ['Asus2', .5], ['A', .5], ['Asus4', .5], ['A', .5]], 'D-DUDUDU', { title: 'Accords suspendus', bpm: 90, tip: 'Un seul doigt bouge. C’est le moyen le plus simple de rendre une rythmique vivante.' }),
  power: () => strum([['E5', 1], ['G5!', 1], ['A5!', 1], ['D5!', 1]], 'DDDDDDDD', { title: 'Power chords', bpm: 100, drive: 1, tip: 'L’index étouffe légèrement les cordes aiguës. La forme ne change jamais : c’est toute la main qui voyage.' }),
  andalou: () => strum([['Am', 1], ['G', 1], ['F!', 1], ['E', 1]], 'D-DUDUDU', { title: 'Cadence andalouse', bpm: 95, tip: 'Quatre accords qui descendent. Le Fa barré arrive au milieu : prépare l’index pendant le Sol.' }),
  barre: () => strum([['F!', 1], ['G!', 1], ['Am!6', 1], ['G!', 1]], 'D-D-D-D-', { title: 'Barrés, forme de Mi', bpm: 60, tip: 'Roule l’index un peu sur le côté, près de la frette. C’est le poids du bras qui appuie, pas la pince du pouce.' }),
  barreA: () => strum([['Bm!5', 1], ['C!5', 1], ['Dm!5', 1], ['C!5', 1]], 'D-D-D-D-', { title: 'Barrés, forme de La', bpm: 60, tip: 'Entraîne-toi par séries de 30 secondes avec autant de repos. Une douleur vive = on arrête.' }),
  reggae: () => strum([['Am!5', 2], ['D!5', 2]], '--D---D-', { title: 'Contretemps reggae', bpm: 75, tip: 'Accord court et sec sur 2 et 4 : relâche la main gauche aussitôt pour étouffer.', short: 1 }),
  funk: () => strum([['E9', 2], ['A9', 1], ['E9', 1]], 'DxxUxUDxxUDxxUxx', { title: 'Funk en doubles croches', bpm: 85, tip: 'La main droite ne s’arrête jamais. C’est la main gauche qui décide si ça sonne ou si ça « gratte ».' }),
  jazz: () => strum([['Dm7!5', 1], ['G13', 1], ['Cmaj7!5', 2]], 'D--UD---', { title: 'II-V-I en Do', bpm: 90, sw: 1, tip: 'La progression mère du jazz. Écoute la note qui descend d’un demi-ton à chaque accord.' }),
  jazzm: () => strum([['Bm7♭5', 1], ['E7♯9', 1], ['Am9', 2]], 'D--UD---', { title: 'II-V-I mineur', bpm: 80, sw: 1, tip: 'm7♭5 puis 7♯9 puis m9 : tension maximale, puis repos.' }),
  caged: () => strum([['C', 1], ['C!5', 1], ['C!6', 1], ['C!5', 1]], 'D---D---', { title: 'Un Do, trois endroits', bpm: 60, tip: 'Même accord, trois couleurs. Repère où sont les fondamentales : le manche devient une carte.' }),
  /* arpèges, doigts */
  arpege: () => arp([['Am', 1], ['C', 1], ['G', 1], ['Em', 1]], 'B 3 2 1 2 3 2 3', { title: 'Arpège P-i-m-a', bpm: 65, tip: 'Pouce : cordes graves. Index : sol. Majeur : si. Annulaire : mi aigu. Chaque doigt a sa corde et n’en change pas.' }),
  arp3: () => arp([['C', 1], ['Am', 1], ['Dm', 1], ['G', 1]], 'B 3 2 1 2 3', { title: 'Arpège à trois temps', beats: 3, bpm: 70, tip: 'Six notes égales. Tiens l’accord jusqu’au bout pour que tout résonne ensemble.' }),
  travis: () => arp([['C', 2], ['Am', 1], ['G', 1]], 'B1 - b 2 B 3 b 2', { title: 'Travis picking', bpm: 60, tip: 'Le pouce est un métronome : basse, basse alternée, sans jamais faiblir. Automatise-le seul avant d’ajouter les doigts.' }),
  etude: () => arp([['Cmaj7', 1], ['Am7', 1], ['Fmaj7', 1], ['G7', 1], ['Em7', 1], ['Am7', 1], ['Dm7', 1], ['G7', 1]], 'B 3 2 1 3 2 1 2', { title: 'Étude « Matin clair »', bpm: 72, tip: 'Petite étude originale. Fais ressortir la note la plus aiguë, garde les autres dans l’ombre.' }),
  /* techniques */
  hammer: () => tab('6.5.1 6.8.4h 5.5.1 5.7.3h 4.5.1 4.7.3h 3.5.1 3.7.3h 2.5.1 2.8.4h 1.5.1 1.8.4h 1.5.1 1.8.4h 1.5.1 1.8.4h', .5, { title: 'Hammer-on', bpm: 60, fix: 5, tip: 'Le doigt tombe comme un petit marteau, vite et tout près de la frette. La vitesse compte plus que la force.' }),
  pull: () => tab('1.8.4 1.5.1p 2.8.4 2.5.1p 3.7.3 3.5.1p 4.7.3 4.5.1p 5.7.3 5.5.1p 6.8.4 6.5.1p 6.8.4 6.5.1p 6.8.4 6.5.1p', .5, { title: 'Pull-off', bpm: 60, fix: 5, tip: 'Le doigt pince la corde vers le bas en partant. Celui d’en dessous doit être posé AVANT.' }),
  legato: () => tab('3.5.1 3.7.3h 3.9.4h 3.7.3p 3.5.1p 3.7.3h 3.9.4h 3.7.3p 2.5.1 2.6.2h 2.8.4h 2.6.2p 2.5.1p 2.6.2h 2.8.4h 2.6.2p 1.5.1 1.7.3h 1.8.4h 1.7.3p 1.5.1p 1.7.3h 1.8.4h 1.7.3p 1.5.1:4 -:4', .25, { title: 'Legato en boucle', bpm: 60, fix: 5, drive: 1, tip: 'Un seul coup de médiator par corde. Toutes les notes doivent avoir le même volume.' }),
  slide: () => tab('5.3.1:2 5.5.1/:2 5.7.1/:2 5.10.1/:2 5.10.1:2 5.7.1/:2 5.5.1/:2 5.3.1/:2 3.5.3:2 3.7.3/:2 3.9.3/:2 3.7.3/:2 3.5.3/:4 -:4', .5, { title: 'Slides', bpm: 70, tip: 'Garde la pression pendant tout le trajet. Regarde la case d’arrivée, pas le doigt.' }),
  bend: () => tab('3.7.3b:4 3.7.3:2 3.9.4:2 2.8.3b:4 2.8.3:2 2.10.4:2 2.8.3b:4 2.5.1:2 3.7.3~:2 3.7.3b:4 3.5.1:4', .5, { title: 'Bend d’un ton', bpm: 60, drive: 1, tip: 'Trois doigts poussent, le poignet tourne comme une poignée de porte. Vérifie la hauteur : le bend de la case 7 doit sonner comme la case 9.' }),
  vibrato: () => tab('3.7.3~:8 2.8.4~:8 2.5.1~:8 3.7.3~:8', .5, { title: 'Vibrato', bpm: 70, drive: 1, tip: 'Large et régulier, en revenant toujours à la note juste. C’est la signature d’un guitariste.' }),
  mute: () => tab('6.0m 6.0m 6.3.2 6.0m 6.0m 6.5.4 6.0m 6.3.2 6.0m 6.0m 6.3.2 6.0m 5.2.1 6.0m 6.3.2 6.0m', .5, { title: 'Palm mute', bpm: 90, down: 1, drive: 1, tip: 'Le bord de la paume se pose sur les cordes, juste devant le chevalet. Trop loin : ça s’éteint. Trop près : ça résonne.' }),
  gallop: () => tab('6.0m:2 6.0m 6.0m 6.0m:2 6.0m 6.0m 6.0m:2 6.0m 6.0m 5.2.2+6.0:4 6.0m:2 6.0m 6.0m 6.0m:2 6.0m 6.0m 6.3.2+5.5.4:4 6.1.1+5.3.3:4', .25, { title: 'Galop metal', bpm: 90, drive: 1, tip: 'Une croche, deux doubles. Tout vient du poignet ; l’avant-bras reste détendu.' }),
  harmo: () => tab('6.12.3o:2 5.12.3o:2 4.12.3o:2 3.12.3o:2 2.12.3o:2 1.12.3o:2 6.7.3o:2 5.7.3o:2 4.7.3o:2 3.7.3o:2 2.7.3o:2 1.7.3o:2 5.5.3o:2 4.5.3o:2 3.5.3o:2 2.5.3o:2', .5, { title: 'Harmoniques naturelles', bpm: 70, tip: 'Effleure la corde exactement AU-DESSUS de la frette, sans appuyer, et retire le doigt aussitôt.' }),
  tapping: () => tab('2.12.0t 2.5.1p 2.8.4h 2.12.0t 2.5.1p 2.8.4h 2.12.0t 2.5.1p 2.8.4h 2.12.0t 2.5.1p 2.8.4h 1.12.0t 1.5.1p 1.8.4h 1.12.0t 1.5.1p 1.8.4h 1.13.0t 1.5.1p 1.8.4h 1.13.0t 1.5.1p 1.8.4h', 1 / 3, { title: 'Tapping à deux mains', bpm: 70, fix: 5, drive: 1, tip: 'Le majeur droit frappe puis tire la corde. Étouffe les cordes graves avec la paume.' }),
  sweep: () => tab('3.14.3 2.13.2 1.12.1 1.17.4h 1.12.1p 2.13.2 3.14.3 2.13.2 3.12.1 2.12.1 1.10.1 1.15.4h 1.10.1p 2.12.3 3.12.3 2.12.3', .25, { title: 'Sweep 3 cordes', bpm: 55, drive: 1, tip: 'Un seul geste du médiator qui « tombe » d’une corde à l’autre. Lève chaque doigt juste après sa note, sinon ça sonne comme un accord.' }),
  sweep5: () => tab('5.12.1 5.15.4h 4.14.3 3.14.3 2.13.2 1.12.1 1.17.4h 1.12.1p 2.13.2 3.14.3 4.14.3 5.15.4 5.12.1p:4', .25, { title: 'Sweep 5 cordes', bpm: 50, drive: 1, tip: 'L’annulaire roule entre ré et sol. Reste à 50 jusqu’à ce que chaque note soit séparée.' }),
  /* mélodies */
  joie: () => tab('1.0 1.0 1.1.1 1.3.3 1.3.3 1.1.1 1.0 2.3.3 2.1.1 2.1.1 2.3.3 1.0 1.0:1.5 2.3.3:.5 2.3.3:2 1.0 1.0 1.1.1 1.3.3 1.3.3 1.1.1 1.0 2.3.3 2.1.1 2.1.1 2.3.3 1.0 2.3.3:1.5 2.1.1:.5 2.1.1:2', 1, { title: 'Ode à la joie (Beethoven)', bpm: 90, fix: 1, down: 1, tip: 'Un doigt par case, première position. Fais chanter la phrase, respire à la fin de chaque ligne.' }),
  lune: () => tab('2.1.1 2.1.1 2.1.1 2.3.3 1.0:2 2.3.3:2 2.1.1 1.0 2.3.3 2.3.3 2.1.1:4 2.3.3 2.3.3 2.3.3 2.3.3 3.2.2:2 3.2.2:2 2.3.3 2.1.1 2.0 3.2.2 3.0:4 2.1.1 2.1.1 2.1.1 2.3.3 1.0:2 2.3.3:2 2.1.1 1.0 2.3.3 2.3.3 2.1.1:4', 1, { title: 'Au clair de la lune', bpm: 90, fix: 1, down: 1, tip: 'Ta première mélodie complète. Compte à voix haute.' }),
  green: () => tab('-:2 3.2.2:1 2.1.1:2 2.3.3:1 1.0:1.5 1.1.1:.5 1.0:1 2.3.3:2 2.0:1 3.0:1.5 3.2.2:.5 2.0:1 2.1.1:2 3.2.2:1 3.2.2:1.5 3.1.1:.5 3.2.2:1 2.0:2 3.1.1:1 4.2.2:2 3.2.2:1 2.1.1:2 2.3.3:1 1.0:1.5 1.1.1:.5 1.0:1 2.3.3:2 2.0:1 3.0:1.5 3.2.2:.5 2.0:1 2.1.1:1.5 2.0:.5 3.2.2:1 3.1.1:1.5 4.4.4:.5 3.1.1:1 3.2.2:6', 1, { title: 'Greensleeves (traditionnel)', bpm: 100, fix: 1, sig: 3, len: 51, down: 1, tip: 'Trois temps, premier temps en levée. Laisse chaque note vivre jusqu’à la suivante.' }),
  riff: () => tab('6.0m 6.0m 5.2.1 6.0m 5.3.2 5.2.1 6.3.2 6.0m 6.0m 6.0m 5.2.1 6.0m 5.5.4 5.3.2 5.2.1 6.3.2~', .5, { title: 'Riff « Bitume »', bpm: 105, drive: 1, tip: 'Riff original en Mi mineur. Les notes étouffées poussent, les notes ouvertes mordent.' }),
  shuffle: () => { const A = '5.0+4.2.1 5.0+4.2.1 5.0+4.4.3 5.0+4.4.3 ', D = '4.0+3.2.1 4.0+3.2.1 4.0+3.4.3 4.0+3.4.3 ', E = '6.0+5.2.1 6.0+5.2.1 6.0+5.4.3 6.0+5.4.3 '; const b = x => x + x; return tab(b(A) + b(A) + b(A) + b(A) + b(D) + b(D) + b(A) + b(A) + b(E) + b(D) + b(A) + b(E), .5, { title: 'Blues shuffle en La (12 mesures)', bpm: 95, down: 1, sw: 1, bk: [['A7', 4], ['D7', 2], ['A7', 2], ['E7', 1], ['D7', 1], ['A7', 1], ['E7', 1]], tip: 'Long-court, long-court. Tout en coups vers le bas, paume légèrement posée.' }); },
  lick1: () => tab('3.7.3b:2 2.5.1 1.5.1 2.8.4 2.5.1 3.7.3 3.5.1p 4.7.3~:4 -:4', .5, { title: 'Phrase blues n° 1', bpm: 75, drive: 1, bk: [['A7', 4]], tip: 'Question, réponse, silence. Le silence fait partie de la phrase.' }),
  lick2: () => tab('1.8.4 1.5.1p 2.8.4 1.5.1 2.8.3b:2 2.5.1 3.7.3 3.5.1 3.7.3h 2.5.1 3.7.3 4.7.3 4.5.1p 5.7.3~:2', .5, { title: 'Phrase rock n° 2', bpm: 90, drive: 1, bk: [['A5', 2], ['G5!', 1], ['A5', 1]], tip: 'Chante-la d’abord. Si tu peux la chanter, tes doigts la trouveront.' }),
  turn: () => tab('1.5.3+3.6.4 1.4.2+3.5.3 1.3.1+3.4.2 1.0+3.2.1:1 5.0 5.2.1 5.3.2 5.4.3 6.0+5.2.1:4 -:4', .5, { title: 'Turnaround blues', bpm: 80, sw: 1, style: 'fingers', bk: [['A7', 1], ['E7', 1], ['E7', 1]], tip: 'La formule qui ferme les 12 mesures et relance le tour.' }),
  /* improvisation */
  imp1: () => backing('Impro : blues en La', [['A7', 4], ['D7', 2], ['A7', 2], ['E7', 1], ['D7', 1], ['A7', 1], ['E7', 1]], 9, 'bl', 0, 90, { sw: 1, tip: 'Trois notes suffisent. Joue deux mesures, tais-toi deux mesures.' }),
  imp2: () => backing('Impro : rock en Mi mineur', [['Em', 1], ['C', 1], ['G', 1], ['D', 1]], 4, 'pm', 0, 105, { tip: 'Vise la fondamentale de l’accord sur chaque premier temps.' }),
  imp3: () => backing('Impro : ballade en La mineur', [['Am', 1], ['F!', 1], ['C', 1], ['G', 1]], 9, 'min', 0, 70, { tip: 'Notes longues, vibrato. Fais une seule idée et varie-la.' }),
  imp4: () => backing('Impro : funk dorien en Ré', [['Dm7', 2], ['G7', 2]], 2, 'dor', 0, 100, { tip: 'Le si naturel est LA note dorienne : pose-la sur le G7.' }),
  imp5: () => backing('Impro : II-V-I en Do', [['Dm7', 1], ['G7', 1], ['Cmaj7', 2]], 0, 'maj', 0, 100, { sw: 1, tip: 'Dessine les accords : tierce de l’un vers septième de l’autre.' })
};
function backing(title, bk, root, sc, box, bpm, o) { const N = scaleBox(root, sc, box); return { title, ev: [], len: bk.reduce((a, b) => a + b[1] * 4, 0), bpm, bk, marks: N.map(a => ({ ...a, root: a.iv == 0 })), scale: [root, sc, box], jam: 1, drive: 1, ...o }; }
const GROUPS = [
  ['Mélodies et morceaux', ['joie', 'lune', 'green', 'riff', 'shuffle', 'turn', 'lick1', 'lick2', 'etude']],
  ['Rythmiques', ['pop', 'folk', 'valse', 'susp', 'power', 'andalou', 'reggae', 'funk', 'jazz', 'jazzm']],
  ['Improviser sur un accompagnement', ['imp1', 'imp2', 'imp3', 'imp4', 'imp5']]
];
const TECH = [
  ['Main gauche', [['appui', 'Une note propre avec le moins de force possible'], ['hammer', 'Frapper la corde pour jouer sans médiator'], ['pull', 'Tirer la corde en retirant le doigt'], ['legato', 'Enchaîner les deux, de façon fluide'], ['slide', 'Glisser d’une case à l’autre'], ['bend', 'Pousser la corde pour monter d’un ton'], ['vibrato', 'Faire respirer la note'], ['barre', 'Un doigt sur toutes les cordes']]],
  ['Main droite', [['cordes', 'Tenir le médiator, attaquer droit'], ['ar16', 'Bas, haut, bas, haut : la base de la vitesse'], ['saut', 'Viser juste sans regarder'], ['mute', 'Le son serré du rock et du metal'], ['gallop', 'Endurance du poignet'], ['arpege', 'Pouce, index, majeur, annulaire'], ['travis', 'Basse alternée et mélodie']]],
  ['Indépendance et virtuosité', [['chro', 'L’échauffement de tous les pros'], ['perm', 'Libérer l’auriculaire'], ['araignee', 'Dissocier les doigts'], ['harmo', 'Effleurer pour un son de cloche'], ['sweep', 'Arpèges balayés'], ['sweep5', 'Le grand modèle'], ['tapping', 'Jouer à deux mains sur le manche']]]
];
// parcours : [titre, promesse, [[exercice, tempo cible, objectif]]]
const PATH = [
  ['Premiers sons', 'Tenir la guitare, accorder, jouer juste', [['cordes', 80, 'Chaque corde sonne seule, sans toucher sa voisine'], ['appui', 80, 'Aucune note qui frise'], ['lune', 90, 'Jouer la mélodie d’un bout à l’autre'], ['joie', 100, 'Deux lignes sans s’arrêter']]],
  ['Accords ouverts', 'Accompagner tes premières chansons', [['eam', 80, 'Changer sans trou dans le rythme'], ['aed', 85, 'Trois accords, zéro arrêt'], ['gcd', 85, '30 changements propres en une minute'], ['valse', 120, 'Sentir trois temps']]],
  ['Rythme et feu de camp', 'La main droite devient un batteur', [['pop', 100, 'Le balancier ne s’arrête jamais'], ['folk', 110, 'Accents sur 2 et 4'], ['susp', 105, 'Colorer un accord d’un seul doigt'], ['arp3', 90, 'Six notes égales']]],
  ['Riffs et power chords', 'Le son rock', [['power', 130, 'Déplacer la forme sans regarder'], ['mute', 120, 'Contraste étouffé / ouvert'], ['riff', 125, 'Jouer le riff en boucle 1 minute'], ['shuffle', 120, 'Les 12 mesures par cœur']]],
  ['Barrés et indépendance', 'Tous les accords, dans tous les tons', [['chro', 100, '4 minutes sans tension'], ['araignee', 85, 'Un seul doigt bouge à la fois'], ['barre', 80, 'Les six cordes sonnent'], ['barreA', 80, 'La forme de La aussi solide'], ['andalou', 115, 'Barré au milieu d’une vraie grille']]],
  ['Pentatonique et blues', 'Tes premiers solos', [['g:9:pm:0:updown', 100, 'Position 1 les yeux fermés'], ['g:9:bl:0:updown', 100, 'Entendre la note bleue'], ['g:9:pm:1:updown', 95, 'Relier la position 2'], ['lick1', 90, 'Phraser comme une voix'], ['turn', 100, 'Refermer un blues'], ['imp1', 90, 'Tenir trois tours en improvisant']]],
  ['Expression', 'Faire parler une seule note', [['hammer', 100, 'Même volume que les notes attaquées'], ['pull', 100, 'Pull-offs nets'], ['slide', 90, 'Arriver pile sur la case'], ['bend', 80, 'Le bend tombe juste, vérifié au micro'], ['vibrato', 80, 'Régulier et large'], ['lick2', 115, 'Tout combiner']]],
  ['Jeu aux doigts', 'La guitare devient un orchestre', [['arpege', 100, 'Quatre doigts, quatre rôles'], ['travis', 95, 'Le pouce tourne tout seul'], ['etude', 95, 'Faire ressortir le chant'], ['green', 120, 'Mélodie traditionnelle en 3 temps']]],
  ['Le manche entier', 'Gammes, modes et harmonie', [['caged', 80, 'Voir le même accord partout'], ['g:0:maj:0:updown', 100, 'Gamme majeure, 3 notes par corde'], ['g:9:min:0:trois', 80, 'Séquence de 3 en mineur'], ['g:2:dor:0:updown', 100, 'Entendre la couleur dorienne'], ['imp4', 100, 'Improviser en mode dorien']]],
  ['Funk, soul et jazz', 'Les accords des musiciens de studio', [['reggae', 85, 'Court, sec, au fond du temps'], ['funk', 100, 'Doubles croches sans crispation'], ['jazz', 120, 'II-V-I dans deux tons'], ['jazzm', 110, 'Tensions du mineur'], ['imp5', 110, 'Suivre les accords en solo']]],
  ['Vitesse et virtuosité', 'La technique des solistes', [['ar16', 130, 'Doubles croches détendues'], ['perm', 120, 'Auriculaire libre'], ['g:9:pm:0:quatre', 100, 'Penta par groupes de 4'], ['legato', 110, 'Volume égal partout'], ['gallop', 130, 'Deux minutes d’endurance'], ['sweep', 90, 'Notes séparées'], ['tapping', 110, 'Trois notes égales'], ['sweep5', 80, 'Le grand arpège']]],
  ['Vers la scène', 'Répertoire, son, enregistrement', [['imp2', 120, 'S’enregistrer, réécouter, noter une chose à corriger'], ['imp3', 75, 'Raconter une histoire en 16 mesures'], ['g:4:hm:0:quatre', 100, 'Mineure harmonique rapide'], ['funk', 112, 'Tenir le groove 5 minutes'], ['shuffle', 140, 'Accompagner un autre musicien']]]
];
function getItem(id) { let it, tr = 0; const at = id.indexOf('@'); const full = id; if (at > 0) { tr = +id.slice(at + 1); id = id.slice(0, at); } if (id.startsWith('g:')) { const [, r, k, b, q] = id.split(':'); it = scaleItem(+r, k, +b, q); it.tip = SCALES[k][2] + '. Un doigt par case, son égal, et retiens où sont les fondamentales (en rouge).'; } else if (id.includes(':')) { const p = id.split(':'); it = EXT[p[0]](...p.slice(1)); } else it = I[id](); polish(it, /^(bs:)?[^:]*$/.test(id) ? 2.7 : 1.3); if (tr) transpose(it, tr); it.base = id; it.tr = tr; const st = STOF[id]; it.sid = it.sty || st && st.id || ''; if (st) { it.gv = it.gv || st.gv; it.tone = it.tone || st.tone; } it.id = full; it.flat = it.flat || /^(bl_|imp1|lick1|co_run|jz_ligne)/.test(it.base) || !!(it.scale && it.scale[1] == 'bl'); it.sig = it.sig || 4; it.beatsPer = it.sig; return it; }
