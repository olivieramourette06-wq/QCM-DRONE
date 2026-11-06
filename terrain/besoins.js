'use strict';
/* BI (Terrain) — méthode commerciale : 6 étapes de découverte, taxonomie des besoins à deux niveaux,
   aide à l'argumentaire. Même vocabulaire que Repère. Données seulement : aucune décision automatique.
   Règles : montrer et situer, jamais mesurer ni qualifier ; aucun gain chiffré ; aucune référence inventée. */

/* Les six étapes. Les questions sont des exemples à adapter, pas un questionnaire à réciter. */
const ETAPES = [
  {id: 'e1', nom: 'Situation', but: 'Comprendre l’existant : installations, pratiques, organisation, contraintes.', q: [
    ['situation', 'Comment procédez-vous aujourd’hui pour observer l’intérieur de vos installations ?'],
    ['installations', 'Quelles installations, combien, et comment y accède-t-on ?'],
    ['qui', 'Qui s’en occupe aujourd’hui : vos équipes, un prestataire, un organisme de contrôle ?'],
    ['moment', 'À quel moment de l’année ou de l’activité ces installations sont-elles disponibles ?']]},
  {id: 'e2', nom: 'Difficultés ou opportunités', but: 'Problèmes réels, insatisfactions, mais aussi projets et améliorations sans problème.', q: [
    ['difficulte', 'Qu’est-ce qui vous pose le plus de difficultés aujourd’hui ?'],
    ['ameliorer', 'Qu’aimeriez-vous pouvoir améliorer, même si tout fonctionne correctement ?'],
    ['projet', 'Avez-vous un projet à venir : travaux, revêtement, contrôle, réorganisation ?']]},
  {id: 'e3', nom: 'Conséquences et enjeux', but: 'Effets opérationnels, humains, économiques ou décisionnels, tels qu’il les décrit. Ne rien inventer.', q: [
    ['consequence', 'Quelles conséquences cela entraîne-t-il ?'],
    ['mobilise', 'Qui est concerné, et combien de temps ou de personnes cela mobilise-t-il ?'],
    ['sirien', 'Que se passe-t-il si rien ne change ?']]},
  {id: 'e4', nom: 'Attentes', but: 'La situation souhaitée et ses critères de réussite.', q: [
    ['attente', 'Qu’aimeriez-vous améliorer en priorité ?'],
    ['reussite', 'À quoi verriez-vous que c’est réussi ?'],
    ['forme', 'Sous quelle forme une information vous serait-elle utile : direct, fichiers, document ?']]},
  {id: 'e5', nom: 'Priorisation', but: 'Faire choisir le besoin prioritaire, sans effacer les autres.', q: [
    ['priorite', 'Parmi ces éléments, lequel est le plus important pour vous ?'],
    ['ensuite', 'Et ensuite ?']]},
  {id: 'e6', nom: 'Décision', but: 'Motivations, conditions, freins, acteurs, calendrier, prochaine étape. Sans conclure à une vente.', q: [
    ['inciter', 'Qu’est-ce qui vous inciterait à modifier votre fonctionnement actuel ?'],
    ['empecher', 'Qu’est-ce qui pourrait vous empêcher d’avancer ?'],
    ['acteurs', 'Qui d’autre participe à la décision ?'],
    ['calendrier', 'Quel calendrier envisagez-vous ? (budget, seulement s’il est évoqué)'],
    ['suite', 'Quelle prochaine étape convenons-nous ?']]}
];
const ETATS_ETAPE = {'': 'auto', ok: 'Renseigné', approfondir: 'À approfondir', sansobjet: 'Sans objet'};

/* Niveau 1 : cinq familles (axes d'analyse, pas une pyramide). */
const FAMILLES = {
  A: ['Fonctionnel', 'Accomplir une tâche, résoudre un problème, disposer d’informations exploitables.'],
  B: ['Économique', 'Réduire coûts et immobilisations, mieux utiliser les ressources.'],
  C: ['Sécurité', 'Protéger les personnes, les biens et les installations.'],
  D: ['Confort, simplicité', 'Gagner du temps, réduire les contraintes d’organisation.'],
  E: ['Psychologique, relationnel', 'Être rassuré, disposer de preuves partageables, crédibilité.']
};

