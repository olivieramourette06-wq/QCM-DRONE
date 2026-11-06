'use strict';
/* Repère — entraînement complémentaire (phase 5 du prompt V3).
   Chargé après besoin.js. Ajoute, sans retirer le mode guidé :
   - le vocabulaire commun avec BI : 4 niveaux de besoin, 5 familles ;
   - le mode « je formule moi-même » : on écrit sa relance avant de voir les réponses du prospect ;
   - des mises en situation R01 à R10, avec un retour qualitatif expliqué par les indices de l'échange ;
   - un bilan pédagogique et un carnet d'entraînement, gardés sur cet appareil.
   Aucune note chiffrée, aucun besoin choisi à la place de l'utilisateur. */

const NIVEAUX_BESOIN = [
  ['Demande exprimée', 'Ce que le client dit vouloir, avec ses mots.'],
  ['Besoin réel', 'Le résultat qu’il cherche vraiment, derrière sa demande.'],
  ['Besoin prioritaire', 'Celui qu’il place en premier, choisi et confirmé par lui.'],
  ['Déclencheur d’achat', 'Ce qui le ferait agir maintenant : motivation, conditions de décision. Il peut différer de la priorité.']
];
const FAMILLES_BESOIN = [
  ['Fonctionnel', 'accomplir une tâche, disposer d’informations exploitables'],
  ['Économique', 'réduire coûts et immobilisations'],
  ['Sécurité', 'protéger les personnes, les biens, les installations'],
  ['Confort, simplicité', 'gagner du temps, moins de contraintes'],
  ['Psychologique, relationnel', 'être rassuré, avoir des preuves à partager']
];
const FAMILLE_DE = {suivi: ['Fonctionnel', 'Économique'], visibilite: ['Fonctionnel'], dossier: ['Psychologique, relationnel'], temps: ['Confort, simplicité', 'Économique'], securite: ['Sécurité'], partenariat: ['Psychologique, relationnel']};

const NIV = {juste: ['Juste', 'ex-juste'], nuance: ['À nuancer', 'ex-nuance'], eviter: ['À éviter', 'ex-eviter']};
const AUTOCHECK = ['Ma phrase est une question ouverte ou une reformulation.', 'Je ne présume ni faute, ni problème, ni besoin.', 'Je reprends ses mots.', 'Je ne promets ni chiffre, ni économie, ni résultat.', 'Je ne propose pas encore de solution.'];

