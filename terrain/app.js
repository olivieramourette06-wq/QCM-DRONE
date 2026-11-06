/* Terrain Stereo 3 — dossiers de mission : questionnaire, devis, bon d'intervention signé.
   Tout reste sur l'appareil (localStorage). Rien n'est envoyé en ligne. */
'use strict';

/* ---------- outils ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const eur = v => Math.round(v).toLocaleString('fr-FR') + ' €';
const num = v => (Math.round(v * 10) / 10).toLocaleString('fr-FR');
const n0 = v => Math.max(0, Math.floor(Number(v) || 0));
const today = () => new Date().toISOString().slice(0, 10);
const frDate = s => s ? s.split('-').reverse().join('/') : '';
const nowHM = () => new Date().toTimeString().slice(0, 5);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const TVA = 0.20, KM = 0.60, PLANCHER = 1300;
const KEY = 'terrain-stereo3-v1';

/* ---------- stockage local ---------- */
let S = {reglages: {societe: '', pilote: '', email: '', compteurs: {}}, dossiers: [], prospects: []};
try { const raw = localStorage.getItem(KEY); if (raw) S = Object.assign(S, JSON.parse(raw)); } catch (e) {}
let saveT = null, saveErr = false;
function save(now) {
  clearTimeout(saveT);
  const go = () => {
    try { localStorage.setItem(KEY, JSON.stringify(S)); if (saveErr) { saveErr = false; toast('Enregistré'); } }
    catch (e) { saveErr = true; toast('⚠️ Enregistrement impossible : mémoire pleine ou navigation privée. Fais une sauvegarde.', 6000); }
  };
  if (now) go(); else saveT = setTimeout(() => { saveT = null; go(); }, 250);
}
/* Ne rien perdre si l'appli passe en arrière-plan juste après une saisie. */
addEventListener('pagehide', () => { if (saveT) save(true); });
document.addEventListener('visibilitychange', () => { if (document.hidden && saveT) save(true); });
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

function toast(t, ms = 2200, action, fn) {
  const el = $('#toast'); el.textContent = t; el.hidden = false;
  if (action) { const b = document.createElement('button'); b.type = 'button'; b.className = 'toast-btn'; b.textContent = action; b.onclick = () => { el.hidden = true; fn(); }; el.appendChild(b); }
  clearTimeout(toast.t); toast.t = setTimeout(() => el.hidden = true, ms);
}

const dossier = id => S.dossiers.find(d => d.id === id);
function touch(d) { d.maj = Date.now(); save(); }

/* ---------- trajet depuis le point de départ (hors ligne) ----------
   Estimation à partir du centre de la commune : distance à vol d'oiseau × facteur de route,
   vitesse moyenne qui monte avec la distance (ville → autoroute). À corriger avec Plans si besoin. */
let communesP = null;
function chargerCommunes() {
  if (self.COMMUNES) return Promise.resolve(self.COMMUNES);
  if (!communesP) communesP = new Promise((ok, ko) => { const s = document.createElement('script'); s.src = 'communes.js'; s.onload = () => ok(self.COMMUNES); s.onerror = () => { communesP = null; ko(); }; document.head.appendChild(s); });
  return communesP;
}
const communesDe = cp => (self.COMMUNES && self.COMMUNES[cp]) || [];
function coordCommune(cp, ville) { const l = communesDe(cp); return l.find(c => c[0] === ville) || (l.length === 1 ? l[0] : null); }
function volOiseau(a, b) {
  const r = Math.PI / 180, dLa = (b[1] - a[1]) * r, dLo = (b[2] - a[2]) * r;
  const h = Math.sin(dLa / 2) ** 2 + Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin(dLo / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}
const MONTAGNE = ['04', '05', '73', '74', '38', '65', '09', '66', '48', '15', '63', '2A', '2B'];
function estimerTrajet(cp, ville) {
  const r = S.reglages; if (!r.departCp || !r.departVille) return null;
  const A = coordCommune(r.departCp, r.departVille), Bc = coordCommune(cp, ville);
  if (!A || !Bc) return null;
  const vol = volOiseau(A, Bc), km = Math.max(1, vol * (vol < 30 ? 1.35 : 1.25));
  const v = Math.min(100, Math.max(45, 45 + km * 0.9));
  return {km: Math.round(km), min: Math.round(6 + km / v * 60), montagne: MONTAGNE.includes(Bc[3]) || (Bc[3] === '06' && Bc[1] > 43.8)};
}
const hm = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`;
function trajet(q) {
  const est = q.trajetEst || null;
  const km = +q.trajetKm || (est && est.km) || 0, min = +q.trajetMin || (est && est.min) || 0;
  if (!km || !min) return null;
  const inclus = min <= 90, kmInclus = inclus ? km : Math.round(km * 90 / min);
  const kmFact = inclus ? 0 : 2 * (km - kmInclus);
  return {km, min, est, saisi: !!(+q.trajetKm || +q.trajetMin), montagne: est && est.montagne, inclus, kmInclus, kmFact, montant: kmFact * KM};
}
function texteTrajet(q, court) {
  const t = trajet(q), dep = S.reglages.departVille || 'ton point de départ';
  if (!t && q.cp && (!S.reglages.departCp || !S.reglages.departVille)) return '<div class="alert warn"><span>Point de départ non renseigné : indique-le dans <a href="#/reglages">⚙︎ Réglages</a> pour calculer le trajet.</span></div>';
  if (!t) return q.cp && q.cp.length === 5 && !communesDe(q.cp).length && self.COMMUNES ? '<div class="alert warn"><span>Code postal inconnu : vérifie-le, ou saisis les km et la durée à la main.</span></div>' : '';
  const src = t.saisi ? 'saisi à la main' : 'estimation';
  const ligne = `🚗 <b>${esc(dep)} → ${esc(q.ville || '')}</b> : ${t.km} km, ${hm(t.min)} aller <small>(${src})</small>`;
  const regle = t.inclus
    ? `<div class="alert ok"><span><b>Déplacement inclus dans le forfait</b> : moins de 1 h 30 de route.</span></div>`
    : `<div class="alert warn"><span><b>Déplacement facturé en plus</b> : la 1<sup>re</sup> heure et demie (≈ ${t.kmInclus} km) est incluse ; le reste est facturé à l’aller et au retour : 2 × (${t.km} − ${t.kmInclus}) = <b>${t.kmFact} km × 0,60 € = ${eur(t.montant)} HT</b>.${t.min > 150 ? ' Plus de 2 h 30 de route : prévoir une nuitée.' : ''}</span></div>`;
  const mont = t.montagne && !t.saisi ? '<div class="alert info"><span>Route de montagne : l’estimation peut être courte, vérifie la durée dans Plans.</span></div>' : '';
  return `<div class="trajet"><div>${ligne}</div>${regle}${mont}</div>`;
}
function routeDepuis(min) { return min <= 90 ? 'moins de 1 h 30' : min <= 180 ? '1 h 30 à 3 h' : 'plus de 3 h'; }

/* ---------- calculs ---------- */
const sumQty = (q, items) => items.reduce((s, o) => s + n0((q || {})[o.id]), 0);
function ouvMin(q) { const o = q.ouv || {}; const a = +o.l, b = +o.h; return a && b ? Math.min(a, b) : (a || b || 0); }
const veutRapport = q => q.livrable === LIVRABLE[1];

function calcDefaut(d) {
  const q = d.q, sec = SECTEURS[d.secteur];
  const tr = trajet(q);
  if (d.secteur === 'agri') return {p: n0(q.nbP), g: n0(q.nbG), bat: batDefaut(q), rapport: veutRapport(q), carnet: q.suivi === 'oui', urgence: false, loin: !!(tr && !tr.inclus), km: tr ? tr.kmFact : 0, nuit: false, nn: 1, nc: 90};
  const nOuv = sumQty(q.qty, sec.items), m = ouvMin(q);
  return {qty: Object.assign({}, q.qty || {}), acces: m >= 40 && m < 45 ? nOuv : 0, corro: 0, hyg: false,
    arret: d.secteur === 'indus' && (q.pourquoi || []).includes('avant un arrêt technique'), rap: veutRapport(q), days: 'auto', km: tr ? tr.kmFact : 0, contrat: '0'};
}
/* Bâtiments vus le même jour que les cuves : 160 € par tranche de 200 m² de charpente ou par salle de cave (≈ 100 m²). */
function batDefaut(q) { const b = q.batis || [], s = n0(q.surface); if (!b.length || !s) return 0; return b.includes('charpente, dessous de toiture') ? Math.ceil(s / 200) : b.includes('cave enterrée, voûte') ? Math.ceil(s / 100) : 0; }
const calcV = d => d.calc && d.calc.manuel ? d.calc.v : calcDefaut(d);

function calcAgri(v) {
  const p = n0(v.p), g = n0(v.g), n = p + g, bt = n0(v.bat);
  const load = p / 12 + g / 8 + bt / 8;
  const days = Math.max(1, Math.ceil(load - 0.1));
  const forfait = 400 * days, cuves = p * 120 + g * 160, bati = bt * 160;
  const remise = v.carnet ? Math.round(cuves * 10) / 100 : 0;
  let presta = forfait + cuves + bati - remise;
  const urg = v.urgence ? Math.round(presta * 30) / 100 : 0; presta += urg;
  const rest = load - (days - 1), full = days - 1;
  const mini = 1300 * full + (rest <= 0.5 ? 1000 : 1300);
  const ajust = Math.max(0, mini - presta);
  const km = v.loin ? n0(v.km) * KM : 0;
  const nuits = v.nuit ? n0(v.nn) * Math.max(0, Number(v.nc) || 0) : 0;
  const rap0 = v.rapport ? n * 90 : 0, rap = v.rapport && n ? Math.max(450, rap0) : 0;
  const total = n ? presta + ajust + rap + km + nuits : 0;
  const lines = n ? [
    ['Forfait jour sur site · ' + days + ' j × 400 €', forfait],
    p && [p + ' petite' + (p > 1 ? 's' : '') + ' cuve' + (p > 1 ? 's' : '') + ' × 120 €', p * 120],
    g && [g + ' grande' + (g > 1 ? 's' : '') + ' cuve' + (g > 1 ? 's' : '') + ' × 160 €', g * 160],
    bati && ['Bâtiments le même jour · ' + bt + ' × 160 € (tranche de 200 m² de charpente ou salle de cave)', bati],
    remise && ['Le Carnet de vos cuves · −10 % sur les cuves', -remise],
    urg && ['Urgence 72 h · +30 %', urg],
    ajust && ['Ajustement au minimum (' + eur(mini) + ')', ajust],
    rap && ['Option rapport détaillé · ' + n + ' cuve' + (n > 1 ? 's' : '') + ' × 90 €' + (rap > rap0 ? ' (minimum 450 €)' : ''), rap],
    km && ['Déplacement · ' + n0(v.km) + ' km × 0,60 €', km],
    nuits && ['Nuitée' + (n0(v.nn) > 1 ? 's' : '') + ' au réel', nuits],
  ].filter(Boolean) : [];
  const al = [];
  if (!n) al.push(['warn', 'Ajoute au moins une cuve pour calculer le devis.']);
  if (ajust) al.push(['info', `Le calcul (${eur(presta)}) est sous le minimum : le devis est porté à ${eur(mini)}. Ajouter des cuves ne coûte rien au client jusqu’à ce seuil.`]);
  if (n && rest < 0.5 && full >= 1) al.push(['info', `La dernière journée n’est remplie qu’à ${Math.round(rest * 100)} % : proposer d’ajouter des cuves pour la compléter.`]);
  if (v.urgence) al.push(['warn', 'L’urgence 72 h n’est proposée qu’à partir de 2030.']);
  if (rap) al.push(['warn', 'Localisation des observations et suivi au même endroit : à confirmer pendant la démo du Stereo 3 avant de les vendre.']);
  const stats = [['Jours sur site', days + ' j'], ['Par cuve, forfait compris', n ? eur((presta + ajust + rap) / n) : '–'], ['Charge', Math.round(load * 100) + ' % d’une journée']];
  return {lines, total, al, stats, unites: n};
}

function calcIU(v, d) {
  const sec = SECTEURS[d.secteur], items = sec.items, q = v.qty || {};
  const nOuv = sumQty(q, items);
  const uOuv = items.reduce((s, o) => s + n0(q[o.id]) * o.u, 0);
  let units = uOuv + 0.5 * Math.min(n0(v.acces), nOuv) + 0.5 * Math.min(n0(v.corro), nOuv);
  const hyg = d.secteur === 'indus' && v.hyg;
  // Fiche interne unité de vol : ≈ 8 unités par jour, 10 au maximum ; au-delà de 10, une demi-journée de plus.
  const jours = u => u === 0 ? 0 : u <= 3 ? 0.5 : u <= 10 ? 1 : Math.ceil(u / 10 * 2) / 2;
  let autoDays = jours(units);
  if (hyg) autoDays = jours(units + Math.max(1, Math.ceil(autoDays)));
  const days = v.days === 'auto' || !v.days ? autoDays : +v.days;
  if (hyg) units += Math.max(1, Math.ceil(days));
  const lines = [];
  const forfait = 600 * Math.ceil(Math.max(days, 0.5)), vol = units * 160;
  const base = (units > 0 ? forfait : 0) + vol;
  if (units > 0) { lines.push([`Forfait d'intervention · ${Math.ceil(Math.max(days, 0.5))} × 600 €`, forfait]); lines.push([`Unités de vol · ${num(units)} × 160 €`, vol]); }
  let presta = base;
  if (v.arret && base > 0) { const m = base * 0.15; presta += m; lines.push([d.secteur === 'indus' ? 'Arrêt technique · + 15 %' : 'Date imposée · + 15 %', m]); }
  const rem = +v.contrat || 0;
  if (rem > 0 && presta > 0) { lines.push([`${d.secteur === 'indus' ? 'Carnet' : 'Suivi'} · − ${rem * 100} %`, -presta * rem]); presta *= (1 - rem); }
  if (presta > 0 && presta < PLANCHER) { lines.push(['Ajustement au minimum de 1 300 €', PLANCHER - presta]); presta = PLANCHER; }
  const rap0 = uOuv * 90, rap = v.rap && uOuv > 0 ? Math.max(450, rap0) : 0;
  if (rap > 0) { lines.push([`Option rapport détaillé · ${num(uOuv)} unité${uOuv > 1 ? 's' : ''} × 90 €` + (rap > rap0 ? ' (minimum 450 €)' : ''), rap]); presta += rap; }
  const km = n0(v.km) * KM; if (km > 0) lines.push([`Déplacement · ${n0(v.km)} km × 0,60 €`, km]);
  const total = units > 0 ? presta + km : 0;
  // Seuils calculés sur la prestation de terrain seule : le rapport (travail de bureau) ne compte pas dans le plancher par jour.
  const terrain = presta - rap;
  const pj = days > 0 ? terrain / Math.max(days, 0.5) : 0, upj = days > 0 ? units / Math.max(days, 0.5) : 0;
  const al = [];
  if (units === 0) al.push(['warn', `Ajoute au moins un ${sec.mot} pour calculer le devis.`]);
  else {
    if (days >= 1 && units / days < 5) al.push(['bad', 'Moins de 5 unités par journée complète : passe plutôt en demi-journée, ou regroupe des ouvrages.']);
    if (upj > 10) al.push(['warn', 'Plus de 10 unités par jour : la journée sera trop chargée, ajoute une demi-journée.']);
    if (pj > 0 && pj < PLANCHER && days >= 1) al.push(['bad', `Prestation sous le plancher de 1 300 € par jour (${eur(pj)}).`]);
    else if (pj > 0) al.push(['ok', 'Au-dessus du plancher de 1 300 € par jour (hors rapport).']);
    if (rap > 0) al.push(['warn', 'Localisation des observations et suivi au même endroit : à confirmer pendant la démo du Stereo 3 avant de les vendre.']);
  }
  const stats = [['Unités de vol', num(units)], ['Jours sur site', num(days) + ' j'], ['Par jour sur site', eur(pj)], ['Unités par jour', num(upj)]];
  return {lines, total, al, stats, autoDays, unites: nOuv};
}
const calcul = d => d.secteur === 'agri' ? calcAgri(calcV(d)) : calcIU(calcV(d), d);