/* Niveau 2 : besoins métier, rattachés à une ou plusieurs familles. Séparés des prestations. */
const BESOINS_METIER = [
  {id: 'securite', nom: 'Sécurité des personnes et des installations', fam: ['C'], def: 'Éviter qu’une personne entre ou s’expose uniquement pour regarder.',
    ex: {agri: 'Ne plus descendre dans une cuve pour regarder.', indus: 'Limiter les entrées en espace confiné consacrées à l’observation.', bat: 'Éviter nacelle ou cordistes pour un simple repérage.'}},
  {id: 'etat', nom: 'Connaissance de l’état intérieur', fam: ['A'], def: 'Voir ce qui n’est pas visible depuis l’ouverture, avant de décider.',
    ex: {agri: 'Voir le haut des parois d’une cuve béton.', indus: 'Voir l’intérieur d’une cuve de process pendant l’arrêt.', bat: 'Voir l’intérieur d’une pile creuse ou d’un caisson.'}},
  {id: 'continuite', nom: 'Continuité d’exploitation', fam: ['B', 'A'], def: 'Observer sans allonger l’arrêt ni perturber l’activité.',
    ex: {agri: 'Intervenir entre deux campagnes.', indus: 'Tenir dans la fenêtre d’arrêt technique.', bat: 'Ne pas fermer l’ouvrage plus longtemps que prévu.'}},
  {id: 'couts', nom: 'Maîtrise des coûts et des immobilisations', fam: ['B'], def: 'Éviter des moyens d’accès lourds pour la seule observation.',
    ex: {agri: 'Éviter un échafaudage dans la cuve.', indus: 'Éviter l’échafaudage ou la nacelle pour regarder.', bat: 'Éviter nacelle, cordistes ou fermeture de voie pour un repérage.'}},
  {id: 'preuves', nom: 'Traçabilité et preuves visuelles', fam: ['A', 'E'], def: 'Disposer d’images datées, rangées, partageables.',
    ex: {agri: 'Garder une trace de l’état avant revêtement.', indus: 'Joindre des images au dossier de maintenance.', bat: 'Images avant travaux pour le dossier de consultation.'}},
  {id: 'controles', nom: 'Préparation des contrôles (dans la limite du service)', fam: ['A', 'E'], def: 'Préparer la visite d’un organisme ou d’un inspecteur, sans certificat ni avis.',
    ex: {agri: 'Préparer le passage du bureau de contrôle.', indus: 'Aider l’inspecteur à cibler son examen.', bat: 'Préparer l’inspection détaillée du gestionnaire.'}},
  {id: 'maintenance', nom: 'Suivi et planification de la maintenance', fam: ['A', 'B', 'D'], def: 'Retrouver les mêmes zones d’une visite à l’autre, planifier.',
    ex: {agri: 'Comparer d’une année sur l’autre après les vendanges.', indus: 'Suivre d’un arrêt à l’autre.', bat: 'Suivre à chaque visite du programme de surveillance.'}},
  {id: 'decision', nom: 'Partage de l’information et décision', fam: ['A', 'E'], def: 'Montrer les images à ceux qui décident ou interviennent.',
    ex: {agri: 'Montrer au conseil d’administration ou à l’applicateur.', indus: 'Partager avec le fabricant ou la direction.', bat: 'Transmettre au maître d’œuvre.'}},
  {id: 'simplicite', nom: 'Simplicité et organisation', fam: ['D'], def: 'Moins de coordination, une journée regroupée, préparation claire.',
    ex: {agri: 'Regrouper toutes les cuves un même vendredi.', indus: 'Une seule intervention pour plusieurs ouvrages.', bat: 'Plusieurs volumes le même jour avec l’accord du gestionnaire.'}},
  {id: 'patrimoine', nom: 'Préservation du patrimoine technique', fam: ['E', 'B'], def: 'Prendre soin d’installations ou d’ouvrages de valeur, documenter leur histoire.',
    ex: {agri: 'Cuves béton anciennes à préserver.', indus: 'Équipements anciens encore en service.', bat: 'Bâtiment ancien, caves voûtées, ouvrage d’art.'}}
];
const besoinMetier = id => BESOINS_METIER.find(b => b.id === id);

/* Aide à l'argumentaire : besoin prioritaire → bénéfice → preuve disponible → proposition → validation.
   « Preuves » = ce qui existe réellement au démarrage ; jamais de référence client ni de chiffre inventés. */