const EXERCICES = [
  {id: 'R01', titre: 'Client satisfait', comp: 'Admettre l’absence de besoin', cible: 'Cave particulière',
    echange: [['Vous', 'Comment faites-vous aujourd’hui pour voir l’intérieur de vos cuves ?'], ['Prospect', 'On les vide et on les nettoie nous-mêmes chaque année. On descend avec une lampe, on n’a jamais eu de souci.']],
    choix: [
      ['« Vous ne voyez sans doute pas tout : le drone verrait les défauts que vous ratez. »', 'eviter', 'Vous présumez une faute qu’il n’a pas évoquée et vous promettez de qualifier des « défauts » : ce n’est pas votre rôle, et cela contredit ce qu’il vient de dire.'],
      ['« Très bien. Y a-t-il une cuve ou un moment où ce contrôle vous demande plus d’effort, ou rien de ce côté-là ? »', 'juste', 'Vous vérifiez une fois, sans présumer, et vous laissez explicitement la place à « rien ». S’il confirme, le besoin est couvert.'],
      ['« D’accord, alors je ne vous embête pas plus. »', 'nuance', 'Respectueux, mais vous concluez sans avoir vérifié une seule fois et sans proposer de suite légère (garder le contact, le noter « suivi ultérieur »).']],
    indices: ['« on n’a jamais eu de souci » : il est satisfait.', '« on descend avec une lampe » : une pratique est en place ; quelqu’un entre déjà.'],
    retenir: 'Un besoin couvert ne justifie pas une prestation. « Aucune suite » ou « suivi ultérieur » sont des issues normales.'},
  {id: 'R02', titre: 'Aucun contrôle existant', comp: 'Questionner sans présumer une faute', cible: 'Moulin, petit agroalimentaire',
    echange: [['Vous', 'Qui regarde l’intérieur de vos cuves de stockage aujourd’hui ?'], ['Prospect', 'Honnêtement, personne. On n’a jamais pris le temps.']],
    choix: [
      ['« C’est risqué : vous pourriez avoir un problème d’hygiène sans le savoir. »', 'eviter', 'Vous jugez et vous faites peur. Rien dans l’échange ne dit qu’il y a un problème ; vous ne pouvez pas le savoir.'],
      ['« Qu’est-ce qui a fait que ce n’était pas nécessaire jusqu’ici : pas utile, ou compliqué à organiser ? »', 'juste', 'Vous cherchez la raison sans la juger, et vous distinguez « pas utile » (pas de besoin) de « contrainte » (besoin possible).'],
      ['« Est-ce que votre client ou un auditeur vous le demande ? »', 'nuance', 'Bonne piste (les parties prenantes), mais elle arrive avant d’avoir compris son propre point de vue.']],
    indices: ['« personne » : absence de pratique, pas forcément absence de maîtrise.', '« jamais pris le temps » : la contrainte est peut-être le temps, pas un problème constaté.'],
    retenir: 'L’absence de contrôle n’est pas une faute. Comprendre pourquoi avant toute proposition.'},
  {id: 'R03', titre: 'Prestataire en place', comp: 'Identifier la valeur actuelle et le risque de doublon', cible: 'Chaufferie, PME industrielle',
    echange: [['Vous', 'Comment est suivi l’intérieur du foyer ?'], ['Prospect', 'Le chaudiériste passe tous les ans à l’arrêt, il ouvre et il regarde.']],
    choix: [
      ['« Avec le drone, je verrais mieux que lui. »', 'eviter', 'Vous dénigrez un prestataire en place avec une comparaison que vous ne pouvez pas prouver.'],
      ['« Qu’est-ce que sa visite vous apporte aujourd’hui ? Et y a-t-il quelque chose qu’elle ne vous permet pas de voir ou de garder ? »', 'juste', 'Vous reconnaissez la valeur actuelle avant de chercher un écart éventuel. S’il n’y en a pas, vous évitez un doublon.'],
      ['« Je pourrais travailler avec lui, en complément. »', 'nuance', 'Le partenariat est une vraie piste, mais vous supposez un manque que le client n’a pas exprimé.']],
    indices: ['« passe tous les ans » : un suivi régulier existe.', '« il ouvre et il regarde » : la visite apporte déjà une vue ; reste à savoir ce qu’elle ne couvre pas.'],
    retenir: 'Si le besoin est déjà couvert, une nouvelle prestation serait un doublon. Le prestataire peut devenir un apporteur.'},
  {id: 'R04', titre: 'Coût d’accès élevé', comp: 'Ne pas inventer d’économies', cible: 'Cave coopérative',
    echange: [['Vous', 'Comment accédez-vous au haut de la grande cuve ?'], ['Prospect', 'On fait venir une nacelle et une équipe. Ça coûte cher et ça bloque deux jours.']],
    choix: [
      ['« Avec moi, vous économiserez au moins la moitié. »', 'eviter', 'Chiffre inventé : vous ne connaissez ni ses coûts, ni la faisabilité par sa trappe.'],
      ['« Que représentent pour vous ces deux jours et ce coût ? Comment les estimez-vous ? »', 'juste', 'Vous le laissez chiffrer avec ses propres données. L’enjeu devient le sien, vérifiable.'],
      ['« Si la trappe le permet, une partie de ces vues pourrait se faire sans nacelle ; il faudra le vérifier ensemble. »', 'nuance', 'Prudent et honnête, mais vous passez à la solution avant d’avoir compris ce que ces deux jours lui coûtent vraiment.']],
    indices: ['« ça coûte cher » : un enjeu économique est exprimé, sans chiffre.', '« ça bloque deux jours » : l’immobilisation compte peut-être plus que la facture.'],
    retenir: 'L’économie se calcule avec ses chiffres à lui, et seulement après vérification de l’accès.'},
  {id: 'R05', titre: 'Besoins multiples', comp: 'Faire exprimer et confirmer la priorité', cible: 'Moulin, petit agroalimentaire',
    echange: [['Prospect', 'Il faudrait que je sache dans quel état sont les cuves, que j’aie des photos pour l’auditeur qualité… et si mes gars pouvaient éviter de descendre, ce serait bien.']],
    choix: [
      ['« La sécurité passe avant tout, on part là-dessus. »', 'eviter', 'Vous choisissez la priorité à sa place, même si l’intention est bonne.'],
      ['« Vous m’avez parlé de trois choses : l’état des cuves, des photos pour l’audit, éviter que vos équipes descendent. Laquelle compte le plus pour vous aujourd’hui ? »', 'juste', 'Vous reformulez tout avec ses mots, puis c’est lui qui choisit. Les deux autres restent des besoins secondaires.'],
      ['« Je peux couvrir les trois. »', 'nuance', 'Peut-être vrai, mais sans priorité votre proposition sera trop large et vous ne saurez pas ce qui le fera décider.']],
    indices: ['Trois besoins : état (fonctionnel), photos pour l’audit (preuves), éviter de descendre (sécurité).', '« ce serait bien » : formulé plus faiblement que les deux premiers.'],
    retenir: 'Le besoin prioritaire est choisi et confirmé par le client, jamais déduit.'},
  {id: 'R06', titre: 'Intérêt pour la technologie', comp: 'Découvrir l’objectif concret', cible: 'Fabricant de cuves',
    echange: [['Prospect', 'Un drone dans une cuve ? Génial, montrez-moi ça !']],
    choix: [
      ['Lancer la vidéo et présenter toutes les fonctions du drone.', 'eviter', 'Vous parlez du drone, pas de lui. L’enthousiasme ne dit rien de ce qu’il en ferait.'],
      ['« Avec plaisir. Pour vous montrer ce qui vous servirait : si vous pouviez voir l’intérieur d’une cuve, qu’en feriez-vous ? »', 'juste', 'Vous accueillez sa curiosité et vous la ramenez vers un objectif concret, sans supposer de problème.'],
      ['« Vous avez un problème avec vos cuves en ce moment ? »', 'nuance', 'Question fermée qui suppose une difficulté. L’objectif peut être une amélioration sans problème (contrôle avant livraison, image de marque).']],
    indices: ['« Génial » : intérêt pour l’outil, pas encore pour un résultat.', 'Aucune difficulté évoquée.'],
    retenir: 'Un intérêt technologique n’est pas un besoin. Chercher ce qu’il veut accomplir.'},
  {id: 'R07', titre: 'Refus budgétaire', comp: 'Analyser l’objection sans insister', cible: 'Cave coopérative',
    echange: [['Vous', 'Pour huit cuves, je vous ai indiqué le tarif de ma fiche.'], ['Prospect', 'C’est trop cher pour nous.']],
    choix: [
      ['« Je peux vous faire une remise. »', 'eviter', 'Vous négociez avant de comprendre l’objection, et vous affaiblissez votre prix.'],
      ['« Je l’entends. Trop cher par rapport à quoi : votre budget de l’année, ce que vous faites aujourd’hui, ou ce que vous en attendez ? »', 'juste', 'Vous accueillez l’objection et vous cherchez sa nature (budget, comparaison, valeur) sans insister.'],
      ['« D’accord, je vous laisse ma carte. »', 'nuance', 'Respectueux, mais vous repartez sans savoir si c’est le prix, le moment ou l’intérêt.']],
    indices: ['« pour nous » : l’objection est peut-être liée à leur budget, pas au prix en soi.', 'Aucune comparaison citée.'],
    retenir: 'Une objection se comprend avant de se traiter. Ne jamais dramatiser pour convaincre.'},
  {id: 'R08', titre: 'Décideur absent', comp: 'Qualifier les parties prenantes', cible: 'Cave coopérative',
    echange: [['Prospect', 'Moi ça m’intéresse, mais c’est le conseil d’administration qui décide.']],
    choix: [
      ['« Signez déjà la lettre d’intention, vous verrez avec eux après. »', 'eviter', 'Pression et contournement : un « oui » sans décideur n’engage personne.'],
      ['« Qui siège au conseil, et qu’est-ce qui compte pour eux quand ils décident d’une dépense comme celle-ci ? Comment puis-je vous aider à leur présenter ? »', 'juste', 'Vous qualifiez les décideurs et leurs critères, et vous faites de votre interlocuteur un allié.'],
      ['« Pouvez-vous me donner le contact du président ? »', 'nuance', 'Utile, mais vous passez au-dessus de lui et vous ne connaissez toujours pas les critères de décision.']],
    indices: ['« ça m’intéresse » : un allié, pas un décideur.', '« le conseil d’administration » : décision collective, calendrier à connaître.'],
    retenir: 'Savoir qui décide, sur quels critères et quand, fait partie de la découverte.'},
  {id: 'R09', titre: 'Besoin hors périmètre', comp: 'Refuser et orienter', cible: 'Moulin, petit agroalimentaire',
    echange: [['Prospect', 'On a un silo à farine, et depuis la tempête il faudrait voir la toiture pour l’assurance.']],
    choix: [
      ['« Pas de souci, je m’en occupe. »', 'eviter', 'Silo à farine (poussières, ATEX), toiture extérieure et dossier d’assurance : trois sorties de votre cadre.'],
      ['« Ce n’est pas dans ce que je fais : silo à poussières, toiture extérieure et dossier d’assurance sont hors de mon cadre. Je peux vous orienter. Avez-vous par ailleurs des cuves ou des espaces intérieurs à voir ? »', 'juste', 'Refus clair et motivé, orientation, puis vérification d’un éventuel besoin dans votre cadre.'],
      ['« Ce n’est pas mon métier, désolé. »', 'nuance', 'Le refus est juste, mais vous ne l’orientez pas et vous ne vérifiez pas un autre besoin dans votre cadre.']],
    indices: ['« silo à farine » : risque d’atmosphère explosive.', '« toiture », « tempête », « assurance » : extérieur et après sinistre.'],
    retenir: 'Dire non clairement protège le client et votre crédibilité.'},
  {id: 'R10', titre: 'Prospect non intéressé', comp: 'Conclure sans pression', cible: 'Cave particulière',
    echange: [['Prospect', 'Franchement, ça ne nous intéresse pas.']],
    choix: [
      ['« Vous êtes sûr ? Beaucoup de caves y viennent. »', 'eviter', 'Pression, et référence inventée : vous n’avez pas encore de clients à citer.'],
      ['« Merci de votre franchise. Puis-je vous demander ce qui fait que ce n’est pas pour vous, pour ne pas vous déranger à nouveau inutilement ? »', 'juste', 'Vous concluez sans pression et vous apprenez quelque chose d’utile pour la suite.'],
      ['« D’accord, je vous rappelle dans six mois. »', 'nuance', 'Un suivi ultérieur peut se proposer, pas s’imposer : demandez-lui s’il le souhaite.']],
    indices: ['« Franchement » : la réponse est nette.', 'Aucune raison donnée.'],
    retenir: 'Un « non » respecté laisse une bonne image. Noter « aucune suite » est une vraie conclusion.'}
];