/* ---------- préremplissage du bon ---------- */
function bonPre(d) {
  const q = d.q, v = calcV(d), sec = SECTEURS[d.secteur];
  let ouvrages = '', nb = 0;
  if (d.secteur === 'agri') {
    const p = n0(v.p), g = n0(v.g); nb = p + g;
    ouvrages = [p && `${p} petite${p > 1 ? 's' : ''} cuve${p > 1 ? 's' : ''} (≤ 300 hL)`, g && `${g} grande${g > 1 ? 's' : ''} cuve${g > 1 ? 's' : ''} (> 300 hL)`].filter(Boolean).join(', ');
    if ((q.materiau || []).length) ouvrages += (ouvrages ? ' · ' : '') + q.materiau.join(', ');
  } else {
    const parts = sec.items.filter(o => n0((v.qty || {})[o.id])).map(o => `${n0(v.qty[o.id])} × ${o.court.toLowerCase()}`);
    if (q.autreOuv) parts.push(q.autreOuv);
    ouvrages = parts.join(', '); nb = sumQty(v.qty, sec.items);
  }
  const o = q.ouv || {};
  const rap = d.secteur === 'agri' ? !!v.rapport : !!v.rap;
  return {
    client: q.client || '', contact: q.contact || '', adresse: q.adresse || '', tel: q.tel || '',
    ouvrages, nb: nb ? String(nb) : '', ouv: o.l && o.h ? `${o.l} × ${o.h}` : (o.l || o.h || ''), produit: q.produit || '',
    offClassique: true, offRapport: rap, offSuivi: q.suivi === 'oui',
    prepVide: q.q4 === 'Oui', prepAere: d.secteur === 'agri' ? q.aere === 'oui' : false,
    prepConsigne: d.secteur === 'agri' ? q.consigne === 'oui' : (d.secteur === 'indus' && q.q4 === 'Oui'),
    prepPersonne: d.secteur !== 'bat' && q.q5 === 'Oui', prepAtex: d.secteur !== 'bat' && q.q3 === 'Non',
    pilote: S.reglages.pilote || '',
  };
}
const bonGet = (d, k) => (k in d.bon.ov) ? d.bon.ov[k] : bonPre(d)[k];

function unitesDefaut(d) {
  const v = calcV(d), q = d.q, rows = [];
  const mat = (q.materiau || []).length === 1 && MATERIAUX_BON.includes(q.materiau[0]) ? q.materiau[0] : '';
  const row = rep => ({repere: rep, materiau: mat, debut: '', fin: '', filme: '', zones: '', obs: ''});
  if (d.secteur === 'agri') {
    for (let i = 1; i <= n0(v.p); i++) rows.push(row('Petite cuve ' + i));
    for (let i = 1; i <= n0(v.g); i++) rows.push(row('Grande cuve ' + i));
  } else SECTEURS[d.secteur].items.forEach(o => { for (let i = 1; i <= n0((v.qty || {})[o.id]); i++) rows.push(row(o.court + ' ' + i)); });
  return rows;
}

function numeroBon(dateISO) {
  const an = (dateISO || today()).slice(0, 4), c = S.reglages.compteurs;
  c[an] = (c[an] || 0) + 1; save();
  return `BI-${an}-${String(c[an]).padStart(3, '0')}`;
}

