'use strict';
/* BI (Terrain) — prospects : fiche, découverte réelle en 6 étapes, besoins choisis à la main,
   aide à l'argumentaire, puis un ou plusieurs dossiers créés depuis la fiche.
   Tout reste sur l'appareil. Chargé avant app.js ; les fonctions servent une fois app.js chargé.
   Provenance toujours lisible : « dit par le client » (ses mots), « mon interprétation » (mes notes),
   « suggestion de l'outil » (aide à l'argumentaire), « confirmé techniquement » (questionnaire du dossier). */

const CIBLE_SECTEUR = {cooperative: 'agri', particuliere: 'agri', agro: 'indus', eau: 'indus', industrie: 'indus', fabricant: 'indus', apporteur: 'indus', maritime: 'indus', batiments: 'bat'};
const REPERE_BESOIN = {suivi: 'maintenance', visibilite: 'etat', dossier: 'preuves', temps: 'simplicite', securite: 'securite', partenariat: 'decision'};

/* ---------- modèle ---------- */
function prospectVide() {
  return {id: uid(), type: 'prospect', v: 2, cree: Date.now(), maj: Date.now(), statut: 'identifie',
    entreprise: '', site: '', secteur: 'agri', contacts: [{nom: '', fonction: '', tel: '', email: ''}], voie: '', cp: '', ville: '',
    prochaine: {action: '', date: ''}, historique: [], decouvertes: [],
    besoins: {exprime: '', reel: '', souhaitee: '', prioritaire: '', secondaires: [], justification: '', motivation: '', conditions: '', freins: '', valideClient: false},
    synthese: '', dossiers: []};
}
function decouverteVide() { return {id: uid(), cree: Date.now(), maj: Date.now(), etapes: {}, perso: {}}; }
function journal(p, texte) { p.historique = p.historique || []; p.historique.unshift({at: Date.now(), texte, auto: true}); }
function touchP(p) { p.maj = Date.now(); save(); }

/* Fiches venues de Repère (ancien format) → prospect complet, sans rien perdre. */
function depuisRepere(r) {
  const p = prospectVide(), c = r.contact || {};
  Object.assign(p, {id: r.id, cree: r.cree || Date.now(), statut: 'qualifie', entreprise: c.entreprise || '', secteur: CIBLE_SECTEUR[r.cible?.id] || 'indus',
    contacts: [{nom: c.interlocuteur || '', fonction: '', tel: c.tel || '', email: c.email || ''}], cp: c.cp || '', ville: c.ville || '', repere: r,
    dossiers: r.dossier ? [r.dossier] : []});
  const dc = decouverteVide(); dc.cree = r.cree || Date.now(); dc.source = 'Repère';
  dc.perso.e1 = (r.reponses || []).map(x => ({q: x.q, r: x.r}));
  if ((r.precisions || []).length) dc.perso.e4 = r.precisions.map(x => ({q: x.q, r: x.r}));
  p.decouvertes.push(dc);
  p.besoins.reel = r.besoin?.phrase || '';
  if (REPERE_BESOIN[r.besoin?.cle]) { p.besoins.prioritaire = REPERE_BESOIN[r.besoin.cle]; p.besoins.justification = `Repris de Repère : priorité « ${r.besoin.nom} » confirmée pendant l’échange. À revoir si besoin.`; }
  if (r.suite) p.prochaine.action = r.suite;
  if (r.note) p.historique.push({at: r.cree || Date.now(), texte: r.note});
  journal(p, 'Fiche reçue depuis Repère.');
  return p;
}
function prospects() {
  if (!Array.isArray(S.prospects)) S.prospects = [];
  S.prospects.forEach((p, i) => { if (p && p.type === 'repere-prospect') S.prospects[i] = depuisRepere(p); });
  return S.prospects;
}
const prospect = id => prospects().find(p => p.id === id);
const nomProspect = p => p.entreprise || 'Prospect sans nom';
const dossiersDe = p => (p.dossiers || []).map(dossier).filter(Boolean);
function etatEtape(dc, e) {
  const x = dc.etapes[e.id] || {};
  if (x.etat) return x.etat;
  const rep = Object.values(x.rep || {}).some(v => v && v.trim()) || (dc.perso[e.id] || []).some(y => (y.r || '').trim());
  return rep ? 'ok' : 'approfondir';
}
const motsDe = (dc, eid, qid) => ((dc && dc.etapes[eid] && dc.etapes[eid].rep) || {})[qid] || '';
function premierMot(dc, eid) {
  if (!dc) return '';
  const e = ETAPES.find(x => x.id === eid), x = dc.etapes[eid] || {};
  for (const [qid] of e.q) if ((x.rep || {})[qid]) return x.rep[qid];
  const p = (dc.perso[eid] || []).find(y => y.r); return p ? p.r : '';
}