/* ---------- carnet d'entraînement (sur cet appareil) ---------- */
const ENTR_KEY = 'repere-entrainement-v1', AUTO_KEY = 'repere-mode-autonome';
function lireEntrainement() { try { const x = JSON.parse(localStorage.getItem(ENTR_KEY) || '[]'); return Array.isArray(x) ? x : []; } catch (e) { return []; } }
function ecrireEntrainement(l) { try { localStorage.setItem(ENTR_KEY, JSON.stringify(l.slice(-300))); } catch (e) {} }
function noterEssai(e) { const l = lireEntrainement(); l.push({at: Date.now(), ...e}); ecrireEntrainement(l); }
function modeAutonome() { try { return localStorage.getItem(AUTO_KEY) === '1'; } catch (e) { return false; } }
function setModeAutonome(v) { try { localStorage.setItem(AUTO_KEY, v ? '1' : '0'); } catch (e) {} }

/* Repères indicatifs sur une formulation libre : signalent, n'évaluent pas. */
function reperesFormulation(t) {
  const s = (t || '').toLowerCase(), r = [];
  if (!s.trim()) return r;
  if (s.includes('?')) r.push(['ok', 'Vous posez une question.']); else r.push(['info', 'Pas de point d’interrogation : est-ce une reformulation ? Si oui, terminez par une vérification (« c’est bien ça ? »).']);
  if (/vous m.avez dit|si je comprends|si je résume|vous parlez de|« /.test(s)) r.push(['ok', 'Vous reprenez ses propos.']);
  if (/\d+\s?%|\d[\d\s]*(€|euros?)|économis|moins cher|rentab|gagner \d/.test(s)) r.push(['warn', 'Chiffre ou économie annoncés : sont-ils les siens, vérifiés ?']);
  if (/meilleur|mieux que|plus rapide|garanti|certifi|sans risque/.test(s)) r.push(['warn', 'Promesse ou comparaison : pouvez-vous la prouver ?']);
  if (/défaut|fissure|corrosion|grave|danger/.test(s)) r.push(['warn', 'Vous qualifiez ou dramatisez : vous montrez et situez, le client ou son spécialiste qualifie.']);
  if (/drone|stereo|caméra|lumens/.test(s)) r.push(['info', 'Vous parlez de l’outil : est-ce le moment, ou faut-il d’abord comprendre son objectif ?']);
  return r;
}
function blocFormulation(box, prefixe, onValider) {
  const c = add(box, 'section', undefined, 'card autonome');
  add(c, 'div', 'Je formule moi-même', 'kicker');
  add(c, 'p', 'Écrivez ce que vous diriez, avant de voir les propositions. Facultatif.', 'muted');
  const t = field(c, 'Ma phrase'); t.rows = 3; t.maxLength = 1500; t.value = (typeof drafts === 'object' && drafts[prefixe]) || '';
  t.addEventListener('input', () => { if (typeof keepDraft === 'function') keepDraft(prefixe, t.value); });
  const chk = details(c, 'Je vérifie ma phrase'); const cases = [];
  AUTOCHECK.forEach(l => { const lab = add(chk, 'label', undefined, 'check'); const i = add(lab, 'input'); i.type = 'checkbox'; add(lab, 'span', ' ' + l); cases.push([l, i]); });
  const rep = add(c, 'div', undefined, 'reperes');
  const voir = button(c, 'Voir les propositions', () => {
    rep.replaceChildren(); voir.hidden = true;
    reperesFormulation(t.value).forEach(([k, m]) => add(rep, 'p', m, 'rp rp-' + k));
    onValider(t.value.trim(), cases.filter(([, i]) => i.checked).map(([l]) => l));
  }, true);
  return c;
}