function motsInterdits(t) {
  const s = ' ' + String(t || '').toLowerCase().replace(/[^\p{L}\s'-]/gu, ' ') + ' ';
  return MOTS_INTERDITS.filter(m => s.includes(' ' + m + ' '));
}

function heuresInspection(d) {
  const m = s => { const [h, mi] = (s || '').split(':').map(Number); return isNaN(h) ? null : h * 60 + mi; };
  let tot = 0, ok = false;
  d.bon.units.forEach(u => { const a = m(u.debut), b = m(u.fin); if (a != null && b != null && b > a) { tot += b - a; ok = true; } });
  if (!ok) { const a = m(d.bon.site.arrivee), b = m(d.bon.site.depart); if (a != null && b != null && b > a) { tot = b - a; ok = true; } }
  return ok ? num(tot / 60) : '';
}

/* ---------- feu vert / orange / rouge ---------- */
const fais = d => faisabilite(d.secteur, d.q);
function carteVerdict(d, court) {
  const v = fais(d), [lib, ic] = VERDICT[v.niveau];
  const list = v.raisons.filter(r => !court || r.n !== 'ok');
  const nbl = v.bloquants.filter(r => r.n !== 'bad').length;
  return `<div class="verdict v-${v.niveau}"><div class="vhead"><span class="vic">${ic}</span><b>${lib}</b>${court ? `<a href="#/d/${d.id}/q" class="link small">voir le questionnaire</a>` : ''}</div>
    ${v.niveau === 'warn' ? `<p class="vexec ${nbl ? 'non' : 'oui'}">${nbl ? `🔒 ${nbl} réserve${nbl > 1 ? 's' : ''} à lever avant l’intervention : devis indicatif possible, pas de bon d’intervention signé.` : 'Aucune réserve bloquante : l’intervention peut être validée.'}</p>` : ''}
    ${list.length ? `<ul>${list.map(r => `<li class="r-${r.n}${r.bl ? ' r-bl' : ''}">${r.bl && r.n !== 'bad' ? '<b>À lever · </b>' : ''}${esc(r.t)}</li>`).join('')}</ul>` : ''}</div>`;
}

/* ---------- nouveaux dossiers ---------- */
function nouveau(secteur, base) {
  const d = {id: uid(), secteur, cree: Date.now(), maj: Date.now(), q: base ? JSON.parse(JSON.stringify(base.q)) : {},
    calc: base ? JSON.parse(JSON.stringify(base.calc)) : {manuel: false, v: null},
    bon: {num: '', devis: '', date: today(), ov: {}, site: {}, units: [], fin: {}, sigPilote: null, sigClient: null, signe: false}};
  if (base) d.origine = base.id;
  if (base && base.prospectId) { d.prospectId = base.prospectId; if (base.contexte) d.contexte = JSON.parse(JSON.stringify(base.contexte)); const p = (S.prospects || []).find(x => x.id === base.prospectId); if (p) p.dossiers = [...new Set([...(p.dossiers || []), d.id])]; }
  S.dossiers.unshift(d); save(true);
  return d;
}

/* ---------- routeur ---------- */
const main = $('#main');
function go(h) { location.hash = h; }
addEventListener('hashchange', route);
function route() {
  const h = location.hash.replace(/^#\/?/, '').split('/');
  window.scrollTo(0, 0);
  if (h[0] === 'd' && dossier(h[1])) return vueDossier(dossier(h[1]), h[2] || 'q');
  if (h[0] === 'p-nouveau') return nouveauProspect();
  if (h[0] === 'p' && h[1]) return vueProspect(h[1], h[2]);
  if (h[0] === 'reglages') return vueReglages();
  if (h[0] === 'nouveau') return vueNouveau();
  vueAccueil();
}

/* ---------- accueil ---------- */
function etat(d) {
  const sec = SECTEURS[d.secteur];
  const champs = sec.sections.flatMap(s => s.f).filter(f => !f.show || f.show(d.q));
  const rep = champs.filter(f => { const v = d.q[f.id]; return f.type === 'qty' ? sumQty(v, sec.items) > 0 : f.type === 'dims' ? v && (v.l || v.h) : Array.isArray(v) ? v.length : v !== undefined && v !== ''; }).length;
  return {rep, tot: champs.length, total: calcul(d).total};
}
function vueAccueil() {
  document.title = 'Terrain Stereo 3';
  const list = [...S.dossiers].sort((a, b) => b.maj - a.maj);
  main.innerHTML = `
    <header class="top"><div class="brand"><span class="logo">BI</span><div><b>Terrain</b><small>Stereo 3 · dossiers de mission</small></div></div>
      <a class="icon-btn" href="#/reglages" aria-label="Réglages et sauvegarde">⚙︎</a></header>
    ${!S.reglages.departCp || !S.reglages.departVille ? '<div class="alert warn"><span>Indique ton point de départ dans <a href="#/reglages">⚙︎ Réglages</a> : il sert à calculer les trajets. Il reste sur ce téléphone.</span></div>' : ''}
    <a class="btn primary big" href="#/nouveau">＋ Nouveau dossier</a>
    ${blocProspects()}
    ${list.length && prospects().length ? '<h2 class="sous-titre">Dossiers</h2>' : ''}
    ${list.length || prospects().length ? `<input class="search" type="search" placeholder="Rechercher un client, un prospect, une commune…" id="search">` : ''}
    <div id="list">${list.map(d => {
      const sec = SECTEURS[d.secteur], e = etat(d);
      return `<div class="swipe" data-id="${d.id}" data-s="${esc((d.q.client || '') + ' ' + (d.q.adresse || '') + ' ' + sec.nom).toLowerCase()}">
        <button type="button" class="del del-l" data-del="${d.id}">🗑<span>Supprimer</span></button><button type="button" class="del del-r" data-del="${d.id}">🗑<span>Supprimer</span></button>
        <a class="card dossier" href="#/d/${d.id}/q" draggable="false">
        <span class="ic">${sec.icone}</span>
        <span class="grow"><b>${esc(d.q.client || 'Client sans nom')}</b><small>${esc(sec.nom)}${d.bon.num ? ' · ' + esc(d.bon.num) : ''} · ${frDate(d.bon.date)}</small>
          <span class="chips">${(() => { const v = fais(d).niveau; return `<span class="chip c-${v}">${VERDICT[v][1]} ${VERDICT[v][0]}</span>`; })()}<span class="chip">Questionnaire ${e.rep}/${e.tot}</span>${e.total ? `<span class="chip">${eur(e.total)} HT</span>` : ''}${d.bon.signe ? '<span class="chip ok">Bon signé</span>' : d.bon.num ? '<span class="chip warn">Bon en cours</span>' : ''}</span></span>
        <span class="chev">›</span></a></div>`;
    }).join('') || `<div class="empty"><p><b>Aucun dossier pour l’instant.</b></p><p>Un dossier suit une mission du premier appel à la signature : le questionnaire préremplit le devis, puis le bon d’intervention, que le client signe au doigt sur place.</p></div>`}</div>
    ${list.length ? '<p class="foot-note">Astuce : fais glisser un dossier vers la gauche ou la droite pour le supprimer.</p>' : ''}
    <p class="foot-note">Les dossiers restent sur cet appareil : rien n’est envoyé en ligne. Pense à faire une sauvegarde de temps en temps (⚙︎).</p>`;
  const s = $('#search'); if (s) s.oninput = () => { const t = s.value.toLowerCase().trim(); $$('.swipe, .prospect').forEach(c => c.hidden = t && !c.dataset.s.includes(t)); };
  $$('.swipe').forEach(glisser);
  $$('[data-del]').forEach(b => b.onclick = () => supprimer(b.dataset.del));
  brancherProspects();
}

/* Glisser un dossier vers la gauche ou la droite fait apparaître « Supprimer ». */
const OUVERT = 96;
function fermerSwipes(sauf) { $$('.swipe.open').forEach(w => { if (w !== sauf) { w.classList.remove('open'); $('.dossier', w).style.transform = ''; } }); }
function glisser(w) {
  const c = $('.dossier', w); let x0 = 0, y0 = 0, dx = 0, base = 0, mode = null, id = null;
  c.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button) return; id = e.pointerId; x0 = e.clientX; y0 = e.clientY; dx = 0; mode = null;
    base = w.classList.contains('open') ? (w.dataset.side === 'l' ? OUVERT : -OUVERT) : 0; c.style.transition = 'none'; });
  c.addEventListener('pointermove', e => {
    if (e.pointerId !== id) return;
    const mx = e.clientX - x0, my = e.clientY - y0;
    if (!mode) { if (Math.abs(mx) > 8 && Math.abs(mx) > Math.abs(my)) { mode = 'x'; fermerSwipes(w); try { c.setPointerCapture(id); } catch (_) {} } else if (Math.abs(my) > 8) { mode = 'y'; } }
    if (mode !== 'x') return;
    w.classList.add('drag'); dx = Math.max(-170, Math.min(170, base + mx)); w.dataset.side = dx > 0 ? 'l' : 'r'; c.style.transform = `translateX(${dx}px)`;
  });
  const fin = e => {
    if (e.pointerId !== id) return; id = null; c.style.transition = ''; setTimeout(() => w.classList.remove('drag'), 220);
    if (mode !== 'x') return;
    if (Math.abs(dx) > 150) { c.style.transform = `translateX(${dx > 0 ? '110%' : '-110%'})`; setTimeout(() => supprimer(w.dataset.id), 180); return; }
    if (Math.abs(dx) > 50) { w.classList.add('open'); c.style.transform = `translateX(${dx > 0 ? OUVERT : -OUVERT}px)`; }
    else { w.classList.remove('open'); c.style.transform = ''; }
  };
  c.addEventListener('pointerup', fin); c.addEventListener('pointercancel', fin);
  c.addEventListener('click', e => { if (mode === 'x' || w.classList.contains('open')) { e.preventDefault(); if (mode !== 'x') { w.classList.remove('open'); c.style.transform = ''; } } mode = null; });
}
let corbeille = null;
function supprimer(id) {
  const i = S.dossiers.findIndex(d => d.id === id); if (i < 0) return;
  corbeille = {d: S.dossiers[i], i};
  S.dossiers.splice(i, 1); save(true); vueAccueil();
  const nom = corbeille.d.q.client || 'Client sans nom';
  toast(`« ${nom} » supprimé`, 6000, 'Annuler', () => {
    if (!corbeille) return; S.dossiers.splice(Math.min(corbeille.i, S.dossiers.length), 0, corbeille.d); corbeille = null; save(true); vueAccueil(); toast('Dossier rétabli');
  });
}

function vueNouveau() {
  main.innerHTML = `<header class="top"><a class="back" href="#/">‹ Dossiers</a></header>
    <h1>Nouveau dossier</h1><p class="muted">Quel type de client ?</p>
    ${Object.entries(SECTEURS).map(([k, s]) => `<button class="card choice" data-k="${k}"><span class="ic">${s.icone}</span><span class="grow"><b>${s.nom}</b><small>${s.accroche}</small></span><span class="chev">›</span></button>`).join('')}`;
  $$('.choice').forEach(b => b.onclick = () => { const d = nouveau(b.dataset.k); go(`#/d/${d.id}/q`); });
}

/* ---------- réglages et sauvegarde ---------- */
function vueReglages() {
  const r = S.reglages;
  main.innerHTML = `<header class="top"><a class="back" href="#/">‹ Dossiers</a></header>
    <h1>Réglages</h1>
    <section class="card pad">
      <label class="fld"><span>Nom de la société (en tête du bon)</span><input id="r-soc" value="${esc(r.societe)}" placeholder="[NOM DE LA SOCIÉTÉ]"></label>
      <label class="fld"><span>Télépilote</span><input id="r-pil" value="${esc(r.pilote)}" placeholder="Prénom Nom"></label>
      <label class="fld"><span>E-mail de contact</span><input id="r-mail" type="email" value="${esc(r.email)}"></label>
    </section>
    <h2>Point de départ des trajets</h2>
    <section class="card pad">
      <label class="fld"><span>Adresse</span><input id="r-dadr" value="${esc(r.departAdresse || '')}" placeholder="N°, voie, code postal, commune"></label>
      <div class="fld two"><label><span>Code postal</span><input id="r-dcp" inputmode="numeric" maxlength="5" value="${esc(r.departCp || '')}"></label><label><span>Commune</span><input id="r-dville" value="${esc(r.departVille || '')}"></label></div>
      <p class="muted small">Ces informations restent sur ce téléphone : elles ne sont pas dans le code de l’application.</p>
      <p class="muted small">Règle des tarifs : déplacement inclus jusqu’à 1 h 30 de route ; au-delà, les km qui dépassent sont facturés 0,60 €, aller et retour.</p>
    </section>
    <h2>Sauvegarde</h2>
    <section class="card pad">
      <p>Les dossiers et les signatures ne quittent pas cet appareil. La sauvegarde crée un fichier que tu ranges où tu veux (Fichiers, iCloud, ordinateur) ; il permet aussi de passer sur un autre appareil.</p>
      <div class="row-btns"><button class="btn primary" id="exp">Sauvegarder tous les dossiers</button>
      <label class="btn">Restaurer une sauvegarde<input type="file" id="imp" accept=".json,application/json" hidden></label></div>
      <div id="imp-apercu"></div>
      ${copieAvantRestauration() ? `<p class="small">Copie d’avant la dernière restauration (${new Date(copieAvantRestauration()).toLocaleString('fr-FR', {dateStyle: 'short', timeStyle: 'short'})}) : <button type="button" class="link" id="imp-undo">annuler la restauration</button></p>` : ''}
      <p class="muted small">${S.dossiers.length} dossier${S.dossiers.length > 1 ? 's' : ''} sur cet appareil.</p>
    </section>
    <h2>À prévoir au lancement</h2>
    <section class="card pad"><p>La signature au doigt sert de preuve de passage. Au lancement de la société, prévoir une signature électronique (type Yousign, solution française) pour les devis et les contrats ; elle passera alors par un service en ligne, avec l’accord du client.</p></section>`;
  const bind = (id, k) => $(id).oninput = e => { r[k] = e.target.value; save(); };
  bind('#r-soc', 'societe'); bind('#r-pil', 'pilote'); bind('#r-mail', 'email');
  bind('#r-dadr', 'departAdresse'); bind('#r-dcp', 'departCp'); bind('#r-dville', 'departVille');
  $('#exp').onclick = exporterSauvegarde;
  $('#imp').onchange = e => { lireSauvegarde(e.target.files[0], $('#imp-apercu'), vueReglages); e.target.value = ''; };
  if ($('#imp-undo')) $('#imp-undo').onclick = () => { if (confirm('Revenir aux données d’avant la dernière restauration ?')) { annulerRestauration(); vueReglages(); } };
}