/* Test de synthèse : outil de contrôle, jamais rempli de force. */
function syntheseAuto(p) {
  const dc = p.decouvertes[p.decouvertes.length - 1], b = p.besoins, bm = besoinMetier(b.prioritaire);
  const t = v => v && v.trim() ? `« ${v.trim().replace(/[.\s]+$/, '')} »` : null;
  const parts = [
    ['résultat recherché', t(b.souhaitee) || t(b.reel)], ['situation ou difficulté', t(premierMot(dc, 'e2')) || t(premierMot(dc, 'e1'))],
    ['conséquence', t(premierMot(dc, 'e3'))], ['besoin prioritaire', bm ? bm.nom.toLowerCase() : null], ['conditions de décision', t(b.conditions)]];
  const v = k => parts.find(x => x[0] === k)[1] || `[${k} : à approfondir]`;
  return {phrase: `Mon client souhaite ${v('résultat recherché')}, parce qu’aujourd’hui ${v('situation ou difficulté')}, ce qui entraîne ${v('conséquence')}. Sa priorité est ${v('besoin prioritaire')}, et il serait prêt à envisager une action si ${v('conditions de décision')}.`,
    manquants: parts.filter(x => !x[1]).map(x => x[0])};
}
function aPreciser(p) {
  const dc = p.decouvertes[p.decouvertes.length - 1], l = [];
  if (dc) ETAPES.forEach(e => { if (etatEtape(dc, e) === 'approfondir') l.push('Étape « ' + e.nom + ' »'); });
  else l.push('Aucune découverte commencée');
  const b = p.besoins;
  [['exprime', 'besoin exprimé'], ['reel', 'besoin réel'], ['souhaitee', 'situation souhaitée'], ['motivation', 'motivation d’achat'], ['conditions', 'conditions de décision'], ['freins', 'freins']]
    .forEach(([k, l2]) => { if (!(b[k] || '').trim()) l.push(l2[0].toUpperCase() + l2.slice(1)); });
  if (!b.prioritaire) l.push('Besoin prioritaire non choisi');
  return l;
}

/* ---------- accueil ---------- */
function lireCodeRepere(txt) {
  const m = String(txt || '').match(/REPERE1:\s*([A-Za-z0-9+/=\s]+)/);
  if (!m) { try { const j = JSON.parse(txt); return j && j.type === 'repere-prospect' ? j : null; } catch (e) { return null; } }
  try { const j = JSON.parse(decodeURIComponent(escape(atob(m[1].replace(/\s+/g, ''))))); return j && j.type === 'repere-prospect' ? j : null; }
  catch (e) { return null; }
}
function prospectsRepereLocaux() {
  try { const l = JSON.parse(localStorage.getItem('repere-prospects-v1') || '[]'); return Array.isArray(l) ? l.filter(p => p && p.type === 'repere-prospect' && !prospects().some(x => x.id === p.id)) : []; }
  catch (e) { return []; }
}
function blocProspects() {
  const l = [...prospects()].sort((a, b) => b.maj - a.maj), loc = prospectsRepereLocaux();
  return `<div class="row-btns"><a class="btn big" href="#/p-nouveau">＋ Nouveau prospect</a><button type="button" class="btn big" id="p-coller">📋 Depuis Repère</button></div>
    ${loc.length ? `<div class="alert info"><span>${loc.length} fiche${loc.length > 1 ? 's' : ''} Repère sur cet appareil.</span><button type="button" class="btn" id="p-locaux">Importer</button></div>` : ''}
    ${l.length ? `<h2 class="sous-titre">Prospects <small>${l.length}</small></h2>
    <div id="plist">${l.map(p => {
      const bm = besoinMetier(p.besoins?.prioritaire), nd = dossiersDe(p).length, pr = p.prochaine || {};
      return `<a class="card dossier prospect" href="#/p/${esc(p.id)}" data-s="${esc((nomProspect(p) + ' ' + (p.ville || '') + ' ' + (p.contacts?.[0]?.nom || '')).toLowerCase())}"><span class="ic">🎯</span><span class="grow"><b>${esc(nomProspect(p))}</b>
        <small>${esc(SECTEURS[p.secteur]?.nom || '')}${p.ville ? ' · ' + esc(p.ville) : ''}${pr.date ? ' · ' + esc(pr.action || 'action') + ' le ' + frDate(pr.date) : ''}</small>
        <span class="chips"><span class="chip">${esc(statutNom(p.statut))}</span>${bm ? `<span class="chip c-ok">Priorité : ${esc(bm.nom)}</span>` : ''}${nd ? `<span class="chip ok">${nd} dossier${nd > 1 ? 's' : ''}</span>` : ''}</span></span><span class="chev">›</span></a>`;
    }).join('')}</div>` : ''}`;
}
function brancherProspects() {
  const b = $('#p-coller'); if (b) b.onclick = collerProspect;
  const lo = $('#p-locaux'); if (lo) lo.onclick = () => { const l = prospectsRepereLocaux(); l.forEach(r => ajouterRepere(r)); toast(`${l.length} fiche${l.length > 1 ? 's' : ''} importée${l.length > 1 ? 's' : ''}`); vueAccueil(); };
}
function ajouterRepere(r) {
  const l = prospects(), i = l.findIndex(x => x.id === r.id);
  if (i >= 0) { toast('Cette fiche Repère est déjà dans BI.'); return l[i]; }
  const p = depuisRepere(r); l.unshift(p); save(true); return p;
}
async function collerProspect() {
  let txt = '';
  try { txt = await navigator.clipboard.readText(); } catch (e) {}
  const r = lireCodeRepere(txt);
  if (r) { const p = ajouterRepere(r); toast('Prospect ajouté'); return go('#/p/' + p.id); }
  feuilleColler(txt);
}
function feuilleColler(txt) {
  main.innerHTML = `<header class="top"><a class="back" href="#/">‹ Accueil</a></header>
    <h1>Fiche Repère</h1>
    <p class="muted">Dans Repère, en fin de découverte, touche « Enregistrer et copier pour BI ». Puis colle ici le texte copié (appui long → Coller), ou choisis le fichier partagé.</p>
    <section class="card pad"><textarea id="p-txt" rows="7" placeholder="Colle ici la fiche copiée dans Repère…">${esc(txt && /REPERE1|Repère/.test(txt) ? txt : '')}</textarea>
      <p class="alert bad" id="p-err" hidden></p>
      <div class="row-btns"><label class="btn">Choisir un fichier<input type="file" id="p-file" accept=".json,application/json" hidden></label><button type="button" class="btn primary" id="p-ok">Ajouter le prospect</button></div></section>`;
  const err = m => { const e = $('#p-err'); e.textContent = m; e.hidden = false; };
  const ok = r => { const p = ajouterRepere(r); go('#/p/' + p.id); };
  $('#p-ok').onclick = () => { const r = lireCodeRepere($('#p-txt').value); if (r) ok(r); else err('Je ne trouve pas de fiche Repère dans ce texte.'); };
  $('#p-file').onchange = e => { const f = e.target.files[0]; if (!f) return; f.text().then(t => { const r = lireCodeRepere(t); if (r) ok(r); else err('Ce fichier n’est pas une fiche prospect Repère.'); }); };
}
function nouveauProspect() { const p = prospectVide(); journal(p, 'Prospect créé.'); prospects().unshift(p); save(true); go(`#/p/${p.id}/fiche`); }

