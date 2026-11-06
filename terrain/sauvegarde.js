'use strict';
/* Terrain — sauvegarde versionnée et restauration sans écrasement silencieux.
   Chargé avant app.js ; les fonctions servent une fois app.js chargé (S, save, toast, $…). */

const FORMAT_SAUVEGARDE = 'terrain-sauvegarde', VERSION_SAUVEGARDE = 2, CLE_AVANT = 'terrain-avant-restauration';

async function exporterSauvegarde() {
  const data = {format: FORMAT_SAUVEGARDE, version: VERSION_SAUVEGARDE, exporteLe: new Date().toISOString(), ...S};
  const nom = `terrain-sauvegarde-${today()}.json`, txt = JSON.stringify(data, null, 1);
  try {
    const file = new File([txt], nom, {type: 'application/json'});
    if (navigator.canShare && navigator.canShare({files: [file]})) { await navigator.share({files: [file], title: nom}); return; }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], {type: 'application/json'})); a.download = nom;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

const dossierValide = d => d && typeof d.id === 'string' && SECTEURS[d.secteur] && d.q && typeof d.q === 'object' && d.bon && typeof d.bon === 'object';
const prospectValide = p => p && typeof p.id === 'string' && (p.type === 'repere-prospect' || p.type === 'prospect');
const dateDe = x => +(x.maj || x.recu || x.cree || 0);

/* Compare le fichier à ce qui est sur l'appareil, sans rien changer. */
function comparerSauvegarde(data) {
  if (!data || !Array.isArray(data.dossiers)) throw new Error('format');
  if (data.version && data.version > VERSION_SAUVEGARDE) throw new Error('version');
  const r = {nouveaux: 0, plusRecents: 0, plusRecentsIci: 0, identiques: 0, proteges: 0, invalides: 0, prospects: 0};
  const ici = new Map(S.dossiers.map(d => [d.id, d]));
  data.dossiers.forEach(d => {
    if (!dossierValide(d)) { r.invalides++; return; }
    const l = ici.get(d.id);
    if (!l) r.nouveaux++;
    else if (dateDe(d) > dateDe(l)) { if (l.bon.signe && !d.bon.signe) r.proteges++; else r.plusRecents++; }
    else if (dateDe(d) < dateDe(l)) r.plusRecentsIci++;
    else r.identiques++;
  });
  r.prospects = (data.prospects || []).filter(prospectValide).length;
  r.total = data.dossiers.length;
  return r;
}

/* Applique la restauration : « fusion » (le plus récent gagne, dossier par dossier) ou « remplacement ». */
function appliquerSauvegarde(data, mode) {
  try { localStorage.setItem(CLE_AVANT, JSON.stringify({le: Date.now(), S})); } catch (e) { toast('Copie de sécurité impossible (mémoire pleine) : restauration annulée.', 5000); return false; }
  const ds = data.dossiers.filter(dossierValide), ps = (data.prospects || []).filter(prospectValide);
  if (mode === 'remplacer') {
    S.dossiers = ds; S.prospects = ps;
    if (data.reglages && typeof data.reglages === 'object') S.reglages = Object.assign({compteurs: {}}, data.reglages);
  } else {
    const fus = (liste, entrants, signeOk) => entrants.forEach(x => {
      const i = liste.findIndex(y => y.id === x.id);
      if (i < 0) liste.push(x);
      else if (dateDe(x) > dateDe(liste[i]) && signeOk(liste[i], x)) liste[i] = x;
    });
    fus(S.dossiers, ds, (l, x) => !(l.bon.signe && !x.bon.signe));
    if (!Array.isArray(S.prospects)) S.prospects = [];
    fus(S.prospects, ps, () => true);
    // Réglages : on complète seulement les cases vides de l'appareil.
    if (data.reglages) Object.keys(data.reglages).forEach(k => { if (S.reglages[k] === undefined || S.reglages[k] === '') S.reglages[k] = data.reglages[k]; });
  }
  save(true); return true;
}

