# Applis drone (QCM, Repère, Terrain) – règles pour Claude Code

## Documents de référence (chargés automatiquement à chaque séance)

- Ce que font les applis, pour qui, et ce qu'elles ne font pas : @docs/prd.md
- Où se trouve quoi, où sont les données : @docs/architecture.md
- Règles d'affichage de chaque appli : @docs/design.md
- Choix techniques, conventions, tests : @docs/tech-stack.md

Une demande qui sort du « Hors périmètre » de `docs/prd.md` : s'arrêter et demander à Olivier.
Une décision qui change le but, l'architecture, l'affichage ou les outils : mettre à jour le document concerné dans le même lot.

## Travailler avec Olivier

- Olivier n'est pas développeur : français simple, pas de code dans les messages, dire quoi ouvrir et quoi vérifier sur l'iPhone.
- Le plus petit changement qui répond à la demande. Pas de « nettoyage » d'un code qui marche.
- Toute règle de calcul ou de données : un test qui décrit le comportement attendu, écrit avant le code.
- Demander avant tout gros changement (structure, suppression, nouvel outil).

## Règles absolues

- **Ce dépôt est public.** Aucune donnée personnelle, aucun nom de client, de prospect ou d'employeur, aucune clé.
- Ne jamais modifier `repere/` à la main : passer par `repere-source/` puis `outils/repere-pwa/construire.py`.
- Changer le numéro `VERSION` du `sw.js` de l'appli modifiée.
- Lancer les tests de `docs/tech-stack.md` avant de publier.
