# Modèles 3D de Couvre-Feu

Modèles **CC0 (domaine public) de Quaternius** (https://quaternius.com), copies des licences dans ce dossier (`LICENCE-*.txt`).
Ils servent au rendu 3D optionnel (`src/js/rendu/22b-monde-3d.js`). `tools/build.js` les met en base64 dans `window.MODELES_3D`
(balise `<script>` placée avant le script du jeu). Poids total : environ 1 Mo (budget : 6 Mo).

| Fichier | Contenu | Source |
|---|---|---|
| `perso.glb` | personnage de base (corps seul, 1 texture 512 px) + 12 animations | Universal Base Characters (standard) + Universal Animation Library (standard) |
| `facade.glb` | pièces modulaires de façade en briques (fenêtre, rez-de-chaussée, plein, corniche, colonne, vitrine métal, climatiseur) | Downtown City MegaKit |

## Refaire les fichiers (hors dépôt, rien n'est ajouté aux dépendances du jeu)
1. Télécharger les 3 kits (zips) sur quaternius.com / itch.io et les extraire dans un dossier de travail.
   Pour le perso : `Base Characters/Godot - UE/Superhero_Male_FullBody.gltf` ; ajouter les copies manquantes
   `T_Hair_1_Normal_png.png`, `T_Hair_2_Normal_png.png`, `T_Eye_Normal_png.png` (copies des fichiers `*_Normal.png`).
   Animations : `Unreal-Godot/UAL1_Standard.glb`. Façades : `Exports/glTF (Godot)/*.gltf`.
2. Dans le dossier de travail : `npm i @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions sharp`.
3. `node pipeline/build-perso.mjs` (garde le corps, retire yeux et sourcils, supprime normale/rugosité, copie 12 animations
   par nom d'os : idle, walk, jog, sprint, jab, cross, death, hit, pistol, aim, shoot, roll ; JPEG 512 px ; quantification KHR_mesh_quantization).
4. `node pipeline/build-facade.mjs` (fusionne 7 pièces, supprime normales/ORM, JPEG 512 px, quantification).
5. Copier les deux `.glb` ici. Pas de Draco ni de meshopt : `GLTFLoader` lit la quantification sans décodeur.
   (Les chemins des scripts sont à adapter à l'arborescence du dossier de travail.)

Chargement : `src/vendor/three-gltf.js` (GLTFLoader + SkeletonUtils de three r158, convertis en script classique).
Échelle : environ 24 px de jeu par mètre.