const PREUVES = {
  video: 'Vidéo de démonstration du Stereo 3 (constructeur), à montrer sur la tablette.',
  deroule: 'Déroulé d’une intervention : arrivée, préparation, vol depuis l’ouverture, récupération, fichiers.',
  livrable: 'Exemple de livrable fictif : vidéos et photos datées par installation, zones non filmées signalées.',
  rapport: 'Exemple de rapport détaillé fictif : observation décrite, zone, repère disponible, photo.',
  demo: 'Démonstration encadrée sur site, si elle est disponible et réalisable.'
};
const ARGUMENTS = {
  securite: {benefice: 'Les entrées consacrées uniquement à regarder peuvent être évitées, si la mission est réalisable depuis l’ouverture.',
    preuves: ['deroule', 'video'], proposition: 'Offre classique : vol depuis l’ouverture, direct sur écran, fichiers datés. Préparation définie avec le responsable du site.',
    limites: 'Je ne remplace que l’observation : les entrées pour travaux restent nécessaires. La cage ne garantit pas l’absence de contact. Hors ATEX.',
    angles: {agri: 'Atmosphère des cuves (CO₂) : personne n’entre, la mesure d’air reste faite par le site.', indus: 'Le permis d’entrée reste au site ; je n’entre jamais.', bat: 'Zone au sol fermée, accord du gestionnaire, repérage amiante avant le vol.'},
    objections: [['Nous y entrons depuis toujours.', 'Je respecte l’expérience de vos équipes. L’apport porte seulement sur les entrées faites pour regarder.'], ['Et si le drone reste coincé ?', 'La récupération est définie avant le vol ; je n’entre jamais le chercher.']],
    validation: 'Combien de ces entrées servent seulement à regarder ?'},
  etat: {benefice: 'Il voit ce qui lui échappe depuis l’ouverture, en direct, avant de décider.',
    preuves: ['video', 'livrable'], proposition: 'Offre classique : direct, vidéos et photos datées par installation, zones non filmées signalées.',
    limites: 'Je montre et je situe ; je ne mesure pas et je ne qualifie pas. Seules les zones accessibles à la caméra sont filmées.',
    angles: {agri: 'Cuves béton et inox : parois hautes, plafond, angles.', indus: 'Cuves de process, gaines, foyers vus pendant l’arrêt.', bat: 'Intérieur de piles creuses, caissons, combles, sous-toitures.'},
    objections: [['Pouvez-vous me dire si c’est grave ?', 'Je montre et je situe. Votre spécialiste caractérise et décide.'], ['Mon prestataire le fait déjà.', 'Si ses images répondent à votre besoin, je ne propose pas de doublon.']],
    validation: 'Si vous pouviez voir ces zones-là, est-ce que cela répondrait à votre question ?'},
  continuite: {benefice: 'L’observation se cale dans une fenêtre déjà prévue, sans l’allonger, à vérifier sur son planning.',
    preuves: ['deroule'], proposition: 'Intervention un vendredi fixé à l’avance, dans la fenêtre d’arrêt ou de disponibilité annoncée.',
    limites: 'Pas d’urgence, pas d’intervention le jour même ; je ne promets pas une durée avant d’avoir vu les accès.',
    angles: {agri: 'Après les vendanges, cuves vides et nettoyées.', indus: 'Pendant l’arrêt technique, ouvrage consigné et refroidi.', bat: 'Pendant la fermeture prévue de l’ouvrage.'},
    objections: [['Seulement le vendredi ?', 'Oui, sur rendez-vous fixé longtemps à l’avance, sans urgence.']],
    validation: 'Quelle fenêtre de disponibilité pourrions-nous retenir ?'},
  couts: {benefice: 'Des moyens d’accès lourds peuvent devenir inutiles pour la seule observation, à comparer sur son cas.',
    preuves: ['deroule', 'livrable'], proposition: 'Offre classique, devis forfaitaire selon le nombre d’installations.',
    limites: 'Aucune économie annoncée : on compare ensemble ce que coûte l’accès aujourd’hui et le devis. Les travaux restent à faire.',
    angles: {agri: 'Échafaudage ou nacelle dans la cuve.', indus: 'Échafaudage, nacelle, temps d’équipe pendant l’arrêt.', bat: 'Nacelle, cordistes, fermeture de voie.'},
    objections: [['C’est trop cher.', 'Qu’est-ce qui vous paraît trop cher : le montant, ou ce que vous en retirez ? Comparons avec ce que l’accès coûte aujourd’hui.']],
    validation: 'Que coûte aujourd’hui la mise en place de l’accès pour regarder ?'},
  preuves: {benefice: 'Il dispose d’images datées et rangées, qu’il peut retrouver et transmettre.',
    preuves: ['livrable', 'rapport'], proposition: 'Offre classique ; en option, rapport détaillé qui décrit et situe chaque observation.',
    limites: 'Le document ne remplace aucun contrôle imposé ; son usage est à convenir avec le destinataire.',
    angles: {agri: 'Trace avant et après revêtement.', indus: 'Pièce jointe au dossier de maintenance.', bat: 'Dossier de consultation des entreprises.'},
    objections: [['Ce document sera-t-il accepté ?', 'Il documente ce qui est visible et où. Son usage se convient avec le destinataire.']],
    validation: 'Qui devra retrouver ces images, et sous quelle forme ?'},
  controles: {benefice: 'L’organisme ou l’inspecteur peut préparer sa visite avec des images de l’intérieur.',
    preuves: ['livrable'], proposition: 'Images avant le passage du contrôle ; rapport détaillé en option.',
    limites: 'Ni certificat, ni avis, ni contrôle réglementaire : je complète, je ne remplace pas.',
    angles: {agri: 'Avant le passage du bureau de contrôle.', indus: 'Avant l’examen de l’inspecteur.', bat: 'Avant l’inspection détaillée périodique.'},
    objections: [['Cela remplace-t-il le contrôle ?', 'Non. Les images aident à le préparer ; le contrôle reste celui de l’organisme.']],
    validation: 'Ces images aideraient-elles votre contrôleur à préparer sa visite ?'},
  maintenance: {benefice: 'Il retrouve les mêmes zones d’une visite à l’autre et peut comparer les vues.',
    preuves: ['livrable', 'rapport'], proposition: 'Rapport détaillé et, si souhaité, suivi sur plusieurs visites, au rythme convenu.',
    limites: 'Je ne dis pas quand intervenir. Le repérage d’une année sur l’autre reste à valider pendant la démonstration du Stereo 3.',
    angles: {agri: 'D’une année sur l’autre, après les vendanges.', indus: 'D’un arrêt technique à l’autre.', bat: 'À chaque visite du programme de surveillance.'},
    objections: [['Je ne veux pas m’engager plusieurs années.', 'Le suivi est facultatif : on peut commencer par un passage ponctuel.']],
    validation: 'Quel rythme serait utile pour vous ?'},
  decision: {benefice: 'Ceux qui décident voient la même chose que lui, sans se déplacer.',
    preuves: ['livrable', 'video'], proposition: 'Visionnage en direct possible, puis fichiers partagés au destinataire convenu.',
    limites: 'Les images restent neutres, identiques quel que soit le prestataire choisi ensuite.',
    angles: {agri: 'Conseil d’administration, œnologue, applicateur.', indus: 'Direction, fabricant, service maintenance.', bat: 'Maître d’œuvre, bureau d’études, gestionnaire.'},
    objections: [['Vous allez recommander quelqu’un ?', 'Non. Je fournis les images ; le choix du prestataire vous appartient.']],
    validation: 'À qui faudra-t-il montrer ces images, et pour quelle décision ?'},
  simplicite: {benefice: 'Une seule journée préparée à l’avance pour plusieurs installations, si les accès le permettent.',
    preuves: ['deroule'], proposition: 'Journée regroupée un vendredi, préparation listée à l’avance avec le responsable du site.',
    limites: 'Regroupement seulement si disponibilités, accès et trajets le permettent ; vérifié avant toute date.',
    angles: {agri: 'Cuves libres ensemble après les mises.', indus: 'Ouvrages disponibles pendant le même arrêt.', bat: 'Volumes accessibles le même jour.'},
    objections: [['Je n’ai pas le temps de préparer.', 'La préparation est listée à l’avance ; si aucun vendredi ne convient, je ne promets pas la mission.']],
    validation: 'Quelles installations seraient disponibles ensemble ?'},
  patrimoine: {benefice: 'L’état intérieur d’installations de valeur est documenté, daté et conservé.',
    preuves: ['livrable', 'rapport'], proposition: 'Offre classique ; rapport détaillé en option pour un dossier de référence.',
    limites: 'Pas d’avis sur l’état ni sur la valeur ; uniquement des images situées.',
    angles: {agri: 'Cuves béton anciennes.', indus: 'Équipements anciens toujours en service.', bat: 'Caves voûtées, bâtiments anciens, ouvrages d’art.'},
    objections: [['Pourquoi maintenant ?', 'Seulement si un projet ou une décision le demande ; sinon, rien ne presse.']],
    validation: 'Ce dossier servirait-il à une décision précise ?'}
};
const PROCHAINES = ['Envoyer une information complémentaire', 'Rendez-vous technique', 'Démonstration', 'Devis', 'Lettre d’intention (2027)', 'Relance à une date convenue', 'Aucune suite'];
const STATUTS = [['identifie', 'Prospect identifié'], ['decouverte', 'Découverte en cours'], ['qualifie', 'Prospect qualifié'], ['priorite', 'Besoin prioritaire choisi'],
  ['rdv', 'Rendez-vous ou étude envisagé'], ['dossier', 'Dossier créé'], ['proposition', 'Proposition envoyée'], ['confirme', 'Mission confirmée'],
  ['reporte', 'Reportée'], ['suivi', 'Suivi ultérieur'], ['sanssuite', 'Sans suite']];
const statutNom = k => (STATUTS.find(s => s[0] === k) || STATUTS[0])[1];
