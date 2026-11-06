'use strict';
/* BI — prospects qualifiés venus de Repère (coach de découverte client).
   Repère copie une fiche (texte + code « REPERE1: ») ; BI la colle, la garde, puis crée le dossier prérempli.
   Tout reste sur l'appareil. Chargé avant app.js ; les fonctions servent une fois app.js chargé. */

const CIBLE_SECTEUR = {cooperative: 'agri', particuliere: 'agri', agro: 'indus', eau: 'indus', industrie: 'indus', fabricant: 'indus', apporteur: 'indus', maritime: 'indus', batiments: 'bat'};

function lireCodeRepere(txt) {
  const m = String(txt || '').match(/REPERE1:\s*([A-Za-z0-9+/=\s]+)/);
  if (!m) { try { const j = JSON.parse(txt); return j && j.type === 'repere-prospect' ? j : null; } catch (e) { return null; } }
  try { const j = JSON.parse(decodeURIComponent(escape(atob(m[1].replace(/\s+/g, ''))))); return j && j.type === 'repere-prospect' ? j : null; }
  catch (e) { return null; }
}
function prospects() { if (!Array.isArray(S.prospects)) S.prospects = []; return S.prospects; }
function ajouterProspect(p) {
  const l = prospects(), i = l.findIndex(x => x.id === p.id);
  if (i >= 0) { p.dossier = l[i].dossier; p.recu = l[i].recu; l[i] = p; } else { p.recu = Date.now(); l.unshift(p); }
  save(true); return i < 0;
}
/* Fiches enregistrées par Repère dans le même navigateur (si les deux applis partagent le stockage). */
function prospectsRepereLocaux() {
  try { const l = JSON.parse(localStorage.getItem('repere-prospects-v1') || '[]'); return Array.isArray(l) ? l.filter(p => p && p.type === 'repere-prospect' && !prospects().some(x => x.id === p.id)) : []; }
  catch (e) { return []; }
}

function blocProspects() {
  const l = prospects(), loc = prospectsRepereLocaux();
  return `<button type="button" class="btn big" id="p-coller">📋 Coller un prospect Repère</button>
    ${loc.length ? `<div class="alert info"><span>${loc.length} prospect${loc.length > 1 ? 's' : ''} Repère trouvé${loc.length > 1 ? 's' : ''} sur cet appareil.</span><button type="button" class="btn" id="p-locaux">Importer</button></div>` : ''}
    ${l.length ? `<h2 class="sous-titre">Prospects qualifiés <small>${l.length}</small></h2>
    <div id="plist">${l.map(p => {
      const c = p.contact || {}, sec = SECTEURS[CIBLE_SECTEUR[p.cible?.id] || 'indus'];
      return `<a class="card dossier prospect" href="#/p/${esc(p.id)}"><span class="ic">🎯</span><span class="grow"><b>${esc(c.entreprise || 'Prospect sans nom')}</b>
        <small>${esc(p.cible?.nom || '')} · ${frDate(new Date(p.cree).toISOString().slice(0, 10))}${c.ville ? ' · ' + esc(c.ville) : ''}</small>
        <span class="chips"><span class="chip c-ok">Besoin : ${esc(p.besoin?.nom || '?')}</span>${p.suite ? `<span class="chip">${esc(p.suite)}</span>` : ''}${p.dossier && dossier(p.dossier) ? '<span class="chip ok">Dossier créé</span>' : ''}</span></span><span class="chev">›</span></a>`;
    }).join('')}</div>` : ''}`;
}
function brancherProspects() {
  const b = $('#p-coller'); if (b) b.onclick = collerProspect;
  const lo = $('#p-locaux'); if (lo) lo.onclick = () => { const l = prospectsRepereLocaux(); l.forEach(ajouterProspect); toast(`${l.length} prospect${l.length > 1 ? 's' : ''} importé${l.length > 1 ? 's' : ''}`); vueAccueil(); };
}
async function collerProspect() {
  let txt = '';
  try { txt = await navigator.clipboard.readText(); } catch (e) {}
  const p = lireCodeRepere(txt);
  if (p) return recevoir(p);
  feuilleColler(txt);
}
function recevoir(p) {
  const nouveau = ajouterProspect(p);
  toast(nouveau ? 'Prospect ajouté' : 'Prospect mis à jour');
  go('#/p/' + p.id);
}
function feuilleColler(txt) {
  main.innerHTML = `<header class="top"><a class="back" href="#/">‹ Dossiers</a></header>
    <h1>Prospect Repère</h1>
    <p class="muted">Dans Repère, en fin de découverte, touche « Enregistrer et copier pour BI ». Puis colle ici le texte copié (appui long → Coller), ou choisis le fichier partagé.</p>
    <section class="card pad"><textarea id="p-txt" rows="7" placeholder="Colle ici la fiche copiée dans Repère…">${esc(txt && /REPERE1|Repère/.test(txt) ? txt : '')}</textarea>
      <p class="alert bad" id="p-err" hidden></p>
      <div class="row-btns"><label class="btn">Choisir un fichier<input type="file" id="p-file" accept=".json,application/json" hidden></label><button type="button" class="btn primary" id="p-ok">Ajouter le prospect</button></div></section>`;
  const err = m => { const e = $('#p-err'); e.textContent = m; e.hidden = false; };
  $('#p-ok').onclick = () => { const p = lireCodeRepere($('#p-txt').value); if (p) recevoir(p); else err('Je ne trouve pas de fiche Repère dans ce texte. Recopie-la depuis Repère (bouton « Enregistrer et copier pour BI »).'); };
  $('#p-file').onchange = e => { const f = e.target.files[0]; if (!f) return; f.text().then(t => { const p = lireCodeRepere(t); if (p) recevoir(p); else err('Ce fichier n’est pas une fiche prospect Repère.'); }); };
}

