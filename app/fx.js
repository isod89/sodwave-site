// Pédalier : effets, sons prêts pour chaque style, choix automatique, panneau « Son ».
const FXD = { // nom, couleur, à quoi ça sert, boutons [nom], valeurs de départ ; dans l'ordre du signal
  wah: ['Wah', '#7a4b12', 'Un filtre s’ouvre à chaque attaque, comme une voix qui dit « oua ». Funk, rock psychédélique.', ['Ouverture'], [65]],
  comp: ['Compresseur', '#2c5f8a', 'Égalise les notes fortes et douces et allonge le son. Funk, country, slap.', ['Force'], [50]],
  oct: ['Octave grave', '#4a3f8f', 'Double chaque note une octave plus bas. Il suit une note à la fois, pas les accords.', ['Dosage'], [55]],
  drive: ['Overdrive', '#2f7a43', 'L’ampli qu’on pousse un peu : chaud, il réagit à ton attaque. Blues, rock.', ['Gain'], [50]],
  dist: ['Distorsion', '#b2401f', 'Plus serrée et plus longue. Hard rock, punk, metal.', ['Gain'], [60]],
  fuzz: ['Fuzz', '#8c2f63', 'Son épais et râpeux des années 60. Psychédélique, grunge, stoner.', ['Gain'], [60]],
  phaser: ['Phaser', '#a35a00', 'Un balayage doux qui tourne. Funk, disco, soul.', ['Profondeur', 'Vitesse'], [55, 30]],
  flanger: ['Flanger', '#6b3fa0', 'Un souffle d’avion qui monte et descend. Rock, new wave.', ['Profondeur', 'Vitesse'], [55, 25]],
  chorus: ['Chorus', '#1c6e86', 'Donne l’impression de plusieurs guitares. Pop des années 80, jazz moderne, ballades.', ['Profondeur', 'Vitesse'], [45, 35]],
  trem: ['Trémolo', '#3d6b2f', 'Le volume bat régulièrement. Surf, soul, country.', ['Profondeur', 'Vitesse'], [50, 55]],
  delay: ['Écho', '#8a3d3d', 'Répète ce que tu joues. Court : country et rockabilly. Long : solos, dub, ambiance.', ['Volume', 'Temps'], [35, 60, 0]],
  reverb: ['Réverbe', '#34506b', 'La pièce autour de toi : petite pièce, ressort d’ampli ou grande salle.', ['Dosage'], [35, 1]]
}, FXG = [['Avant l’ampli', ['wah', 'comp', 'oct']], ['Saturation : une seule à la fois', ['drive', 'dist', 'fuzz']], ['Modulation', ['phaser', 'flanger', 'chorus', 'trem']], ['Espace', ['delay', 'reverb']]];
// sons prêts : [instrument, nom, description, réglage] ; eq : graves, médiums, aigus en dB, puis coupe-haut éventuel
const SND = {
  clair: ['elec', 'Clair', 'Le son nu de la guitare avec un peu d’air. Parfait pour entendre ses erreurs.', { reverb: [24, 0], lv: 0 }],
  blues: ['elec', 'Blues, ampli chaud', 'À peine saturé : doux si tu joues doucement, il gronde si tu attaques.', { drive: [34], eq: [1, 1, 0], reverb: [34, 1], lv: -1.5 }],
  bluesolo: ['elec', 'Solo blues chantant', 'Plus de gain pour tenir les bends, et un écho discret.', { comp: [30], drive: [62], eq: [0, 3, 0], delay: [18, 62, 0], reverb: [34, 1], lv: -3.5 }],
  desert: ['elec', 'Blues du désert', 'Overdrive léger et phaser lent, hypnotique.', { drive: [40], phaser: [45, 18], eq: [1, 2, -1], reverb: [38, 1], lv: -1 }],
  rock: ['elec', 'Rock classique', 'Ampli britannique poussé, médiums en avant.', { drive: [80], eq: [0, 2, 1], reverb: [26, 0], lv: -3 }],
  rocksolo: ['elec', 'Solo rock', 'Distorsion longue, écho calé sur le tempo, grande salle.', { comp: [25], dist: [48], eq: [-1, 4, 0], delay: [30, 60, .75], reverb: [34, 2], lv: -2 }],
  psyche: ['elec', 'Rock psychédélique', 'Fuzz et wah, comme à la fin des années 60.', { wah: [60], fuzz: [58], eq: [0, 2, 1], delay: [16, 55, 0], reverb: [36, 1], lv: -0.5 }],
  new80: ['elec', 'Années 80', 'Clair et brillant : compresseur, chorus et échos au tempo.', { comp: [55], chorus: [55, 32], eq: [-2, -1, 3], delay: [32, 50, .75], reverb: [38, 2], lv: -5 }],
  metal: ['elec', 'Metal, rythmique', 'Gain élevé, graves serrés, médiums creusés. Sans réverbe.', { dist: [92], eq: [4, -6, 4], lv: -1.5 }],
  metalsolo: ['elec', 'Metal, solo', 'Le même gain avec les médiums remontés pour passer devant le groupe.', { dist: [84], eq: [0, 4, 1], delay: [26, 60, .5], reverb: [30, 2], lv: -2 }],
  punk: ['elec', 'Punk', 'Distorsion directe, médiums en avant, sec.', { dist: [52], eq: [0, 5, 2], reverb: [16, 0], lv: -2.5 }],
  grunge: ['elec', 'Grunge, refrain', 'Fuzz épaisse qui remplit tout.', { fuzz: [66], eq: [3, -1, 1], reverb: [22, 0], lv: 0 }],
  grungeclair: ['elec', 'Grunge, couplet', 'Clair avec un chorus un peu trouble, avant l’explosion.', { chorus: [70, 45], eq: [0, 0, -1], reverb: [24, 0], lv: 1 }],
  country: ['elec', 'Country', 'Compresseur et écho très court : ça claque.', { comp: [65], eq: [-2, 0, 4], delay: [34, 18, 0], reverb: [26, 1], lv: -4 }],
  steel: ['elec', 'Pedal steel', 'Notes longues et liées, avec beaucoup d’espace.', { comp: [70], eq: [0, 1, 1], delay: [28, 60, 0], reverb: [48, 2], lv: -2 }],
  funk: ['elec', 'Funk', 'Sec et brillant : le compresseur garde chaque double croche au même niveau.', { comp: [62], eq: [-5, -1, 5], reverb: [14, 0], lv: -3.5 }],
  funkwah: ['elec', 'Funk à la wah', 'La wah s’ouvre à chaque coup de médiator.', { wah: [72], comp: [50], eq: [-2, 0, 2], reverb: [16, 0], lv: -1.5 }],
  disco: ['elec', 'Disco', 'Compresseur et phaser lent sur les accords.', { comp: [58], phaser: [50, 26], eq: [-4, 0, 4], reverb: [20, 0], lv: -3 }],
  soul: ['elec', 'Soul', 'Clair et rond, avec le trémolo d’un vieil ampli.', { trem: [42, 52], eq: [1, 1, -3], reverb: [36, 1], lv: 1.5 }],
  neosoul: ['elec', 'Néo-soul', 'Rond et feutré, chorus lent.', { comp: [42], chorus: [36, 18], eq: [2, 0, -5], reverb: [28, 0], lv: -1 }],
  jazz: ['elec', 'Jazz', 'Micro grave, aigus coupés, presque aucun effet.', { eq: [2, 0, -4, 2700], reverb: [28, 0], lv: 2 }],
  jazzmod: ['elec', 'Jazz moderne', 'Clair, chorus large et long écho discret.', { chorus: [42, 22], eq: [1, 0, -3, 4500], delay: [18, 66, 0], reverb: [40, 2], lv: 0.5 }],
  reggae: ['elec', 'Reggae, skank', 'Mince et sec pour laisser la place à la basse, avec un ressort.', { comp: [35], eq: [-9, 0, 3], reverb: [36, 1], lv: -2.5 }],
  dub: ['elec', 'Dub', 'Des échos qui se répètent au tempo et se perdent dans le ressort.', { eq: [-5, 1, 1], phaser: [30, 14], delay: [62, 60, .75], reverb: [50, 1], lv: -2 }],
  surf: ['elec', 'Surf', 'Ressort à fond et trémolo rapide.', { trem: [36, 68], eq: [-1, 0, 4], reverb: [74, 1], lv: -3.5 }],
  afrique: ['elec', 'Highlife et soukous', 'Clair, brillant, léger chorus et écho court.', { comp: [45], chorus: [30, 40], eq: [-3, 0, 4], delay: [22, 34, 0], reverb: [24, 0], lv: -5 }],
  ambiance: ['elec', 'Ambiance', 'De grandes nappes : échos longs et salle immense.', { comp: [50], chorus: [40, 16], eq: [-3, 0, 1], delay: [58, 60, .75], reverb: [78, 2], lv: -6 }],
  folk: ['aco', 'Folk, cordes acier', 'L’acoustique dans une petite pièce.', { reverb: [26, 0], lv: 1 }],
  folk12: ['aco', 'Folk, douze cordes', 'Un chorus discret double chaque corde.', { comp: [30], chorus: [52, 40], eq: [0, 0, 2], reverb: [28, 0], lv: -4 }],
  manouche: ['aco', 'Jazz manouche', 'Attaque forte près du chevalet, médiums en avant, sec.', { eq: [-4, 5, 2], reverb: [16, 0], lv: -1 }],
  nylon: ['aco', 'Cordes nylon', 'Doux et rond, comme une guitare classique.', { eq: [0, 0, -2, 3300], reverb: [32, 0], lv: 3.5 }],
  nylonsalle: ['aco', 'Nylon en concert', 'Cordes nylon dans une grande salle.', { eq: [0, 0, -1, 3700], reverb: [50, 2], lv: 2.5 }],
  celte: ['aco', 'Celtique', 'Acier brillant avec une longue salle.', { eq: [0, 0, 2], delay: [12, 50, 0], reverb: [46, 2], lv: -0.5 }],
  scene: ['aco', 'Acoustique sur scène', 'Compresseur, un peu d’écho : ça passe dans un groupe.', { comp: [45], eq: [-3, -1, 3], delay: [12, 45, 0], reverb: [32, 0], lv: -1.5 }],
  b_rond: ['bass', 'Basse ronde', 'Le son de tous les jours.', { reverb: [8, 0], lv: 0 }],
  b_moderne: ['bass', 'Basse moderne', 'Compresseur, graves et aigus relevés.', { comp: [50], eq: [2, -2, 3], reverb: [6, 0], lv: -1.5 }],
  b_vintage: ['bass', 'Basse ancienne', 'Aigus coupés, comme des cordes à filet plat. Soul, jazz, country.', { comp: [30], eq: [2, 1, -8, 1800], reverb: [10, 0], lv: -2 }],
  b_slap: ['bass', 'Slap', 'Compresseur, médiums creusés, claquement brillant.', { comp: [58], eq: [3, -5, 5], reverb: [10, 0], lv: -2 }],
  b_rock: ['bass', 'Basse rock', 'Un peu d’overdrive : elle grogne et on l’entend derrière les guitares.', { comp: [40], drive: [45], eq: [1, 2, 0], lv: -1.5 }],
  b_metal: ['bass', 'Basse metal', 'Grave propre et compressé, haut très saturé.', { comp: [60], dist: [58], eq: [3, -1, 2], lv: -3 }],
  b_fuzz: ['bass', 'Basse fuzz', 'Énorme et râpeuse. Stoner, garage.', { fuzz: [55], eq: [2, 1, 0], reverb: [8, 0], lv: -3.5 }],
  b_funk: ['bass', 'Funk filtré', 'Le filtre s’ouvre à chaque note, avec une octave grave.', { wah: [70], comp: [45], oct: [25], eq: [2, 0, 1], lv: -1.5 }],
  b_dub: ['bass', 'Reggae et dub', 'Que du grave, profond et rond.', { comp: [45], eq: [6, -3, -10, 900], lv: -4.5 }],
  b_80: ['bass', 'Basse années 80', 'Compresseur et chorus, brillante.', { comp: [55], chorus: [42, 26], eq: [0, 0, 4], reverb: [18, 0], lv: -2 }]
};
// son choisi automatiquement : par style, par style en solo, puis par exercice
const FSE = { blues: 'blues', rock: 'rock', metal: 'metal', punk: 'punk', pop: 'new80', country: 'country', funk: 'funk', soul: 'soul', jazz: 'jazz', manouche: 'jazz', bossa: 'jazzmod', reggae: 'reggae', flamenco: 'clair', classique: 'clair', trad: 'clair', afrique: 'afrique' },
  FSO = { blues: 'bluesolo', rock: 'rocksolo', metal: 'metalsolo', funk: 'funkwah', soul: 'neosoul', reggae: 'dub', punk: 'grunge', jazz: 'jazz', pop: 'new80' },
  FSA = { manouche: 'manouche', bossa: 'nylon', flamenco: 'nylon', classique: 'nylonsalle', trad: 'celte', soul: 'scene', rock: 'scene', funk: 'scene' },
  FSB = { rock: 'b_rock', metal: 'b_metal', punk: 'b_rock', pop: 'b_moderne', country: 'b_vintage', funk: 'b_moderne', soul: 'b_vintage', jazz: 'b_vintage', manouche: 'b_vintage', bossa: 'b_vintage', reggae: 'b_dub', blues: 'b_vintage' },
  FSX = { bl_delta: 'blues', bl_mineur: 'blues', rk_arp: 'new80', rk_ball: 'new80', rk_oct: 'rocksolo', rk_uni: 'rocksolo', rk_desc: 'rocksolo', lick2: 'rocksolo', lick1: 'bluesolo', bl_qr: 'bluesolo', bl_boite: 'bluesolo', bl_double: 'bluesolo', imp1: 'bluesolo', imp2: 'psyche', me_tierce: 'metalsolo', me_neo: 'metalsolo', sweep: 'metalsolo', sweep5: 'metalsolo', tapping: 'metalsolo', legato: 'rocksolo', me_jam: 'metalsolo', pk_grunge: 'grunge', pk_calme: 'grungeclair', co_steel: 'steel', fu_disco: 'disco', fu_ligne: 'funkwah', imp4: 'funkwah', fu_jam: 'funkwah', so_neo: 'neosoul', so_68: 'soul', so_jam: 'neosoul', jz_modal: 'jazzmod', imp5: 'jazzmod', rg_solo: 'dub', rg_jam: 'dub', af_desert: 'desert', pf_pince: 'folk12', imp3: 'folk12', cl_gamme: 'nylon', 'bs:slapfunk': 'b_slap', 'bs:slaphammer': 'b_slap', 'bs:pouce': 'b_slap', 'bs:pop': 'b_slap', 'bs:imp1': 'b_funk' };
