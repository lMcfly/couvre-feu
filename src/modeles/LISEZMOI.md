# Modèles 3D de Couvre-Feu

Modèles **CC0 (domaine public) de Quaternius** (https://quaternius.com), copies des licences dans ce dossier (`LICENCE-*.txt`).
Ils servent au rendu 3D optionnel (`src/js/rendu/22b-monde-3d.js`). `tools/build.js` les met en base64 dans `window.MODELES_3D`
(balise `<script>` placée avant le script du jeu). Poids total : environ 1,5 Mo (budget : 6 Mo).

| Fichier | Contenu | Source |
|---|---|---|
| `perso.glb` | personnage de base (corps seul, 1 texture 512 px) + 12 animations | Universal Base Characters (standard) + Universal Animation Library (standard) |
| `voitures.glb` | 4 voitures (berline, SUV, sportive, taxi), 1 à 2 k sommets chacune, couleurs unies, matériau « Body » blanc teinté par le jeu (couleur de l'obstacle, épave noircie) | Realistic Car Pack (Nov 2018) |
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

Voitures : télécharger le zip « Realistic Car Pack » (OBJ), puis `npx obj2gltf -b -i X.obj -o carsout/X.glb` pour NormalCar1, SUV, SportsCar, Taxi,
puis `node pipeline/build-voitures.mjs carsout/` (fusion, matériau de carrosserie renommé « Body » en blanc, quantification ; pas de texture).
L'axe long des modèles est Z ; le jeu les recentre, les met à l'échelle du rectangle de l'obstacle et les oriente (`buildCars`).

Post-traitement (pas de modèle) : `src/vendor/three-postprocessing.js` contient aussi SSAOPass (three r158, sans SimplexNoise) et une passe de netteté maison.
`?noao` coupe l'occlusion ambiante, `?nopost` coupe tout le post-traitement.

Chargement : `src/vendor/three-gltf.js` (GLTFLoader + SkeletonUtils de three r158, convertis en script classique).
Échelle : environ 24 px de jeu par mètre.

## rue.glb : mobilier urbain (lampadaire, feu tricolore, panneaux)
- Source : « Modular Street Pack » de Quaternius (CC0), page itch.io `quaternius.itch.io/lowpoly-modular-street`, dossier `FBX/`
  (`Streetlight_Single`, `TrafficLight`, `Sign_Stop`, `Sign_NoParking`, `Sign_Triangle`).
- Conversion avec Blender 4.5 LTS sans interface (téléchargé sur download.blender.org, rien à installer dans le dépôt) :
  `blender -b --factory-startup --python pipeline/build-rue.py -- <dossier des fbx> rue-brut.glb`
- Puis quantification : `npx @gltf-transform/cli quantize rue-brut.glb rue.glb` (81 Ko, sans texture).
- Objets nommés `Lampadaire`, `Feu`, `Stop`, `Interdit`, `Triangle` ; hauteurs d'origine environ 1,09 / 0,87 / 0,54 unité.

## zombie.glb : zombie réaliste (« Male City Zombie »)
- Source : OpenGameArt, `opengameart.org/content/male-city-zombie-ready-for-use-in-game-engines` (CC0 1.0, voir `LICENCE-male-city-zombie.txt`).
  24 000 triangles, textures PBR (couleur, normale, ORM), squelette de type Mixamo (66 os).
- Conversion avec Blender 4.5 LTS sans interface : `blender -b --factory-startup --python pipeline/build-zombie.py -- <dossier extrait> zombie-brut.glb`
  (importe le FBX, branche les textures, copie les 10 animations sur l'armature : marche, course, attaque, attaque2, attaque3, cri, touche, attente, attente2, mort).
- Puis `npx @gltf-transform/cli resize --width 1024 --height 1024 zombie-brut.glb z1.glb` et `npx @gltf-transform/cli quantize z1.glb zombie.glb` (≈ 2,9 Mo).
- Dans le jeu (`22b-monde-3d.js`) : seuls les zombies animés l'utilisent (les joueurs ont leurs modèles `perso-*.glb`) ; l'échelle est calée sur la hauteur du perso (`M.zk`).

## perso-*.glb : les persos joueurs réalistes (Pedro et Fiona) (MPFB / MakeHuman, CC0)
- Fabriqués avec Blender 4.5 LTS + l'extension MPFB 2.0.18 et le pack « MakeHuman system assets » (CC0), voir `LICENCE-mpfb-makehuman.txt`.
  MPFB s'installe dans Blender (hors dépôt) : `blender -b --command extension install-file -r user_default --enable mpfb.zip`,
  puis le pack : `bpy.ops.mpfb.load_pack(filepath='makehuman_system_assets_cc0.zip')`.
- Script : `pipeline/build-persos.py` (silhouette, peau, cheveux, habits teintés, accessoires modélisés, squelette `game_engine`,
  transfert des 12 animations de `perso.glb` : mêmes noms d'os, rotations recalées os par os).
  `blender -b --python pipeline/build-persos.py -- apercu sortie.png` (les deux côte à côte) ;
  `blender -b --python pipeline/build-persos.py -- export pedro pedro-brut.glb`.
- Puis avec `npx @gltf-transform/cli` : `resize --width 512 --height 512`, `weld`, `simplify --ratio 0.55 --error 0.0008`, `webp --quality 80`, `quantize` (≈ 1,1 Mo par perso).
- Dans le jeu (`22b-monde-3d.js`, `prepModels` et `newActor(1, perso)`) : un modèle par personnage, mêmes découpes haut/bas du corps que `perso.glb` ;
  repli sur `perso.glb` si un modèle manque. Cheveux en découpe alpha, légère lueur pour rester lisible dans le noir.

## boss-*.glb : les sept boss monstrueux (MPFB / MakeHuman, CC0)
- Même script `pipeline/build-persos.py`, table `BOSS` : humains MPFB sur le squelette « mixamo », costume reconnaissable
  (contrôleur, speakerine, gardien du parking, chirurgien, Père Noël, shibanophile, abomination) puis difformités (fonction `monstre`) :
  bras énormes, excroissances, bosse dans le dos, yeux rouges lumineux, griffes ; peau verdâtre et taches de sang.
- Animations : fichiers FBX d'origine du « Male City Zombie » (os `mixamorig:*`, voir `LICENCE-male-city-zombie.txt`), recalées os par os
  (`anims_zombie`) : marche, course, attaque, cri, touche, mort, attente.
  `blender -b --python pipeline/build-persos.py -- boss-apercu sortie.png` ; `… -- boss-export chirurgien chirurgien-brut.glb`.
- Puis `resize 512`, `weld`, `simplify --ratio 0.45`, `webp --quality 78`, `quantize`.
- `zombie.glb` a été refait de la même façon (`… -- zombie-fix zombie.glb zombie-brut.glb`) : ses animations d'avant avaient les bras faux.
- v94 (fluidité) : `zombie.glb` allégé pour en afficher beaucoup à l'écran : `simplify --ratio 0.3 --error 0.004` (24 000 → 8 400 triangles, 1,86 Mo).
- Dans le jeu : `src/js/rendu/22e-monstres-3d.js` (`Monstres3D`).

## chien.glb : chien zombie (« 3d wolf », CC0)
- Voir `LICENCE-3d-wolf.txt`. `blender -b --factory-startup --python pipeline/build-chien.py -- <dossier du FBX> chien-brut.glb`,
  puis `resize 512`, `webp`, `quantize` (≈ 200 Ko). Les allures (trot, galop, morsure, chute) sont calculées par `Monstres3D.animDog`.
