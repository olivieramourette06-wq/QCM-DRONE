# Architecture

Trois applis web indépendantes, installables sur iPhone (écran d'accueil), qui marchent hors ligne.
Aucun serveur : le dépôt est publié tel quel comme site statique (fichier `.nojekyll` à la racine).

```
racine/            QCM découverte client
  index.html       tout le QCM : page, styles, questions et logique dans un seul fichier
  sw.js            cache hors ligne (préfixe qcm-, numéro VERSION)
  manifest.webmanifest, icônes

repere/            Repère, version iPhone — FICHIERS GÉNÉRÉS, ne pas modifier à la main
repere-source/     code source d'origine de Repère (web/ + worker/ + tests/)
outils/repere-pwa/ construire.py : fabrique repere/ à partir de repere-source/
                   + local-api.js (remplace le serveur : les appels /api/... sont traités
                     dans le téléphone, données dans IndexedDB), sauvegarde.js, sw.js

terrain/           Terrain
  data.js          contenu métier : questionnaires, grilles tarifaires (modifier ici, pas dans app.js)
  besoins.js       méthode commerciale : 6 étapes, besoins, argumentaire (données seulement)
  prospects.js     fiches prospects et passage prospect → dossier
  sauvegarde.js    sauvegarde versionnée, restauration sans écrasement silencieux
  communes.js      liste des communes
  app.js           écrans, dossiers, devis, signature, PDF
  lib/             jsPDF et html2canvas (copies locales, licences jointes)

outils/tests/      tests Playwright (iPhone simulé, serveur local, rien en ligne)
```

## Où sont les données

| Appli | Stockage | Sauvegarde |
|---|---|---|
| QCM | `localStorage` du téléphone | copie à ranger dans Fichiers › iCloud Drive |
| Repère | `localStorage` (brouillons, parcours) + IndexedDB (carnet terrain, via `local-api.js`) | carnet vers iCloud Drive, rappel après 7 jours |
| Terrain | `localStorage` | `sauvegarde.js` (format `terrain-sauvegarde`, version 2) |

## Repère : une seule façon de le modifier

1. Changer le code dans `repere-source/`.
2. Lancer `python3 outils/repere-pwa/construire.py` (le dossier `repere/` est effacé puis refait,
   le numéro du cache change tout seul).
3. Lancer les tests de Repère.

Si `construire.py` s'arrête sur « Texte introuvable », c'est que le code source a changé : adapter le script.

## Ordre de chargement de Terrain

`data.js` → `besoins.js` → `prospects.js` → `sauvegarde.js` → `app.js`.
Les fichiers chargés avant `app.js` ne font que déclarer des données et des fonctions.