/* ---------- vue prospect ---------- */
const ONGLETS_P = [['fiche', 'Fiche'], ['decouverte', 'Découverte'], ['besoins', 'Besoins'], ['argu', 'Arguments'], ['dossiers', 'Dossiers']];
let etapeVue = 'e1';
function vueProspect(id, tab) {
  const p = prospect(id); if (!p) return vueAccueil();
  tab = ONGLETS_P.some(o => o[0] === tab) ? tab : 'fiche';
  document.title = nomProspect(p) + ' · BI';
  main.innerHTML = `<header class="top"><a class="back" href="#/">‹ Accueil</a><span class="pill">🎯 ${esc(statutNom(p.statut))}</span></header>
    <h1 class="client" id="titre-p">${esc(nomProspect(p))}</h1>
    <nav class="tabs ptabs">${ONGLETS_P.map(([k, l]) => `<a href="#/p/${p.id}/${k}" class="${k === tab ? 'on' : ''}">${l}${k === 'dossiers' && dossiersDe(p).length ? ' ' + dossiersDe(p).length : ''}</a>`).join('')}</nav>
    <div id="ppane"></div>`;
  ({fiche: ongletFiche, decouverte: ongletDecouverte, besoins: ongletBesoins, argu: ongletArgu, dossiers: ongletDossiers}[tab])(p, $('#ppane'));
}
/* liaison générique : data-pk="chemin.vers.valeur" */
function lier(p, el, apres) {
  $$('[data-pk]', el).forEach(i => {
    const ev = i.type === 'checkbox' || i.tagName === 'SELECT' || i.type === 'radio' ? 'onchange' : 'oninput';
    i[ev] = () => {
      const path = i.dataset.pk.split('.'); let o = p; for (const k of path.slice(0, -1)) o = o[k] = o[k] ?? {};
      const k = path[path.length - 1];
      if (i.type === 'checkbox' && i.dataset.multi) { const s = new Set(o[k] || []); i.checked ? s.add(i.value) : s.delete(i.value); o[k] = [...s]; }
      else if (i.type === 'checkbox') o[k] = i.checked;
      else if (i.type === 'radio') { if (i.checked) o[k] = i.value; }
      else o[k] = i.value;
      touchP(p); if (apres) apres(i);
    };
  });
}