function annulerRestauration() {
  try {
    const x = JSON.parse(localStorage.getItem(CLE_AVANT) || 'null'); if (!x || !x.S) return;
    S = Object.assign(S, x.S); localStorage.removeItem(CLE_AVANT); save(true); toast('Restauration annulée : les données d’avant sont revenues.', 4000);
  } catch (e) { toast('Annulation impossible.', 4000); }
}
function copieAvantRestauration() { try { const x = JSON.parse(localStorage.getItem(CLE_AVANT) || 'null'); return x && x.le ? x.le : 0; } catch (e) { return 0; } }

/* Lecture du fichier choisi, puis aperçu et choix explicite. */
async function lireSauvegarde(f, zone, apres) {
  if (!f) return;
  let data, r;
  try { data = JSON.parse(await f.text()); r = comparerSauvegarde(data); }
  catch (e) { toast(e && e.message === 'version' ? 'Sauvegarde faite avec une version plus récente de l’appli : mets-la à jour d’abord.' : 'Ce fichier n’est pas une sauvegarde Terrain.', 5000); return; }
  const pl = (n, s) => `${n} ${s}${n > 1 ? 's' : ''}`;
  zone.innerHTML = `<div class="card pad apercu"><b>Ce que contient la sauvegarde${data.exporteLe ? ` du ${esc(new Date(data.exporteLe).toLocaleString('fr-FR', {dateStyle: 'short', timeStyle: 'short'}))}` : ''}</b>
    <ul>
      <li>${pl(r.nouveaux, 'dossier')} absent${r.nouveaux > 1 ? 's' : ''} de ce téléphone</li>
      <li>${pl(r.plusRecents, 'dossier')} plus récent${r.plusRecents > 1 ? 's' : ''} dans le fichier</li>
      <li>${pl(r.plusRecentsIci, 'dossier')} plus récent${r.plusRecentsIci > 1 ? 's' : ''} sur ce téléphone</li>
      <li>${pl(r.identiques, 'dossier')} identique${r.identiques > 1 ? 's' : ''}</li>
      ${r.proteges ? `<li>${pl(r.proteges, 'bon')} signé${r.proteges > 1 ? 's' : ''} ici, non signé${r.proteges > 1 ? 's' : ''} dans le fichier : gardé${r.proteges > 1 ? 's' : ''} tel${r.proteges > 1 ? 's' : ''} quel${r.proteges > 1 ? 's' : ''}</li>` : ''}
      ${r.prospects ? `<li>${pl(r.prospects, 'prospect')}</li>` : ''}
      ${r.invalides ? `<li class="r-bad">${pl(r.invalides, 'élément')} illisible${r.invalides > 1 ? 's' : ''}, ignoré${r.invalides > 1 ? 's' : ''}</li>` : ''}
    </ul>
    <p class="muted small">Une copie de ce téléphone est gardée avant la restauration : tu pourras l’annuler.</p>
    <div class="row-btns"><button type="button" class="btn" id="imp-annul">Ne rien faire</button>
      <button type="button" class="btn" id="imp-remp">Remplacer tout par le fichier</button>
      <button type="button" class="btn primary" id="imp-fus">Fusionner (le plus récent gagne)</button></div></div>`;
  $('#imp-annul').onclick = () => { zone.innerHTML = ''; };
  $('#imp-fus').onclick = () => { if (appliquerSauvegarde(data, 'fusion')) { toast('Sauvegarde fusionnée.', 3000); apres(); } };
  $('#imp-remp').onclick = () => { if (confirm(`Remplacer tous les dossiers de ce téléphone (${S.dossiers.length}) par ceux du fichier (${r.total - r.invalides}) ? Une copie de sécurité est gardée.`) && appliquerSauvegarde(data, 'remplacer')) { toast('Données remplacées par la sauvegarde.', 3000); apres(); } };
}