/* ---------- dossier ---------- */
function vueDossier(d, tab) {
  const sec = SECTEURS[d.secteur];
  document.title = (d.q.client || 'Dossier') + ' · Terrain';
  main.innerHTML = `<header class="top"><a class="back" href="#/">‹ Dossiers</a><span class="pill">${sec.icone} ${sec.nom}</span></header>
    <h1 class="client" id="titre">${esc(d.q.client || 'Client sans nom')}</h1>
    <nav class="tabs">${[['q', '1 · Questionnaire'], ['devis', '2 · Devis'], ['bon', '3 · Bon']].map(([k, l]) => `<a href="#/d/${d.id}/${k}" class="${k === tab ? 'on' : ''}">${l}</a>`).join('')}</nav>
    <div id="pane"></div>`;
  ({q: paneQ, devis: paneDevis, bon: paneBon}[tab] || paneQ)(d, $('#pane'));
}

/* --- questionnaire dynamique --- */
function champ(f, d) {
  const v = d.q[f.id], sec = SECTEURS[d.secteur], name = 'f-' + f.id;
  const src = d.q.__src && d.q.__src[f.id] ? ' <em class="src">Repris de la fiche prospect · à confirmer</em>' : '';
  const head = `<span class="lbl">${esc(f.l)}${src}${f.h ? `<small>${esc(f.h)}</small>` : ''}</span>`;
  let body = '';
  if (f.type === 'radio' || f.type === 'multi') {
    const sel = f.type === 'multi' ? (v || []) : [v];
    body = `<div class="opts">${f.o.map(o => `<label class="opt"><input type="${f.type === 'multi' ? 'checkbox' : 'radio'}" name="${name}" value="${esc(o)}" ${sel.includes(o) ? 'checked' : ''}><span>${esc(o)}</span></label>`).join('')}</div>`;
    const note = d.q[f.id + '__note'] || '';
    body += `<button type="button" class="plus" data-note="${f.id}" ${note ? 'hidden' : ''}>＋ Préciser</button>
      <div class="notebox" ${note ? '' : 'hidden'}><textarea rows="2" data-notein="${f.id}" placeholder="Décris la réponse du client avec ses mots…">${esc(note)}</textarea></div>`;
    return `<fieldset class="fld" data-id="${f.id}"><legend>${head}</legend>${body}</fieldset>`;
  }
  if (f.type === 'qty') {
    const q = v || {};
    body = `<div class="qty">${sec.items.map(o => `<div class="qrow"><span>${esc(o.nm)}<small>${num(o.u)} unité${o.u > 1 ? 's' : ''} de vol</small></span>${stepper('qty-' + o.id, q[o.id] || 0)}</div>`).join('')}</div>`;
    return `<div class="fld" data-id="${f.id}">${head}${body}</div>`;
  }
  if (f.type === 'dims') {
    const o = v || {};
    body = `<div class="dims"><input type="number" inputmode="numeric" min="0" data-k="l" value="${esc(o.l || '')}" aria-label="largeur"><span>×</span><input type="number" inputmode="numeric" min="0" data-k="h" value="${esc(o.h || '')}" aria-label="hauteur"><span>cm</span></div><div class="hint" id="h-ouv"></div>`;
    return `<div class="fld" data-id="${f.id}">${head}${body}</div>`;
  }
  if (f.type === 'adresse') {
    const q = d.q, voie = q.voie ?? (q.cp ? '' : (q.adresse || ''));
    const dep = S.reglages.departAdresse || [S.reglages.departCp, S.reglages.departVille].filter(Boolean).join(' ');
    body = `<input data-a="voie" placeholder="${esc(f.ph || 'N° et voie')}" value="${esc(voie)}" autocomplete="off">
      <div class="two cpville"><input data-a="cp" inputmode="numeric" maxlength="5" placeholder="Code postal" value="${esc(q.cp || '')}" autocomplete="off"><select data-a="ville" aria-label="Commune"><option value="">${q.ville ? esc(q.ville) : 'Commune'}</option></select></div>
      <div id="trajet-box"></div>
      <details class="corr"><summary>Corriger le trajet (km, durée)</summary>
        <div class="two"><label><span class="lbl">Km aller</span><input type="number" inputmode="numeric" min="0" data-a="trajetKm" value="${esc(q.trajetKm || '')}" placeholder="${esc(q.trajetEst ? q.trajetEst.km : '')}"></label>
        <label><span class="lbl">Durée aller (min)</span><input type="number" inputmode="numeric" min="0" data-a="trajetMin" value="${esc(q.trajetMin || '')}" placeholder="${esc(q.trajetEst ? q.trajetEst.min : '')}"></label></div>
        <a class="btn" id="plans" target="_blank" rel="noopener">Vérifier l’itinéraire dans Plans</a>
        <p class="muted small">Plans s’ouvre en ligne avec l’adresse : à toi de choisir. Le calcul de l’appli, lui, reste sur le téléphone (centre de la commune, ±15 % environ).</p></details>`;
    return `<div class="fld" data-id="${f.id}"><span class="lbl">${esc(f.l)}${src}</span>${body}</div>`;
  }
  if (f.type === 'textarea') body = `<textarea rows="2" name="${name}">${esc(v || '')}</textarea>`;
  else if (f.type === 'num') body = `<div class="unit"><input type="number" inputmode="decimal" step="${f.step || '1'}" min="0" name="${name}" value="${esc(v ?? '')}">${f.u ? `<span>${esc(f.u)}</span>` : ''}</div>`;
  else body = `<input type="${f.type === 'tel' ? 'tel' : f.type === 'email' ? 'email' : 'text'}" name="${name}" value="${esc(v || '')}" ${f.type === 'tel' ? 'inputmode="tel" autocomplete="off"' : ''}>`;
  return `<label class="fld" data-id="${f.id}">${head}${body}</label>`;
}
function stepper(id, val, dis) {
  return `<span class="step" data-id="${id}"><button type="button" data-d="-1" aria-label="Retirer" ${dis ? 'disabled' : ''}>−</button><input type="number" inputmode="numeric" min="0" value="${esc(val)}" ${dis ? 'disabled' : ''}><button type="button" data-d="1" aria-label="Ajouter" ${dis ? 'disabled' : ''}>+</button></span>`;
}
function wireSteppers(root, onChange) {
  $$('.step', root).forEach(s => {
    const inp = $('input', s);
    $$('button', s).forEach(b => b.onclick = () => { inp.value = Math.max(0, n0(inp.value) + +b.dataset.d); onChange(s.dataset.id, n0(inp.value)); });
    inp.oninput = () => onChange(s.dataset.id, n0(inp.value));
  });
}

function paneQ(d, el) {
  const sec = SECTEURS[d.secteur];
  el.innerHTML = `<button type="button" id="q-mini" class="mini"></button>${carteContexte(d)}<div id="q-alerte"></div>
    ${sec.sections.map((s, i) => `<section class="card pad${s.fais ? ' fais' : ''}"><h2><i>${i < 2 ? '!' : i - 1}</i>${esc(s.t)}</h2>${s.f.map(f => champ(f, d)).join('')}</section>`).join('')}
    <div class="row-btns"><a class="btn primary" href="#/d/${d.id}/devis">Voir le devis ›</a><button class="btn" id="q-print">PDF du questionnaire</button></div>
    <details class="card pad danger"><summary>Autres actions</summary>
      <div class="row-btns"><button class="btn" id="q-dup">Dupliquer pour la prochaine visite</button><button class="btn red" id="q-del">Supprimer ce dossier</button></div>
      <p class="muted small">Dupliquer reprend le questionnaire et le devis, avec un bon vierge : utile pour le suivi d’une année sur l’autre.</p></details>`;
  const lock = d.bon.signe;
  const deps = () => {
    sec.sections.forEach(s => s.f.forEach(f => { if (f.show) { const w = $(`[data-id="${f.id}"]`, el); if (w) w.hidden = !f.show(d.q); } }));
    $('#q-alerte').innerHTML = carteVerdict(d);
    const fv = fais(d), lv = {};
    fv.raisons.forEach(r => { if (r.f && (!lv[r.f] || r.n === 'bad' || (r.n === 'warn' && lv[r.f] === 'ok'))) lv[r.f] = r.n; });
    $$('[data-id]', el).forEach(w => { w.classList.remove('f-ok', 'f-warn', 'f-bad'); if (lv[w.dataset.id]) w.classList.add('f-' + lv[w.dataset.id]); });
    $('#q-mini').className = 'mini v-' + fv.niveau; $('#q-mini').textContent = VERDICT[fv.niveau][1] + ' ' + VERDICT[fv.niveau][0];
    const m = ouvMin(d.q), h = $('#h-ouv', el);
    if (h) h.innerHTML = !m ? '' : m < 40 ? '<span class="bad-t">Moins de 40 cm : le Stereo 3 ne passe pas (cage obligatoire).</span>' : m < 45 ? '<span class="warn-t">Entre 40 et 45 cm : passage serré, majoration « accès serré » proposée au devis.</span>' : '<span class="ok-t">45 cm et plus : passage confortable.</span>';
    $('#titre').textContent = d.q.client || 'Client sans nom';
  };
  const set = (k, v) => { d.q[k] = v; if (d.bon.signe) return; touch(d); deps(); };
  const syncRoute = () => { $$('input[name="f-route"]', el).forEach(i => i.checked = i.value === d.q.route); };
  sec.sections.forEach(s => s.f.forEach(f => {
    const w = $(`[data-id="${f.id}"]`, el);
    const nb = $('[data-note]', w);
    if (nb) { nb.onclick = () => { nb.hidden = true; const bx = nb.nextElementSibling; bx.hidden = false; $('textarea', bx).focus(); };
      $('[data-notein]', w).oninput = e => set(f.id + '__note', e.target.value.trim() ? e.target.value : ''); }
    if (f.type === 'radio') $$('input[type=radio]', w).forEach(i => i.onchange = () => set(f.id, i.value));
    else if (f.type === 'multi') $$('input[type=checkbox]', w).forEach(i => i.onchange = () => set(f.id, $$('input:checked', w).map(x => x.value)));
    else if (f.type === 'qty') wireSteppers(w, (id, n) => { const q = Object.assign({}, d.q.qty || {}); q[id.slice(4)] = n; set('qty', q); });
    else if (f.type === 'adresse') {
      const [iv, icp, sel] = ['voie', 'cp', 'ville'].map(k => $(`[data-a="${k}"]`, w));
      const compose = () => { d.q.adresse = [d.q.voie, [d.q.cp, d.q.ville].filter(Boolean).join(' ')].filter(Boolean).join(', '); };
      const recalc = () => {
        d.q.trajetEst = d.q.cp && d.q.ville ? estimerTrajet(d.q.cp, d.q.ville) : null;
        const tr = trajet(d.q); if (tr) d.q.route = routeDepuis(tr.min);
        compose(); set('adresse', d.q.adresse); syncRoute();
        $('#trajet-box', w).innerHTML = texteTrajet(d.q);
        const dep = S.reglages.departAdresse || [S.reglages.departCp, S.reglages.departVille].filter(Boolean).join(' ');
        $('#plans', w).href = 'https://maps.apple.com/?dirflg=d&saddr=' + encodeURIComponent(dep) + '&daddr=' + encodeURIComponent(d.q.adresse || '');
      };
      const remplir = () => {
        const l = communesDe(d.q.cp || '');
        sel.innerHTML = l.length ? (l.length > 1 ? '<option value="">Choisir la commune</option>' : '') + l.map(c => `<option ${c[0] === d.q.ville ? 'selected' : ''}>${esc(c[0])}</option>`).join('') : `<option value="">${d.q.cp && d.q.cp.length === 5 ? 'Code inconnu' : 'Commune'}</option>`;
        if (l.length === 1) d.q.ville = l[0][0]; else if (!l.some(c => c[0] === d.q.ville)) d.q.ville = '';
        recalc();
      };
      iv.oninput = () => { d.q.voie = iv.value; recalc(); };
      icp.oninput = () => { icp.value = icp.value.replace(/\D/g, '').slice(0, 5); d.q.cp = icp.value; if (icp.value.length === 5) chargerCommunes().then(remplir).catch(() => toast('Liste des communes indisponible')); else { d.q.ville = ''; remplir(); } };
      sel.onchange = () => { d.q.ville = sel.value; recalc(); };
      $$('[data-a="trajetKm"],[data-a="trajetMin"]', w).forEach(i => i.oninput = () => { d.q[i.dataset.a] = i.value; recalc(); });
      if (d.q.cp) chargerCommunes().then(remplir).catch(() => {}); else recalc();
    }
    else if (f.type === 'dims') $$('input', w).forEach(i => i.oninput = () => { const o = Object.assign({}, d.q.ouv || {}); o[i.dataset.k] = i.value; set('ouv', o); });
    else { const i = $('input,textarea', w); i.oninput = () => set(f.id, f.type === 'num' ? i.value : i.value); }
  }));
  if (lock) { $$('input,textarea,.step button', el).forEach(i => { if (!i.closest('details')) i.disabled = true; }); el.insertAdjacentHTML('afterbegin', '<div class="alert info">🔒 <span>Le bon est signé : le questionnaire est figé. Rouvre le bon pour le modifier.</span></div>'); }
  const confirmer = e => { const w = e.target.closest('[data-id]'); if (w && d.q.__src && d.q.__src[w.dataset.id]) { delete d.q.__src[w.dataset.id]; const b = $('.src', w); if (b) b.remove(); touch(d); } };
  el.addEventListener('input', confirmer); el.addEventListener('change', confirmer);
  deps();
  $('#q-mini').onclick = () => $('#q-alerte').scrollIntoView({behavior: 'smooth', block: 'center'});
  $('#q-print').onclick = () => fairePDF([htmlQuestionnaire(d)], `Questionnaire-${d.q.client || 'client'}`, 'Questionnaire');
  $('#q-del').onclick = () => { if (confirm('Supprimer définitivement ce dossier et ses signatures ?')) { S.dossiers = S.dossiers.filter(x => x !== d); save(true); go('#/'); } };
  $('#q-dup').onclick = () => { const n = nouveau(d.secteur, d); toast('Dossier dupliqué'); go(`#/d/${n.id}/q`); };
}

