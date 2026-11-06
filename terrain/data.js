/* Terrain Stereo 3 — contenu : questionnaires 07, 12 et 21, grilles des calculateurs 08, 13 et 22.
   Modifier ici les questions ou les tarifs ; app.js n'a pas besoin d'être touché. */
'use strict';

const YN3 = ['Oui', 'Non', 'Je ne sais pas'];
const YN = ['oui', 'non'];
const LIVRABLE = ['les vidéos et les photos (offre classique)', 'en plus, le rapport détaillé : observations décrites et situées'];
const SUIVI = ['oui', 'peut-être plus tard', 'non, une inspection ponctuelle'];

/* Grilles industrielle et bâtiments (u = unités de vol par ouvrage) */
const ITEMS_INDUS = [
  {id:'proc',  nm:"Cuve de process jusqu'à 10 m", u:1, court:'Cuve de process'},
  {id:'neuve', nm:'Cuve neuve en atelier (fabricant)', u:1, court:'Cuve neuve'},
  {id:'procG', nm:'Cuve de process > 10 m, agitateur ou serpentin', u:1.5, court:'Grande cuve de process'},
  {id:'chim',  nm:'Cuve chimique neutralisée', u:1.5, court:'Cuve chimique'},
  {id:'chem',  nm:'Cheminée, conduit de fumée', u:2, court:'Cheminée'},
  {id:'spr',   nm:"Réservoir sprinkler, bâche d'eau", u:3, court:'Réservoir sprinkler'},
  {id:'chaud', nm:'Foyer de chaudière', u:10, court:'Foyer de chaudière'},
  {id:'gaine', nm:'Gaine, conduit (par tronçon)', u:1, court:'Tronçon de gaine'},
];
const ITEMS_BAT = [
  {id:'pile',  nm:"Pile creuse jusqu'à 30 m", u:1, court:'Pile creuse'},
  {id:'pileG', nm:'Pile creuse de plus de 30 m', u:2, court:'Grande pile creuse'},
  {id:'trav',  nm:"Travée de caisson d'ouvrage d'art", u:1, court:'Travée de caisson'},
  {id:'cul',   nm:'Culée ou chambre creuse', u:1, court:'Culée / chambre'},
  {id:'charp', nm:'Charpente, comble (par tranche de 200 m² au sol)', u:1, court:'Charpente (tranche 200 m²)'},
  {id:'cave',  nm:"Cave voûtée (par salle, jusqu'à 100 m²)", u:1, court:'Cave voûtée (salle)'},
  {id:'gal',   nm:'Galerie technique, vide sanitaire (par tranche de 50 m)', u:1, court:'Galerie (tranche 50 m)'},
  {id:'ent',   nm:"Réseaux en hauteur d'entrepôt (par tranche de 500 m²)", u:1, court:'Réseaux entrepôt (tranche 500 m²)'},
];

