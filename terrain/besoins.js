'use strict';
/* BI (Terrain) — méthode commerciale : 6 étapes de découverte, taxonomie des besoins à deux niveaux,
   aide à l'argumentaire. Même vocabulaire que Repère. Données seulement : aucune décision automatique.
   Règles : montrer et situer, jamais mesurer ni qualifier ; aucun gain chiffré ; aucune référence inventée. */

/* Les six étapes, en entonnoir : du plus large au plus précis. Chaque question existe en trois versions
   (caves et agricole, industriel, bâtiments et ouvrages) ; on saute celles qui ne conviennent pas. */
const ETAPES = [
  {id: 'e1', nom: 'Situation', but: 'Comment il fait aujourd’hui : ses installations, qui s’en occupe, quand elles sont disponibles.', q: [
    ['situation', {agri: 'Aujourd’hui, comment vérifiez-vous l’intérieur de vos cuves : qui le fait, avec quoi, et à quel moment ?',
      indus: 'Aujourd’hui, comment est vérifié l’intérieur de vos cuves, foyers ou réservoirs : qui le fait, avec quoi, à quelle occasion ?',
      bat: 'Aujourd’hui, comment sont visités vos charpentes, piles, caves ou galeries : qui y va, et avec quel moyen d’accès ?'}],
    ['installations', {agri: 'Combien de cuves avez-vous : béton, inox, résine ? Quelles tailles, et par où entre-t-on : porte, trou d’homme, trappe du haut ?',
      indus: 'Quels ouvrages sont concernés : cuves de process, foyer de chaudière, réservoir sprinkler, gaines ? Combien, quelle hauteur, et quelle taille fait la plus petite ouverture ?',
      bat: 'Quels volumes sont concernés : charpente, comble, pile creuse, caisson, cave voûtée, galerie ? Quelles surfaces ou hauteurs, et par où y accède-t-on ?'}],
    ['qui', {agri: 'Quand avez-vous vu le haut des parois et le plafond de vos cuves pour la dernière fois ? Qu’aviez-vous remarqué ?',
      indus: 'À quand remonte la dernière visite intérieure, et qui l’a faite : vos équipes, le chaudiériste, un organisme de contrôle ?',
      bat: 'À quand remonte la dernière visite de ces volumes, et qui l’a faite : vos services, un bureau d’études, une entreprise ?'}],
    ['moment', {agri: 'À quel moment vos cuves sont-elles vides et nettoyées : après les soutirages, avant les vendanges, en été ?',
      indus: 'Quand vos installations sont-elles arrêtées, vidées et consignées : arrêt technique annuel, fin de campagne ?',
      bat: 'Quand ces volumes sont-ils accessibles sans gêner personne : période de travaux, fermeture, visite programmée ?'}]]},
  {id: 'e2', nom: 'Difficultés ou opportunités', but: 'Ce qui le gêne, ce qu’il ne voit pas, mais aussi ce qu’il aimerait améliorer même quand tout va bien.', q: [
    ['difficulte', {agri: 'Qu’est-ce qui est le plus compliqué quand vous voulez voir l’intérieur d’une cuve : y descendre, l’éclairage, voir le haut, le temps que ça prend ?',
      indus: 'Qu’est-ce qui est le plus contraignant dans ces visites : l’entrée en espace confiné, l’échafaudage, la durée d’arrêt, les autorisations ?',
      bat: 'Qu’est-ce qui est le plus contraignant pour voir ces zones : la nacelle, l’échafaudage, la hauteur, l’accès fermé, la sécurité ?'}],
    ['zones', {agri: 'Y a-t-il des endroits que vous ne voyez jamais bien : le plafond, le haut des parois, la jonction fond-paroi, derrière les équipements ?',
      indus: 'Quelles zones restent mal vues : les parois hautes du foyer, le toit de la cuve, le cône, derrière l’agitateur ou le serpentin ?',
      bat: 'Quelles zones restent mal vues : la sous-face de la toiture, le haut des piles, les angles du caisson, les voûtes ?'}],
    ['ameliorer', {agri: 'Même si tout va bien, y a-t-il quelque chose que vous aimeriez mieux connaître ou mieux suivre sur vos cuves ?',
      indus: 'Même si tout fonctionne, y a-t-il quelque chose que vous aimeriez mieux connaître ou mieux suivre sur ces installations ?',
      bat: 'Même sans souci particulier, y a-t-il quelque chose que vous aimeriez mieux connaître ou mieux suivre sur ces ouvrages ?'}],
    ['projet', {agri: 'Avez-vous des travaux en vue : revêtement à refaire, cuves à remplacer, agrandissement, passage d’un expert ?',
      indus: 'Un arrêt technique, une réparation, un nouveau revêtement ou un contrôle approche-t-il ?',
      bat: 'Des travaux, un diagnostic, une vente ou une visite d’ouvrage sont-ils prévus ?'}]]},
  {id: 'e3', nom: 'Conséquences et enjeux', but: 'Ce que cela lui coûte vraiment, avec ses mots et ses chiffres. Ne rien supposer, ne rien chiffrer à sa place.', q: [
    ['consequence', {agri: 'Quand vous ne voyez pas bien l’intérieur, qu’est-ce que ça change pour vous : une décision de revêtement repoussée, un doute avant de remplir ?',
      indus: 'Quand une zone n’est pas vue, qu’est-ce que ça entraîne : un arrêt qui s’allonge, une réparation découverte tard, une intervention en urgence ?',
      bat: 'Quand une zone n’est pas vue, qu’est-ce que ça change pour vos décisions de travaux ou pour votre bureau d’études ?'}],
    ['mobilise', {agri: 'Pour regarder l’intérieur d’une cuve aujourd’hui, combien de personnes et combien de temps faut-il, matériel compris ?',
      indus: 'Pour une visite intérieure aujourd’hui, combien de personnes, combien de temps d’arrêt, et quel matériel : échafaudage, cordistes, surveillance ?',
      bat: 'Pour une visite aujourd’hui, combien de personnes, combien de temps, et quel matériel : nacelle, échafaudage, fermeture de voie ?'}],
    ['surprise', {agri: 'Avez-vous déjà eu une mauvaise surprise sur une cuve : une reprise imprévue, un vin à reprendre, une remarque d’un auditeur ?',
      indus: 'Avez-vous déjà eu une mauvaise surprise : une réparation imprévue, un redémarrage retardé, une remarque d’un contrôleur ou d’un client ?',
      bat: 'Avez-vous déjà eu une mauvaise surprise : des travaux imprévus, une zone découverte tard, une remarque du bureau d’études ?'}],
    ['sirien', {agri: 'Si vous continuez comme aujourd’hui, qu’est-ce qui vous préoccupe le plus pour les prochaines années ?',
      indus: 'Si rien ne change dans votre façon de faire, qu’est-ce qui vous préoccupe le plus pour les prochains arrêts ?',
      bat: 'Si rien ne change, qu’est-ce qui vous préoccupe le plus pour ces ouvrages dans les prochaines années ?'}]]},
  {id: 'e4', nom: 'Attentes', but: 'Ce qu’il voudrait obtenir, sous quelle forme, pour qui, et à quoi il verrait que c’est utile.', q: [
    ['attente', {agri: 'Si l’intérieur de vos cuves pouvait être filmé sans que personne n’ait à y descendre, qu’aimeriez-vous voir en premier ?',
      indus: 'Si l’intérieur pouvait être filmé sans que personne n’ait à y entrer, qu’aimeriez-vous voir en premier ?',
      bat: 'Si ces volumes pouvaient être filmés sans nacelle ni échafaudage, qu’aimeriez-vous voir en premier ?'}],
    ['reussite', {agri: 'À quoi verriez-vous qu’une inspection vous a servi : savoir quelles cuves traiter, préparer le devis du revêtement, rassurer le conseil ?',
      indus: 'À quoi verriez-vous qu’une inspection vous a servi : préparer l’arrêt, cibler la réparation, répondre au contrôleur ou à votre client ?',
      bat: 'À quoi verriez-vous qu’une inspection vous a servi : orienter le bureau d’études, chiffrer les travaux, compléter le dossier de l’ouvrage ?'}],
    ['forme', {agri: 'Sous quelle forme : regarder en direct avec moi, recevoir les vidéos et photos rangées par cuve, ou un rapport avec chaque observation située ?',
      indus: 'Sous quelle forme : regarder en direct, recevoir les vidéos et photos par ouvrage, ou un rapport avec chaque observation située ?',
      bat: 'Sous quelle forme : regarder en direct, recevoir les vidéos et photos par volume, ou un rapport avec chaque observation située pour le bureau d’études ?'}],
    ['destinataire', {agri: 'Qui regardera ces images : vous, l’œnologue, le maître de chai, l’applicateur du revêtement, un expert ?',
      indus: 'Qui exploitera ces images : vous, la maintenance, le chaudiériste, la qualité, votre client ?',
      bat: 'Qui exploitera ces images : vous, le bureau d’études, l’entreprise de travaux, le propriétaire ?'}],
    ['suivi', {agri: 'Aimeriez-vous comparer vos cuves d’une année sur l’autre, aux mêmes endroits ? À quel rythme ?',
      indus: 'Aimeriez-vous comparer d’un arrêt à l’autre, aux mêmes endroits ? À quel rythme ?',
      bat: 'Aimeriez-vous suivre ces zones d’une visite à l’autre, aux mêmes endroits ? À quel rythme ?'}]]},
  {id: 'e5', nom: 'Priorisation', but: 'Lui faire choisir ce qui compte le plus, sans effacer le reste. C’est lui qui choisit.', q: [
    ['priorite', 'Parmi tout ce que vous m’avez dit, si vous ne deviez traiter qu’un point cette année, lequel serait-ce ?'],
    ['urgence', 'Qu’est-ce qui rend ce point plus important maintenant qu’avant : un projet, un incident, une échéance ?'],
    ['ensuite', 'Et juste après, qu’est-ce qui viendrait ?']]},
  {id: 'e6', nom: 'Décision', but: 'Ce qui le ferait avancer, ce qui le retient, qui décide et quand. Sans conclure à une vente.', q: [
    ['inciter', {agri: 'Qu’est-ce qui vous déciderait à faire une première inspection : voir une démonstration, un prix par cuve, une date avant les vendanges ?',
      indus: 'Qu’est-ce qui vous déciderait à essayer : une démonstration sur un ouvrage, un devis détaillé, une date calée sur l’arrêt ?',
      bat: 'Qu’est-ce qui vous déciderait à essayer : un exemple de livrable, un devis par volume, une date avant les travaux ?'}],
    ['empecher', {agri: 'Qu’est-ce qui pourrait vous faire attendre : le budget de l’année, le calendrier de la cave, l’avis de quelqu’un, un doute sur ce que le drone verra ?',
      indus: 'Qu’est-ce qui pourrait vous faire attendre : le budget, le planning d’arrêt, le plan de prévention, un doute sur ce que le drone verra ?',
      bat: 'Qu’est-ce qui pourrait vous faire attendre : le budget, le marché de travaux, une autorisation, un doute sur ce que le drone verra ?'}],
    ['acteurs', {agri: 'Qui doit donner son accord : le président, le conseil d’administration, l’œnologue, le maître de chai ?',
      indus: 'Qui valide ce type de prestation : le responsable maintenance, la direction du site, le HSE, les achats ?',
      bat: 'Qui valide : le maître d’ouvrage, le gestionnaire, le bureau d’études, la collectivité ?'}],
    ['calendrier', {agri: 'Quand vos cuves seront-elles vides et accessibles la prochaine fois ? Y a-t-il une date limite ?',
      indus: 'Quand est le prochain arrêt technique, et pour quand vous faut-il un devis ?',
      bat: 'Quand ces volumes seront-ils accessibles, et y a-t-il une date de travaux ou de visite à respecter ?'}],
    ['budget', 'Comment se décide ce type de dépense chez vous : budget annuel, devis à comparer, montant au-delà duquel il faut un accord ? (seulement si le sujet vient)'],
    ['suite', {agri: 'Que faisons-nous maintenant : je passe mesurer les ouvertures de vos cuves, je vous envoie un devis, une démonstration, ou je vous rappelle à une date ?',
      indus: 'Que faisons-nous maintenant : une visite pour relever les ouvertures, un devis, une démonstration, ou un rappel avant l’arrêt ?',
      bat: 'Que faisons-nous maintenant : une visite des accès, un devis par volume, un exemple de livrable, ou un rappel à une date ?'}]]}
];
/* Texte d'une question pour un secteur (agri, indus, bat). */
const qTexte = (q, secteur) => typeof q === 'string' ? q : (q[secteur] || q.indus);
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
