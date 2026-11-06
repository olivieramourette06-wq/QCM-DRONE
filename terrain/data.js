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


/* Questions du cadre de la mission, communes aux trois secteurs : elles décident du feu vert / orange / rouge. */
const CADRE = {t:'Le cadre de la mission', fais:true, f:[
  {id:'sinistre', type:'radio', o:YN3, l:'L’inspection fait-elle suite à un sinistre (dégât des eaux, choc, incendie) ou à une expertise ?'},
  {id:'attente', type:'radio', o:YN3, l:'Le client attend-il une mesure (épaisseur, dimensions), un avis sur l’état ou un certificat ?', h:'Tu montres et tu situes ; tu ne mesures pas et tu ne qualifies pas.'},
  {id:'delai', type:'radio', o:['plus de 3 semaines','1 à 3 semaines','sous 72 h (urgence)'], l:'Délai souhaité'},
  {id:'route', type:'radio', o:['moins de 1 h 30','1 h 30 à 3 h','plus de 3 h'], l:'Temps de route depuis ton point de départ'},
  {id:'vendredi', type:'radio', o:YN3, l:'L’intervention peut-elle avoir lieu un vendredi ?', h:'Ton jour disponible pour les missions est le vendredi.'},
]};

const SECTEURS = {
  agri: {
    nom: 'Agricole', icone: '🍇', mot: 'cuve', mots: 'cuves',
    accroche: 'Caves, coopératives, moulins, réserves d’eau',
    sections: [
      {t:'Avant tout : 5 questions', fais:true, f:[
        {id:'q1', type:'radio', o:YN3, l:'Le drone peut-il entrer par l’ouverture et voler uniquement à l’intérieur de la cuve ?'},
        {id:'q2', type:'radio', o:YN3, l:'La plus petite ouverture fait-elle au moins 40 cm ?', h:'45 cm et plus : passage confortable'},
        {id:'q3', type:'radio', o:YN3, l:'Y a-t-il des poussières (grain, farine) ou une zone classée ATEX ?'},
        {id:'q4', type:'radio', o:YN3, l:'Les cuves seront-elles vides et nettoyées le jour de l’intervention ?'},
        {id:'q5', type:'radio', o:YN3, l:'Une personne de votre équipe peut-elle rester à l’ouverture pendant le vol ?'},
      ]},
      CADRE,
      {t:'Le client', f:[
        {id:'client', type:'text', l:'Cave / exploitation'},
        {id:'contact', type:'text', l:'Interlocuteur'},
        {id:'tel', type:'tel', l:'Téléphone'},
        {id:'email', type:'email', l:'E-mail'},
        {id:'adresse', type:'adresse', l:'Adresse du site'},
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
    sections: [
      {t:'Avant tout : 5 questions', fais:true, f:[
        {id:'q1', type:'radio', o:YN3, l:'Le drone peut-il entrer par l’ouverture et voler uniquement à l’intérieur de l’ouvrage ?'},
        {id:'q2', type:'radio', o:YN3, l:'Le trou d’homme ou l’ouverture fait-il au moins 40 cm ?', h:'45 cm et plus : passage confortable'},
        {id:'q3', type:'radio', o:YN3, l:'La zone est-elle classée ATEX (gaz, vapeurs, poussières combustibles) ?'},
        {id:'q4', type:'radio', o:YN3, l:'L’ouvrage sera-t-il à l’arrêt, consigné, vidé et refroidi ?'},
        {id:'q5', type:'radio', o:YN3, l:'Un surveillant du site peut-il rester à l’ouverture pendant le vol ?'},
      ]},
      CADRE,
      {t:'Le client et le site', f:[
        {id:'client', type:'text', l:'Entreprise / site'},
        {id:'contact', type:'text', l:'Interlocuteur et fonction'},
        {id:'tel', type:'tel', l:'Téléphone'},
        {id:'email', type:'email', l:'E-mail'},
        {id:'adresse', type:'adresse', l:'Adresse du site'},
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
    sections: [
      {t:'Avant tout : 5 questions', fais:true, f:[
        {id:'q1', type:'radio', o:YN3, l:'Le drone peut-il entrer par une trappe ou une porte et voler uniquement à l’intérieur du volume ?'},
        {id:'q2', type:'radio', o:YN3, l:'La trappe ou l’ouverture fait-elle au moins 40 cm ?', h:'45 cm et plus : passage confortable'},
        {id:'q3', type:'radio', o:YN3, l:'Le repérage amiante est-il fait, sans flocage ni matériau friable non traité dans les zones à survoler ?'},
        {id:'q4', type:'radio', o:YN3, l:'Le bâtiment sera-t-il vide, ou la zone au sol fermée, pendant le vol ?'},
        {id:'q5', type:'radio', o:YN3, l:'Le gestionnaire donnera-t-il son accord écrit et ouvrira-t-il les accès ?'},
      ]},
      CADRE,
      {t:'Le client et l’ouvrage', f:[
        {id:'client', type:'text', l:'Bureau d’études / entreprise'},
        {id:'contact', type:'text', l:'Interlocuteur et fonction'},
        {id:'gestionnaire', type:'text', l:'Gestionnaire de l’ouvrage'},
        {id:'tel', type:'tel', l:'Téléphone'},
        {id:'email', type:'email', l:'E-mail'},
        {id:'adresse', type:'adresse', l:'Ouvrage ou bâtiment, commune', ph:'Ouvrage, lieu-dit ou voie'},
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

/* ---------- Faisabilité : le cahier des charges traduit en feu vert / orange / rouge ----------
   n = 'ok' (vert), 'warn' (orange, sous réserve), 'bad' (rouge, exclu). f = champ concerné. */
function faisabilite(secteur, a) {
  // bl = réserve BLOQUANTE : à lever (en changeant la réponse) avant de pouvoir signer un bon d'intervention.
  const R = [], add = (n, t, f, bl) => R.push(bl ? {n, t, f, bl: true} : {n, t, f});
  const CRIT = ['q1', 'q2', 'q3', 'q4', 'q5', 'sinistre', 'attente'];
  const has = k => (a[k] !== undefined && a[k] !== '' && !(Array.isArray(a[k]) && !a[k].length)) || !!a[k + '__note'];
  // Réponse décrite librement (bouton « Préciser ») sans case cochée : à relire, donc orange.
  Object.keys(a).forEach(k => { if (k.endsWith('__note') && a[k] && /^(q[1-5]|sinistre|attente|delai|route|vendredi)__note$/.test(k) && !a[k.slice(0, -6)])
    R.push({n: 'warn', t: `Réponse précisée à examiner : « ${a[k].length > 90 ? a[k].slice(0, 90) + '…' : a[k]} »`, f: k.slice(0, -6), bl: CRIT.includes(k.slice(0, -6))}); });
  const inc = (k, v) => (a[k] || []).includes(v);
  const manque = [], manqueBl = [];
  const ask = (k, lib) => { if (!has(k)) (CRIT.includes(k) ? manqueBl : manque).push(lib); };
  const nsp = (k, t) => { if (a[k] === 'Je ne sais pas') add('warn', t, k, CRIT.includes(k)); };

  // 1. Vol uniquement à l'intérieur
  if (a.q1 === 'Non') add('bad', 'Le drone doit entrer par l’ouverture et voler uniquement à l’intérieur : décollage et vol dehors exclus (drone sans classe).', 'q1');
  nsp('q1', 'Vol uniquement à l’intérieur : à confirmer avec le client.'); ask('q1', 'vol à l’intérieur');

  // 2. Ouverture : cage obligatoire, 40 cm minimum, 45 cm confortable
  const o = a.ouv || {}, l = +o.l, h = +o.h, m = l && h ? Math.min(l, h) : (l || h || 0);
  if (m) {
    if (m < 40) add('bad', `Plus petite ouverture ${m} cm : le Stereo 3 avec sa cage ne passe pas (40 cm minimum).`, 'ouv');
    else if (m < 45) add('warn', `Ouverture de ${m} cm : passage serré, à valider sur place (majoration « accès serré »).`, 'ouv');
    else add('ok', `Ouverture de ${m} cm : passage confortable.`, 'ouv');
  } else {
    if (a.q2 === 'Non') add('bad', 'Ouverture de moins de 40 cm : le Stereo 3 avec sa cage ne passe pas.', 'q2');
    else if (a.q2 === 'Oui') add('warn', 'Ouverture d’au moins 40 cm annoncée : demander les dimensions exactes (45 cm et plus = confortable).', 'ouv', true);
    else add('warn', 'Faire mesurer la plus petite ouverture (largeur × hauteur).', 'ouv', true);
  }

  if (secteur === 'bat') {
    if (a.q3 === 'Non') add('bad', 'Repérage amiante absent ou flocage / matériau friable non traité : pas de vol.', 'q3');
    nsp('q3', 'Repérage amiante : à obtenir avant tout devis.'); ask('q3', 'repérage amiante');
    if (a.q4 === 'Non') add('bad', 'Le bâtiment ne sera ni vide ni fermé au sol : pas de vol au-dessus de personnes.', 'q4');
    nsp('q4', 'Bâtiment vide ou zone fermée au sol : à confirmer.'); ask('q4', 'zone fermée au sol');
    if (a.q5 === 'Non') add('bad', 'Pas d’accord écrit du gestionnaire : pas d’intervention.', 'q5');
    nsp('q5', 'Accord écrit du gestionnaire : à obtenir.'); ask('q5', 'accord du gestionnaire');
  } else {
    if (a.q3 === 'Oui') add('bad', secteur === 'agri' ? 'Poussières (grain, farine) ou zone ATEX : exclu, le Stereo 3 n’est pas ATEX.' : 'Zone ATEX : exclu, le Stereo 3 n’est pas ATEX.', 'q3');
    nsp('q3', 'Zone ATEX ou poussières : à vérifier, exclu si oui.'); ask('q3', 'ATEX');
    if (a.q4 === 'Non') add('bad', secteur === 'agri' ? 'Cuves ni vides ni nettoyées le jour J : pas d’intervention.' : 'Ouvrage ni à l’arrêt, ni consigné, ni vidé et refroidi : pas d’intervention.', 'q4');
    nsp('q4', secteur === 'agri' ? 'Cuves vides et nettoyées : à confirmer.' : 'Arrêt, consignation, vidange et refroidissement : à confirmer.'); ask('q4', secteur === 'agri' ? 'cuves vides' : 'ouvrage à l’arrêt');
    if (a.q5 === 'Non') add('warn', 'Personne du site à l’ouverture : obligatoire. Sans elle, pas d’intervention.', 'q5', true);
    nsp('q5', 'Personne du site à l’ouverture : à obtenir.'); ask('q5', 'personne à l’ouverture');
  }

  // Cadre de la mission
  if (a.sinistre === 'Oui') add('bad', 'Après sinistre ou expertise : exclu (engagement lié à ta situation professionnelle actuelle).', 'sinistre');
  nsp('sinistre', 'Lien avec un sinistre : à éclaircir (exclu si oui).'); ask('sinistre', 'sinistre');
  if (a.attente === 'Oui') add('bad', 'Le client attend une mesure, un avis sur l’état ou un certificat : hors de ton métier. Possible seulement s’il accepte une inspection visuelle (images).', 'attente');
  nsp('attente', 'Attente du client (mesure, avis, certificat ?) : à clarifier.'); ask('attente', 'attente du client');
  if (a.delai === 'sous 72 h (urgence)') add('bad', 'Urgence sous 72 h : pas proposée avant 2030.', 'delai');
  ask('delai', 'délai');
  if (a.route === '1 h 30 à 3 h') add('warn', 'Plus de 1 h 30 de route : km facturés (0,60 €/km), journée longue.', 'route');
  if (a.route === 'plus de 3 h') add('warn', 'Plus de 3 h de route : hors zone de démarrage, nuitée à prévoir. Grouper avec d’autres sites ou refuser.', 'route');
  ask('route', 'temps de route');
  if (a.vendredi === 'Non') add('warn', 'Pas possible le vendredi : incompatible avec ton jour disponible.', 'vendredi', true);
  nsp('vendredi', 'Vendredi possible ? À confirmer.');
  if ((a.livrable || '').includes('rapport')) add('warn', 'Rapport détaillé : localisation des observations à valider pendant la démo du Stereo 3 avant de le vendre.', 'livrable');
  if (inc('pourquoi', 'demande de l’assureur') || (a.dest || []).some(x => /assureur/.test(x)))
    add('warn', 'Demande ou destinataire assureur : vérifier que c’est compatible avec ta situation professionnelle (aucun constat après sinistre).', 'pourquoi');

  // Spécifique au secteur
  if (secteur === 'agri') {
    if (!(+a.nbP || 0) && !(+a.nbG || 0)) add('warn', 'Nombre de cuves à préciser.', 'nbP');
    if (a.aere === 'non') add('warn', 'Cuves non aérées avant le vol : à organiser avec le site.', 'aere', true);
    if (a.mesureAir === 'à prévoir') add('warn', 'Mesure de l’air (CO₂, O₂) à faire faire par le site avant l’ouverture.', 'mesureAir', true);
    if (a.consigne === 'non') add('warn', 'Agitateurs et vannes non consignables : pas de vol tant qu’ils ne sont pas arrêtés.', 'consigne', true);
  } else {
    const n = Object.values(a.qty || {}).reduce((s, v) => s + (+v || 0), 0);
    if (!n) add('warn', `Nombre d’${secteur === 'indus' ? 'ouvrages' : 'éléments'} à préciser.`, 'qty');
    if (a.autreOuv) add('warn', 'Ouvrage hors grille : à étudier avant de chiffrer.', 'autreOuv');
  }
  if (secteur === 'indus') {
    const T = a.temp === '' || a.temp === undefined ? null : +a.temp;
    if (T !== null && (T > 40 || T < -20)) add('bad', `Température intérieure ${T} °C : hors de la plage du drone (−20 à +40 °C).`, 'temp');
    else if (T !== null && T > 35) add('warn', `Température intérieure ${T} °C : proche de la limite du drone (+40 °C).`, 'temp');
    if (inc('habil', 'MASE')) add('bad', 'MASE exigé : tu n’as pas de MASE au démarrage.', 'habil');
    if (inc('habil', 'N1') || inc('habil', 'N2')) add('warn', 'Habilitation N1 / N2 demandée : formation à prévoir avant la mission.', 'habil', true);
    if (a.permis === 'oui') add('ok', 'Permis d’entrée en espace confiné : délivré par le site, tu n’entres pas toi-même.', 'permis');
  }
  if (secteur === 'bat') {
    if (a.amiante === 'non') add('warn', 'Repérage amiante non disponible : à obtenir avant de voler.', 'amiante', true);
    if (a.eau === 'oui') add('warn', 'Eau, boue ou nids : risque pour le drone, à voir en photo avant.', 'eau');
    if (a.circulation === 'oui') add('warn', 'Circulation près de l’accès : balisage à prévoir avec le gestionnaire.', 'circulation', true);
    if (a.mesureAir === 'oui') add('warn', 'Volume fermé : mesure d’air par le gestionnaire avant l’ouverture.', 'mesureAir', true);
  }

  if (manqueBl.length) add('warn', 'À demander avant l’intervention : ' + manqueBl.join(', ') + '.', null, true);
  if (manque.length) add('warn', 'À demander : ' + manque.join(', ') + '.', null);
  const niveau = R.some(r => r.n === 'bad') ? 'bad' : R.some(r => r.n === 'warn') ? 'warn' : 'ok';
  const ordre = r => r.n === 'bad' ? 0 : r.bl ? 1 : r.n === 'warn' ? 2 : 3;
  const raisons = R.sort((x, y) => ordre(x) - ordre(y));
  // Exécutable = aucune exclusion et aucune réserve bloquante. Une signature ne change jamais ce résultat.
  const bloquants = raisons.filter(r => r.n === 'bad' || r.bl);
  return {niveau, raisons, bloquants, executable: !bloquants.length};
}
const VERDICT = {ok: ['Intervention possible', '🟢'], warn: ['Sous réserve', '🟠'], bad: ['Intervention exclue', '🔴']};
