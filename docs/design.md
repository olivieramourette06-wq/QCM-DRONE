# Règles d'affichage

Les trois applis ont chacune leur style. On garde le style de l'appli qu'on modifie, on ne les mélange pas.

## Commun aux trois

- Pensées pour l'iPhone d'abord : une colonne, gros boutons (44 px de haut au moins), marges des encoches
  respectées (`env(safe-area-inset-*)`), pas de zoom ni de surlignage au toucher.
- Français simple, ton de terrain. Les explications disent « pourquoi », pas seulement « quoi ».
- Montants en euros au format français (`toLocaleString('fr-FR')`).
- Valeurs saisies toujours échappées avant affichage (`esc`).
- Toujours un message clair sur l'endroit où sont les données (« Vos résultats restent sur ce téléphone »)
  et un rappel de sauvegarde.

## QCM (`index.html`)

- Style « carnet de terrain » : colonne de 640 px au plus ; bandeau de progression segmenté comme les viroles d'une cuve.
- Polices : Archivo (titres) et Atkinson Hyperlegible (texte, 17 px), chargées depuis Google Fonts.
- Couleurs (variables CSS en haut du fichier) : fond `#eef1ef`, papier `#fbfcfb`, encre `#14201c`,
  accent bleu pétrole `#1d5a73`, lampe `#e2a33a`, juste `#1f7a4a`, faux `#b23a2e`.
- Mode sombre automatique et forçable (`data-theme`).

## Repère (`repere-source/web/style.css`)

- Polices DM Sans et Manrope ; vert profond `#163c35`, fond `#f6f7f2`, touche citron `#d7f29d`.
- Colonne de 740 px au plus ; respecte « réduire les animations ».
- Le style se change dans `repere-source/`, jamais dans `repere/`.

## Terrain (`terrain/style.css`)

- Police système ; marine `#1d2a44`, vert `#2f9e5b`, bleu `#3b6aa0`, jaune `#f5b82e`, rouge `#c2412d`, fond `#f3f2ee`.
- Documents client (devis, bon d'intervention) : ton professionnel, sans métaphore.
- Les suggestions de l'outil sont toujours visuellement distinctes de ce que le client a dit.
