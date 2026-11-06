'use strict';
/* Repère — besoin réel, argumentaire selon la priorité et fiche prospect vers BI.
   Chargé après app.js : utilise ses fonctions (add, button, details, draftField, picked, path…).
   Règles : montrer et situer, jamais mesurer ni qualifier ; aucun gain affirmé (« à vérifier avec lui ») ;
   jamais « moins cher, plus rapide, meilleur ». */

/* Pour chaque besoin : ce que le client cherche vraiment, ce qu'on doit savoir pour le dire avec ses mots,
   et les arguments reliés à ses réponses (nœuds de l'arbre de découverte). */
const BESOINS = {
  suivi: {
    phrase: [[' ; à suivre : ',['suiviQuoi']],[' ; au rythme : ',['suiviRythme']]],
    objectif: 'pouvoir retrouver et comparer les mêmes zones d’une visite à l’autre',
    lignes: [
      ['Comment il fait aujourd’hui', ['depart', 'controle', 'inspection', 'images', 'satisfait']],
      ['Ce qu’il veut suivre', ['suiviQuoi']],
      ['Ce qui l’empêche de comparer', ['suiviObstacle', 'photos', 'suiviInteret']],
      ['Le bon moment', ['suiviRythme']]
    ],
    args: [
      {si: ['suiviQuoi'], dit: 'Il veut suivre : « {r} ».',
        apport: 'Je filme ces zones à chaque passage depuis les mêmes repères : même ouverture, même cheminement, mêmes angles de caméra. Les fichiers sont datés et rangés par installation.',
        permet: 'Il peut mettre côte à côte deux vues de la même zone, prises à des dates différentes.',
        valide: 'Pouvoir comparer ces vues vous aiderait-il à préparer vos décisions ?'},
      {si: ['suiviObstacle', 'photos'], dit: 'Aujourd’hui, ce qui bloque : « {r} ».',
        apport: 'À chaque visite, les images sont nommées et rangées de la même façon, et les zones non filmées sont signalées.',
        permet: 'Il ne repart pas de zéro et sait ce qui a été vu, et ce qui ne l’a pas été.',
        valide: 'Qu’est-ce qui vous manquerait encore pour comparer ?'},
      {si: ['suiviRythme'], dit: 'Le bon moment pour lui : « {r} ».',
        apport: 'Le passage se cale sur ce moment, un vendredi fixé longtemps à l’avance.',
        permet: 'L’observation s’intègre à son calendrier habituel, sans urgence.',
        valide: 'Ce moment convient-il aussi à vos équipes ?'},
      {apport: 'Le suivi est facultatif : on peut commencer par un passage ponctuel, puis décider.',
        permet: 'Il juge sur pièces avant de s’engager sur plusieurs années.',
        valide: 'Préférez-vous commencer par un premier passage ?'}
    ],
    preuve: 'Une vidéo de démonstration du Stereo 3 et un exemple de relevé repéré : zone, repère de hauteur, photo.',
    limites: 'Je ne dis pas quand intervenir ni ce que vaut une évolution : son spécialiste caractérise et décide.'
  },
  visibilite: {
    phrase: [[' ; en priorité : ',['visiZones']],[' ; pour : ',['visiUsage','preuveQui']]],
    objectif: 'voir clairement ce qui lui échappe aujourd’hui, avant de décider',
    lignes: [
      ['Comment il fait aujourd’hui', ['depart']],
      ['Ce qu’il ne voit pas', ['ouverture', 'photos', 'satisfaitVisi', 'visiDecision', 'images', 'aveugle', 'complement', 'interne', 'confiance', 'organisme']],
      ['Les zones à voir en priorité', ['visiZones']],
      ['Pour qui, pour quelle décision', ['visiUsage', 'preuveQui']],
      ['La forme utile', ['visiFormat']]
    ],
    args: [
      {si: ['visiZones'], dit: 'Il veut voir en priorité : « {r} ».',
        apport: 'Le drone entre par l’ouverture et filme ces zones avec son propre éclairage, caméra orientable vers le haut et vers le bas.',
        permet: 'Il voit ces zones en direct sur l’écran, pendant le vol, et peut me demander d’y revenir si les conditions le permettent.',
        valide: 'Si vous pouviez voir ces zones-là, est-ce que cela répondrait à votre question ?'},
      {si: ['ouverture', 'photos', 'visiDecision', 'images', 'complement'], dit: 'Aujourd’hui : « {r} ».',
        apport: 'Je filme ce qui est accessible à la caméra, au-delà de ce qu’on voit depuis l’ouverture.',
        permet: 'Il décide en ayant vu, et non à partir de ce qu’on devine depuis l’entrée.',
        valide: 'Qu’est-ce qui vous permettrait de décider sereinement ?'},
      {si: ['visiUsage', 'preuveQui'], dit: 'Les images serviront à : « {r} ».',
        apport: 'Il reçoit les vidéos et photos datées, rangées par installation, prêtes à transmettre.',
        permet: 'Il peut les montrer sans organiser une nouvelle visite sur place.',
        valide: 'Ces personnes ont-elles besoin d’autre chose que les images ?'},
      {si: ['visiFormat'], dit: 'La forme qu’il souhaite : « {r} ».',
        apport: 'Le livrable suit ce choix : direct et fichiers ; en option, un document qui situe chaque observation.',
        permet: 'Il ne paie le document détaillé que là où il sert.',
        valide: 'Sur quelles installations ce document vous serait-il vraiment utile ?'},
      {apport: 'Les zones non filmées sont signalées dans le livrable.',
        permet: 'Il sait exactement ce qui a été vu et ce qui reste à voir.',
        valide: 'Est-ce important pour vous de savoir ce qui n’a pas pu être filmé ?'}
    ],
    preuve: 'Une vidéo de démonstration du Stereo 3 en cuve, et en 2027 une démonstration encadrée si elle est réalisable.',
    limites: 'Je montre et je situe ce qui est visible ; je ne mesure pas et je ne qualifie pas. Seules les zones accessibles à la caméra sont filmées.'
  },
  dossier: {
    phrase: [[' ; destinataire : ',['visiUsage','preuveQui']],[' ; zones : ',['visiZones','suiviQuoi']]],
    objectif: 'transmettre une information claire, que d’autres peuvent retrouver sans lui',
    lignes: [
      ['Ce qui se perd aujourd’hui', ['habitude', 'transmission', 'confiance', 'images', 'classe']],
      ['À qui il doit transmettre', ['visiUsage', 'preuveQui']],
      ['Les zones concernées', ['visiZones', 'suiviQuoi']],
      ['La forme attendue', ['visiFormat']]
    ],
    args: [
      {si: ['habitude', 'transmission'], dit: 'Aujourd’hui : « {r} ».',
        apport: 'Chaque observation est décrite avec un vocabulaire fixe, située par une zone et un repère disponible, et accompagnée d’une photo.',
        permet: 'Les repères ne dépendent plus d’une seule personne : un autre peut retrouver le point.',
        valide: 'Qui, chez vous, devrait pouvoir retrouver ces points sans aide ?'},
      {si: ['visiUsage', 'preuveQui'], dit: 'Le document ira à : « {r} ».',
        apport: 'Le document est construit pour ce destinataire : description neutre, emplacement, photo.',
        permet: 'Le destinataire peut retrouver ce qui a été filmé ; l’usage est convenu avec lui à l’avance.',
        valide: 'Ce destinataire a-t-il une forme imposée ou habituelle ?'},
      {si: ['visiZones', 'suiviQuoi'], dit: 'Zones concernées : « {r} ».',
        apport: 'Le rapport détaillé se limite à ces installations.',
        permet: 'Il ne paie le document que là où il est utile.',
        valide: 'Faut-il le rapport pour toutes les installations, ou seulement celles-là ?'},
      {apport: 'Le rapport détaillé est une option, ajoutée à l’offre classique (direct, vidéos et photos datées).',
        permet: 'Il garde les images dans tous les cas, et choisit le document seulement s’il sert.',
        valide: 'Commençons-nous par les images seules, ou avec le document ?'}
    ],
    preuve: 'Un exemple de relevé détaillé (fictif) : observation décrite, zone, repère, photo.',
    limites: 'Le document ne remplace aucun contrôle imposé et ne qualifie rien ; son usage est à convenir avec le destinataire.'
  },
  temps: {
    phrase: [[' ; tâche qui en souffre : ',['tempsContrainte']],[' ; regroupable : ',['tempsGroupe','groupe']]],
    objectif: 'libérer le temps que ses équipes passent uniquement à observer',
    lignes: [
      ['Ce qui est mobilisé aujourd’hui', ['temps', 'descente', 'externe', 'moyens', 'reception', 'deplacement', 'entree']],
      ['La tâche qui en souffre', ['tempsContrainte']],
      ['Ce qui peut être regroupé', ['tempsGroupe', 'groupe']]
    ],
    args: [
      {si: ['temps', 'descente', 'moyens', 'reception', 'externe'], dit: 'Aujourd’hui, pour regarder : « {r} ».',
        apport: 'Je viens avec le matériel. La préparation se limite à l’installation vidée et accessible, définie avec le responsable du site.',
        permet: 'Le temps de ses équipes consacré à regarder peut changer : on le compare ensemble, sur son cas.',
        valide: 'Si l’on compare uniquement le temps passé à observer, que retenez-vous ?'},
      {si: ['tempsContrainte'], dit: 'Ce temps manque sur : « {r} ».',
        apport: 'Pendant le vol, ses équipes peuvent rester sur leurs tâches ; seul le responsable de la préparation est nécessaire.',
        permet: 'Une partie de ce temps pourrait revenir à cette tâche, à vérifier sur son organisation.',
        valide: 'Qui devrait être présent, au minimum, pendant l’intervention ?'},
      {si: ['tempsGroupe', 'groupe'], dit: 'Disponibles ensemble : « {r} ».',
        apport: 'Je regroupe les installations libres en même temps sur un vendredi fixé longtemps à l’avance.',
        permet: 'Une seule préparation pour plusieurs installations, si les accès et les trajets le permettent.',
        valide: 'Quel vendredi pourrait convenir, et pour quelles installations ?'},
      {apport: 'Les travaux nécessaires restent à faire : on compare seulement le temps d’observation et sa préparation.',
        permet: 'Il juge sur un périmètre clair, sans promesse générale.',
        valide: 'Ce périmètre de comparaison vous paraît-il juste ?'}
    ],
    preuve: 'Le déroulé d’une journée type : arrivée, préparation, vols, récupération, remise des fichiers.',
    limites: 'Je ne promets pas une journée unique avant d’avoir vérifié disponibilités, accès et trajets ; pas d’urgence, seulement le vendredi.'
  },
  securite: {
    phrase: [[' ; entrées concernées : ',['securiteTravaux']]],
    objectif: 'ne plus faire entrer quelqu’un dans un espace confiné juste pour regarder',
    lignes: [
      ['Ce qui fait hésiter', ['securite', 'descente', 'entree', 'moyens']],
      ['Comment il fait en attendant', ['securite2']],
      ['Les entrées concernées', ['securiteTravaux']]
    ],
    args: [
      {si: ['securite', 'descente', 'entree', 'moyens'], dit: 'Ce qui fait hésiter : « {r} ».',
        apport: 'Le drone entre à la place d’une personne : mise en place, vol et récupération se font depuis l’ouverture. Personne n’entre pour regarder, ni ses équipes, ni moi.',
        permet: 'Les entrées consacrées uniquement à regarder peuvent être évitées, si la mission est réalisable.',
        valide: 'Combien de ces entrées servent seulement à regarder ?'},
      {si: ['securite2'], dit: 'En attendant : « {r} ».',
        apport: 'Il voit en direct sur l’écran ce que le drone filme, depuis l’extérieur.',
        permet: 'Il garde la main sur ce qui est regardé, sans que personne n’entre.',
        valide: 'Voulez-vous suivre le vol en direct, ou recevoir seulement les fichiers ?'},
      {si: ['securiteTravaux'], dit: 'Les entrées : « {r} ».',
        apport: 'Je ne remplace que l’observation. Les entrées pour travaux, nettoyage ou examen au contact restent nécessaires.',
        permet: 'Il sait précisément ce qui change et ce qui ne change pas.',
        valide: 'Lesquelles de ces entrées pourrions-nous éviter ?'},
      {apport: 'La récupération est prévue avant le vol ; je n’entre jamais chercher le drone et ne demande aucune entrée improvisée.',
        permet: 'Le risque n’est pas reporté sur une autre personne.',
        valide: 'Qui définira la préparation avec moi sur votre site ?'}
    ],
    preuve: 'La procédure écrite : vérifications avant vol, récupération, conditions d’arrêt.',
    limites: 'La cage ne garantit pas l’absence de contact ; hors ATEX ; je n’interviens pas après sinistre ni en urgence.'
  },
  partenariat: {
    phrase: [[' ; il lui manque : ',['aveugle','deplacement']],[' ; pour : ',['clients']]],
    objectif: 'montrer à ses propres clients des images avant et après ses travaux',
    lignes: [
      ['Ce qui lui manque aujourd’hui', ['depart', 'aveugle', 'deplacement', 'satisfait']],
      ['Qui utilisera les images', ['clients']]
    ],
    args: [
      {si: ['aveugle'], dit: 'Il lui manque : « {r} ».',
        apport: 'Je fournis des images de l’intérieur avant ses travaux, rangées par installation.',
        permet: 'Il prépare son devis en ayant vu, à vérifier sur un premier chantier.',
        valide: 'Sur quel prochain chantier pourrions-nous essayer ?'},
      {si: ['deplacement'], dit: 'Aujourd’hui : « {r} ».',
        apport: 'Je réalise la prise de vues ; il décide ensuite s’il doit se déplacer.',
        permet: 'Ses visites peuvent être réservées aux chantiers qui le justifient, à vérifier ensemble.',
        valide: 'Quelle part de vos visites ne débouche pas sur des travaux ?'},
      {si: ['clients'], dit: 'Les images serviront à : « {r} ».',
        apport: 'Les images avant et après sont remises au destinataire convenu ; la collaboration est annoncée au client final.',
        permet: 'Il montre son travail avec des images neutres, identiques quel que soit le prestataire.',
        valide: 'Comment présenteriez-vous cette collaboration à vos clients ?'},
      {apport: 'Je ne répare rien et je ne recommande aucun prestataire : mes images restent neutres.',
        permet: 'Son client fait confiance aux images, ce qui sert aussi sa crédibilité.',
        valide: 'Cette neutralité vous convient-elle ?'}
    ],
    preuve: 'Un premier chantier test, cadré à l’avance, avec images avant et après.',
    limites: 'Pas de commission cachée, pas d’avis sur la qualité des travaux.'
  }
};

