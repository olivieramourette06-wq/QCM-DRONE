# Ce que font ces applis, et ce qu'elles ne font pas

Trois petites applis pour téléphone, au service d'une activité d'inspection visuelle par drone
dans les espaces confinés (cuves, réservoirs, cheminées, piles creuses, galeries…).

## Le problème de départ

Vendre une inspection par drone en espace confiné demande de savoir mener une **découverte client**
(comprendre la pratique actuelle avant de proposer quoi que ce soit), de chiffrer juste, puis de tenir
un dossier de mission propre jusqu'à la signature sur place. Sans outil, tout cela tient sur des notes
dispersées et des devis refaits à la main.

## Les trois applis

| Appli | Dossier | Pour quoi faire |
|---|---|---|
| **QCM découverte client** | racine (`index.html`) | S'entraîner : séries de questions tirées des livrets (inspecteur, culture métier, « ce que je peux dire », Repère). Juste ou faux, la bonne réponse et pourquoi, historique et bilan par thème. |
| **Repère** | `repere/` (construit depuis `repere-source/`) | Coach de découverte client : cibles, métiers, arbres de questions, mises en situation, carnet terrain. |
| **Terrain** (« Terrain Stereo 3 ») | `terrain/` | Prospects, découverte réelle en 6 étapes, besoins, aide à l'argumentaire, puis dossiers de mission : questionnaire, devis, bon d'intervention signé sur place, PDF. |

## Pour qui

Un seul utilisateur : le créateur de l'activité, sur son iPhone, souvent sans réseau sur le terrain.

## Objectifs

1. Mener une découverte client sans réciter un questionnaire.
2. Chiffrer une mission à partir des grilles tarifaires, sans erreur de calcul.
3. Sortir sur place un devis et un bon d'intervention signé, même hors ligne.
4. Ne jamais perdre une donnée : tout reste dans le téléphone, avec une copie à ranger dans iCloud Drive.

## Parcours clés

- **S'entraîner** : lancer une série du QCM, lire les explications, voir son bilan.
- **Préparer un rendez-vous** : Repère, choisir la cible, suivre l'arbre de questions.
- **Après un rendez-vous** : Terrain, fiche prospect, découverte en 6 étapes, besoins choisis à la main.
- **Vendre** : depuis la fiche, créer un dossier, remplir le questionnaire, sortir le devis.
- **Intervenir** : bon d'intervention signé sur l'écran, PDF.
- **Sauvegarder** : « Sauvegarder » dans chaque appli, ranger le fichier dans Fichiers › iCloud Drive.

## Hors périmètre (ne pas construire sans l'accord d'Olivier)

- Aucun serveur, aucun compte, aucune donnée envoyée en ligne : tout reste sur l'appareil.
- Aucune décision automatique : l'outil propose, l'utilisateur choisit.
- Aucune mesure ni diagnostic : l'inspection montre et situe, elle ne mesure pas et ne qualifie pas.
- Aucun gain chiffré promis au client, aucune référence client inventée.

## Règles métier à ne jamais casser (chacune a ou doit avoir son test dans `outils/tests/`)

- Chaque exemple chiffré d'une fiche tarifaire tombe juste dans Terrain (`terrain-tarifs.cjs`).
- La provenance d'une information reste lisible : « dit par le client », « mon interprétation »,
  « suggestion de l'outil », « confirmé techniquement ».
- Une restauration de sauvegarde n'écrase jamais rien en silence.
- Le cache hors ligne d'une appli n'efface que ses propres caches (`qcm-`, `repere-`, `terrain-`).
- **Ce dépôt est public** : aucune donnée personnelle, aucun nom de client ou d'employeur dans les fichiers
  (vérifié par `terrain-audit.cjs`, test P0).