const FXK = () => W.kind == 'bass' ? 'bass' : W.kind == 'aco' ? 'aco' : 'elec', FXS = () => { const f = S.fx = S.fx || {}; f.sel = f.sel || {}; f.cur = f.cur || {}; f.my = f.my || []; return f; };
function autoSnd(it, k) {
  const ok = n => n && SND[n] && SND[n][0] == k ? n : null; if (!it) return { elec: 'clair', aco: 'folk', bass: 'b_rond' }[k]; const sid = it.sid || '', b = it.base || it.id || '', T = it.song && it.raw && it.raw.tracks && it.raw.tracks[it.ti], pg = T ? T.prog : -1, solo = /^gen:|:s$/.test(b) || it.jam;
  if (k == 'bass') return it.style == 'slap' ? 'b_slap' : T ? it.drive ? 'b_rock' : 'b_rond' : ok(FSX[b]) || ok(FSB[sid]) || 'b_rond';
  if (k == 'aco') return T ? pg == 24 ? 'nylon' : 'folk' : ok(FSX[b]) || ok(FSA[sid]) || 'folk';
  if (T) return pg == 30 ? 'metal' : pg == 29 || it.drive ? 'rock' : pg == 26 ? 'jazz' : pg == 28 ? 'funk' : 'clair';
  return ok(FSX[b]) || solo && ok(FSO[sid]) || ok(FSE[sid]) || (it.drive ? 'rock' : 'clair');
}
let fxBy = false;
const fxSel = () => FXS().sel[FXK()] || 'auto';
function fxCfg() { const f = FXS(), k = FXK(), s = fxSel(); if (s == 'libre' && f.cur[k]) return f.cur[k]; if (s.startsWith('my:')) { const m = f.my.find(m => m.id == s && m.k == k); if (m) return m.c; } return (SND[s] && SND[s][0] == k ? SND[s] : SND[autoSnd(P.it, k)])[3]; }
function fxName() { const f = FXS(), s = fxSel(); if (s == 'libre') return 'Mon réglage'; if (s.startsWith('my:')) { const m = f.my.find(m => m.id == s); if (m) return m.n; } const n = SND[s] ? s : autoSnd(P.it, FXK()); return SND[n][1]; }
function fxApply() { const k = FXK(); Snd.amp = k == 'elec' ? 'clean' : k; Snd.tempo = P.bpm; Snd.fx = fxBy ? {} : fxCfg(); const b = $('drv'); if (b) { b.innerHTML = '<span>Son :</span> <b' + (fxSel().startsWith('my:') ? ' translate="no"' : '') + '></b>'; b.lastChild.textContent = fxBy ? 'sans effets' : fxName(); b.setAttribute('aria-pressed', U.tab == 'son'); } }
function fxEdit(fn) { const f = FXS(), c = JSON.parse(JSON.stringify(fxCfg())); fn(c); f.cur[FXK()] = c; f.sel[FXK()] = 'libre'; fxBy = false; save(); fxApply(); }
const FXM = {}; // valeurs gardées quand on éteint une pédale
function fxPanel() {
  const k = FXK(), c = fxCfg(), s = fxSel(), f = FXS(), au = autoSnd(P.it, k), my = f.my.filter(m => m.k == k), o = (v, n, x = '') => `<option value="${v}"${s == v ? ' selected' : ''}${x}>${n}</option>`, ds = s == 'libre' ? 'Tes propres réglages. Ils restent d’un exercice à l’autre.' : s.startsWith('my:') ? 'Un son que tu as enregistré.' : SND[SND[s] ? s : au][2], q = c.eq || [0, 0, 0];
  const ped = id => { const [n, col, d, kn, df] = FXD[id], on = !!c[id], v = c[id] || FXM[id] || df; return `<div class="ped${on ? ' on' : ''}" style="--c:${col}"><button data-fx="${id}" aria-pressed="${on}"><i></i><b>${n}</b><span>${on ? 'Allumé' : 'Éteint'}</span></button><p>${d}</p>${on ? kn.map((z, i) => id == 'delay' && i == 1 && v[2] ? '' : `<label>${z}<input type="range" min="0" max="100" value="${v[i] ?? df[i]}" data-fp="${id}:${i}"></label>`).join('') + (id == 'delay' ? `<label>Calé sur<select data-fp="delay:2"><option value="0">temps libre</option>${[[.5, 'la croche'], [.75, 'la croche pointée'], [1, 'la noire']].map(([x, y]) => `<option value="${x}"${v[2] == x ? ' selected' : ''}>${y}</option>`).join('')}</select></label>` : '') + (id == 'reverb' ? `<label>Espace<select data-fp="reverb:1">${['petite pièce', 'ressort d’ampli', 'grande salle'].map((y, i) => `<option value="${i}"${(v[1] | 0) == i ? ' selected' : ''}>${y}</option>`).join('')}</select></label>` : '') : ''}</div>`; };
  return `<div class="card"><h2>Ton son</h2><label class="mu" for="fxsel">Son prêt à jouer</label><select id="fxsel" class="sel">${o('auto', 'Automatique, selon le style')}${s == 'libre' ? o('libre', 'Mon réglage') : ''}<optgroup label="${{ elec: 'Guitare électrique', aco: 'Guitare acoustique', bass: 'Basse' }[k]}">${Object.keys(SND).filter(n => SND[n][0] == k).map(n => o(n, SND[n][1])).join('')}</optgroup>${my.length ? `<optgroup label="Mes sons">${my.map(m => o(m.id, esc(m.n), ' translate="no"')).join('')}</optgroup>` : ''}</select>${s == 'auto' ? `<p><span class="mu">En ce moment :</span> <b>${SND[au][1]}</b></p>` : ''}<p style="font-size:15px">${ds}</p><div class="row"><button class="btn hot" data-fxplay="1">Écouter</button><button class="btn" style="background:${fxBy ? 'var(--ink);color:var(--bg)' : 'var(--bg)'}" data-fxby="1" aria-pressed="${fxBy}">Comparer sans effets</button></div></div>
${FXG.map(([t, L]) => `<div><h3>${t}</h3><div class="peds">${L.map(ped).join('')}</div></div>`).join('')}
<div class="card"><h3 style="margin:0">Ampli</h3>${['Graves', 'Médiums', 'Aigus'].map((n, i) => `<label class="kn">${n}<input type="range" min="-12" max="12" step="1" value="${q[i]}" data-fp="eq:${i}"><output>${q[i] > 0 ? '+' : ''}${q[i]} dB</output></label>`).join('')}</div>
<div class="card"><h3 style="margin:0">Garder ce son</h3><form class="row" id="fxsave"><input class="sel" id="fxname" maxlength="30" placeholder="Nom de ton son" aria-label="Nom de ton son" style="flex:1 1 150px"><button class="btn hot">Enregistrer</button></form>${s.startsWith('my:') ? '<button class="btn" style="background:var(--bg)" data-fxdel="1">Supprimer ce son</button>' : ''}<p class="mu" id="fxmsg" role="status"></p></div>`;
}
function fxDemo() { // petite phrase adaptée à l'instrument et au style, pour comparer les sons
  if (P.on) return; Snd.init(); fxApply(); Snd.hush(); const t = Snd.now + .08, k = FXK(), sid = P.it && P.it.sid, n = (s, f, a, d, o = {}) => Snd.note({ s, f, t: t + a, d, el: k == 'elec', vel: .7, ...o }), ch = (L, a, d, v = .5) => L.forEach(([s, f], i) => n(s, f, a + i * .012, d, { vel: v, poly: 1 }));
  if (k == 'bass') { const z = { bk: P.it && P.it.style == 'slap' ? 3 : 1 }; [[3, 5, 0, .34], [3, 5, .5, .2], [1, 7, .75, .3, 4], [2, 5, 1, .3], [3, 7, 1.25, .2], [3, 5, 1.5, .34], [3, 3, 1.9, .2], [3, 5, 2.1, .9]].forEach(([s, f, a, d, bk]) => n(s + (NS == 6 ? 1 : 0), f, a, d, { bk: bk && z.bk == 3 ? 4 : z.bk })); return; }
  const c = fxCfg(), hi = c.dist || c.fuzz || c.drive && c.drive[0] > 70;
  if (hi) [[[6, 5], [5, 7]], [[6, 5], [5, 7]], [[6, 8], [5, 10]], [[5, 5], [4, 7]]].forEach((L, i) => ch(L, i * .36, i == 3 ? .7 : .3, .62)); else ch([[5, 0], [4, 2], [3, 2], [2, 1], [1, 0]], 0, .9), ch([[1, 0], [2, 1], [3, 2]], .75, .3), ch([[5, 0], [4, 2], [3, 2], [2, 1], [1, 0]], 1.05, .6);
  [[2, 8, 1.75, .3], [2, 5, 2.05, .3], [3, 7, 2.35, 1.3]].forEach(([s, f, a, d]) => n(s, f, a, d, { vel: .78 }));
}
const fxDraw = () => { const a = document.activeElement, k = a && a.dataset && (a.dataset.fp || a.dataset.fx || a.dataset.fxby && 'by' || a.id == 'fxsel' && 'sel'); render(); if (k) { const e = k == 'sel' ? $('fxsel') : k == 'by' ? document.querySelector('[data-fxby]') : document.querySelector(`[data-fp="${k}"],[data-fx="${k}"]`); if (e) e.focus({ preventScroll: true }); } };
function fxWire() {
  $('drv').onclick = () => { U.tab = 'son'; render(); $('tab-son').scrollIntoView({ block: 'nearest', inline: 'center' }); };
  const B = $('body'), put = e => { const [id, i] = e.target.dataset.fp.split(':'), v = +e.target.value; fxEdit(c => { if (id == 'eq') { c.eq = (c.eq || [0, 0, 0]).slice(); c.eq[+i] = v; } else { c[id] = (c[id] || FXD[id][4]).slice(); c[id][+i] = v; FXM[id] = c[id]; } }); };
  B.addEventListener('input', e => { if (e.target.dataset.fp && e.target.type == 'range') { put(e); const o = e.target.nextElementSibling; if (o && o.tagName == 'OUTPUT') o.textContent = (e.target.value > 0 ? '+' : '') + e.target.value + ' dB'; } });
  B.addEventListener('change', e => { if (e.target.dataset.fp) { if (e.target.type != 'range') put(e); fxDraw(); } else if (e.target.id == 'fxsel') { FXS().sel[FXK()] = e.target.value; fxBy = false; save(); fxApply(); fxDraw(); fxDemo(); } });
  B.addEventListener('submit', e => { if (e.target.id != 'fxsave') return; e.preventDefault(); const n = $('fxname').value.trim(); if (!n) { $('fxmsg').textContent = 'Donne-lui d’abord un nom.'; return; } const f = FXS(), k = FXK(), m = { id: 'my:' + Date.now().toString(36), k, n: n.slice(0, 30), c: JSON.parse(JSON.stringify(fxCfg())) }; f.my.push(m); f.sel[k] = m.id; save(); fxApply(); render(); $('fxmsg').textContent = 'Enregistré dans « Mes sons ».'; });
  B.addEventListener('click', e => {
    const b = e.target.closest('button'), d = b && b.dataset; if (!d) return;
    if (d.fx) { const id = d.fx; fxEdit(c => { if (c[id]) { FXM[id] = c[id]; delete c[id]; } else { if (['drive', 'dist', 'fuzz'].includes(id)) ['drive', 'dist', 'fuzz'].forEach(z => { if (c[z]) { FXM[z] = c[z]; delete c[z]; } }); c[id] = (FXM[id] || FXD[id][4]).slice(); } }); fxDraw(); fxDemo(); }
    else if (d.fxplay) fxDemo(); else if (d.fxby) { fxBy = !fxBy; fxApply(); fxDraw(); fxDemo(); }
    else if (d.fxdel) { const f = FXS(), k = FXK(); f.my = f.my.filter(m => m.id != f.sel[k]); f.sel[k] = 'auto'; save(); fxApply(); render(); }
  });
}