const sansPoint = r => String(r).trim().replace(/[.\s]+$/, '');
function reponseDe(ids) {
  for (const id of ids) { const r = picked(id); if (r) return {id, r}; }
  return null;
}
function besoinLignes(key) {
  const b = BESOINS[key]; if (!b) return [];
  return b.lignes.map(([label, ids]) => { const x = reponseDe(ids); return [label, x ? x.r : '']; });
}
function besoinPhrase(key) {
  const b = BESOINS[key]; if (!b) return FINISH[key]?.value || '';
  let s = 'Il veut ' + b.objectif;
  for (const [pre, ids] of b.phrase) { const x = reponseDe(ids); if (x) s += pre + '« ' + sansPoint(x.r) + ' »'; }
  return s + '.';
}
function reformulation(key) {
  const b = BESOINS[key]; if (!b) return '';
  const auj = picked('depart');
  return (auj ? 'Si je résume : aujourd’hui, « ' + sansPoint(auj) + ' ». ' : 'Si je vous comprends bien, ') + 'Ce qui compte pour vous, c’est de ' + b.objectif + '. C’est bien votre priorité ?';
}

/* Carte « Le besoin réel du client » : une phrase claire, puis chaque élément avec ses mots. */
function besoinReelCard(box, key) {
  if (!BESOINS[key]) return;
  const c = add(box, 'section', undefined, 'card besoin-reel');
  add(c, 'div', 'Le besoin réel du client', 'kicker');
  add(c, 'h3', besoinPhrase(key));
  for (const [label, r] of besoinLignes(key)) {
    const row = add(c, 'div', undefined, 'facts');
    add(row, 'strong', label);
    add(row, 'p', r ? '« ' + r + ' »' : 'À préciser avec lui.', r ? '' : 'muted');
  }
}