const SECTEURS = {
  agri: {
    nom: 'Agricole', icone: '🍇', mot: 'cuve', mots: 'cuves',
    accroche: 'Caves, coopératives, moulins, réserves d’eau',
    alerte: a => ['q1','q2','q4','q5'].some(k => a[k] === 'Non') || a.q3 === 'Oui',
    alerteTxt: 'Un « non » aux questions 1, 2, 4 ou 5, ou un « oui » à la question 3 : appeler le client avant d’aller plus loin.',
    sections: [
      {t:'Avant tout : 5 questions', f:[
        {id:'q1', type:'radio', o:YN3, l:'Le drone peut-il entrer par l’ouverture et voler uniquement à l’intérieur de la cuve ?'},
        {id:'q2', type:'radio', o:YN3, l:'La plus petite ouverture fait-elle au moins 40 cm ?', h:'45 cm et plus : passage confortable'},
        {id:'q3', type:'radio', o:YN3, l:'Y a-t-il des poussières (grain, farine) ou une zone classée ATEX ?'},
        {id:'q4', type:'radio', o:YN3, l:'Les cuves seront-elles vides et nettoyées le jour de l’intervention ?'},
        {id:'q5', type:'radio', o:YN3, l:'Une personne de votre équipe peut-elle rester à l’ouverture pendant le vol ?'},
      ]},
      {t:'Le client', f:[
        {id:'client', type:'text', l:'Cave / exploitation'},
        {id:'contact', type:'text', l:'Interlocuteur'},
        {id:'tel', type:'tel', l:'Téléphone'},
        {id:'email', type:'email', l:'E-mail'},
        {id:'adresse', type:'textarea', l:'Adresse du site'},
      ]},
      {t:'Les cuves', f:[
        {id:'nbP', type:'num', l:'Nombre de petites cuves (jusqu’à 300 hL)'},
        {id:'nbG', type:'num', l:'Nombre de grandes cuves (plus de 300 hL)'},
        {id:'hauteur', type:'num', u:'m', l:'Hauteur de la plus haute cuve', step:'0.1'},
        {id:'materiau', type:'multi', o:['inox','béton','polyester','acier','autre'], l:'Matériau'},
        {id:'produit', type:'text', l:'Produit stocké'},
        {id:'ouverture', type:'multi', o:['trou d’homme en haut','porte en bas'], l:'Ouverture'},
        {id:'ouv', type:'dims', l:'Dimensions de la plus petite ouverture'},
        {id:'accesOuv', type:'multi', o:['sol','passerelle','échelle'], l:'Accès à l’ouverture'},
        {id:'batis', type:'multi', o:['charpente, dessous de toiture','cave enterrée, voûte','autre'], l:'Bâtiments à voir aussi'},
        {id:'hsp', type:'num', u:'m', l:'Hauteur sous plafond', step:'0.1', show:a => (a.batis||[]).length},
        {id:'surface', type:'num', u:'m²', l:'Surface', show:a => (a.batis||[]).length},
      ]},
      {t:'La préparation', f:[
        {id:'aere', type:'radio', o:YN, l:'Les cuves peuvent être aérées avant le vol'},
        {id:'mesureAir', type:'radio', o:['vous la faites','à prévoir'], l:'Mesure de l’air (CO₂, O₂) avant l’intervention'},
        {id:'consigne', type:'radio', o:YN, l:'Agitateurs et vannes consignables'},
        {id:'prise', type:'radio', o:YN, l:'Prise 230 V à proximité'},
        {id:'consignes', type:'radio', o:['oui, jointes','non'], l:'Consignes de sécurité propres au site'},
      ]},
      {t:'Le besoin', f:[
        {id:'pourquoi', type:'multi', o:['contrôle régulier','avant rénovation','après travaux','demande de l’assureur','autre'], l:'Pourquoi maintenant ?'},
        {id:'livrable', type:'radio', o:LIVRABLE, l:'Ce que le client souhaite recevoir'},
        {id:'suivi', type:'radio', o:SUIVI, l:'Un suivi d’une année sur l’autre'},
        {id:'dest', type:'multi', o:['le client','son expert','son assureur','le rénovateur'], l:'Les images iront à'},
      ]},
      {t:'Quand et comment venir', f:[
        {id:'periode', type:'text', l:'Période souhaitée'},
        {id:'eviter', type:'text', l:'Périodes à éviter (vendanges…)'},
        {id:'horaires', type:'text', l:'Horaires d’accès au site'},
        {id:'vehicule', type:'radio', o:YN, l:'Véhicule jusqu’au chai'},
      ]},
    ],
  },

  indus: {
    nom: 'Industriel', icone: '🏭', mot: 'ouvrage', mots: 'ouvrages', items: ITEMS_INDUS,
    accroche: 'Chaufferies, cuves de process, fabricants de cuves, réservoirs',
    alerte: a => ['q1','q2','q4','q5'].some(k => a[k] === 'Non') || a.q3 === 'Oui',
    alerteTxt: 'Un « non » aux questions 1, 2, 4 ou 5, ou un « oui » à la question 3 : appeler le client avant d’aller plus loin.',
    sections: [
      {t:'Avant tout : 5 questions', f:[
        {id:'q1', type:'radio', o:YN3, l:'Le drone peut-il entrer par l’ouverture et voler uniquement à l’intérieur de l’ouvrage ?'},
        {id:'q2', type:'radio', o:YN3, l:'Le trou d’homme ou l’ouverture fait-il au moins 40 cm ?', h:'45 cm et plus : passage confortable'},
        {id:'q3', type:'radio', o:YN3, l:'La zone est-elle classée ATEX (gaz, vapeurs, poussières combustibles) ?'},
        {id:'q4', type:'radio', o:YN3, l:'L’ouvrage sera-t-il à l’arrêt, consigné, vidé et refroidi ?'},
        {id:'q5', type:'radio', o:YN3, l:'Un surveillant du site peut-il rester à l’ouverture pendant le vol ?'},
      ]},
      {t:'Le client et le site', f:[
        {id:'client', type:'text', l:'Entreprise / site'},
        {id:'contact', type:'text', l:'Interlocuteur et fonction'},
        {id:'tel', type:'tel', l:'Téléphone'},
        {id:'email', type:'email', l:'E-mail'},
        {id:'adresse', type:'textarea', l:'Adresse du site'},
      ]},
      {t:'Les installations', f:[
        {id:'qty', type:'qty', l:'Nombre d’ouvrages à voir, par type', h:'Réseaux en hauteur d’entrepôt : créer plutôt un dossier « Bâtiments et ouvrages ».'},
        {id:'autreOuv', type:'text', l:'Autre ouvrage (à chiffrer à part)'},
        {id:'dims', type:'text', l:'Dimensions (diamètre × hauteur)'},
        {id:'ouv', type:'dims', l:'Plus petite ouverture'},
        {id:'produit', type:'text', l:'Produit stocké ou utilisé'},
        {id:'materiau', type:'multi', o:['acier','inox','béton réfractaire','PRV, PEHD'], l:'Matériau'},
        {id:'accesOuv', type:'multi', o:['sol','plateforme','nacelle'], l:'Accès à l’ouverture'},
      ]},
      {t:'Règles du site', f:[
        {id:'pdp', type:'radio', o:YN, l:'Plan de prévention'},
        {id:'permis', type:'radio', o:YN, l:'Permis de travail ou d’entrée en espace confiné'},
        {id:'accueil', type:'text', l:'Accueil sécurité : durée'},
        {id:'habil', type:'multi', o:['N1','N2','MASE','aucune'], l:'Habilitations demandées'},
        {id:'epi', type:'text', l:'EPI imposés'},
        {id:'temp', type:'num', u:'°C', l:'Température intérieure le jour J'},
      ]},
      {t:'Le besoin', f:[
        {id:'pourquoi', type:'multi', o:['avant un arrêt technique','suivi régulier','après travaux','avant livraison (fabricant)','demande de l’assureur','autre'], l:'Pourquoi maintenant ?'},
        {id:'dateArret', type:'text', l:'Date d’arrêt ou date imposée'},
        {id:'livrable', type:'radio', o:LIVRABLE, l:'Ce que le client souhaite recevoir'},
        {id:'suivi', type:'radio', o:SUIVI, l:'Un suivi d’un arrêt à l’autre'},
        {id:'dest', type:'multi', o:['la maintenance','son expert','son assureur','l’organisme de contrôle','l’entreprise de travaux'], l:'Les images iront à'},
      ]},
      {t:'Accès et commande', f:[
        {id:'horaires', type:'text', l:'Horaires d’accès au site'},
        {id:'samedi', type:'radio', o:YN, l:'Intervention le samedi possible'},
        {id:'bc', type:'radio', o:YN, l:'Bon de commande obligatoire'},
        {id:'refFour', type:'radio', o:YN, l:'Référencement fournisseur à faire'},
        {id:'delaiPaie', type:'num', u:'jours', l:'Délai de paiement'},
        {id:'prise', type:'radio', o:YN, l:'Prise 230 V à proximité'},
      ]},
    ],
  },

  bat: {
    nom: 'Bâtiments et ouvrages', icone: '🏛️', mot: 'volume', mots: 'volumes', items: ITEMS_BAT,
    accroche: 'Ouvrages d’art, charpentes, caves voûtées, galeries, avant travaux',
    alerte: a => ['q1','q2','q3','q4','q5'].some(k => a[k] === 'Non'),
    alerteTxt: 'Un « non » à l’une des 5 questions : appeler le client avant d’aller plus loin.',
    sections: [
      {t:'Avant tout : 5 questions', f:[
        {id:'q1', type:'radio', o:YN3, l:'Le drone peut-il entrer par une trappe ou une porte et voler uniquement à l’intérieur du volume ?'},
        {id:'q2', type:'radio', o:YN3, l:'La trappe ou l’ouverture fait-elle au moins 40 cm ?', h:'45 cm et plus : passage confortable'},
        {id:'q3', type:'radio', o:YN3, l:'Le repérage amiante est-il fait, sans flocage ni matériau friable non traité dans les zones à survoler ?'},
        {id:'q4', type:'radio', o:YN3, l:'Le bâtiment sera-t-il vide, ou la zone au sol fermée, pendant le vol ?'},
        {id:'q5', type:'radio', o:YN3, l:'Le gestionnaire donnera-t-il son accord écrit et ouvrira-t-il les accès ?'},
      ]},
      {t:'Le client et l’ouvrage', f:[
        {id:'client', type:'text', l:'Bureau d’études / entreprise'},
        {id:'contact', type:'text', l:'Interlocuteur et fonction'},
        {id:'gestionnaire', type:'text', l:'Gestionnaire de l’ouvrage'},
        {id:'tel', type:'tel', l:'Téléphone'},
        {id:'email', type:'email', l:'E-mail'},
        {id:'adresse', type:'textarea', l:'Ouvrage ou bâtiment, commune'},
      ]},
      {t:'Les volumes', f:[
        {id:'qty', type:'qty', l:'Nombre de piles, travées, salles ou tranches, par type'},
        {id:'autreOuv', type:'text', l:'Autre volume (à chiffrer à part)'},
        {id:'dims', type:'text', l:'Hauteur, surface ou longueur'},
        {id:'ouv', type:'dims', l:'Plus petite ouverture'},
        {id:'ouOuv', type:'text', l:'Où est l’accès (pied, tête, tablier, comble)'},
        {id:'materiau', type:'multi', o:['béton','maçonnerie','bois','métal','mixte'], l:'Matériau'},
        {id:'accesOuv', type:'multi', o:['sol','tablier','échelle','nacelle'], l:'Accès à l’ouverture'},
      ]},
      {t:'Sécurité et règles', f:[
        {id:'pdp', type:'radio', o:YN, l:'Plan de prévention'},
        {id:'mesureAir', type:'radio', o:YN, l:'Volume fermé (pile, caisson) : mesure d’air exigée'},
        {id:'amiante', type:'radio', o:YN, l:'Repérage amiante disponible'},
        {id:'accueil', type:'text', l:'Accueil sécurité : durée'},
        {id:'circulation', type:'radio', o:YN, l:'Circulation à gérer près de l’accès'},
        {id:'epi', type:'text', l:'EPI imposés'},
        {id:'eau', type:'radio', o:YN, l:'Présence d’eau, de boue ou de nids'},
      ]},
      {t:'Le besoin', f:[
        {id:'pourquoi', type:'multi', o:['avant une inspection','avant travaux','après travaux','avant démolition','suivi régulier','autre'], l:'Pourquoi maintenant ?'},
        {id:'dateArret', type:'text', l:'Date souhaitée ou imposée'},
        {id:'livrable', type:'radio', o:LIVRABLE, l:'Ce que le client souhaite recevoir'},
        {id:'suivi', type:'radio', o:SUIVI, l:'Un suivi d’une visite à l’autre'},
        {id:'dest', type:'multi', o:['son bureau d’études','le gestionnaire','le maître d’œuvre','l’entreprise de travaux'], l:'Les images iront à'},
      ]},
      {t:'Accès et commande', f:[
        {id:'horaires', type:'text', l:'Horaires d’accès au site'},
        {id:'samedi', type:'radio', o:YN, l:'Intervention le samedi possible'},
        {id:'bc', type:'radio', o:YN, l:'Bon de commande obligatoire'},
        {id:'refFour', type:'radio', o:YN, l:'Référencement fournisseur à faire'},
        {id:'delaiPaie', type:'num', u:'jours', l:'Délai de paiement'},
        {id:'prise', type:'radio', o:YN, l:'Prise 230 V ou groupe à proximité'},
      ]},
    ],
  },
};

/* Mots à éviter dans le bon : on montre et on situe, on ne mesure pas et on ne qualifie pas. */
const MOTS_INTERDITS = ['corrosion','corrodé','corrodée','rouille','rouillé','rouillée','fissure','fissuré','fissurée','fuite',
  'dégradation','dégradé','dégradée','usure','usé','usée','défaut','défectueux','désordre','pathologie','épaisseur','perte de matière',
  'diagnostic','dangereux','grave','urgent','solidité','rupture','percé','percée','trou de corrosion'];

const MATERIAUX_BON = ['inox','acier','béton','polyester','autre'];