/* --- devis --- */
function paneDevis(d, el) {
  const sec = SECTEURS[d.secteur], v = JSON.parse(JSON.stringify(calcV(d))), lock = d.bon.signe;
  const ck = (k, t, s) => `<label class="opt wide"><input type="checkbox" data-k="${k}" ${v[k] ? 'checked' : ''}><span><b>${t}</b>${s ? `<small>${s}</small>` : ''}</span></label>`;
  let form = '';
  if (d.secteur === 'agri') {
    form = `<section class="card pad"><h2><i>1</i>Les cuves du chai</h2>
      <div class="qrow"><span>Petite cuve · 120 €<small>jusqu’à 300 hL · ≈ 1 batterie de 12 min</small></span>${stepper('p', v.p, lock)}</div>
      <div class="qrow"><span>Grande cuve · 160 €<small>au-delà de 300 hL · ≈ 2 batteries de 12 min</small></span>${stepper('g', v.g, lock)}</div>
      <div class="qrow"><span>Bâtiments le même jour · 160 €<small>par tranche de 200 m² de charpente ou par salle de cave voûtée, sans second forfait</small></span>${stepper('bat', v.bat || 0, lock)}</div></section>
    <section class="card pad"><h2><i>2</i>Le livrable et le suivi</h2>
      ${ck('rapport', 'Option rapport détaillé · +90 € par cuve, minimum 450 €', 'Observations décrites avec un vocabulaire fixe et situées (zone, hauteur), avec photo')}
      ${ck('carnet', 'Le Carnet de vos cuves', 'Suivi planifié sur 1 ou 3 ans · −10 % sur les cuves')}
      ${ck('urgence', 'Urgence sous 72 h · +30 %', 'Uniquement à partir de 2030')}</section>
    <section class="card pad"><h2><i>3</i>La route depuis ton point de départ</h2>
      ${ck('loin', 'Site à plus de 1 h 30 de route', 'Jusqu’à 1 h 30 : déplacement inclus')}
      <label class="fld" data-show="loin"><span class="lbl">Km facturés (× 0,60 €)</span><input type="number" inputmode="numeric" min="0" data-k="km" value="${esc(v.km)}"></label>
      ${ck('nuit', 'Nuitée · Vaucluse, Bouches-du-Rhône', 'Refacturée au réel')}
      <div class="fld two" data-show="nuit"><label><span class="lbl">Nuits</span><input type="number" inputmode="numeric" min="0" data-k="nn" value="${esc(v.nn)}"></label><label><span class="lbl">€ par nuit</span><input type="number" inputmode="numeric" min="0" data-k="nc" value="${esc(v.nc)}"></label></div></section>`;
  } else {
    form = `<section class="card pad"><h2><i>1</i>${d.secteur === 'indus' ? 'Ouvrages' : 'Volumes'} à filmer</h2>
      <p class="muted small">1 unité ≈ 40 min de travail. Environ 8 unités par journée sur site, 10 au maximum, à mesurer en démo.</p>
      ${sec.items.map(o => `<div class="qrow"><span>${esc(o.nm)}<small>${num(o.u)} unité${o.u > 1 ? 's' : ''}</small></span>${stepper('qty-' + o.id, (v.qty || {})[o.id] || 0, lock)}</div>`).join('')}</section>
    <section class="card pad"><h2><i>2</i>Majorations</h2>
      <div class="qrow"><span>${d.secteur === 'indus' ? 'Accès serré' : 'Accès serré ou par le haut'}<small>Ouverture de 40 à 45 cm${d.secteur === 'indus' ? ', ou entrée par le haut avec plateforme' : ', trappe en tête de pile ou par le tablier'} · + 0,5 unité par ${sec.mot}</small></span>${stepper('acces', v.acces, lock)}</div>
      <div class="qrow"><span>${d.secteur === 'indus' ? 'Produit corrosif ou suies' : 'Volume très poussiéreux ou encombré'}<small>${d.secteur === 'indus' ? 'Nettoyage, usure du drone' : 'Fientes, gravats, nids'} · + 0,5 unité par ${sec.mot}</small></span>${stepper('corro', v.corro, lock)}</div>
      ${d.secteur === 'indus' ? ck('hyg', 'Hygiène alimentaire stricte', 'Nettoyage et désinfection du drone · + 1 unité par jour sur site') : ''}
      ${ck('arret', d.secteur === 'indus' ? 'Date imposée par un arrêt technique · + 15 %' : 'Date imposée par le planning de travaux · + 15 %')}</section>
    <section class="card pad"><h2><i>3</i>Livrable et organisation</h2>
      ${ck('rap', 'Option rapport détaillé · 90 € par unité d’ouvrage, minimum 450 €', 'Observations décrites et situées, avec photo. Unités du tableau, sans les majorations.')}
      <label class="fld"><span class="lbl">Jours sur site</span><select data-k="days"></select></label>
      <label class="fld"><span class="lbl">Km au-delà de 1 h 30 (aller-retour)</span><input type="number" inputmode="numeric" min="0" step="10" data-k="km" value="${esc(v.km)}"></label>
      <label class="fld"><span class="lbl">${d.secteur === 'indus' ? 'Carnet' : 'Suivi'}, si le client le souhaite</span><select data-k="contrat"><option value="0">Aucun</option><option value="0.1">2 journées ou plus par an · − 10 %</option><option value="0.15">4 journées ou plus par an · − 15 %</option></select></label></section>`;
  }
  el.innerHTML = `${d.calc.manuel ? `<div class="alert info">✏️ <span>Devis ajusté à la main. <button class="link" id="c-reset">Reprendre les réponses du questionnaire</button></span></div>` : `<div class="alert ok">🔗 <span>Prérempli d’après le questionnaire. Toute modification ici prend le dessus.</span></div>`}
    ${lock ? '<div class="alert info">🔒 <span>Le bon est signé : le devis est figé.</span></div>' : ''}${carteVerdict(d, true)}
    <section class="card pad"><h2><i>🚗</i>Déplacement</h2>${texteTrajet(d.q) || `<p class="muted">Renseigne le code postal et la commune dans le questionnaire : le trajet depuis ${esc(S.reglages.departVille || 'ton point de départ')} se calcule seul.</p>`}
      ${(() => { const t = trajet(d.q), k = n0(v.km); return t && d.calc.manuel && k !== t.kmFact ? `<p class="muted small">Le devis utilise ${k} km facturés (ajusté à la main). <button class="link" id="c-km">Reprendre ${t.kmFact} km</button></p>` : ''; })()}</section>
    <div class="devis-grid"><div>${form}</div>
    <aside class="card pad total"><div class="tot-l">Total HT</div><div class="tot" id="c-tot">–</div><div class="muted" id="c-ttc"></div>
      <div class="stats" id="c-stats"></div><div id="c-al"></div><div class="lines" id="c-lines"></div>
      <button class="btn" id="c-copy">Copier le détail pour le devis</button>
      <p class="muted small">Outil interne : ne pas transmettre la grille au client.</p></aside></div>
    <div class="row-btns"><a class="btn primary" href="#/d/${d.id}/bon">Préparer le bon d’intervention ›</a></div>`;
  const sel = $('select[data-k="contrat"]', el); if (sel) sel.value = String(+v.contrat || 0) === '0' ? '0' : String(v.contrat);
  const commit = () => { if (lock) return; d.calc = {manuel: true, v: JSON.parse(JSON.stringify(v))}; touch(d); if (!$('#c-reset')) { el.firstElementChild.outerHTML = `<div class="alert info">✏️ <span>Devis ajusté à la main. <button class="link" id="c-reset">Reprendre les réponses du questionnaire</button></span></div>`; $('#c-reset').onclick = reset; } upd(); };
  const reset = () => { d.calc = {manuel: false, v: null}; touch(d); paneDevis(d, el); };
  wireSteppers(el, (id, n) => { if (id.startsWith('qty-')) { v.qty = Object.assign({}, v.qty); v.qty[id.slice(4)] = n; } else v[id] = n; commit(); });
  $$('input[type=checkbox][data-k]', el).forEach(i => i.onchange = () => { v[i.dataset.k] = i.checked; commit(); });
  $$('input[type=number][data-k], select[data-k]', el).forEach(i => (i.tagName === 'SELECT' ? i.onchange = null : 0, i[i.tagName === 'SELECT' ? 'onchange' : 'oninput'] = () => { v[i.dataset.k] = i.value; commit(); }));
  if (lock) $$('input,select', el).forEach(i => i.disabled = true);
  if ($('#c-reset')) $('#c-reset').onclick = reset;
  if ($('#c-km')) $('#c-km').onclick = () => { const t = trajet(d.q); v.km = t.kmFact; if (d.secteur === 'agri') v.loin = !t.inclus; commit(); paneDevis(d, el); };
  let txt = '';
  function upd() {
    const r = d.secteur === 'agri' ? calcAgri(v) : calcIU(v, d);
    const ds = $('select[data-k="days"]', el);
    if (ds) { ds.innerHTML = `<option value="auto">Automatique (${num(r.autoDays)} j)</option>` + [0.5, 1, 1.5, 2, 2.5, 3, 4, 5].map(x => `<option value="${x}">${num(x)} j</option>`).join(''); ds.value = v.days || 'auto'; }
    $$('[data-show]', el).forEach(w => w.hidden = !v[w.dataset.show]);
    $('#c-tot').textContent = r.total ? eur(r.total) : '–';
    $('#c-ttc').textContent = r.total ? `${eur(r.total * (1 + TVA))} TTC (TVA 20 %)` : '';
    $('#c-stats').innerHTML = r.stats.map(([a, b]) => `<div><small>${a}</small><b>${b}</b></div>`).join('');
    $('#c-al').innerHTML = r.al.map(([k, t]) => `<div class="alert ${k}"><span>${esc(t)}</span></div>`).join('');
    $('#c-lines').innerHTML = r.lines.map(([l, x]) => `<div class="ln"><span>${esc(l)}</span><span>${x < 0 ? '− ' : ''}${eur(Math.abs(x))}</span></div>`).join('') + (r.lines.length ? `<div class="ln sum"><span>Total HT</span><span>${eur(r.total)}</span></div>` : '');
    txt = r.lines.map(([l, x]) => `${l} : ${x < 0 ? '-' : ''}${eur(Math.abs(x))}`).join('\n') + `\nTotal HT : ${eur(r.total)}\nTVA 20 % : ${eur(r.total * TVA)}\nTotal TTC : ${eur(r.total * 1.2)}`;
  }
  $('#c-copy').onclick = async () => { try { await navigator.clipboard.writeText(txt); toast('Détail copié'); } catch (e) { toast('Copie impossible ici'); } };
  upd();
}