/* Argumentaire développé à partir de ses réponses, pour la priorité confirmée. */
function argumentaire(box, key) {
  const b = BESOINS[key]; if (!b) return;
  const c = add(box, 'section', undefined, 'card argumentaire');
  add(c, 'div', 'Mon argumentaire · ' + FINISH[key].name, 'kicker');
  add(c, 'h3', '1. Je reformule');
  add(c, 'p', reformulation(key), 'question');
  add(c, 'h3', '2. Mes arguments, reliés à ce qu’il m’a dit');
  let n = 0;
  for (const a of b.args) {
    let r = null;
    if (a.si) { r = reponseDe(a.si); if (!r) continue; }
    n++;
    const d = add(c, 'div', undefined, 'arg');
    if (r) add(d, 'p', a.dit.replace('{r}', sansPoint(r.r)), 'arg-dit');
    const l1 = add(d, 'p'); add(l1, 'strong', 'Je réponds : '); add(l1, 'span', a.apport);
    const l2 = add(d, 'p'); add(l2, 'strong', 'Ce que cela lui permet : '); add(l2, 'span', a.permet + ' À vérifier avec lui.');
    const l3 = add(d, 'p'); add(l3, 'strong', 'Je vérifie : '); add(l3, 'span', '« ' + a.valide + ' »');
  }
  if (!n) add(c, 'p', 'Aucune réponse précise à reprendre : revenez aux questions de découverte.', 'muted');
  add(c, 'h3', '3. Ce que je peux montrer');
  add(c, 'p', b.preuve + ' Je démarre et je le dis clairement.');
  add(c, 'h3', '4. Ce que je ne promets pas');
  add(c, 'p', b.limites);
  add(c, 'h3', '5. Ma question pour conclure');
  add(c, 'p', year < 2028
    ? '« Seriez-vous d’accord pour signer une lettre d’intention, sans engagement, pour une première intervention à mon lancement en 2028 ? »'
    : '« Pouvons-nous fixer ensemble le périmètre et un vendredi, pour que je vous envoie le devis ? »', 'question');
}

