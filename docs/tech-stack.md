# Choix techniques et conventions

## Ce qu'on utilise

- HTML, CSS et JavaScript simples, sans framework ni étape de construction (sauf Repère, voir `architecture.md`).
- Applis web installables (manifest + service worker), hors ligne.
- Stockage dans le téléphone : `localStorage` et IndexedDB. Aucun serveur, aucune base en ligne.
- Bibliothèques autorisées, copiées dans le dépôt avec leur licence : jsPDF et html2canvas (`terrain/lib/`).
- Publication : site statique depuis ce dépôt (public).
- Tests : Node.js + Playwright (Chromium, iPhone simulé), serveur local, aucune requête en ligne.

## Ce qu'on n'utilise pas sans l'accord d'Olivier

- Pas de nouvelle bibliothèque, pas de CDN de plus, pas de framework, pas de service en ligne.
- Pas de compte, pas d'envoi de données, pas de mesure d'audience.

## Conventions

- Code et commentaires en français, `'use strict';` en tête des fichiers JavaScript.
- Contenu métier (questions, tarifs, besoins) dans les fichiers de données (`terrain/data.js`, `terrain/besoins.js`,
  `repere-source/web/content.js`), jamais mélangé à l'affichage.
- Chaque appli a son préfixe de cache (`qcm-`, `repere-`, `terrain-`) : changer le numéro `VERSION` du `sw.js`
  de l'appli modifiée, sinon le téléphone garde l'ancienne version.
- Une sauvegarde change de format : monter son numéro de version et garder la lecture des anciennes.

## Tests à lancer (depuis la racine)

```
node outils/tests/terrain-audit.cjs        # données personnelles, caches, Terrain
node outils/tests/terrain-prospects.cjs    # prospects, découverte, besoins
node outils/tests/terrain-tarifs.cjs       # exemples des fiches tarifaires
python3 outils/repere-pwa/construire.py && node outils/tests/repere-exercices.cjs   # Repère
```

Tous doivent passer avant de publier. Une nouvelle règle de calcul ou de données = un nouveau test d'abord.