/* --- bon d'intervention --- */
const BON_HAUT = [['client', 'Client / site'], ['contact', 'Interlocuteur et fonction'], ['adresse', 'Adresse du site'], ['tel', 'Téléphone'], ['ouvrages', 'Ouvrages prévus'], ['nb', 'Nombre d’unités'], ['ouv', 'Plus petite ouverture (cm)'], ['produit', 'Produit stocké / utilisé']];
const OFFRES = [['offClassique', 'classique (vidéos et photos)'], ['offRapport', 'rapport détaillé'], ['offSuivi', 'suivi annuel']];
const PREPA = [['prepVide', 'vide et nettoyé'], ['prepAere', 'aéré'], ['prepConsigne', 'consigné'], ['prepPersonne', 'personne du site à l’ouverture'], ['prepAtex', 'hors ATEX']];
const SITE_CK = [['conforme', 'Préparation conforme à l’annonce'], ['air', 'Mesure de l’air faite par le site (CO₂ / O₂)'], ['consignes', 'Consignes de sécurité du site reçues'], ['interieur', 'Décollage et vol uniquement à l’intérieur de l’ouvrage']];
const FIN_CK = [['vu', 'Images visionnées avec le client'], ['copie', 'Fichiers copiés avant le départ'], ['etat', 'Ouvrages laissés dans l’état trouvé'], ['lien', 'Remise des fichiers par lien sécurisé']];

let dossierCourant = null;
function paneBon(d, el) {
  const b = d.bon; dossierCourant = d;
  if (!b.num) b.num = numeroBon(b.date);
  if (!b.units.length && !b.unitsInit) { b.units = unitesDefaut(d); b.unitsInit = true; }
  save();
  const lock = b.signe, pre = bonPre(d), fv = fais(d);
  // Bon d'intervention seulement si la mission est exécutable ; sinon « constat de visite ». La signature ne lève rien.
  const constat = lock ? b.mode === 'constat' : !fv.executable;
  const champB = ([k, l]) => { const ov = k in b.ov; return `<label class="fld"><span class="lbl">${esc(l)} ${ov ? `<button type="button" class="link small" data-reset="${k}">↺ questionnaire</button>` : (pre[k] ? '<em class="from">du questionnaire</em>' : '')}</span>
      ${k === 'adresse' || k === 'ouvrages' ? `<textarea rows="2" data-ov="${k}">${esc(bonGet(d, k))}</textarea>` : `<input data-ov="${k}" value="${esc(bonGet(d, k))}" ${k === 'tel' ? 'type="tel"' : ''}>`}</label>`; };
  const ckB = ([k, l]) => `<label class="opt"><input type="checkbox" data-ovck="${k}" ${bonGet(d, k) ? 'checked' : ''}><span>${esc(l)}</span></label>`;
  const quand = lock ? esc(new Date(b.sigClient.at).toLocaleString('fr-FR', {dateStyle: 'short', timeStyle: 'short'})) : '';
  el.innerHTML = `${!lock ? carteVerdict(d, true) : ''}
    ${!lock && constat ? `<div class="alert bad"><span><b>Mission non exécutable en l’état.</b> Ce document devient un <b>constat de visite</b> : il ne vaut pas autorisation d’intervention. Lève d’abord ${fv.bloquants.length > 1 ? 'les points' : 'le point'} ci-dessus dans le questionnaire.</span></div>` : ''}
    ${lock ? `<div class="alert ${constat ? 'warn' : 'ok'}">${constat ? '📝' : '✅'} <span>${constat ? 'Constat de visite' : 'Bon'} signé par le client le ${quand}. Il est figé.${constat ? ' Il ne vaut pas autorisation d’intervention.' : ''}</span></div>` : ''}
    ${lock && !b.mode && !fv.executable ? `<div class="alert bad"><span>Ce bon a été signé avant le contrôle de faisabilité. En l’état, la mission n’est pas exécutable : ${esc(fv.bloquants.map(r => r.t).join(' · '))}</span></div>` : ''}
    <section class="card pad"><div class="fld two"><label><span class="lbl">N° du bon</span><input value="${esc(b.num)}" data-b="num"></label><label><span class="lbl">Devis n°</span><input value="${esc(b.devis)}" data-b="devis"></label></div>
      <label class="fld"><span class="lbl">Date de la mission</span><input type="date" value="${esc(b.date)}" data-b="date"></label></section>
    <section class="card pad pre"><h2><i>1</i>Le client et la mission <span>d’après le questionnaire</span></h2>
      ${BON_HAUT.map(champB).join('')}
      <fieldset class="fld"><legend><span class="lbl">Offre commandée</span></legend><div class="opts">${OFFRES.map(ckB).join('')}</div></fieldset>
      <fieldset class="fld"><legend><span class="lbl">Préparation annoncée</span></legend><div class="opts">${PREPA.map(ckB).join('')}</div></fieldset></section>
    <section class="card pad"><h2><i>2</i>Sur place <span>à l’arrivée</span></h2>
      <div class="fld two"><label><span class="lbl">Arrivée <button type="button" class="link small" data-now="arrivee">maintenant</button></span><input type="time" data-s="arrivee" value="${esc(b.site.arrivee || '')}"></label>
        <label><span class="lbl">Départ <button type="button" class="link small" data-now="depart">maintenant</button></span><input type="time" data-s="depart" value="${esc(b.site.depart || '')}"></label></div>
      <label class="fld"><span class="lbl">Personne présente à l’ouverture</span><input data-s="presente" value="${esc(b.site.presente || '')}"></label>
      <div class="opts col">${SITE_CK.map(([k, l]) => `<label class="opt"><input type="checkbox" data-sck="${k}" ${b.site[k] ? 'checked' : ''}><span>${esc(l)}</span></label>`).join('')}</div>
      <label class="fld"><span class="lbl">Valeur relevée par le site (CO₂ / O₂)</span><input data-s="airVal" value="${esc(b.site.airVal || '')}" placeholder="ex. O₂ 20,9 %, CO₂ 0,1 %"></label>
      <label class="fld"><span class="lbl">Écart ou réserve</span><textarea rows="2" data-s="ecart" data-lint>${esc(b.site.ecart || '')}</textarea><span class="lint"></span></label></section>
    <section class="card pad"><h2><i>3</i>Les unités inspectées <span>une fiche par ${SECTEURS[d.secteur].mot}</span></h2>
      <div id="units"></div>
      <div class="row-btns"><button class="btn" id="u-add">＋ Ajouter une ligne</button>${!lock ? '<button class="btn" id="u-regen">Recréer d’après le devis</button>' : ''}</div>
      <p class="muted small">Montrer et situer, jamais mesurer ni qualifier : pas de « corrosion », « fissure », « défaut »… L’application signale ces mots.</p></section>
    <section class="card pad"><h2><i>4</i>Fin de mission</h2>
      <div class="opts col">${FIN_CK.map(([k, l]) => `<label class="opt"><input type="checkbox" data-fck="${k}" ${b.fin[k] ? 'checked' : ''}><span>${esc(l)}</span></label>`).join('')}</div>
      <label class="fld"><span class="lbl">Délai de remise des fichiers</span><div class="unit"><input type="number" inputmode="numeric" min="0" data-f="delai" value="${esc(b.fin.delai || '')}"><span>jours</span></div></label>
      <div class="note">Cette intervention est une <b>inspection visuelle</b> : les images montrent et situent ce qui est visible. Elles ne constituent ni une mesure, ni un diagnostic, ni un avis sur l’état ou la solidité de l’ouvrage.</div></section>
    <section class="card pad"><h2><i>5</i>Signatures</h2>
      <div class="sigs">
        <div class="sigbox"><h3>Le télépilote</h3>
          <label class="fld"><span class="lbl">Nom</span><input data-ov="pilote" value="${esc(bonGet(d, 'pilote'))}"></label>
          <label class="fld"><span class="lbl">Heures d’inspection</span><div class="unit"><input data-b="heures" inputmode="decimal" value="${esc(b.heures ?? '')}" placeholder="${esc(heuresInspection(d))}"><span>h</span></div></label>
          ${sigZone('pilote', b.sigPilote, lock)}</div>
        <div class="sigbox"><h3>Le client</h3>
          <p class="small">${constat ? 'Je confirme la visite décrite ci-dessus. Ce constat ne vaut pas autorisation d’intervention.' : 'Je confirme la réalisation de l’inspection visuelle décrite ci-dessus, aux dates et heures indiquées.'}</p>
          <label class="fld"><span class="lbl">Nom et fonction</span><input data-b="clientSignataire" value="${esc(b.clientSignataire ?? (d.q.contact || ''))}"></label>
          ${sigZone('client', b.sigClient, lock)}</div>
      </div></section>
    <div class="row-btns sticky">${lock ? '<button class="btn" id="b-unlock">Rouvrir le bon (efface la signature du client)</button>' : ''}<button class="btn" id="b-dossier">Dossier complet (PDF)</button><button class="btn primary" id="b-pdf">PDF ${constat ? 'du constat' : 'du bon'} ›</button></div>
    <p class="muted small">Le dossier est enregistré tout seul sur ce téléphone à chaque saisie. « PDF du bon » : l’exemplaire du client. « Dossier complet » : bon + questionnaire + détail du devis, pour tes archives.</p>`;

  const chg = () => { if (!lock) touch(d); };
  $$('[data-ov]', el).forEach(i => i.oninput = () => { b.ov[i.dataset.ov] = i.value; chg(); });
  $$('[data-ovck]', el).forEach(i => i.onchange = () => { b.ov[i.dataset.ovck] = i.checked; chg(); });
  $$('[data-reset]', el).forEach(x => x.onclick = () => { delete b.ov[x.dataset.reset]; chg(); paneBon(d, el); });
  $$('[data-b]', el).forEach(i => i.oninput = () => { b[i.dataset.b] = i.value; chg(); });
  $$('[data-s]', el).forEach(i => i.oninput = () => { b.site[i.dataset.s] = i.value; chg(); lint(i); });
  $$('[data-sck]', el).forEach(i => i.onchange = () => { b.site[i.dataset.sck] = i.checked; chg(); });
  $$('[data-fck]', el).forEach(i => i.onchange = () => { b.fin[i.dataset.fck] = i.checked; chg(); });
  $$('[data-f]', el).forEach(i => i.oninput = () => { b.fin[i.dataset.f] = i.value; chg(); });
  $$('[data-now]', el).forEach(x => x.onclick = () => { if (lock) return; const i = $(`[data-s="${x.dataset.now}"]`, el); i.value = nowHM(); b.site[x.dataset.now] = i.value; chg(); majHeures(); });
  $$('[data-lint]', el).forEach(lint);
  const majHeures = () => { const h = $('[data-b="heures"]', el); if (h) h.placeholder = heuresInspection(d); };
  $$('[data-s="arrivee"],[data-s="depart"]', el).forEach(i => i.addEventListener('input', majHeures));

  const drawUnits = () => {
    $('#units', el).innerHTML = b.units.map((u, i) => `<div class="unitcard" data-i="${i}">
      <div class="uhead"><b>${i + 1}</b><input data-u="repere" value="${esc(u.repere)}" placeholder="Repère, volume" data-lint>${!lock ? `<button type="button" class="link red" data-del="${i}" aria-label="Supprimer la ligne">✕</button>` : ''}</div>
      <div class="ugrid">
        <label><span class="lbl">Matériau</span><select data-u="materiau"><option value=""></option>${MATERIAUX_BON.map(m => `<option ${u.materiau === m ? 'selected' : ''}>${m}</option>`).join('')}</select></label>
        <label><span class="lbl">Début <button type="button" class="link small" data-unow="debut">maint.</button></span><input type="time" data-u="debut" value="${esc(u.debut)}"></label>
        <label><span class="lbl">Fin <button type="button" class="link small" data-unow="fin">maint.</button></span><input type="time" data-u="fin" value="${esc(u.fin)}"></label>
        <label><span class="lbl">Filmé</span><select data-u="filme">${['', 'en entier', 'en partie', 'non'].map(m => `<option ${u.filme === m ? 'selected' : ''}>${m}</option>`).join('')}</select></label>
        <label class="span2"><span class="lbl">Zones non filmées (où, part estimée)</span><input data-u="zones" value="${esc(u.zones)}" data-lint><span class="lint"></span></label>
        <label><span class="lbl">Nb d’observations</span><input type="number" inputmode="numeric" min="0" data-u="obs" value="${esc(u.obs)}"></label>
      </div></div>`).join('') || '<p class="muted">Aucune ligne : ajoute les unités au fur et à mesure.</p>';
    $$('.unitcard', el).forEach(c => {
      const u = b.units[+c.dataset.i];
      $$('[data-u]', c).forEach(i => i[i.tagName === 'SELECT' ? 'onchange' : 'oninput'] = () => { u[i.dataset.u] = i.value; chg(); if (i.hasAttribute('data-lint')) lint(i); majHeures(); });
      $$('[data-unow]', c).forEach(x => x.onclick = () => { if (lock) return; const i = $(`[data-u="${x.dataset.unow}"]`, c); i.value = nowHM(); u[x.dataset.unow] = i.value; chg(); majHeures(); });
      $$('[data-lint]', c).forEach(lint);
    });
    $$('[data-del]', el).forEach(x => x.onclick = () => { if (confirm('Supprimer cette ligne ?')) { b.units.splice(+x.dataset.del, 1); chg(); drawUnits(); } });
    if (lock) $$('#units input, #units select', el).forEach(i => i.disabled = true);
  };
  drawUnits();
  $('#u-add').onclick = () => { if (lock) return; b.units.push({repere: '', materiau: '', debut: '', fin: '', filme: '', zones: '', obs: ''}); chg(); drawUnits(); $$('.unitcard input', el).slice(-6)[0]?.focus(); };
  if ($('#u-regen')) $('#u-regen').onclick = () => { if (!b.units.some(u => u.debut || u.filme || u.zones) || confirm('Remplacer les lignes déjà remplies ?')) { b.units = unitesDefaut(d); chg(); drawUnits(); } };

  $$('[data-sig]', el).forEach(x => x.onclick = () => signer(x.dataset.sig === 'client' ? 'Signature du client' : 'Signature du télépilote', img => {
    if (x.dataset.sig === 'client') {
      if (!b.sigPilote) { toast('Le télépilote signe d’abord.'); return; }
      b.ov = Object.assign({}, bonPre(d), b.ov); d.calc = {manuel: !!d.calc.manuel, v: JSON.parse(JSON.stringify(calcV(d)))};
      const f = fais(d);
      b.mode = f.executable ? 'intervention' : 'constat';
      b.faisSign = {niveau: f.niveau, bloquants: f.bloquants.map(r => r.t), at: Date.now()};
      b.sigClient = {img, at: Date.now()}; b.signe = true;
    } else b.sigPilote = {img, at: Date.now()};
    touch(d); save(true); paneBon(d, el);
  }));
  $$('[data-sigclear]', el).forEach(x => x.onclick = () => { b[x.dataset.sigclear === 'client' ? 'sigClient' : 'sigPilote'] = null; touch(d); paneBon(d, el); });
  if ($('#b-unlock')) $('#b-unlock').onclick = () => { if (confirm('Rouvrir le bon ? La signature du client sera effacée et devra être refaite.')) { b.sigClient = null; b.signe = false; delete b.mode; delete b.faisSign; const pr = bonPre(d); Object.keys(b.ov).forEach(k => { if (b.ov[k] === pr[k]) delete b.ov[k]; }); touch(d); save(true); paneBon(d, el); } };
  $('#b-pdf').onclick = () => {
    const bad = []; $$('[data-lint]', el).forEach(i => bad.push(...motsInterdits(i.value)));
    if (bad.length && !confirm(`Mots à éviter dans le bon : ${[...new Set(bad)].join(', ')}.\nCréer le PDF quand même ?`)) return;
    fairePDF([htmlBon(d)], `${constat ? 'Constat' : 'Bon'}-${b.num}-${d.q.client || 'client'}`, constat ? 'Constat de visite' : 'Bon d’intervention');
  };
  $('#b-dossier').onclick = () => fairePDF([htmlBon(d), htmlQuestionnaire(d), htmlDevis(d)], `Dossier-${nomDossier(d)}`, 'Dossier complet');
  if (lock) $$('#pane input, #pane textarea, #pane select', document).forEach(i => i.disabled = true);
}
function lint(i) {
  const w = motsInterdits(i.value), s = i.parentElement.querySelector('.lint') || i.closest('label')?.querySelector('.lint');
  i.classList.toggle('lintbad', !!w.length);
  if (s) s.textContent = w.length ? `À éviter : ${w.join(', ')}. Montrer et situer (« zone sombre à 2 m, paroi nord »), sans qualifier.` : '';
}
function sigZone(who, sig, lock) {
  if (sig) return `<div class="sigimg"><img src="${sig.img}" alt="Signature"><small>Signé le ${new Date(sig.at).toLocaleString('fr-FR', {dateStyle: 'short', timeStyle: 'short'})}</small>${!lock ? `<button type="button" class="link small" data-sigclear="${who}">Effacer</button>` : ''}</div>`;
  const attente = who === 'client' && !(dossierCourant && dossierCourant.bon.sigPilote);
  return `<button type="button" class="btn sigbtn" data-sig="${who}" ${lock || attente ? 'disabled' : ''}>✍️ ${who === 'client' ? 'Faire signer le client' : 'Signer (télépilote)'}</button>${attente && !lock ? '<div class="sig-hint">Le télépilote signe d’abord.</div>' : ''}`;
}