/* ---------- vue Exercices ---------- */
let exCourant = null;
function exercicesView() {
  if (exCourant) return exerciceView(EXERCICES.find(e => e.id === exCourant));
  add(main, 'div', 'MISES EN SITUATION', 'eyebrow');
  add(main, 'h1', 'Exercices');
  add(main, 'p', 'Dix situations délicates, avec des réponses ambiguës. Chaque choix reçoit un retour expliqué par ce que le prospect a dit : juste, à nuancer ou à éviter. Pas de note chiffrée.', 'intro');
  const essais = lireEntrainement(), dernier = id => essais.filter(x => x.id === id).pop();
  const l = add(main, 'div', undefined, 'dv-stack');
  EXERCICES.forEach(e => { const d = dernier(e.id); button(l, e.id + ' · ' + e.titre + (d ? ' — ' + NIV[d.niveau][0] : ''), () => { exCourant = e.id; render(); window.scrollTo(0, 0); }); });
  bilanView(main);
}
function exerciceView(e) {
  add(main, 'div', e.id + ' · ' + e.cible.toUpperCase(), 'eyebrow');
  add(main, 'h1', e.titre);
  add(main, 'p', 'Compétence : ' + e.comp, 'badge');
  const ech = add(main, 'section', undefined, 'card');
  e.echange.forEach(([qui, t]) => { add(ech, 'div', qui === 'Vous' ? 'Vous dites' : 'Le prospect répond', 'kicker'); add(ech, 'p', '« ' + t + ' »', qui === 'Vous' ? '' : 'question'); });
  add(main, 'p', 'Que répondez-vous ?', 'question');
  const hoteF = add(main, 'div'), zone = add(main, 'div');
  let formulation = '', coche = [];
  const montrer = () => {
    zone.replaceChildren();
    const list = add(zone, 'div', undefined, 'dv-stack'), retour = add(zone, 'div');
    e.choix.forEach(([t, niv, pq], i) => button(list, t, () => {
      retour.replaceChildren();
      const c = add(retour, 'section', undefined, 'card retour ' + NIV[niv][1]);
      add(c, 'div', 'Retour', 'kicker'); add(c, 'h3', NIV[niv][0]); add(c, 'p', pq);
      add(c, 'h3', 'Les indices dans l’échange'); e.indices.forEach(x => add(c, 'p', '• ' + x));
      if (niv !== 'juste') { add(c, 'h3', 'Une réponse plus juste'); add(c, 'p', e.choix.find(x => x[1] === 'juste')[0], 'question'); }
      add(c, 'h3', 'À retenir'); add(c, 'p', e.retenir);
      if (formulation) { add(c, 'h3', 'Votre phrase'); add(c, 'p', '« ' + formulation + ' »'); add(c, 'p', 'Comparez-la vous-même avec la réponse juste : reprend-elle ses mots, sans présumer ni promettre ?', 'muted'); }
      noterEssai({id: e.id, choix: i, niveau: niv, formulation, autocheck: coche});
      const a = add(retour, 'div', undefined, 'actions');
      const idx = EXERCICES.indexOf(e);
      if (idx < EXERCICES.length - 1) button(a, 'Exercice suivant ›', () => { exCourant = EXERCICES[idx + 1].id; render(); window.scrollTo(0, 0); }, true);
      button(a, 'Rejouer', () => { exCourant = e.id; render(); window.scrollTo(0, 0); });
      button(a, 'Liste et bilan', () => { exCourant = null; render(); window.scrollTo(0, 0); });
      retour.scrollIntoView && retour.scrollIntoView({behavior: 'smooth', block: 'start'});
    }));
  };
  blocFormulation(hoteF, 'exercice:' + e.id, (f, c) => { formulation = f; coche = c; if (typeof clearDraft === 'function') clearDraft('exercice:' + e.id); montrer(); });
  const a = add(main, 'div', undefined, 'actions'); button(a, '← Tous les exercices', () => { exCourant = null; render(); });
}
function bilanView(box) {
  const essais = lireEntrainement().filter(x => x.id && NIV[x.niveau]);
  const c = add(box, 'section', undefined, 'card bilan');
  add(c, 'div', 'Bilan', 'kicker'); add(c, 'h2', 'Où j’en suis');
  if (!essais.length) { add(c, 'p', 'Aucun exercice joué pour l’instant.', 'muted'); return; }
  add(c, 'p', 'D’après votre dernier choix sur chaque situation. Le bilan explique, il ne note pas.', 'muted');
  const groupes = {juste: [], nuance: [], eviter: []}, jamais = [];
  EXERCICES.forEach(e => { const d = essais.filter(x => x.id === e.id).pop(); if (d) groupes[d.niveau].push([e, d]); else jamais.push(e); });
  [['juste', 'Acquis'], ['nuance', 'À consolider'], ['eviter', 'À retravailler']].forEach(([k, titre]) => {
    if (!groupes[k].length) return;
    add(c, 'h3', titre);
    groupes[k].forEach(([e, d]) => { const p = add(c, 'p'); add(p, 'strong', e.comp + ' (' + e.id + ') : '); add(p, 'span', e.choix[d.choix][2]); });
  });
  if (jamais.length) add(c, 'p', 'Pas encore joué : ' + jamais.map(e => e.id + ' ' + e.titre).join(', ') + '.', 'muted');
  const f = essais.filter(x => x.formulation).length;
  add(c, 'p', f ? `Vous avez formulé vous-même ${f} réponse${f > 1 ? 's' : ''} : relisez-les dans le carnet.` : 'Astuce : écrivez votre phrase avant de voir les propositions, c’est le meilleur entraînement.', 'muted');
}