function lignesDecouverte(p) {
  const rows = [];
  rows.push(['Besoin prioritaire', p.besoin?.nom || '']);
  if (p.besoin?.phrase) rows.push(['Le besoin réel', p.besoin.phrase]);
  (p.besoinReel || []).forEach(([l, r]) => rows.push([l, '« ' + r + ' »']));
  return rows;
}
function vueProspect(id) {
  const p = prospects().find(x => x.id === id); if (!p) return vueAccueil();
  const c = p.contact || {}, secK = CIBLE_SECTEUR[p.cible?.id] || 'indus', d0 = p.dossier && dossier(p.dossier);
  document.title = (c.entreprise || 'Prospect') + ' · BI';
  main.innerHTML = `<header class="top"><a class="back" href="#/">‹ Dossiers</a><span class="pill">🎯 Prospect Repère</span></header>
    <h1 class="client">${esc(c.entreprise || 'Prospect sans nom')}</h1>
    <p class="muted">${esc(p.cible?.nom || '')}${p.metier?.nom ? ' · ' + esc(p.metier.nom) : ''} · découverte du ${frDate(new Date(p.cree).toISOString().slice(0, 10))}${p.suite ? ' · suite : ' + esc(p.suite) : ''}</p>
    ${d0 ? `<a class="btn primary big" href="#/d/${d0.id}/q">Ouvrir le dossier ›</a>` : `<section class="card pad"><h2>Créer le dossier</h2>
      <p class="muted small">Le questionnaire est prérempli avec le contact et la commune ; la découverte reste jointe au dossier.</p>
      <label class="lbl">Type de client</label><select id="p-sec">${Object.entries(SECTEURS).map(([k, s]) => `<option value="${k}" ${k === secK ? 'selected' : ''}>${s.icone} ${s.nom}</option>`).join('')}</select>
      <button type="button" class="btn primary big" id="p-creer">Créer le dossier (questionnaire, devis, bon)</button></section>`}
    <section class="card pad"><h2>Contact</h2><table class="kv">
      ${[['Interlocuteur', c.interlocuteur], ['Téléphone', c.tel ? `<a href="tel:${esc(c.tel.replace(/\s/g, ''))}">${esc(c.tel)}</a>` : '', true], ['E-mail', c.email ? `<a href="mailto:${esc(c.email)}">${esc(c.email)}</a>` : '', true], ['Commune', [c.cp, c.ville].filter(Boolean).join(' ')]]
        .map(([l, v, html]) => `<tr><th>${l}</th><td>${v ? (html ? v : esc(v)) : '<span class="muted">—</span>'}</td></tr>`).join('')}</table>
      ${p.note ? `<p><b>Note :</b> ${esc(p.note)}</p>` : ''}</section>
    ${carteDecouverte(p, true)}
    <details class="card pad danger"><summary>Autres actions</summary><div class="row-btns"><button class="btn red" id="p-del">Supprimer ce prospect</button></div>
      <p class="muted small">Le dossier éventuellement créé est conservé.</p></details>`;
  const cr = $('#p-creer'); if (cr) cr.onclick = () => creerDossierProspect(p, $('#p-sec').value);
  $('#p-del').onclick = () => {
    const l = prospects(), i = l.indexOf(p); l.splice(i, 1); save(true); go('#/');
    toast('Prospect supprimé', 6000, 'Annuler', () => { prospects().splice(i, 0, p); save(true); vueAccueil(); });
  };
}
function carteDecouverte(p, ouvert) {
  return `<details class="card pad decouverte" ${ouvert ? 'open' : ''}><summary><b>🎯 Découverte Repère</b> · besoin : ${esc(p.besoin?.nom || '?')}</summary>
    <table class="kv">${lignesDecouverte(p).map(([l, v]) => `<tr><th>${esc(l)}</th><td>${esc(v)}</td></tr>`).join('')}</table>
    ${(p.reponses || []).length ? `<h3>Ses réponses, dans l’ordre</h3><ol class="rep">${p.reponses.map(r => `<li><small>${esc(r.q)}</small><br>« ${esc(r.r)} »</li>`).join('')}</ol>` : ''}
    ${(p.precisions || []).length ? `<h3>Précisions recueillies</h3><ol class="rep">${p.precisions.map(r => `<li><small>${esc(r.q)}</small><br>« ${esc(r.r)} »</li>`).join('')}</ol>` : ''}</details>`;
}
function creerDossierProspect(p, secteur) {
  const c = p.contact || {}, d = nouveau(secteur), q = d.q;
  if (c.entreprise) q.client = c.entreprise;
  if (c.interlocuteur) q.contact = c.interlocuteur;
  if (c.tel) q.tel = c.tel;
  if (c.email) q.email = c.email;
  if (/^\d{5}$/.test(c.cp || '')) q.cp = c.cp;
  if (c.ville) q.ville = c.ville;
  if (q.cp || q.ville) q.adresse = [q.cp, q.ville].filter(Boolean).join(' ');
  const k = p.besoin?.cle;
  if (k === 'dossier') q.livrable = LIVRABLE[1];
  else if (k === 'visibilite') q.livrable = LIVRABLE[0];
  if (k === 'suivi') { q.livrable = LIVRABLE[1]; q.suivi = SUIVI[0]; }
  d.decouverte = p; p.dossier = d.id; save(true);
  const fin = () => go(`#/d/${d.id}/q`);
  if (q.cp) chargerCommunes().then(() => {
    const l = communesDe(q.cp);
    if (!l.some(x => x[0] === q.ville)) q.ville = l.length === 1 ? l[0][0] : (l.find(x => x[0].toLowerCase() === String(q.ville || '').toLowerCase()) || [''])[0];
    q.adresse = [q.cp, q.ville].filter(Boolean).join(' ');
    q.trajetEst = q.ville ? estimerTrajet(q.cp, q.ville) : null;
    if (q.trajetEst) q.route = routeDepuis(q.trajetEst.min);
    save(true); fin();
  }).catch(fin); else fin();
}
function htmlDecouverte(p) {
  return `<div class="psec"><h2><i>🎯</i>Découverte client (Repère)</h2><table class="qa">${lignesDecouverte(p).map(([l, v]) => `<tr><th>${esc(l)}</th><td>${esc(v)}</td></tr>`).join('')}</table>
    ${(p.reponses || []).length ? `<table class="qa">${p.reponses.map(r => `<tr><th>${esc(r.q)}</th><td>« ${esc(r.r)} »</td></tr>`).join('')}</table>` : ''}</div>`;
}