/* ---------- pavé de signature ---------- */
function signer(titre, done) {
  const m = $('#sigmodal'); m.hidden = false; $('#sig-title').textContent = titre;
  document.body.classList.add('noscroll');
  const c = $('#sigcanvas'), ctx = c.getContext('2d'), r = window.devicePixelRatio || 1;
  const fit = () => { const w = c.clientWidth, h = c.clientHeight; c.width = w * r; c.height = h * r; ctx.setTransform(r, 0, 0, r, 0, 0); ctx.lineWidth = 2.6; ctx.lineCap = ctx.lineJoin = 'round'; ctx.strokeStyle = '#1d2a44'; };
  fit(); let drawing = false, vide = true, last = null;
  const pos = e => { const b = c.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  c.onpointerdown = e => { e.preventDefault(); c.setPointerCapture(e.pointerId); drawing = true; last = pos(e); ctx.beginPath(); ctx.arc(last[0], last[1], 1.2, 0, 7); ctx.fillStyle = '#1d2a44'; ctx.fill(); vide = false; };
  c.onpointermove = e => { if (!drawing) return; e.preventDefault(); const p = pos(e); ctx.beginPath(); ctx.moveTo(last[0], last[1]); ctx.lineTo(p[0], p[1]); ctx.stroke(); last = p; };
  c.onpointerup = c.onpointercancel = () => drawing = false;
  const close = () => { m.hidden = true; document.body.classList.remove('noscroll'); removeEventListener('resize', onR); };
  const onR = () => { fit(); vide = true; }; addEventListener('resize', onR);
  $('#sig-clear').onclick = () => { ctx.clearRect(0, 0, c.width, c.height); vide = true; };
  $('#sig-cancel').onclick = close;
  $('#sig-ok').onclick = () => {
    if (vide) { toast('Signe dans le cadre.'); return; }
    const out = document.createElement('canvas'), W = 600, H = Math.round(600 * c.height / c.width);
    out.width = W; out.height = H; out.getContext('2d').drawImage(c, 0, 0, W, H);
    close(); done(out.toDataURL('image/png'));
  };
}

/* ---------- PDF : fabriqué dans le téléphone (html2canvas + jsPDF, hors ligne) ----------
   L'impression ne marche pas dans une appli installée sur l'écran d'accueil d'un iPhone :
   on fabrique donc un vrai fichier PDF, puis on ouvre le menu Partager. */
const libs = {};
function charger(src) { return libs[src] || (libs[src] = new Promise((ok, ko) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { delete libs[src]; ko(); }; document.head.appendChild(s); })); }
async function pagesDe(html, pdf, premier) {
  const wrap = document.createElement('div'); wrap.className = 'pdfwrap'; wrap.innerHTML = html; document.body.appendChild(wrap);
  try {
    await Promise.all($$('img', wrap).map(i => i.complete ? 0 : new Promise(r => i.onload = i.onerror = r)));
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    const W = wrap.offsetWidth, H = wrap.scrollHeight, mmW = 188, pageH = Math.floor(279 * W / mmW), top0 = wrap.getBoundingClientRect().top;
    const coupes = [...new Set($$('.psec, .psig, .pfoot, tr, .pnote, .pbox', wrap).map(e => Math.round(e.getBoundingClientRect().top - top0)))].filter(y => y > 0).sort((a, b) => a - b);
    const scale = 2, canvas = await html2canvas(wrap, {scale, backgroundColor: '#ffffff', logging: false, windowWidth: W});
    let y = 0, n = 0;
    while (y < H - 2) {
      let fin = Math.min(H, y + pageH);
      if (fin < H) { const c = coupes.filter(v => v - 4 > y + 40 && v <= fin).pop(); if (c) fin = c - 4; }
      const h = fin - y, part = document.createElement('canvas'); part.width = W * scale; part.height = h * scale;
      const ctx = part.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, part.width, part.height);
      ctx.drawImage(canvas, 0, y * scale, W * scale, h * scale, 0, 0, W * scale, h * scale);
      if (!(premier && n === 0)) pdf.addPage();
      pdf.addImage(part.toDataURL('image/jpeg', 0.9), 'JPEG', 12, 9, mmW, h * mmW / W);
      y = fin; n++;
    }
  } finally { wrap.remove(); }
}
async function fairePDF(docs, nom, titre) {
  toast('Création du PDF…', 20000);
  try {
    await charger('lib/html2canvas.min.js'); await charger('lib/jspdf.umd.min.js');
    const pdf = new window.jspdf.jsPDF({unit: 'mm', format: 'a4', compress: true});
    for (let i = 0; i < docs.length; i++) await pagesDe(docs[i], pdf, i === 0);
    const fichier = nom.replace(/[^\p{L}\p{N}-]+/gu, '-').replace(/-+/g, '-') + '.pdf';
    const blob = pdf.output('blob');
    $('#toast').hidden = true;
    proposerPDF(new File([blob], fichier, {type: 'application/pdf'}), titre);
  } catch (e) { console.error(e); toast('Création du PDF impossible : ' + (e && e.message || e), 6000); }
}
function proposerPDF(file, titre) {
  const m = $('#pdfready'); m.hidden = false; $('#pdf-title').textContent = titre + ' prêt';
  $('#pdf-sub').textContent = file.name + ' · enregistre-le dans Fichiers, envoie-le par Mail ou Messages.';
  $('#pdf-close').onclick = () => m.hidden = true;
  $('#pdf-share').onclick = async () => {
    try {
      if (navigator.canShare && navigator.canShare({files: [file]})) { await navigator.share({files: [file], title: file.name}); m.hidden = true; return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000); m.hidden = true;
  };
}
function htmlDevis(d) {
  const r = calcul(d), sec = SECTEURS[d.secteur], soc = esc(S.reglages.societe || '[NOM DE LA SOCIÉTÉ]'), t = trajet(d.q), v = fais(d);
  return `<section class="pp"><div class="ptop"><div><div class="ptag">${soc} · DÉTAIL DU DEVIS · USAGE INTERNE</div><h1>Détail du devis</h1></div><div class="pnum">${esc(d.q.client || '')}<br>${esc(sec.nom)} · ${frDate(today())}</div></div>
    <div class="pnote pv-${v.niveau}"><b>${VERDICT[v.niveau][0]}</b>${v.raisons.filter(x => x.n !== 'ok').map(x => '<br>· ' + esc(x.t)).join('')}</div>
    ${t ? `<div class="psec"><h2><i>→</i>Déplacement</h2>${esc(S.reglages.departVille || 'ton point de départ')} → ${esc(d.q.ville || '')} : ${t.km} km, ${hm(t.min)} aller (${t.saisi ? 'saisi' : 'estimation'}). ${t.inclus ? 'Inclus dans le forfait.' : `Facturé : 2 × (${t.km} − ${t.kmInclus}) = ${t.kmFact} km × 0,60 € = ${eur(t.montant)} HT.`}</div>` : ''}
    ${htmlContexte(d)}
    <div class="psec"><h2><i>€</i>Lignes du devis</h2><table class="dv">${r.lines.map(([l, x]) => `<tr><td>${esc(l)}</td><td class="r">${x < 0 ? '− ' : ''}${eur(Math.abs(x))}</td></tr>`).join('')}
      <tr class="sum"><td>Total HT</td><td class="r">${eur(r.total)}</td></tr><tr><td>TVA 20 %</td><td class="r">${eur(r.total * TVA)}</td></tr><tr class="sum"><td>Total TTC</td><td class="r">${eur(r.total * (1 + TVA))}</td></tr></table>
      <div class="pchk">${r.stats.map(([a, b]) => `<div>${esc(a)} : <b>${esc(b)}</b></div>`).join('')}</div></div>
    <div class="pfoot"><span>Outil interne · ne pas transmettre la grille au client</span><span>Devis · Multinnov Stereo 3</span></div></section>`;
}
const nomDossier = d => (d.q.client || 'client') + (d.bon.num ? '-' + d.bon.num : '');
const cb = v => `<span class="c${v ? ' x' : ''}"></span>`;
function htmlBon(d) {
  const b = d.bon, g = k => esc(bonGet(d, k)), soc = esc(S.reglages.societe || '[NOM DE LA SOCIÉTÉ]');
  const rows = b.units.length ? b.units : [{}, {}, {}], fv = fais(d);
  const constat = b.signe ? b.mode === 'constat' : !fv.executable;
  const motifs = b.signe && b.faisSign ? b.faisSign.bloquants : fv.bloquants.map(r => r.t);
  return `<section class="pp">
    <div class="ptop"><div><div class="ptag">${soc} · INSPECTION INTÉRIEURE PAR DRONE</div><h1>${constat ? 'Constat de visite' : "Bon d'intervention"}</h1></div>
      <div class="pnum"><b>N° ${esc(b.num)}</b><br>Devis n° ${esc(b.devis || '—')}<br>Date : ${frDate(b.date)}</div></div>
    ${constat ? `<div class="pnote pv-bad"><b>Ce document ne vaut pas autorisation d’intervention.</b>${motifs.length ? ' Conditions non remplies : ' + motifs.map(esc).join(' · ') : ''}</div>` : ''}
    ${b.signe && !b.mode && !fv.executable ? `<div class="pnote pv-bad"><b>Signé avant le contrôle de faisabilité.</b> En l’état : ${fv.bloquants.map(r => esc(r.t)).join(' · ')}</div>` : ''}
    <div class="psec ppre"><h2><i>1</i>Le client et la mission</h2>
      <div class="pg2">${BON_HAUT.map(([k, l]) => `<div class="pf"><b>${esc(l)}</b><span>${g(k) || '&nbsp;'}</span></div>`).join('')}</div>
      <div class="pf"><b>Offre commandée</b><span class="pc">${OFFRES.map(([k, l]) => cb(bonGet(d, k)) + esc(l)).join(' ')}</span></div>
      <div class="pf"><b>Préparation annoncée</b><span class="pc">${PREPA.map(([k, l]) => cb(bonGet(d, k)) + esc(l)).join(' ')}</span></div></div>
    <div class="psec"><h2><i>2</i>Sur place</h2>
      <div class="pg2"><div class="pf"><b>Arrivée</b><span>${esc(b.site.arrivee || '')}</span><b>Départ</b><span>${esc(b.site.depart || '')}</span></div>
        <div class="pf"><b>Personne présente à l'ouverture</b><span>${esc(b.site.presente || '')}</span></div></div>
      <div class="pchk">${SITE_CK.map(([k, l]) => `<div>${cb(b.site[k])}${esc(l)}${k === 'air' && b.site.airVal ? ' : ' + esc(b.site.airVal) : ''}</div>`).join('')}</div>
      <div class="pf"><b>Écart ou réserve</b><span>${esc(b.site.ecart || '')}</span></div></div>
    <div class="psec"><h2><i>3</i>Les unités inspectées</h2>
      <table><thead><tr><th>#</th><th style="width:30%">Ouvrage (repère, volume)</th><th>Matériau</th><th>Début – fin</th><th>Filmé</th><th>Zones non filmées</th><th>Nb d'obs.</th></tr></thead>
      <tbody>${rows.map((u, i) => `<tr><td class="n">${i + 1}</td><td>${esc(u.repere || '')}</td><td>${esc(u.materiau || '')}</td><td>${u.debut || u.fin ? esc((u.debut || '') + ' – ' + (u.fin || '')) : ''}</td><td>${esc(u.filme || '')}</td><td>${esc(u.zones || '')}</td><td>${esc(u.obs || '')}</td></tr>`).join('')}</tbody></table></div>
    <div class="psec nobreak"><h2><i>4</i>Fin de mission</h2>
      <div class="pchk">${FIN_CK.map(([k, l]) => `<div>${cb(b.fin[k])}${esc(l)}${k === 'lien' ? ` sous ${esc(b.fin.delai || '……')} jours` : ''}</div>`).join('')}</div>
      <div class="pnote">Cette intervention est une <b>inspection visuelle</b> : les images montrent et situent ce qui est visible. Elles ne constituent ni une mesure, ni un diagnostic, ni un avis sur l'état ou la solidité de l'ouvrage.</div></div>
    <div class="psig nobreak">
      <div class="pbox"><h3>Le client</h3><div>${constat ? 'Je confirme la visite décrite ci-dessus. Ce constat ne vaut pas autorisation d’intervention.' : "Je confirme la réalisation de l'inspection visuelle décrite ci-dessus, aux dates et heures indiquées."}</div>
        <div class="pf"><b>Nom et fonction</b><span>${esc(b.clientSignataire ?? (d.q.contact || ''))}</span></div>
        ${b.sigClient ? `<img src="${b.sigClient.img}" alt="">` : ''}<div class="ps">Signé le ${b.sigClient ? new Date(b.sigClient.at).toLocaleString('fr-FR', {dateStyle: 'short', timeStyle: 'short'}) : '……'}</div></div>
      <div class="pbox"><h3>Le télépilote</h3><div class="pf"><b>Nom</b><span>${g('pilote')}</span></div>
        <div class="pf"><b>Heures d'inspection</b><span>${esc(b.heures || heuresInspection(d))} h</span></div>
        ${b.sigPilote ? `<img src="${b.sigPilote.img}" alt="">` : ''}<div class="ps">Signature</div></div></div>
    <div class="pfoot"><span>Exemplaire client · Copie conservée : carnet d'expérience</span><span>${constat ? 'Constat de visite' : "Bon d'intervention"} · Multinnov Stereo 3</span></div>
  </section>`;
}
function htmlQuestionnaire(d) {
  const sec = SECTEURS[d.secteur], q = d.q, soc = esc(S.reglages.societe || '[NOM DE LA SOCIÉTÉ]');
  const val = f => {
    const v = q[f.id];
    if (f.type === 'qty') return sec.items.filter(o => n0((v || {})[o.id])).map(o => `${n0(v[o.id])} × ${esc(o.nm)}`).join('<br>');
    if (f.type === 'dims') return v && (v.l || v.h) ? `${esc(v.l || '?')} × ${esc(v.h || '?')} cm` : '';
    const nt = q[f.id + '__note'] ? `<div class="pnt">Précision : ${esc(q[f.id + '__note'])}</div>` : '';
    if (Array.isArray(v)) return esc(v.join(', ')) + nt;
    return (v !== undefined && v !== '' ? esc(v) + (f.u ? ' ' + esc(f.u) : '') : '') + nt;
  };
  return `<section class="pp pq"><div class="ptop"><div><div class="ptag">${soc} · QUESTIONNAIRE · ${esc(sec.nom.toUpperCase())}</div><h1>Préparons votre devis</h1></div><div class="pnum">Rempli le ${frDate(today())}</div></div>
    ${(() => { const v = fais(d); return `<div class="pnote pv-${v.niveau}"><b>${VERDICT[v.niveau][0]}</b>${v.raisons.filter(r => r.n !== 'ok').map(r => '<br>· ' + esc(r.t)).join('')}</div>`; })()}
    ${sec.sections.map((s, i) => `<div class="psec"><h2><i>${i < 2 ? '!' : i - 1}</i>${esc(s.t)}</h2><table class="qa">${s.f.filter(f => !f.show || f.show(q)).map(f => `<tr><th>${esc(f.l)}</th><td>${val(f) || '<span class="vide">—</span>'}</td></tr>`).join('')}</table></div>`).join('')}
    <div class="pfoot"><span>${esc(S.reglages.email || '')}</span><span>Questionnaire · Multinnov Stereo 3</span></div></section>`;
}

/* ---------- démarrage ---------- */
route();
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