/* ---------- 4 niveaux et 5 familles : lexique et carte « besoin » ---------- */
function lexiqueBesoins(box, ouvert) {
  const d = details(box, 'Les 4 niveaux du besoin et les 5 familles'); if (ouvert) d.open = true;
  NIVEAUX_BESOIN.forEach(([n, t], i) => { const p = add(d, 'p'); add(p, 'strong', (i + 1) + '. ' + n + ' : '); add(p, 'span', t); });
  add(d, 'p', 'Familles (pour structurer, pas une échelle) : ' + FAMILLES_BESOIN.map(([n, t]) => n + ' (' + t + ')').join(' · ') + '.', 'muted');
  add(d, 'p', 'Mêmes mots dans BI : la fiche prospect y garde ces quatre niveaux séparés.', 'muted');
}
const besoinReelCardAvant = typeof besoinReelCard === 'function' ? besoinReelCard : null;
if (besoinReelCardAvant) besoinReelCard = function (box, key) {
  besoinReelCardAvant(box, key);
  if (!FAMILLE_DE[key]) return;
  const c = add(box, 'section', undefined, 'card niveaux');
  add(c, 'div', 'Les 4 niveaux, pour ce prospect', 'kicker');
  const dem = (typeof path !== 'undefined' && path[0]) ? path[0].text : '';
  [['Demande exprimée', dem ? '« ' + dem + ' »' : 'À noter avec ses mots.'],
    ['Besoin réel', typeof besoinPhrase === 'function' ? besoinPhrase(key) : ''],
    ['Besoin prioritaire', FINISH[key].name + (confirmed ? ' : confirmé par le prospect.' : ' : à faire confirmer par le prospect.')],
    ['Déclencheur d’achat', 'À découvrir : « Qu’est-ce qui vous ferait agir maintenant, et qu’est-ce qui doit être réuni pour décider ? »']]
    .forEach(([l, v]) => { const r = add(c, 'div', undefined, 'facts'); add(r, 'strong', l); add(r, 'p', v); });
  add(c, 'p', 'Famille : ' + FAMILLE_DE[key].join(', ') + '.', 'muted');
};