/* ---------- fiche prospect, enregistrée ici et envoyée vers BI ---------- */
const PROSPECTS_KEY = 'repere-prospects-v1';
function lireProspects() { try { const x = JSON.parse(localStorage.getItem(PROSPECTS_KEY) || '[]'); return Array.isArray(x) ? x : []; } catch (e) { return []; } }
function ecrireProspects(l) { try { localStorage.setItem(PROSPECTS_KEY, JSON.stringify(l)); return true; } catch (e) { return false; } }
const SUITES = ['Lettre d’intention à faire signer', 'Rappeler', 'Démonstration à organiser', 'Devis à faire', 'Pas de suite pour l’instant'];

function prospectData(key, contact, suite, note, id) {
  const t = activeTarget(), m = métier(t), f = FINISH[key] || FINISH.none;
  return {
    type: 'repere-prospect', v: 1, id: id || ('p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)),
    cree: Date.now(), annee: year,
    cible: {id: t.id, nom: t.name}, metier: {id: t.profile, nom: m.label},
    besoin: {cle: key, nom: f.name, phrase: BESOINS[key] ? besoinPhrase(key) : f.value},
    besoinReel: besoinLignes(key).filter(x => x[1]),
    reponses: path.map(p => ({q: p.question, r: p.text})),
    precisions: Object.values(finalFacts).map(x => ({q: x.question, r: x.text})),
    contact, suite, note
  };
}
function b64(s) { return btoa(unescape(encodeURIComponent(s))); }
function texteProspect(p) {
  const c = p.contact || {};
  const l = ['Prospect Repère → BI', (c.entreprise || 'Prospect sans nom') + ' · ' + p.cible.nom + (p.metier?.nom ? ' (' + p.metier.nom + ')' : ''),
    'Besoin prioritaire : ' + p.besoin.nom, p.besoin.phrase];
  if (c.interlocuteur) l.push('Interlocuteur : ' + c.interlocuteur);
  if (c.tel) l.push('Tél. : ' + c.tel);
  if (c.email) l.push('E-mail : ' + c.email);
  if (c.cp || c.ville) l.push('Commune : ' + [c.cp, c.ville].filter(Boolean).join(' '));
  if (p.suite) l.push('Suite : ' + p.suite);
  return l.join('\n') + '\n\nCode à coller dans BI :\nREPERE1:' + b64(JSON.stringify(p));
}
async function copierPourBI(p, status) {
  const txt = texteProspect(p);
  try { await navigator.clipboard.writeText(txt); status.textContent = 'Copié. Ouvre BI, puis touche « Coller un prospect Repère ».'; return true; }
  catch (e) {
    status.textContent = 'Copie automatique impossible : sélectionne le texte ci-dessous, copie-le, puis colle-le dans BI.';
    const ta = add(status.parentNode, 'textarea'); ta.value = txt; ta.readOnly = true; ta.rows = 6; ta.focus(); ta.select();
    return false;
  }
}
function partagerProspect(p) { download(p, 'prospect-' + ((p.contact?.entreprise || 'repere').normalize('NFD').replace(/[^\w]+/g, '-').toLowerCase()) + '.json'); }

let prospectCourant = null;
function ficheProspect(box, key) {
  const c = add(box, 'section', undefined, 'card fiche-prospect');
  add(c, 'div', 'Prospect réel', 'kicker');
  add(c, 'h3', 'Garder cette découverte et l’envoyer vers BI');
  add(c, 'p', 'Pour un vrai rendez-vous : la découverte est enregistrée sur cet iPhone, puis copiée vers BI, où elle crée le dossier sans repartir de zéro. Rien n’est envoyé en ligne.', 'muted');
  const champs = [['entreprise', 'Entreprise ou site'], ['interlocuteur', 'Interlocuteur et fonction'], ['tel', 'Téléphone', 'tel'], ['email', 'E-mail', 'email'], ['cp', 'Code postal', 'numeric'], ['ville', 'Commune']];
  const inp = {};
  for (const [k, label, kind] of champs) {
    const x = draftField(c, label, 'prospect:' + k, '', 'input'); inp[k] = x;
    if (kind === 'tel') { x.type = 'tel'; x.autocomplete = 'tel'; }
    if (kind === 'email') { x.type = 'email'; x.autocomplete = 'email'; }
    if (kind === 'numeric') { x.inputMode = 'numeric'; x.maxLength = 5; }
  }
  const s = field(c, 'Prochaine étape', 'select');
  for (const o of SUITES) { const op = add(s, 'option', o); op.value = o; }
  s.value = drafts['prospect:suite'] || (year < 2028 ? SUITES[0] : SUITES[3]);
  s.onchange = () => keepDraft('prospect:suite', s.value);
  const note = draftField(c, 'Note libre (facultatif)', 'prospect:note'); note.maxLength = 3000;
  const status = add(c, 'p', '', 'status'); status.setAttribute('role', 'status');
  const a = add(c, 'div', undefined, 'dv-stack');
  const construire = () => {
    const contact = {}; for (const k in inp) contact[k] = inp[k].value.trim();
    const p = prospectData(key, contact, s.value, note.value.trim(), prospectCourant);
    prospectCourant = p.id;
    const l = lireProspects().filter(x => x.id !== p.id); l.unshift(p);
    if (!ecrireProspects(l)) status.textContent = 'Mémoire pleine : copie la fiche vers BI tout de suite.';
    return p;
  };
  button(a, 'Enregistrer et copier pour BI', () => { const p = construire(); copierPourBI(p, status); }, true);
  button(a, 'Partager la fiche (fichier)', () => { const p = construire(); partagerProspect(p); });
}

/* Liste des prospects enregistrés (onglet Terrain). */
function prospectsList(box) {
  const l = lireProspects();
  const d = details(box, 'Mes prospects qualifiés · ' + l.length);
  if (!l.length) { add(d, 'p', 'Aucun prospect enregistré. En fin de découverte, remplis la fiche « Prospect réel ».', 'muted'); return; }
  add(d, 'p', 'Conservés sur cet iPhone. « Copier pour BI » permet de les reprendre dans l’appli des bons d’intervention.', 'muted');
  for (const p of l) {
    const c = add(d, 'div', undefined, 'note');
    add(c, 'strong', (p.contact?.entreprise || 'Prospect sans nom') + ' · ' + p.cible.nom);
    add(c, 'p', p.besoin.nom + ' · ' + new Date(p.cree).toLocaleDateString('fr-FR') + (p.suite ? ' · ' + p.suite : ''));
    add(c, 'p', p.besoin.phrase, 'muted');
    const st = add(c, 'p', '', 'status');
    const a = add(c, 'div', undefined, 'actions');
    button(a, 'Copier pour BI', () => copierPourBI(p, st), true);
    button(a, 'Partager', () => partagerProspect(p));
    button(a, 'Supprimer', () => { if (confirm('Supprimer ce prospect de Repère ? (S’il est déjà dans BI, il y reste.)')) { ecrireProspects(lireProspects().filter(x => x.id !== p.id)); render(); } });
  }
}
