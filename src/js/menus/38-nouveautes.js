// ---------- Nouveautés : journal des mises à jour (le plus récent en haut)
const WN = [
  { v: 94, d: '21 déc.', t: 'Une 3D plus fluide', s: 'Le rendu 3D demande cinq fois moins d\'effort à la carte graphique.', it: [
    ['fix', 'Fluidité', 'Zombies trois fois plus légers, ombres réservées aux plus proches, moins de lumières à calculer, voitures et lampadaires hors écran ignorés : environ 80 % de triangles en moins à chaque image.'],
    ['new', 'Qualité automatique', 'Si la partie rame, la 3D baisse d\'elle-même la finesse des ombres, puis la résolution et le halo, jusqu\'à retrouver une image fluide. Le réglage « Haute » la garde au maximum.'],
    ['fix', 'Moins d\'à-coups', 'Les zombies animés et les effets sont préparés au chargement plutôt qu\'en pleine vague.']
  ] },
  { v: 93, d: '21 déc.', t: 'Bosses, chiens et décor (3D bêta)', s: 'Des boss monstrueux, de vrais chiens zombies et un décor plus réaliste.', it: [
    ['new', 'Boss monstrueux', 'Les sept boss deviennent des monstres difformes mais reconnaissables : bras énormes, excroissances, bosse, griffes et yeux rouges qui brillent dans le noir.'],
    ['new', 'Chiens zombies', 'Un vrai chien au pelage sale et ensanglanté, qui trotte, galope, mord et s\'écroule.'],
    ['fix', 'Zombies', 'Les bras des zombies suivent enfin leurs animations (ils ne marchent plus les bras en croix).'],
    ['new', 'Décor 3D', 'Asphalte fissuré et taché avec relief, trottoirs en dalles, marquages usés, plaques d\'égout, façades sur tous les bâtiments, toits avec climatiseurs et cheminées, et vrais objets à ramasser (trousse, munitions, caisse, billets, grenade).']
  ] },
  { v: 92, d: '21 déc.', t: 'Deux survivants, un duo libre', s: 'Le jeu se resserre sur Pedro et Fiona, avec un choix libre à deux.', it: [
    ['new', 'Pedro et Fiona', 'Le jeu ne garde que deux survivants : Pedro le gourmand et Fiona la Nordiste. Les autres personnages quittent la nuit.'],
    ['new', 'Duo libre', 'À deux, en local comme en ligne, chacun choisit Pedro ou Fiona : vous pouvez même prendre le même.'],
    ['new', 'Pouvoirs retirés', 'Fini la capacité spéciale, les bonus de personnage et les objets fétiches : tout le monde joue à armes égales.'],
    ['new', 'Pedro et Fiona en 3D', 'Poncho souple, moustache retravaillée, ciré jaune long avec capuche, et un vrai pistolet en main (3D bêta).'],
    ['fix', 'Zombies 3D', 'Plus lisibles dans le noir, et ils titubent sur place au lieu de rester figés.']
  ] },
  { v: 91, d: '21 déc.', t: 'Les six survivants en 3D (bêta)', s: 'Chaque personnage a son propre modèle détaillé sur PC.', it: [
    ['new', 'Persos réalistes', 'Pedro et son sombrero, Fiona en ciré jaune, Zeus et sa barbe blanche, Dobby et ses grandes oreilles, Chewie en blouson de motard, Dragon et ses cornes.'],
    ['new', 'Animations', 'Visée, tir, marche, course et roulade sur chaque personnage ; une légère lueur les garde lisibles dans le noir.']
  ] },
  { v: 90, d: '21 déc.', t: 'Zombies réalistes (3D bêta)', s: 'Les zombies passent en haute qualité sur PC.', it: [
    ['new', 'Zombies réalistes', 'Nouveau modèle détaillé, textures abîmées et ensanglantées : marche, course, trois attaques, cri, coup reçu et mort.'],
    ['fix', 'Effets', 'Grenades et fusées-leurres bien visibles en vol ; plus de carrés verts au sol sous la pluie.']
  ] },
  { v: 89, d: '21 déc.', t: 'Le feu et la pluie (3D bêta)', s: 'Les effets passent en 3D sur PC.', it: [
    ['new', 'Effets 3D', 'Flammes et braises, fumée, explosions avec boule de feu et onde au sol, voitures qui brûlent.'],
    ['new', 'Projectiles', 'Grenades, fusées-leurres, roquettes, crachats et flaques d\'acide, mines et lance-flammes visibles en 3D.'],
    ['new', 'Météo 3D', 'Pluie, flocons de Noël, brouillard, éclairs d\'orage et lune rouge.']
  ] },
  { v: 88, d: '18 déc.', t: 'La rue prend vie (3D bêta)', s: 'Voitures, lampadaires, panneaux et réglages graphiques pour la 3D sur PC.', it: [
    ['new', 'Voitures', 'Taxi, SUV, berline et sportive en vrais modèles, à la couleur de chaque voiture ; les épaves sont noircies.'],
    ['new', 'Mobilier urbain', 'Vrais lampadaires, feux tricolores et panneaux le long des trottoirs.'],
    ['new', 'Réglages 3D', 'Paramètres › Affichage : post-traitement (halo, grain, couleurs froides) et ombres de contact, plus gourmandes et coupées par défaut.'],
    ['new', 'Accueil', 'Une carte permet d\'essayer la ville en 3D en un clic, sur PC.']
  ] },
  { v: 87, d: '18 déc.', t: 'La ville en 3D (bêta)', s: 'Option PC : la rue prend du relief, façon vue de dessus inclinée.', it: [
    ['new', 'Rendu 3D (bêta)', 'Sur PC, Paramètres › Affichage › Rendu 3D : la rue passe en vraie 3D, caméra inclinée, lampe torche qui projette les ombres des zombies, façades en briques et lampadaires.'],
    ['new', 'Vrais modèles', 'Zombies et survivants deviennent de vrais personnages animés : ils titubent, courent, frappent et tombent. Modèles libres de Quaternius.'],
    ['new', 'Ambiance', 'Nuit noire, faisceau de lampe dans la poussière, halo des lumières, grain et couleurs froides.'],
    ['up', 'À venir', 'Voitures détaillées, ombres de contact, puis le reste du jeu en 3D. La 2D reste le mode par défaut.']
  ] },
  { v: 83, d: '17 nov.', t: 'Grand ménage', s: 'Une relecture complète des dernières nouveautés, et une série de corrections.', it: [
    ['fix', 'Planques', 'Plus de zombies d\'égout, de caisse ou de Père Noël qui débarquent dans les planques.'],
    ['fix', 'Armes', 'L\'arme du secteur ramassée est bien à toi, même par-dessus une arme de fortune. Une arme de fortune ne devient plus gratuite d\'une nuit à l\'autre.'],
    ['fix', 'Duo en ligne', 'Plus de sons en double chez l\'invité, bonne bouche d\'égout après une mort, et le récap de fin rempli chez les deux joueurs.'],
    ['fix', 'Divers', 'Le boss du secteur attend que le Père Noël soit tombé, la lune rend leur vitesse aux zombies, et le Carnet résiste aux codes de transfert trafiqués.']
  ] },
  { v: 82, d: '9 nov.', t: 'Radio, récap et Noël', s: 'La radio parle pendant la nuit, la nuit se raconte à la fin, et décembre arrive.', it: [
    ['new', 'Radio en mission', 'Radio Survivants grésille pendant la partie : hordes qui arrivent et leur direction, caisses larguées, météo, boss, et quelques nouvelles de la ville.'],
    ['new', 'Récap de la nuit', 'L\'écran de fin raconte ta nuit : meilleur moment, arme de la nuit, survivants sauvés. Le bouton Partager le récap en fait une image à envoyer.'],
    ['new', 'Noël', 'Tout le mois de décembre : la ville sous la neige, des guirlandes sur les façades, et des zombies à bonnet ou à bois de renne. Abats-en 25 pour faire venir le Père Noël zombie. Bats-le pour gagner son bonnet.']
  ] },
  { v: 81, d: '6 nov.', t: 'Ravitaillement et visages', s: 'Le ciel largue de l\'aide, et les survivants ont enfin un visage.', it: [
    ['new', 'Ravitaillement', 'De temps en temps, un hélico largue une caisse sous une fusée rouge : argent, grenades, munitions, soins et une arme de fortune. Mais la horde l\'a vue aussi et fonce dessus.'],
    ['new', 'Portraits de survivants', 'Chaque survivant sauvé laisse sa fiche dans le Carnet : son portrait, son histoire et sa phrase.'],
    ['fix', 'Fluidité', 'Sur les appareils qui peinent, la qualité automatique allège maintenant aussi la lumière, la pluie et les particules. Elle fonctionne enfin sur les écrans classiques des PC.'],
    ['new', 'Bitume mouillé', 'Sous l\'averse, les lampadaires se reflètent sur la chaussée.']
  ] },
  { v: 80, d: '4 nov.', t: 'Lune rouge et vieux papiers', s: 'La ville raconte son histoire, et certaines nuits tournent mal.', it: [
    ['new', 'Documents', '12 lettres et notes cachées dans les cinq missions. Elles brillent faiblement au sol. Une fois ramassées, tu les lis dans l\'onglet Carnet.'],
    ['new', 'Nuit de pleine lune', 'Certaines nuits, la lune rouge se lève : les zombies courent plus vite, mais chaque zombie abattu rapporte le double de points et d\'argent.'],
    ['new', 'Armes de fortune', 'Des armes bricolées traînent par terre, et les zombies d\'élite en lâchent : 50 % de dégâts en plus, mais une jauge d\'usure. À zéro, elle casse. Achète-la au marché noir pour la garder.']
  ] },
  { v: 79, d: '3 nov.', t: 'Météo, égouts et carnet', s: 'Le ciel se gâte, le sol gronde, et la ville tient tes comptes.', it: [
    ['new', 'Météo', 'Averse, brouillard ou orage : le temps change en pleine partie. La lampe porte moins loin, et pendant l\'orage les éclairs illuminent toute la rue une seconde.'],
    ['new', 'Bouches d\'égout', 'Un anneau orange clignote quand une bouche d\'égout gronde : des zombies vont en sortir. Une grenade dessus la scelle pour de bon, et rapporte des points.'],
    ['new', 'Carnet de survie', 'Nouvel onglet Carnet : zombies abattus, temps joué, arme préférée, ce qui t\'a tué le plus souvent, sur toutes tes parties. Il passe aussi dans le code de transfert.'],
    ['new', 'Succès', 'Plombier de l\'apocalypse : sceller 10 bouches d\'égout.']
  ] },
  { v: 78, d: '30 oct.', t: 'Médailles et radio', s: 'Chaque mission se joue pour l\'or, et les rues parlent.', it: [
    ['new', 'Médailles', 'Bronze, argent ou or à chaque mission selon quatre défis : 3 shibas, aucune mort, moins de 60 dégâts reçus, et le temps. Elles s\'affichent sur la carte, ton meilleur résultat est gardé.'],
    ['new', 'Radio Survivants', 'Entre deux missions, la radio grésille et donne les nouvelles. Humour noir garanti.'],
    ['new', 'Graffitis', 'Des messages de survivants sur le bitume. Certains montrent la cachette d\'un shiba ou une planque pleine de dollars.'],
    ['new', 'Zombies d\'élite', 'Un zombie sur cinquante est doré ou enflammé : trois fois plus solide, mais il lâche une bourse, un objet et des points en plus.'],
    ['fix', 'Petites corrections', 'Le bonus quand tu vides toute la rue s\'appelle maintenant « Rue nettoyée » pour ne plus se confondre avec la fin de mission.']] },
  { v: 77, d: '30 oct.', t: 'Pièges, défis et duo solide', s: 'Le décor se retourne contre tout le monde, et ton ami peut perdre le réseau sans tout casser.', it: [
    ['new', 'Pièges du décor', 'Clôtures électriques et bouches d\'incendie dans les secteurs 1 à 3 : appuie sur E devant le boîtier. Le courant grille les zombies… et toi si tu traînes dessus. Le jet d\'eau repousse tout le monde et éteint les flammes.'],
    ['new', 'Défi de la semaine', 'Deux contraintes à la fois, les mêmes pour tous du lundi au dimanche, avec leur propre record et leur classement en ligne (Scores › Semaine).'],
    ['new', 'Secteur nettoyé', 'Fin de mission au ralenti, avec un grand « SECTEUR NETTOYÉ » et ton bilan.'],
    ['up', 'Dernières pensées', 'À ta mort, ton perso a une dernière phrase bien à lui.'],
    ['new', 'Duo en ligne : lien d\'invitation', 'Un bouton envoie le lien à ton ami : il l\'ouvre et arrive direct dans ta salle.'],
    ['fix', 'Duo en ligne : coupure réseau', 'Si la connexion saute, la partie se fige et attend ton ami 20 secondes au lieu de s\'arrêter.']] },
  { v: 75, d: '30 oct.', t: 'Tu es mort', s: 'Mourir fait enfin mal.', it: [
    ['new', 'Écran de mort', 'Le monde passe au ralenti, les couleurs se vident, le rouge envahit les bords, ton cœur bat de plus en plus lentement, et un grand titre rongé s\'écrase au centre : « Tu es mort », « Dévoré », « Plat du jour », « Bienvenue dans la horde »… vingt variantes, jamais deux fois de suite la même.']],
    q: ['fiona', 'Fiona', 'J\'ai vu l\'écran rouge. Franchement, ça m\'a changé de mon teint habituel.'] },
  { v: 73, d: '30 oct.', t: 'L\'armurerie', s: 'Le marché noir devient une vraie armurerie, et la musique suit enfin l\'action.', it: [
    ['new', 'Armurerie', 'Un grand panneau de métal sale : l\'arme choisie en grand avec sa description, une rangée d\'armes, une rangée d\'améliorations avec leurs étoiles, et l\'écran « Nouv. armurerie » qui t\'indique ce qui est enfin à ta portée.'],
    ['new', 'Musique qui suit l\'action', 'Calme quand tu explores. Quand la horde arrive, la batterie et la basse se lèvent. Face à un boss : frappes lourdes et accords qui grincent.'],
    ['new', 'Transitions', 'De temps en temps, en passant d\'un menu à l\'autre, l\'image saute comme une vieille télé.'],
    ['up', 'Pause, carte et fin de partie', 'Même panneau de métal riveté et taché de sang que l\'armurerie.']],
    q: ['pedro', 'Pedro', '¡Una armería de verdad! Il manque juste un rayon burritos.'] },
  { v: 72, d: '30 oct.', t: 'Le bestiaire broie du noir', s: 'Fiches sombres, icônes de fin du monde et plus de carré au survol des menus.', it: [
    ['up', 'Bestiaire sombre', 'Les fiches deviennent des dossiers tachés de sang. En fin de partie, plus de « Tu as découvert ! » : c\'est une mauvaise nouvelle, une nouvelle menace.'],
    ['new', 'Icônes zombie', 'Télé cassée pour l\'affichage, tombe pour la sauvegarde, main qui sort de terre pour le bestiaire, machette, crâne, bâtons de survivant pour les scores…'],
    ['fix', 'Survol des menus', 'Le carré sombre qui apparaissait derrière Solo, Duo et les autres choix au survol a disparu.']] },
  { v: 71, d: '30 oct.', t: 'Une seule écriture', s: 'Tout le jeu parle maintenant d\'une même voix, façon affiche de film d\'horreur.', it: [
    ['up', 'Titres', 'Tous les titres en lettres épaisses rouge sang, bords rongés, contour noir.'],
    ['up', 'Boutons et étiquettes', 'Onglets, boutons, chiffres et petites étiquettes dans la même police, en clair. Les phrases restent à la machine à écrire. Seule la BD garde son lettrage.'],
    ['fix', 'Plus de police au hasard', 'Certains textes de boutons s\'affichaient dans la police par défaut du navigateur : c\'est fini.']] },
  { v: 70, d: '30 oct.', t: 'Cinquième mission : l\'hôpital', s: 'La nuit ne s\'arrête plus à la Mairie : l\'hélicoptère se pose sur le toit de Saint-Lazare.', it: [
    ['new', 'Mission 5 · Hôpital Saint-Lazare', 'Après la Mairie, une BD inédite puis l\'hôpital : couloirs, chambres, morgue et le Chirurgien. Inès, l\'infirmière de garde, attend qu\'on la sorte de là.'],
    ['new', 'Le Hurleur', 'Un patient zombie qui garde ses distances puis hurle : la horde s\'excite et ta lampe grésille. Tire-lui dessus quand il ouvre la bouche pour le faire taire.'],
    ['up', '15 shibas', 'Trois shibas par mission, cachés jusque dans les chambres de l\'hôpital. Il en faut 15 pour le Paradis des Shibas.'],
    ['new', 'Écran Campagne', 'La ville brûle en grand derrière toi : projecteurs, hélico, horde, pluie et éclairs, avec tes cinq missions et tes shibas d\'un coup d\'œil.'],
    ['up', 'Titres en relief', 'Les grands titres dégoulinent et prennent de l\'épaisseur. À l\'arrivée d\'un boss, son nom tombe du ciel lettre par lettre.'],
    ['new', 'Code de transfert', 'Paramètres › Sauvegarde : un code pour passer du PC au téléphone avec ton niveau, tes tenues, tes succès, tes shibas, tes scores et ta partie en cours. On garde le meilleur des deux appareils.']] },
  { v: 69, d: '29 oct.', t: 'Le centre de l\'écran respire', s: 'Les petits événements passent en haut, dans une bande fine, et tout le texte s\'affiche en entier.', it: [
    ['new', 'Bandes fines en haut', 'Arme trouvée, shiba ou survivant sauvé, sauvegarde : une bande discrète sous le bouton pause. La grande bannière reste pour les boss, les vagues et les nouveaux secteurs.'],
    ['fix', 'Plus de texte coupé', 'Messages, succès et descriptions du marché noir s\'affichent en entier, sans points de suspension.'],
    ['fix', 'Rien ne se chevauche', 'La bande et la carte de succès évitent les barres de vie, l\'objectif et le score, du petit iPhone au grand écran.']],
    q: ['pedro', 'Pedro', 'Enfin je vois les zombies arriver. Et ce n\'est pas une bonne nouvelle.'] },
  { v: 68, d: '29 oct.', t: 'Chaque mot à sa place', s: 'Fini les textes qui se marchent dessus quand tu ramasses ou sauves quelqu\'un.', it: [
    ['fix', 'Butin lisible', 'Les « +25 santé », « +1 grenade » et les autres ont chacun leur ligne et un fond ; ils passent sous ton perso quand une bannière s\'affiche.'],
    ['fix', 'Points des zombies', 'Les « +150 » ne s\'empilent plus au même endroit et s\'effacent sous la bannière.'],
    ['fix', 'Messages sur téléphone', 'Ils se rangent sous l\'objectif au lieu de le recouvrir.'],
    ['up', 'Crédits dans les Paramètres', 'L\'onglet quitte le menu : les crédits sont en bas des Paramètres de l\'accueil.']],
    q: ['fiona', 'Fiona', 'Enfin je peux lire ce que je ramasse. Pas que ça change grand-chose.'] },
  { v: 67, d: '29 oct.', t: 'Grand ménage sous le capot', s: 'Rien ne change à l\'écran… sauf que tout va plus vite.', it: [
    ['up', 'Démarrage 4× plus rapide', 'Les portraits ne sont plus dessinés tant que tu n\'ouvres pas leur écran : le jeu est prêt en un clin d\'œil, même sur un vieux téléphone.'],
    ['up', 'Code rangé', 'Le jeu est maintenant découpé en fichiers par thème, avec des vérifications automatiques avant chaque mise en ligne.'],
    ['fix', 'Moins de bugs à venir', 'Un garde-fou bloque les erreurs qui avaient cassé le duo et les grenades avant qu\'elles n\'arrivent chez toi.']] },
  { v: 65, d: '29 oct.', t: 'L\'arsenal passe à l\'écran', s: 'Chaque arme se montre en action, l\'accueil prend vie, et les grenades tombent enfin où tu vises.', it: [
    ['new', 'Arsenal « en jeu »', 'Chaque arme a sa fiche avec une vidéo filmée par le moteur du jeu : tir chargé, rafale, flammes, rayon, roquette…'],
    ['new', 'Accueil vivant', 'Ton perso respire sous le projecteur, des poussières dansent dans la lumière, et il lâche une réplique de temps en temps.'],
    ['up', 'Sélecteur sous le perso', 'Nom, rôle et flèches réunis sous la scène, comme un vrai écran de sélection.'],
    ['fix', 'Grenades', 'Elles ne rebondissent plus loin derrière la cible : elles tombent là où tu vises.'],
    ['fix', 'Classement', 'Un seul score par joueur : seul ton meilleur reste.']] },
  { v: 64, d: '29 oct.', t: 'Les nouveautés à portée de main', s: 'Elles quittent le menu et s\'installent sur l\'écran d\'accueil.', it: [
    ['up', 'Carte Nouveautés', 'Sur PC, sous le journal télé : le titre de la dernière mise à jour et ses ajouts, d\'un coup d\'œil.'],
    ['up', 'Bouton en bas à gauche', 'Sur téléphone, un bouton compact au pied de l\'écran d\'accueil, avec sa pastille rouge.'],
    ['up', 'Réglages plus aérés', 'Les six icônes remplissent l\'écran, avec des pictos et des titres plus grands.']] },
  { v: 63, d: '29 oct.', t: 'Réglages rangés, boutique au carré', s: 'Tout est trié par thème, et le marché noir tient enfin sur un téléphone.', it: [
    ['up', 'Réglages par icônes', 'Son, Affichage, Commandes, Accessibilité, En ligne, Sauvegarde : touche une icône, tu n\'as que ses réglages.'],
    ['up', 'Interrupteurs et curseurs', 'Chaque réglage sur sa ligne, avec sa valeur affichée. Plus de fouillis.'],
    ['fix', 'Marché noir sur téléphone', 'Onglets Armes et Équipement, et « Reprendre la route » toujours visible en bas.'],
    ['up', 'Modes sur téléphone', 'Le Duo sur le même écran disparaît du téléphone : place au Duo en ligne.']] },
  { v: 62, d: '28 oct.', t: 'Le journal des mises à jour', s: 'Tu ne rateras plus rien : chaque ajout est raconté ici.', it: [
    ['new', 'Onglet Nouveautés', 'Tu es dessus. Les versions s\'empilent du plus récent au plus ancien, avec ce qui a changé.'],
    ['new', 'Pastille rouge', 'Elle s\'allume sur l\'onglet quand une mise à jour arrive, et s\'éteint une fois lue.'],
    ['new', 'Résumé au lancement', 'Après une mise à jour, une petite fenêtre te montre l\'essentiel. Une seule fois, promis.']] },
  { v: 61, d: '28 oct.', t: 'Zéro lag, zéro excuse', s: 'Le duo en ligne répond au quart de tour, et les iPhone récents ont enfin un écran bien calé.', it: [
    ['up', 'Tirs instantanés en duo', 'L\'invité voit ses balles partir dès qu\'il appuie, sans attendre l\'hôte.'],
    ['new', 'Indicateur de connexion', 'En haut de l\'écran : connexion directe ou relais, et la latence en millisecondes.'],
    ['up', 'Duo plus léger', 'Moins de messages envoyés : la partie tient bien mieux en 4G.'],
    ['fix', 'iPhone 15, 16, 17 et plus', 'La Dynamic Island ne mange plus la place des boutons, et l\'écran se recale après une rotation ou le clavier.'],
    ['fix', 'Boss en duo', 'L\'invité voit toujours l\'entrée du boss, même à l\'autre bout de la carte.']],
    q: ['pedro', 'Pedro', 'Mes balles partent quand j\'appuie. C\'est beau, je vais pleurer.'] },
  { v: 58, d: '27 oct.', t: 'Le duo passe en ligne', s: 'Chacun son téléphone, chacun son canapé. Même ville ou pas.', it: [
    ['new', 'Duo en ligne', 'Un code à 4 lettres et ton ami te rejoint, sur téléphone ou sur PC.'],
    ['new', 'Campagne à deux', 'BD, carte, objectifs, survivants, lampadaires : tout est partagé.'],
    ['new', 'Survie à deux', 'Tenez la place de la Mairie ensemble, vague après vague.'],
    ['new', 'Relever son allié', 'Reste quelques secondes dans son cercle pour le remettre debout. Une fois par manche.'],
    ['new', 'Classement en ligne', 'Compare tes meilleurs scores avec ceux des copains.'],
    ['up', 'Visibilité du perso', 'Le réglage « Renforcée » pour ne plus perdre ton perso dans la mêlée.'],
    ['fix', 'Mêlée sur mobile', 'Le bouton de corps à corps est de retour.']],
    q: ['fiona', 'Fiona', 'Enfin quelqu\'un pour porter le jerrican à ma place.'] },
  { v: 52, d: '27 oct.', t: 'Pour tous les yeux', s: 'Des réglages pour jouer confortablement, quoi qu\'il arrive.', it: [
    ['new', 'Mode daltonien', 'Couleurs revues pour bien distinguer dangers, soins et objectifs.'],
    ['new', 'Effets réduits', 'Moins de tremblements d\'écran et de flashs.'],
    ['up', 'Polices intégrées', 'Le jeu s\'affiche plus vite, et pareil même hors ligne.']] },
  { v: 50, d: '26 oct.', t: 'Les boss sortent le grand jeu', s: 'Six boss redessinés, chacun avec sa technique et son entrée fracassante.', it: [
    ['new', 'Une technique par boss', 'Chaque boss a sa propre attaque spéciale, à apprendre pour survivre.'],
    ['new', 'Rage et point faible', 'À mi-vie, il s\'énerve. S\'il rate une attaque, vise son point faible.'],
    ['new', 'Des entrées mémorables', 'Le Contrôleur te tape sur l\'épaule, la Speakerine sort de la télé, le Gardien pousse une voiture…'],
    ['new', 'Cinématiques', 'Zoom, bandes noires et action figée à chaque arrivée de boss.'],
    ['up', 'Bestiaire en fin d\'acte', 'Les créatures découvertes s\'affichent à la fin de l\'acte, plus en plein combat.']] },
  { v: 45, d: '26 oct.', t: 'Visée laser', s: 'Viser au doigt n\'a jamais été aussi précis.', it: [
    ['new', 'Ligne de visée laser', 'Elle remplace le viseur, sur mobile comme sur PC.'],
    ['up', 'Visée qui tient', 'Ta visée ne bouge plus quand tu te déplaces.'],
    ['new', 'Recharger d\'un geste', 'Touche le compteur de munitions pour recharger.'],
    ['up', 'Sticks transparents', 'Ils suivent ton pouce, et la caméra regarde devant toi.'],
    ['new', 'Installer le jeu', 'Un petit tuto pour l\'avoir sur l\'écran d\'accueil, comme une vraie appli.']] },
  { v: 42, d: '25 oct.', t: 'Halloween débarque', s: 'Citrouilles, déguisements et un hôpital qui ne soigne personne.', it: [
    ['new', 'Événement Halloween', 'Citrouilles à trouver, zombies déguisés et une tête de citrouille à gagner.'],
    ['new', 'Bestiaire en BD', 'Toutes les créatures croisées, dessinées et décrites.'],
    ['new', 'Chien zombie', 'Rapide, nerveux, et il ne rapporte pas la balle.'],
    ['new', 'Hôpital Saint-Lazare', 'Un secteur bonus et son boss : Le Chirurgien.']],
    q: ['fiona', 'Fiona', 'Le Chirurgien m\'a proposé un rendez-vous. J\'ai décliné.'] },
  { v: 41, d: '25 oct.', t: 'Le jeu dans ta poche', s: 'Couvre-Feu se joue partout, même sans réseau.', it: [
    ['new', 'Version mobile', 'Commandes tactiles, paysage et boutons réglables.'],
    ['new', 'Hors ligne', 'Une fois chargé, le jeu marche sans internet.'],
    ['new', 'Comme une appli', 'Icône sur l\'écran d\'accueil et plein écran.'],
    ['up', 'Pause automatique', 'Le jeu se met en pause si tu quittes l\'appli.']],
    q: ['pedro', 'Pedro', 'Je peux tuer des zombies dans le bus maintenant. Ma vie a changé.'] }
];
const WN_CUR = WN[0].v, WN_TAG = { new: 'NOUVEAU', up: 'AMÉLIORÉ', fix: 'CORRIGÉ' };
const wnSeen = () => +Settings.wnSeen || 0, WN_PREV = wnSeen();
const wnItems = (it, n) => it.slice(0, n || it.length).map(([k, b, t], j) => `<div class="wn-it" style="--j:${j}"><span class="wn-tag ${k}">${WN_TAG[k]}</span><div><b>${b}</b><span>${t}</span></div></div>`).join('');
const wnQuote = q => q ? `<div class="wn-q"><canvas width="240" height="180" data-portrait="${q[0]}" aria-hidden="true"></canvas><p class="wn-bub"><i>${q[1]}</i>« ${q[2]} »</p></div>` : '';
function wnPortraits(el) { for (const cv of el.querySelectorAll('canvas[data-portrait]')) { try { renderPortrait(cv, cv.dataset.portrait); } catch (e) { } fontsReady.then(() => { try { renderPortrait(cv, cv.dataset.portrait); } catch (e) { } }); } }
function wnHTML() {
  const seen = WN_PREV, unread = seen ? WN.filter(u => u.v > seen).length : 0;
  const intro = unread > 1 ? `<b>${unread} mises à jour</b> depuis ta dernière visite. Touche une version pour l'ouvrir ou la refermer.` : 'Touche une version pour l\'ouvrir ou la refermer.';
  return `<div class="wn${Settings.calm ? ' wn-still' : ''}"><p class="wn-intro">${intro}</p><div class="wn-legend"><span><i class="wn-tag new">NOUVEAU</i>ajout</span><span><i class="wn-tag up">AMÉLIORÉ</i>mieux qu'avant</span><span><i class="wn-tag fix">CORRIGÉ</i>bug réglé</span></div>` +
    WN.map((u, i) => { const isNew = seen && u.v > seen; return `<details class="wn-card${i === 0 ? ' top' : ''}${isNew || i === 0 ? ' unread' : ''}"${i === 0 || isNew ? ' open' : ''} style="--i:${i}"><summary>${i === 0 ? '<span class="wn-ribbon">À la une</span>' : ''}<span class="wn-stamp"><small>Version</small><b>${u.v}</b><small>${u.d}</small></span><div><h4 class="wn-h">${u.t}${isNew && i > 0 ? '<span class="wn-new">Pas encore lu</span>' : ''}</h4><p class="wn-s">${u.s}</p></div><span class="wn-chev" aria-hidden="true">›</span></summary><div class="wn-body">${wnItems(u.it)}${wnQuote(u.q)}</div></details>`; }).join('') + '</div>';
}
function wnMarkRead() { if (wnSeen() < WN_CUR) { Settings.wnSeen = WN_CUR; Settings.save(); } for (const d of document.querySelectorAll('.wn-dot')) d.hidden = true; }
function openNews() { closeHubModals(); togglePanel('panel-news', $('btn-news'), wnHTML); wnPortraits($('panel-news')); wnMarkRead(); }
for (const b of document.querySelectorAll('[data-news]')) { b.addEventListener('click', () => { game.audio.init(); game.audio.ui(); openNews(); }); const d = document.createElement('span'); d.className = 'wn-dot'; d.setAttribute('aria-hidden', 'true'); d.hidden = wnSeen() >= WN_CUR; b.appendChild(d); }
{ const u = WN[0], q = k => document.querySelectorAll(`[data-wn="${k}"]`); for (const e of q('v')) e.textContent = 'v' + u.v; for (const e of q('v2')) e.textContent = `v${u.v} · ${u.t}`; for (const e of q('h')) e.textContent = u.t; for (const e of q('l')) e.innerHTML = u.it.slice(0, 3).map(([k, b]) => `<li data-k="${k}">${b}</li>`).join(''); }
function showWhatsNew() {
  const u = WN[0], el = $('wn-pop'); el.classList.toggle('wn-still', !!Settings.calm);
  el.innerHTML = `<div class="wn-burst" aria-hidden="true"><span>NEW!</span></div><p class="eyebrow">Mise à jour · version ${u.v}</p><h2 id="wn-ph">${u.t}</h2><p class="wn-s">${u.s}</p>${wnItems(u.it, 3)}${wnQuote(u.q)}<div class="wn-acts"><button type="button" class="btn primary" id="wn-all">Voir toutes les nouveautés</button><button type="button" class="btn" id="wn-ok">C'est parti</button></div>`;
  wnPortraits(el); $('wn-modal').hidden = false; wnMarkRead();
  $('wn-all').addEventListener('click', () => { game.audio.init(); game.audio.ui(); $('wn-modal').hidden = true; openNews(); });
  $('wn-ok').addEventListener('click', () => { game.audio.init(); game.audio.ui(); $('wn-modal').hidden = true; });
  requestAnimationFrame(() => { $('wn-all').focus({ preventScroll: true }); if (padCursor.on) padCursor.snapTo($('wn-all')); });
}
$('wn-modal').addEventListener('click', e => { if (e.target === e.currentTarget) $('wn-modal').hidden = true; });
// au lancement, une seule fois par mise à jour, quand rien d'autre n'est ouvert (pas pour un tout nouveau joueur)
function maybeWhatsNew(tries) {
  if (navigator.webdriver && !/[?&]wn\b/.test(location.search)) return;
  if (wnSeen() >= WN_CUR) return;
  if (!wnSeen() && !Settings.xp && !Settings.lastRun) { wnMarkRead(); return; }
  if (game.state !== 'title' || (tries | 0) > 40) return;
  if (document.querySelector('.hub-modal:not([hidden]), .sheet:not([hidden])') || ($('splash') && !$('splash').hidden)) { setTimeout(() => maybeWhatsNew((tries | 0) + 1), 1500); return; }
  showWhatsNew();
}
window.__wn = { show: showWhatsNew, open: openNews, WN };