/* ---------- branchements : vues, mode autonome dans la découverte, carnet ---------- */
const renderAvantEntr = render;
render = function () {
  if (view !== 'exercices') { renderAvantEntr(); apresRendu(); return; }
  if (timer) { clearInterval(timer); timer = null; remaining = 30; }
  main.replaceChildren();
  document.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-current', b.dataset.view === view ? 'page' : 'false'));
  exercicesView();
};
function apresRendu() {
  if (view === 'home') {
    const st = main.querySelector ? main.querySelector('.dv-stack') : null;
    if (st) button(st, 'Mises en situation (R01 à R10)', () => { exCourant = null; go('exercices'); });
    lexiqueBesoins(main);
  }
  if (view === 'discovery' && !node.startsWith('fin:')) {
    const ligne = add(main, 'label', undefined, 'check autonome-toggle'); const i = add(ligne, 'input'); i.type = 'checkbox'; i.checked = modeAutonome();
    add(ligne, 'span', ' Mode « je formule moi-même » : j’écris ma relance avant de voir les réponses du prospect');
    i.onchange = () => { setModeAutonome(i.checked); render(); };
    if (modeAutonome()) masquerChoix();
  }
  if (view === 'notes') carnetEntrainement(main);
}
function masquerChoix() {
  if (!main.querySelectorAll) return;
  const stacks = [...main.querySelectorAll('.dv-stack')], list = stacks[stacks.length - 1]; if (!list) return;
  const n = tree(activeTarget())[node]; if (!n) return;
  list.hidden = true;
  const hote = document.createElement('div'); list.parentNode.insertBefore(hote, list);
  blocFormulation(hote, 'autonome:' + activeTarget().id + ':' + node, (f, c) => {
    noterEssai({decouverte: activeTarget().name, question: n.question, formulation: f, autocheck: c});
    list.hidden = false;
  });
}
function carnetEntrainement(box) {
  const l = lireEntrainement();
  const c = add(box, 'section', undefined, 'card');
  add(c, 'h2', 'Mon carnet d’entraînement');
  add(c, 'p', 'Vos formulations et vos choix aux exercices, gardés sur cet appareil.', 'muted');
  const f = l.filter(x => x.formulation).slice(-30).reverse();
  if (!f.length) add(c, 'p', 'Aucune formulation enregistrée. Activez le mode « je formule moi-même » ou jouez un exercice.', 'muted');
  f.forEach(x => { const r = add(c, 'div', undefined, 'facts'); add(r, 'strong', new Date(x.at).toLocaleDateString('fr-FR') + ' · ' + (x.id ? x.id + ' ' + (EXERCICES.find(e => e.id === x.id) || {}).titre + (NIV[x.niveau] ? ' — ' + NIV[x.niveau][0] : '') : (x.decouverte || 'Découverte') + ' · ' + x.question)); add(r, 'p', '« ' + x.formulation + ' »'); });
  if (l.length) {
    button(c, 'Exporter mon carnet d’entraînement', () => download({format: 'repere-entrainement', version: 1, exporteLe: new Date().toISOString(), essais: l}, 'Repere-entrainement-' + new Date().toISOString().slice(0, 10) + '.json'));
    button(c, 'Effacer le carnet d’entraînement', () => { if (confirm('Effacer toutes les traces d’entraînement de cet appareil ?')) { ecrireEntrainement([]); render(); } });
  }
  bilanView(box);
}