function ongletFiche(p, el) {
  const ct = p.contacts && p.contacts.length ? p.contacts : (p.contacts = [{nom: '', fonction: '', tel: '', email: ''}]);
  el.innerHTML = `<section class="card pad"><h2>Identité</h2>
      <label class="fld"><span class="lbl">Entreprise</span><input data-pk="entreprise" value="${esc(p.entreprise)}" placeholder="Cave, société, collectivité…"></label>
      <label class="fld"><span class="lbl">Site ou activité</span><input data-pk="site" value="${esc(p.site)}" placeholder="Site principal, activité"></label>
      <label class="fld"><span class="lbl">Type de client</span><select data-pk="secteur">${Object.entries(SECTEURS).map(([k, s]) => `<option value="${k}" ${k === p.secteur ? 'selected' : ''}>${s.icone} ${s.nom}</option>`).join('')}</select></label>
      <label class="fld"><span class="lbl">N° et voie</span><input data-pk="voie" value="${esc(p.voie)}"></label>
      <div class="fld two"><label><span class="lbl">Code postal</span><input data-pk="cp" inputmode="numeric" maxlength="5" value="${esc(p.cp)}"></label><label><span class="lbl">Commune</span><input data-pk="ville" value="${esc(p.ville)}"></label></div></section>
    <section class="card pad"><h2>Interlocuteurs</h2>
      ${ct.map((c, i) => `<div class="contact">${i ? '<hr>' : ''}
        <div class="fld two"><label><span class="lbl">Nom</span><input data-pk="contacts.${i}.nom" value="${esc(c.nom)}"></label><label><span class="lbl">Fonction</span><input data-pk="contacts.${i}.fonction" value="${esc(c.fonction)}"></label></div>
        <div class="fld two"><label><span class="lbl">Téléphone</span><input type="tel" data-pk="contacts.${i}.tel" value="${esc(c.tel)}"></label><label><span class="lbl">E-mail</span><input type="email" data-pk="contacts.${i}.email" value="${esc(c.email)}"></label></div></div>`).join('')}
      <button type="button" class="btn" id="p-addc">＋ Ajouter un interlocuteur</button></section>
    <section class="card pad"><h2>Suivi</h2>
      <label class="fld"><span class="lbl">Statut <small>Toujours choisi par toi : il n’avance jamais tout seul, sauf « Dossier créé ».</small></span><select id="p-statut">${STATUTS.map(([k, l]) => `<option value="${k}" ${k === p.statut ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <div class="fld two"><label><span class="lbl">Prochaine action</span><select data-pk="prochaine.action"><option value=""></option>${PROCHAINES.map(o => `<option ${o === p.prochaine?.action ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></label>
        <label><span class="lbl">Date</span><input type="date" data-pk="prochaine.date" value="${esc(p.prochaine?.date || '')}"></label></div></section>
    <section class="card pad"><h2>Historique des échanges</h2>
      <div class="fld two"><label><span class="lbl">Date</span><input type="date" id="h-date" value="${today()}"></label><span></span></div>
      <label class="fld"><span class="lbl">Ce qui s’est dit ou fait</span><textarea id="h-txt" rows="2" placeholder="Appel, rendez-vous, envoi…"></textarea></label>
      <button type="button" class="btn" id="h-add">＋ Ajouter à l’historique</button>
      <ul class="histo">${(p.historique || []).map(h => `<li><small>${new Date(h.at).toLocaleDateString('fr-FR')}${h.auto ? ' · automatique' : ''}</small><br>${esc(h.texte)}</li>`).join('') || '<li class="muted">Rien pour l’instant.</li>'}</ul></section>
    <details class="card pad danger"><summary>Autres actions</summary><div class="row-btns"><button class="btn red" id="p-del">Supprimer ce prospect</button></div>
      <p class="muted small">Les dossiers déjà créés sont conservés.</p></details>`;
  lier(p, el, i => { if (i.dataset.pk === 'entreprise') $('#titre-p') && ($('#titre-p').textContent = i.value); });
  $('#p-addc').onclick = () => { p.contacts.push({nom: '', fonction: '', tel: '', email: ''}); touchP(p); ongletFiche(p, el); };
  $('#p-statut').onchange = e => { const avant = p.statut; p.statut = e.target.value; journal(p, `Statut : ${statutNom(avant)} → ${statutNom(p.statut)}.`); touchP(p); vueProspect(p.id, 'fiche'); };
  $('#h-add').onclick = () => { const t = $('#h-txt').value.trim(); if (!t) return; const at = new Date(($('#h-date').value || today()) + 'T12:00').getTime(); p.historique.unshift({at, texte: t}); p.historique.sort((a, b) => b.at - a.at); touchP(p); ongletFiche(p, el); };
  $('#p-del').onclick = () => { const l = prospects(), i = l.indexOf(p); l.splice(i, 1); save(true); go('#/'); toast('Prospect supprimé', 6000, 'Annuler', () => { prospects().splice(i, 0, p); save(true); vueAccueil(); }); };
}

function ongletDecouverte(p, el) {
  if (!p.decouvertes.length) { p.decouvertes.push(decouverteVide()); if (p.statut === 'identifie') { p.statut = 'decouverte'; journal(p, 'Découverte commencée.'); } touchP(p); }
  const dc = p.decouvertes[p.decouvertes.length - 1], cour = etapeVue === 'synth' ? null : ETAPES.find(e => e.id === etapeVue) || ETAPES[0];
  const lab = {ok: 'Renseigné', approfondir: 'À approfondir', sansobjet: 'Sans objet'};
  el.innerHTML = `<p class="muted small">Découverte du ${new Date(dc.cree).toLocaleDateString('fr-FR')}${dc.source ? ' · venue de ' + esc(dc.source) : ''}${p.decouvertes.length > 1 ? ` · ${p.decouvertes.length - 1} précédente${p.decouvertes.length > 2 ? 's' : ''} conservée${p.decouvertes.length > 2 ? 's' : ''}` : ''}. Enregistrée à chaque saisie.</p>
    <div class="etapes">${ETAPES.map((e, i) => { const s = etatEtape(dc, e); return `<button type="button" class="et et-${s}${cour && cour.id === e.id ? ' on' : ''}" data-et="${e.id}"><b>${i + 1}</b>${esc(e.nom)}<small>${lab[s]}</small></button>`; }).join('')}<button type="button" class="et${!cour ? ' on' : ''}" data-et="synth"><b>✓</b>Synthèse<small>${aPreciser(p).length} à préciser</small></button></div>
    ${cour ? `<section class="card pad"><h2>${ETAPES.indexOf(cour) + 1}. ${esc(cour.nom)}</h2><p class="muted small">${esc(cour.but)} Questions pour ${esc((SECTEURS[p.secteur] || {}).nom || '')} (type de client dans la fiche) : saute celles qui ne conviennent pas, ajoute les tiennes.</p>
      ${cour.q.map(([qid, q]) => `<label class="fld"><span class="lbl">${esc(qTexte(q, p.secteur))}</span><textarea rows="2" data-rep="${qid}" placeholder="Ses mots (dit par le client)">${esc(motsDe(dc, cour.id, qid))}</textarea></label>`).join('')}
      ${(dc.perso[cour.id] || []).map((x, i) => `<div class="fld perso"><input data-pq="${i}" value="${esc(x.q)}" placeholder="Ma question"><textarea rows="2" data-pr="${i}" placeholder="Ses mots">${esc(x.r || '')}</textarea></div>`).join('')}
      <button type="button" class="plus" id="d-addq">＋ Ajouter ma question ou une observation</button>
      <label class="fld"><span class="lbl">Mes notes <small>Mon interprétation, distincte de ses mots.</small></span><textarea rows="2" data-notes>${esc((dc.etapes[cour.id] || {}).notes || '')}</textarea></label>
      <label class="fld"><span class="lbl">État de l’étape</span><select data-etat><option value="">Automatique (${lab[etatEtape({...dc, etapes: {...dc.etapes, [cour.id]: {...(dc.etapes[cour.id] || {}), etat: ''}}}, cour)]})</option>${['ok', 'approfondir', 'sansobjet'].map(k => `<option value="${k}" ${(dc.etapes[cour.id] || {}).etat === k ? 'selected' : ''}>${lab[k]}</option>`).join('')}</select></label>
      <div class="row-btns">${ETAPES.indexOf(cour) > 0 ? '<button type="button" class="btn" id="d-prev">‹ Étape précédente</button>' : ''}<button type="button" class="btn primary" id="d-next">${ETAPES.indexOf(cour) < 5 ? 'Étape suivante ›' : 'Voir la synthèse ›'}</button></div></section>`
    : carteSynthese(p)}
    <details class="card pad"><summary>Nouvel échange</summary><p class="muted small">Commence une nouvelle découverte pour un échange ultérieur ; la précédente reste conservée telle quelle.</p><button type="button" class="btn" id="d-new">Commencer une nouvelle découverte</button></details>`;
  $$('[data-et]', el).forEach(b => b.onclick = () => { etapeVue = b.dataset.et; ongletDecouverte(p, el); window.scrollTo(0, 0); });
  if (cour) {
    const st = () => (dc.etapes[cour.id] = dc.etapes[cour.id] || {rep: {}});
    const maj = () => { dc.maj = Date.now(); touchP(p); };
    $$('[data-rep]', el).forEach(t => t.oninput = () => { const s = st(); s.rep = s.rep || {}; s.rep[t.dataset.rep] = t.value; maj(); });
    $$('[data-pq]', el).forEach(t => t.oninput = () => { dc.perso[cour.id][+t.dataset.pq].q = t.value; maj(); });
    $$('[data-pr]', el).forEach(t => t.oninput = () => { dc.perso[cour.id][+t.dataset.pr].r = t.value; maj(); });
    $('[data-notes]', el).oninput = e => { st().notes = e.target.value; maj(); };
    $('[data-etat]', el).onchange = e => { st().etat = e.target.value; maj(); ongletDecouverte(p, el); };
    $('#d-addq').onclick = () => { (dc.perso[cour.id] = dc.perso[cour.id] || []).push({q: '', r: ''}); maj(); ongletDecouverte(p, el); const l = $$('[data-pq]', el); if (l.length) l[l.length - 1].focus(); };
    if ($('#d-prev')) $('#d-prev').onclick = () => { etapeVue = ETAPES[ETAPES.indexOf(cour) - 1].id; ongletDecouverte(p, el); window.scrollTo(0, 0); };
    $('#d-next').onclick = () => { const i = ETAPES.indexOf(cour); etapeVue = i < 5 ? ETAPES[i + 1].id : 'synth'; ongletDecouverte(p, el); window.scrollTo(0, 0); };
  } else brancherSynthese(p, el, () => ongletDecouverte(p, el));
  $('#d-new').onclick = () => { if (!confirm('Commencer une nouvelle découverte ? La précédente reste conservée.')) return; p.decouvertes.push(decouverteVide()); journal(p, 'Nouvelle découverte commencée.'); etapeVue = 'e1'; touchP(p); ongletDecouverte(p, el); };
}

function carteSynthese(p) {
  const s = syntheseAuto(p), dc = p.decouvertes[p.decouvertes.length - 1], b = p.besoins, bm = besoinMetier(b.prioritaire);
  const cinq = [
    ['1. Situation actuelle', premierMot(dc, 'e1'), 'dit'], ['2. Besoins identifiés', [b.reel, b.souhaitee].filter(Boolean).join(' · '), 'note'],
    ['3. Motivations et enjeux', [b.motivation, premierMot(dc, 'e3')].filter(Boolean).join(' · '), 'mixte'], ['4. Besoin prioritaire', bm ? bm.nom + (b.valideClient ? ' (confirmé par le client)' : ' (choisi par moi, à faire confirmer)') : '', 'choix'],
    ['5. Conditions et freins', [b.conditions && 'Conditions : ' + b.conditions, b.freins && 'Freins : ' + b.freins].filter(Boolean).join(' · '), 'note']];
  const ap = aPreciser(p);
  return `<section class="card pad"><h2>Synthèse</h2>
    <table class="kv">${cinq.map(([l, v]) => `<tr><th>${l}</th><td>${v ? esc(v) : '<span class="a-app">À approfondir</span>'}</td></tr>`).join('')}</table>
    <h3>Test de complétude</h3><p class="phrase">${esc(s.phrase).replace(/\[([^\]]+)\]/g, '<span class="a-app">[$1]</span>')}</p>
    <p class="muted small">Outil de contrôle : les blancs orientent tes relances, ils n’empêchent pas d’enregistrer.</p>
    <label class="fld"><span class="lbl">Ma synthèse (modifiable)</span><textarea rows="4" id="s-txt">${esc(p.synthese || '')}</textarea></label>
    <button type="button" class="btn" id="s-auto">Reprendre la phrase générée</button>
    ${ap.length ? `<h3>Points restant à préciser</h3><ul class="small">${ap.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '<p class="alert ok"><span>Découverte complète.</span></p>'}</section>`;
}
function brancherSynthese(p, el, rerender) {
  $('#s-txt', el).oninput = e => { p.synthese = e.target.value; touchP(p); };
  $('#s-auto', el).onclick = () => { p.synthese = syntheseAuto(p).phrase; touchP(p); rerender(); };
}

function ongletBesoins(p, el) {
  const b = p.besoins, sec = p.secteur;
  el.innerHTML = `<section class="card pad"><h2>Ce qu’il demande, ce qu’il cherche</h2>
      <label class="fld"><span class="lbl">Besoin exprimé <small>Dit par le client, avec ses mots.</small></span><textarea rows="2" data-pk="besoins.exprime" placeholder="« Je voudrais faire inspecter mes cuves. »">${esc(b.exprime)}</textarea></label>
      <label class="fld"><span class="lbl">Besoin réel <small>Ma reformulation du résultat qu’il cherche.</small></span><textarea rows="2" data-pk="besoins.reel">${esc(b.reel)}</textarea></label>
      <label class="fld"><span class="lbl">Situation souhaitée <small>Où il veut arriver.</small></span><textarea rows="2" data-pk="besoins.souhaitee">${esc(b.souhaitee)}</textarea></label></section>
    <section class="card pad"><h2>Besoin prioritaire <small class="muted">choisi par toi, un seul</small></h2>
      <p class="muted small">L’application ne choisit rien. Les familles aident à structurer, elles ne forment pas une échelle.</p>
      <div class="opts col">${BESOINS_METIER.map(m => `<label class="opt wide"><input type="radio" name="prio" value="${m.id}" data-pk="besoins.prioritaire" ${b.prioritaire === m.id ? 'checked' : ''}><span><b>${esc(m.nom)}</b><small>${m.fam.map(f => FAMILLES[f][0]).join(' · ')} — ${esc(m.def)} Ex. : ${esc(m.ex[sec] || m.ex.indus)}</small></span></label>`).join('')}</div>
      <label class="opt"><input type="checkbox" data-pk="besoins.valideClient" ${b.valideClient ? 'checked' : ''}><span>Le client a confirmé cette priorité</span></label>
      <label class="fld"><span class="lbl">Pourquoi cette priorité <small>Mes notes.</small></span><textarea rows="2" data-pk="besoins.justification">${esc(b.justification)}</textarea></label></section>
    <section class="card pad"><h2>Besoins secondaires</h2><div class="opts">${BESOINS_METIER.map(m => `<label class="opt"><input type="checkbox" data-multi="1" value="${m.id}" data-pk="besoins.secondaires" ${(b.secondaires || []).includes(m.id) ? 'checked' : ''}><span>${esc(m.nom)}</span></label>`).join('')}</div></section>
    <section class="card pad"><h2>Ce qui peut le décider</h2>
      <p class="muted small">La priorité n’est pas forcément ce qui déclenche l’achat. Un « oui » poli n’est ni une intention ni une commande.</p>
      <label class="fld"><span class="lbl">Motivation d’achat <small>Pourquoi il aurait intérêt à agir.</small></span><textarea rows="2" data-pk="besoins.motivation">${esc(b.motivation)}</textarea></label>
      <label class="fld"><span class="lbl">Conditions de décision <small>Ce qui doit être réuni pour qu’il décide.</small></span><textarea rows="2" data-pk="besoins.conditions">${esc(b.conditions)}</textarea></label>
      <label class="fld"><span class="lbl">Freins <small>Ce qui le retient d’agir maintenant.</small></span><textarea rows="2" data-pk="besoins.freins">${esc(b.freins)}</textarea></label></section>
    ${carteSynthese(p)}`;
  lier(p, el, i => {
    if (i.dataset.pk === 'besoins.prioritaire') { journal(p, 'Besoin prioritaire choisi : ' + besoinMetier(i.value).nom + '.'); const ord = STATUTS.map(s => s[0]); if (ord.indexOf(p.statut) < ord.indexOf('priorite')) p.statut = 'priorite'; save(); }
    if (i.dataset.pk === 'besoins.secondaires' && i.checked && i.value === b.prioritaire) toast('C’est déjà le besoin prioritaire.');
  });
  brancherSynthese(p, el, () => ongletBesoins(p, el));
}

function ongletArgu(p, el) {
  const b = p.besoins, m = besoinMetier(b.prioritaire), a = m && ARGUMENTS[m.id], dc = p.decouvertes[p.decouvertes.length - 1];
  if (!a) { el.innerHTML = `<div class="empty"><p><b>Choisis d’abord le besoin prioritaire.</b></p><p>L’aide part de ce que le client cherche à résoudre, pas du drone.</p><a class="btn primary" href="#/p/${p.id}/besoins">Onglet Besoins ›</a></div>`; return; }
  const dits = dc ? ['e2', 'e3'].flatMap(eid => [...ETAPES.find(e => e.id === eid).q.map(([qid]) => motsDe(dc, eid, qid)), ...(dc.perso[eid] || []).map(x => x.r)]).filter(Boolean) : [];
  const notes = dc ? ['e2', 'e3'].map(eid => (dc.etapes[eid] || {}).notes).filter(Boolean) : [];
  const auj = premierMot(dc, 'e1');
  const ap = aPreciser(p).filter(x => /Motivation|Conditions|Freins|prioritaire/.test(x));
  el.innerHTML = `<p class="alert info"><span>Suggestions de l’outil, à adapter : tu restes maître de l’argumentaire et de la décision. Aucun gain chiffré, aucune référence inventée.</span></p>
    <section class="card pad argu"><h2>${esc(m.nom)}</h2>
      <h3>A. Je reformule</h3><p class="phrase">« Si je résume${auj ? ` : aujourd’hui, ${esc(auj.replace(/[.\s]+$/, ''))}` : ''}. Ce qui compte pour vous, c’est ${esc((b.souhaitee || b.reel || m.def).replace(/[.\s]+$/, '').replace(/^./, c => c.toLowerCase()))}. C’est bien votre priorité ? »</p>
      <h3>B. Enjeux connus</h3>${dits.length ? `<p class="small"><b>Dit par le client :</b></p><ul>${dits.map(x => `<li>« ${esc(x)} »</li>`).join('')}</ul>` : '<p class="a-app">Aucune conséquence notée : à approfondir (étape 3).</p>'}${notes.length ? `<p class="small"><b>Mes hypothèses :</b> ${notes.map(esc).join(' · ')}</p>` : ''}
      <h3>C. Bénéfice recherché</h3><p>${esc(a.benefice)} <i>À vérifier avec lui.</i></p>
      <h3>D. Preuves que je peux réellement apporter</h3><ul>${a.preuves.map(k => `<li>${esc(PREUVES[k])}</li>`).join('')}</ul>
      <h3>E. Proposition compatible et limites</h3><p>${esc(a.proposition)}</p><p class="small"><b>Ce que je ne promets pas :</b> ${esc(a.limites)}</p>
      <h3>F. Angle pour ce secteur</h3><p>${esc(a.angles[p.secteur] || a.angles.indus)}</p>
      ${(b.secondaires || []).filter(x => x !== m.id && ARGUMENTS[x]).length ? `<p class="small"><b>Besoins secondaires :</b> ${(b.secondaires || []).filter(x => x !== m.id && ARGUMENTS[x]).map(x => esc(besoinMetier(x).nom) + ' — ' + esc(ARGUMENTS[x].benefice)).join(' · ')}</p>` : ''}
      <h3>G. Objections possibles</h3>${a.objections.map(([q, r]) => `<details class="corr"><summary>${esc(q)}</summary><p>${esc(r)}</p></details>`).join('')}
      <h3>H. Ce qui peut le décider</h3><table class="kv"><tr><th>Motivation</th><td>${b.motivation ? esc(b.motivation) : '<span class="a-app">À approfondir</span>'}</td></tr><tr><th>Conditions</th><td>${b.conditions ? esc(b.conditions) : '<span class="a-app">À approfondir</span>'}</td></tr><tr><th>Freins</th><td>${b.freins ? esc(b.freins) : '<span class="a-app">À approfondir</span>'}</td></tr></table>
      ${ap.length ? `<p class="small">À préciser avant de conclure : ${ap.map(esc).join(', ')}.</p>` : ''}
      <h3>I. Question de validation</h3><p class="phrase">« ${esc(a.validation)} »</p>
      <h3>Prochaine action</h3><div class="fld two"><label><select data-pk="prochaine.action"><option value=""></option>${PROCHAINES.map(o => `<option ${o === p.prochaine?.action ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></label><label><input type="date" data-pk="prochaine.date" value="${esc(p.prochaine?.date || '')}"></label></div></section>`;
  lier(p, el);
}

function ongletDossiers(p, el) {
  const ds = dossiersDe(p);
  el.innerHTML = `<section class="card pad"><h2>Créer un dossier à partir de ce prospect</h2>
      <p class="muted small">Ouvre un dossier technique (questionnaire, devis, bon). Ce n’est ni un devis accepté ni une mission commandée. Le contexte commercial est joint, daté ; seuls les champs fiables du questionnaire sont préremplis, marqués « à confirmer ».</p>
      <label class="fld"><span class="lbl">Type de dossier</span><select id="pd-sec">${Object.entries(SECTEURS).map(([k, s]) => `<option value="${k}" ${k === p.secteur ? 'selected' : ''}>${s.icone} ${s.nom}</option>`).join('')}</select></label>
      <button type="button" class="btn primary big" id="pd-creer">Créer le dossier</button></section>
    <h2 class="sous-titre">Dossiers de ce prospect <small>${ds.length}</small></h2>
    ${ds.map(d => { const v = fais(d).niveau; return `<a class="card dossier" href="#/d/${d.id}/q"><span class="ic">${SECTEURS[d.secteur].icone}</span><span class="grow"><b>${esc(d.q.client || nomProspect(p))}</b><small>${esc(SECTEURS[d.secteur].nom)} · créé le ${new Date(d.cree).toLocaleDateString('fr-FR')}</small><span class="chips"><span class="chip c-${v}">${VERDICT[v][1]} ${VERDICT[v][0]}</span>${d.bon.signe ? '<span class="chip ok">Bon signé</span>' : ''}</span></span><span class="chev">›</span></a>`; }).join('') || '<p class="muted">Aucun dossier pour l’instant.</p>'}`;
  $('#pd-creer').onclick = () => {
    const sec = $('#pd-sec').value, ouvert = ds.find(d => d.secteur === sec && !d.bon.signe);
    if (ouvert && !confirm(`Un dossier ${SECTEURS[sec].nom.toLowerCase()} est déjà ouvert pour ce prospect (créé le ${new Date(ouvert.cree).toLocaleDateString('fr-FR')}). En créer un autre ?`)) return;
    creerDossierProspect(p, sec);
  };
}

/* ---------- prospect → dossier ---------- */
function creerDossierProspect(p, secteur) {
  let d;
  try {
    d = nouveau(secteur);
    const q = d.q, c = (p.contacts || [])[0] || {}, src = {};
    const mettre = (k, v) => { if (v) { q[k] = v; src[k] = 1; } };
    mettre('client', p.entreprise);
    mettre('contact', [c.nom, c.fonction].filter(Boolean).join(', '));
    mettre('tel', c.tel); mettre('email', c.email);
    if (p.voie) q.voie = p.voie;
    if (/^\d{5}$/.test(p.cp || '')) q.cp = p.cp;
    if (p.ville) q.ville = p.ville;
    if (q.voie || q.cp || q.ville) { q.adresse = [q.voie, [q.cp, q.ville].filter(Boolean).join(' ')].filter(Boolean).join(', '); src.adresse = 1; }
    q.__src = src;
    d.prospectId = p.id;
    d.contexte = {le: Date.now(), entreprise: p.entreprise, statut: p.statut, besoins: JSON.parse(JSON.stringify(p.besoins)),
      synthese: p.synthese || syntheseAuto(p).phrase, aPreciser: aPreciser(p), decouverte: JSON.parse(JSON.stringify(p.decouvertes[p.decouvertes.length - 1] || null))};
    p.dossiers = [...new Set([...(p.dossiers || []), d.id])];
    journal(p, `Dossier créé : ${SECTEURS[secteur].nom}.`);
    const ord = STATUTS.map(s => s[0]); if (ord.indexOf(p.statut) < ord.indexOf('dossier')) p.statut = 'dossier';
    touchP(p); save(true);
  } catch (e) {
    if (d) { S.dossiers = S.dossiers.filter(x => x.id !== d.id); save(true); }
    toast('Création du dossier impossible : rien n’a été modifié.', 5000); return;
  }
  const fin = () => go(`#/d/${d.id}/q`), q = d.q;
  if (q.cp && typeof chargerCommunes === 'function') chargerCommunes().then(() => {
    const l = communesDe(q.cp);
    if (!l.some(x => x[0] === q.ville)) q.ville = l.length === 1 ? l[0][0] : ((l.find(x => x[0].toLowerCase() === String(q.ville || '').toLowerCase()) || [''])[0]);
    q.adresse = [q.voie, [q.cp, q.ville].filter(Boolean).join(' ')].filter(Boolean).join(', ');
    q.trajetEst = q.ville ? estimerTrajet(q.cp, q.ville) : null;
    if (q.trajetEst) q.route = routeDepuis(q.trajetEst.min);
    save(true); fin();
  }).catch(fin); else fin();
}

/* ---------- côté dossier : contexte commercial ---------- */
function lignesBesoins(b) {
  const m = besoinMetier(b.prioritaire);
  return [['Besoin prioritaire', m ? m.nom + (b.valideClient ? ' (confirmé par le client)' : ' (à faire confirmer)') : ''], ['Besoins secondaires', (b.secondaires || []).map(x => besoinMetier(x)?.nom).filter(Boolean).join(', ')],
    ['Besoin exprimé', b.exprime], ['Besoin réel', b.reel], ['Situation souhaitée', b.souhaitee], ['Motivation d’achat', b.motivation], ['Conditions de décision', b.conditions], ['Freins', b.freins]].filter(x => x[1]);
}
function carteContexte(d) {
  if (d.contexte) {
    const c = d.contexte, p = prospect(d.prospectId), dc = c.decouverte;
    const reps = dc ? ETAPES.flatMap(e => [...e.q.map(([qid, q]) => [qTexte(q, d.secteur), motsDe(dc, e.id, qid)]), ...(dc.perso[e.id] || []).map(x => [x.q, x.r])]).filter(x => x[1]) : [];
    return `<details class="card pad decouverte"><summary><b>🎯 Contexte commercial</b> · au ${new Date(c.le).toLocaleDateString('fr-FR')}${p ? ` · <a href="#/p/${p.id}/besoins">fiche à jour ›</a>` : ''}</summary>
      <p class="muted small">Photographie de la découverte à l’ouverture du dossier : déclaratif, non vérifié techniquement. Les données techniques viennent du questionnaire ci-dessous.</p>
      <table class="kv">${lignesBesoins(c.besoins).map(([l, v]) => `<tr><th>${esc(l)}</th><td>${esc(v)}</td></tr>`).join('')}</table>
      ${c.synthese ? `<p class="phrase small">${esc(c.synthese)}</p>` : ''}
      ${(c.aPreciser || []).length ? `<p class="small"><b>Non confirmé ou à préciser :</b> ${c.aPreciser.map(esc).join(', ')}.</p>` : ''}
      ${reps.length ? `<h3>Ses réponses</h3><ol class="rep">${reps.map(([q, r]) => `<li><small>${esc(q)}</small><br>« ${esc(r)} »</li>`).join('')}</ol>` : ''}</details>`;
  }
  if (d.decouverte) { const r = d.decouverte; return `<details class="card pad decouverte"><summary><b>🎯 Découverte Repère</b> · besoin : ${esc(r.besoin?.nom || '?')}</summary><p class="phrase small">${esc(r.besoin?.phrase || '')}</p><ol class="rep">${(r.reponses || []).map(x => `<li><small>${esc(x.q)}</small><br>« ${esc(x.r)} »</li>`).join('')}</ol></details>`; }
  return '';
}
function htmlContexte(d) {
  if (d.contexte) return `<div class="psec"><h2><i>🎯</i>Contexte commercial au ${new Date(d.contexte.le).toLocaleDateString('fr-FR')} (déclaratif)</h2><table class="qa">${lignesBesoins(d.contexte.besoins).map(([l, v]) => `<tr><th>${esc(l)}</th><td>${esc(v)}</td></tr>`).join('')}</table>${d.contexte.synthese ? `<p>${esc(d.contexte.synthese)}</p>` : ''}</div>`;
  if (d.decouverte) return `<div class="psec"><h2><i>🎯</i>Découverte client (Repère)</h2><p>${esc(d.decouverte.besoin?.phrase || '')}</p></div>`;
  return '';
}
