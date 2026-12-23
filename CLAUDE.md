# L'aventure spécifique — notes pour Claude

Jeu de plateforme en canvas (un seul fichier HTML jouable hors ligne), en français. Héros : XELIAX.
Saison 1 (4 chapitres + bonus) et saison 2 (4 mondes : 1 gravité, 2 gorges/murs, 3 glacier/dash, 4 nid de la pie).

## Toujours
- Répondre **en français**, avec une typographie soignée (« », espaces avant : ; ! ?).
- Après chaque modification : reconstruire (`node outils/build.js`), lancer les tests, puis **rappeler à l'utilisateur
  de faire `git add .`, `git commit -m "…"`** (ou le faire pour lui ; pas de push avant la v1.0.0, voir plus bas).
- Ne pas mettre de piques sur les murs qu'on doit escalader ; pas de pièges invisibles ; niveaux lisibles comme la saison 1.
- **Ne jamais réordonner les chapitres** (`levels/index.json` : l'index sert aux sauvegardes et au code) ; dans une salle, ajouter
  pièces et objets à la fin ; **les ennemis `on` = index de plateforme** (insérer une plateforme décale tout : renuméroter les `on`).
- À chaque nouvelle version : ajouter un fichier dans `versions/` (changements expliqués simplement, en français). **Depuis le 7 décembre 2026 :**
  tout ce qui est nouveau va dans `versions/v0.10.01.txt` (version 0.10.01, affichée « v0.10.01 » ; le build prend le plus grand
  numéro : `vNN.txt` = 0.9.NN, `vA.B.C.txt` = A.B.C). v64 = ce qui a été fait avant.
- **Rien de neuf n'est montré depuis la v63 jusqu'à la sortie du jeu (v1.0.0)** (demandes du 7 décembre 2026) : **plus de `git push`**
  (dépôt public : commits locaux seulement, tout partira à la sortie), pas de tag v0.9.64+, pas de Release. Seule exception, et seulement
  si l'utilisateur le demande : publier le graphisme, les animations, l'ouverture du jeu. Le site reste sur v0.9.63.

## Organisation
- `src/page.html`, `src/style.css` : la page ; `src/ordre.json` : ordre d'assemblage des scripts.
- `src/polices/` : Young Serif et Barlow Semi Condensed (woff2, licence OFL), intégrées en base64 par le build (`/*@POLICES*/`) : le jeu garde ses polices hors ligne.
- `site/` : fichiers publiés tels quels à côté du jeu ; `site/apercu.png` (image de partage, og:image) refaite par `node outils/apercu.js` (après le build `--demo`).
- `src/js/00_bases.js` … `14_cartes_controles_boucle.js` : le moteur, découpé par thème (physique dans 00 et 05).
- **Niveaux dans `levels/<chapitre>/*.json`** (seule source ; `src/niveaux/` n'existe plus) : `levels/index.json` = ordre figé
  des chapitres (s1-1 … s1-4, bonus-etoiles, s2-1 … s2-4 = index 0 à 8) ; `<chapitre>/chapitre.json` = en-tête (nom, couleur, ciel,
  deco, grants…, `rooms` = noms des fichiers) ; `<chapitre>/<NN>-<slug>.json` = une salle `{version:1, id, chapter, room:{…}}`,
  champs du moteur tels quels. Commentaires = champs `note` (élément) / `notes` (salle), enlevés au chargement. Schéma : `levels/schema_v1.json`.
  `src/js/00b_niveaux.js` : `LevelLoader` (le build y embarque `levels/` à la place de `/*@LEVELS*/null`, `LevelLoader.fromJSON`
  pour une salle venue de l'extérieur). Outils Node : `outils/niveaux/charger.js` (même LevelLoader). `tests_levels.js` vérifie les fichiers.
  `outils/niveaux/convertir.js` (migration faite une fois, v63) ; `outils/niveaux/comparer.js avant.html après.html` = égalité stricte de `CHAPTERS`.
- `dist/aventure.html` : le jeu assemblé (à ouvrir dans un navigateur) ; **pas suivi par git** (généré par le build).
- En ligne : https://xeliax9.github.io/aventure-specifique/, publié par `.github/workflows/pages.yml` quand on pousse
  un tag (`git tag -a v0.9.NN -m "…" && git push origin v0.9.NN`) ; tags v0.9.34 → v0.9.NN = versions 34 → NN.
  Attention : chaque tag poussé sur un commit qui contient le workflow republie le site (pousser le plus récent en dernier).
  Releases GitHub : Claude n'a pas accès au compte ; préparer des liens pré-remplis (`perso/RELEASES_A_CREER.md`). Le workflow construit avec `--demo` : version démo
  (`DEMO` dans `00_bases.js` : chapitres 1 et 2 seulement ; Crédits, Nourrir XELIAX bloqués ; Paramètres : Son, Jeu, Commandes, Connexion admin ; `demoOn()` = démo active, l'admin connecté lève tout).
  Enlever `--demo` du workflow pour mettre le jeu complet en ligne.

## Éditeur de niveaux (`editor/`, outil à part : jamais dans le jeu)
- Ouvrir : `node outils/build.js --editeur` (fait `dist/editeur_moteur.html`), puis double-clic sur `editor/editor.html`
  (Chrome ou Edge ; tout marche en `file://`, pas besoin de serveur). Mode d'emploi pour l'utilisateur : `editor/LISEZMOI.md`.
- Pont : `src/js/15_pont_editeur.js`, ajouté **seulement** par `--editeur` (jamais dans `src/ordre.json`, ni dans aventure.html /
  demo.html : `tests_editeur.js` le vérifie). L'éditeur charge le moteur en iframe et lui parle par `postMessage` :
  `describe` (catalogue lu dans le moteur : tailles, THEMES, NPCS, modes de boss, types d'objets, PAL, levels/ embarqués, schéma,
  texte de route2), `room` + `cam` (iframe `?pont=vue` : la salle dessinée par `drawBackground`/`drawWorld`, sans physique),
  `test` (iframe `?pont=test` créée au lancement et retirée à l'arrêt : porte / fin / Échap → `exit`).
- **Sauvegarde séparée** : le moteur de l'éditeur utilise la clé `aventure_editeur_v1` (remplacée par le build), `persist()` y est
  vide et `platformer_save_v2` y est bloquée : un test ne touche jamais la vraie sauvegarde. Brouillon de l'éditeur :
  `aventure_editeur_brouillon`.
- Écriture : « Dossier… » (File System Access) puis Ctrl+S écrit `levels/<chapitre>/<salle>.json` (même mise en forme que
  `convertir.js`, notes et fins de ligne gardées ; nouvelle salle ajoutée à la fin de `chapitre.json`) ; sinon téléchargement.
  Après : `node outils/build.js`. **Import automatique** : `importer_salles.bat` / `node outils/niveaux/importer.js`
  (Téléchargements → levels/, l'export le plus récent par id, refuse un export plus vieux que levels/, copie dans
  `perso/salles_importees/`, build ×3 + tests_levels, commit local ; `--essai`, `--sans-git` ; `--avec-push` interdit avant la v1.0.0). Les `on` des ennemis sont renumérotés par l'éditeur (`ED.remove`, `ED.movePlatformIndex`).
- Test : `node outils/tests/tests_editeur.js` (après `build.js` et `build.js --editeur`) ; captures dans `perso/editeur/captures/`.

## Commandes
- Construire : `node outils/build.js` (relit `levels/`, réécrit `outils/cache/chapters2.js` pour route2) ; `--editeur` = moteur de l'éditeur
- **Tous les tests : `npm test`** = `node outils/tests/tout.js` (trois builds, puis toutes les suites à plusieurs, mesures de vitesse seules à la fin ; ~5 min ;
  toutes les lignes d'échec affichées, code de sortie honnête ; journaux dans `outils/tmp/log/`). Une partie : `tout.js tests14 tests_lave --sans-build --jobs 3` ; `--sans-mesures` si le PC est chargé.
- Suites une par une (Playwright, `npm install` une fois) : `node outils/tests/tests19.js`, `tests_s2.js`, `tests14.js`, `tests_lave.js`, `tests_nettete.js`, `tests_ouverture.js` (a besoin de `dist/demo.html` : `node outils/build.js --demo --out dist/demo.html`)
- Vérifier qu'une salle saison 2 est faisable (copie exacte de la physique) :
  `node outils/verif/route2.js outils/cache/chapters2.js 2-3 --gates` (avec la variable `NOLONE=1` pour interdire
  l'escalade d'un seul mur). `--gates` dit quels éléments sont obligatoires / évitables, `--verbose` liste les étapes.
- Robot qui joue un parcours dans le vrai moteur : `outils/robot/bot.js` (+ `harness.js`) pour le Glacier ;
  `outils/robot/bot1.js <salle> <parcours.json>` pour le monde 1 (double saut + tir, planches qui bougent) ;
  parcours validés dans `outils/robot/parcours/`. **route2 ne simule pas les planches qui tombent** : pour elles, le robot.
- Node.js est installé sur le PC (`C:\Program Files\nodejs\node.exe`, constaté le 12 novembre 2026) : `node` marche directement.

## Physique utile (px, 60 images/s)
Saut ~102 px de haut, double saut ~178, dash ~95 px à l'horizontale, course 3,6 px/image.
Mur : saut de mur 4,8 px/image d'éloignement, ~89 px de montée ; cheminée de 60 à 90 px de large.
Orbes roses = inversent la gravité ; rideaux (`w`,`h`,`set`) = forcent une direction.
Planches `fall:true` : tombent dans le sens de la gravité, se posent sur les pointes des piques (pont), écrasent les
ennemis. `again:true` : reviennent après s'être posées. `lift:true` : planche-parachute (descend lentement en portant
XELIAX ; tête en bas, elle monte). `free:true` : libre dès le début, suit la gravité à chaque orbe.
Hérisson (`spiky:true`) : ni saut dessus, ni dash, ni tir — seule une planche qui tombe le bat.
Sortir par le haut de l'écran la tête en bas = mort ; passer sous le bas de l'écran la tête en bas = mort.

## État v0.10.01 (22 décembre 2026, en local, rien de poussé)
- **Lumière** : `01c_lumiere_themes.js` = `LUMIERE` (direction, couleur, ombre, rebond de chaque monde), `lumiere()`. `08b_lumiere_objets.js` : volume des blocs,
  objets et personnages (`ombreSol`, `objSpr`). `08e_lumiere.js` : carte de lumière en petite résolution des mondes sombres (un trou par source, `overlay` local), ombres portées
  (`ombrePortee`, `ombreEnnemi`). Les couleurs de 08c et 08d sont écrites en dur : changer `LUMIERE` ne change pas les décors du fond.
- **Décors** : saison 1 et bonus dans `08c_decors_s1.js`, saison 2 dans `08d_decors_s2.js` (`smallBack` : fond peint dans une petite toile). Les fonctions `bg…` de 08 sont l'ancien dessin.
- **Cartes de chapitres** : `src/vignettes/*.webp`, embarquées par le build (`13i_vignettes.js`). Si 01c, 08c ou 08d changent (le build le signale) :
  `node outils/build.js && node outils/vignettes.js && node outils/build.js`.
- **Effets** : `07c_effets.js` (`fxBoom`, `fxBreak`, `fxGlass`, `fxBits`…), hasard à part (`fxR`) : ne jamais prendre `Math.random` pour du décoratif, les robots rejouent la partie.
- **Petits PC** : `LITE` (effets légers), `RES_K`, `SET.quality`. Le gros du temps n'est pas dans `render()` mais dans la peinture du navigateur juste après :
  mesurer avec `outils/perf/fluide.js` (deux versions en alternance), `outils/perf/alterne.js`. Une image plein écran agrandie avec lissage coûte 10 fois plus que posée pixel pour pixel.
- **Firefox (le navigateur de l'utilisateur, écran 240 Hz)** : mesurer avec `node outils/perf/firefox.js dist/aventure.html --fenetre --skin fantome --qualite auto` et `outils/perf/firefox_menus.js`,
  jamais seulement sous Chrome. Une toile passe au processeur pour toujours si on y fait `overlay` (ou un autre mode mal géré), des découpes arrondies en série, des images de plus
  de 4096 px, ou si elle est repeinte sans cesse avec des images neuves (`toilePrete`, 13e). Ne rien poser dans une toile de moins de 128 px. Garde-fou : `tests_firefox_dessin.js`.
- **Autres fichiers récents** : `02b_pouvoirs_vus.js`, `05f_cadeau_pouvoirs.js` (`giftAll`, `giftHold` : la lave et le chrono attendent le premier mouvement), `05g_mecanismes.js` (contrepoids,
  dalles, herses, cibles, ponts-levis, mâchicoulis), `05h_maniement.js`, `07b_animations.js`, `09b_spectacle_boss.js`, `12d_annonce_saison2.js`, `13h_demarrage.js`.
- Un game over (sans boss) recommence le chapitre ; la nourriture du coin de XELIAX s'achète (`save.food`).
- `route2` est lent sur les salles à dash (84 à 123 s, bien plus avec `--gates`) et ne simule ni les planches qui tombent ni les ponts-levis : 1-3 et 4-2 y sont « UNREACHABLE »
  alors que le robot de `tests_nid_final` finit 4-2.

## État (v63 = v0.9.63, 29 novembre 2026, en cours, poussée sur main ; dernière publiée : v0.9.60)
- v63 : contre-la-montre retiré ; manette (`13e_manette.js`, `PAD`, `capKey`) ; plus de tactile (`TOUCH` n'existe plus), écran mobile (`13f_ecran_mobile.js`) ; animations de menus (`13e_animations_menus.js`, `UIA`, `uiBoing`, `uiSelAge` : un seul appel par clé et par image) ; son refait + 16 musiques (`01b_son.js`) ; dash diagonal (▲/▼ + dash, route2 le simule, `--nodiag`) ; Roi Gluant englue le double saut (`glueDJ`, `05d_gelee_gluant.js`) ; cadenas du tir chargé en S1 4-1 (`05e_cadenas.js`) ; fuite : `lavaSpeed()`, `surge`, musique `escape` ; carton de fin S1 refait (`drawFinCard`) ; moins de drapeaux ; `outils/verif/ennemis_murs.js`.
- Sortie 1.0.0 : la sauvegarde est remise à zéro UNE fois (`save.resetV1`, `isV1(VERSION)` dans 01 ; seuls vol, son, musique, touches, animations réduites, chrono, fps sont gardés ; test `tests_reset_v1.js`). Pour sortir en 1.0.0, changer `outils/build.js` (il écrit `v0.9.NN`) pour qu'il écrive `v1.0.0`.
- Nouveaux tests : tests_manette, tests_gluant, tests_dash_diag, tests_gemmes, tests_cadenas, tests_fuite, tests_camera, tests_fps60, tests_yeti, tests_cadeau, tests_course, tests_sommet, tests_reset_v1, tests_pad_touches.
- Perf (v63) : `tests_perf.js` (onglet, tuiles, particules, F3, sauvegarde) ; F3 = diagnostic (`13h_diagnostic.js`, `DIAG`, `RAF_LIVE`) ; cuisson des plateformes au budget de temps (`PL_BAKE_MS`, `plFrame`, `platWarm`, ancienne résolution posée en attendant), `PL_TILE_PX` exact ; pause nette seulement après 0,5 s visible (`uiCanvas`) ; qualité : une remontée par salle au plus, `PERF_GRACE` ; pièces écrites au plus 1×/s (`SAVE_DIRTY`, `persistTick`) ; mesures dans `outils/perf/audit/` (`ecrans.js`, `fin_chapitre.js` : écrans d'interface en grand). Écrans figés : voile peint dans le calque 'monde' (`dimToBake`, `DIM_BAKED`, `teaserBackBaked`), `cachedSkin` cuit au quart d'octave (`skinScale`), reflet de ficelle à part (`ficelleGlint`, `FIC_GLINT`) ; reste lourd : accueil (`cachedLayer('accueil', home|frame)`).
- Style v63 (« nuit de grenier ») : `PAL` (13_interface_menus.js, dont texte2/texte3), `cartouche` / `bdBox` / `cartTab` (13g_bandeaux_jeu.js), icônes dans le texte `txtIc` ({i:coin} etc., 07). Ni emojis, ni halos sur l'interface, ni barre d'accent verticale (jugée « IA » par l'utilisateur). Audits : perso/audit/. Boutons de manette au choix : `SET.padKeys`. Qualité auto : `RES_K` remonte (perfQ.fast).
- Blocs soudés (v64, 08_dessin_monde.js) : `platJoins` (côtés soudés `_jn`, groupe `_grid` / `_gy` `_gh` = un dégradé et une
  grille de pierres communs, `_cut` = la plateforme L n'est pas dessinée dans le bloc W au dessus le plus haut), `drawPlatformCut`,
  `drawPlatSeams` (bandes de raccord ; `seamBody` = corps sans contour, `SEAM_NOLINE`, cache `_sprN`). Blocs fixes + raccords
  d'abord, puis ce qui bouge par-dessus (09 drawWorld). Empilés l'un sur l'autre : non fusionnés. Piques sur plateforme
  mobile : `spikeRiders` / `rideSpikes` (05, `s.ride`). Test : `tests_fusion.js`.
- Google Drive crée des liens physiques dans .git : worktrees d'agents impossibles ; utiliser des clones dans `C:/Users/Xeliax9/agents-aventure/<nom>` (branche `agent-<nom>`, puis `git fetch` depuis le dépôt principal).

## État v62 (v0.9.62, 26 novembre 2026, pas publiée)
- v62 : netteté : `fitCanvas` (device-pixel-content-box), `snapCanvasBox`, `canvasModeSync` / `UI_STATES` : menus toujours en pleine résolution, `RES_K` seulement en jeu (jusqu à 2560 px) ; bonus : Le Cosmos supprimé (`save.cosmosGone` nettoie les sauvegardes), Les Étoiles visibles après la saison 2 (`save.s2Done`, ou admin), `bonusSkinsWon` → ficelle dorée = Or + Cristal ; boutique : couleur non obtenue = grisée + cadenas (`skinGrey`, `skinShadow`), Émeraude/Galaxie débloquées au clic avec assez de gemmes (`save.gemSkinsV62`) ; Paramètres > Jeu sans « Mode créateur » (il ne s ouvre que par « Connexion admin ») ; babioles de la pie détruites d un tir (`kind:'trinket'`, +1 pièce) ; `p2crumble` sorti dans `enterPhase2`, plateforme du milieu de 2-4 fragile en phase 2 ;
  contre-la-montre saison 2 (`timeTrial`, `srOneHit`, bouton à côté de JOUER / touche C, `parTime` dans `entetes.js`) ;
  graphismes : `drawAirShadow` (ombre de contact), `dust()` avec gravité/poussée, `stompStop` (3 images), `shotFx`, iris aux couleurs du chapitre centré sur la porte, `drawLavaHeat`, `drawClearStamp`, plans lointains Glacier et Nid.
- v61 (suite) : salles 4-1 (vitre au dash, fosse à piques sous un rocher franchie par des planches `fall`) et 4-2 (cheminées de 80 px, plafond sans piques) retouchées et vérifiées (route2 + robot `parcours/4-1-planches.json`).
- v61 : fuite du Seigneur Pourpre : lave = tous les cœurs, reprise à son cri (`restartPhase`, `boss.dying = 1`) ; révélation S2 : la pie se pose sur « SAISON 2 » (`rvPie`, `perch`).
  Pie : pluie de trésor après chaque coup (`magpieRain`, `b.rain`, tirs `fork` / `goldfall`, `fallDie`) ; vol de pouvoir en combat (`magpieWantsSteal`, `magpieSteal`, états `swoopAim` / `swoop` / `carry`, `b.stolen`, `magpieGiveBack`) ; 3-1 : deux tireurs sur le pilier.
  Reprise d'un chapitre quitté (`keepResume`, `resumeChapter`, `save.resume[chapitre]`) ; Gecko : un cœur tous les 2 PV (`b.hits`) ; 2-1 : plafond caché, rappel « parle à Gaston » (`n.stuckT`).
  Caméra : suit XELIAX au-dessus de la salle (`camTargets`, `player.y < 0`), les gemmes hors écran se voient une fois monté.
  Bugs : `player.invuln` remis à 0 dans `loadRoom` (invincible après la fin de la S1) ; pie de la cinématique 2-1 redessinée (`drawSteal` → `drawMagpie` si pas de `sc`).

## État v60 (v0.9.60, 10 novembre 2026 ; v55 à v59 n'existent pas)
- v60 : gemmes cachées hors écran (S1 : 1-4, 2-1, 3-4, 4-2 ; S2 : 1-6, 2-2, 3-1, 4-1), une seule gemme par chapitre.
  Boss : mort = phase 1 avec 5 cœurs, « Prêt ? » (remplissage des cœurs), le Gardien donne l'arme, cinématique du Seigneur Pourpre, mort dans la fuite = début de la fuite.
  Fin de saison 1 refaite (`05c_fin_saison1.js`, `FIN`, `STEAL_END`) ; révélation de la saison 2 au menu (`13d_revele_saison2.js`, `save.s2Revealed`).
  Lave : ne tue qu'au contact de la surface (`tests_lave.js`). Panneaux faux ou répétés corrigés.

## État précédent (v54 = v0.9.54, 9 novembre 2026, publiée ; v53 et v54 sur le même commit, tags v0.9.53 et v0.9.54)
- v54 : motifs et accessoires des couleurs à acheter (`pat`, `acc`, `desc`, `ghost` dans `SKINS` ; `drawSkinPattern`, `drawSkinAcc` ; `drawHero(..., {skin})` = aperçu boutique).
  Indice de la suite (`12c_indice_suite.js`) : `clearInfo.teaser` avant les résultats, passable après une première vue (`save.teaserSeen`).
  Pause : R = recommencer la salle (`pauseRestartRoom`, `roomEntry`), C = le chapitre. Qualité automatique `RES_K` (00_bases, `autoQuality`) ; page des chapitres sans flou CSS ni recalcul à chaque image (`setCss`, `setText`).
  Fin v54 (9 nov.) : rendu 240 Hz (`onView`/`spikesOnView` hors écran, `platCached`, `glowSprite`, `VIG_SPR`, `SKY_GRAD`) ; Or/Cristal (`shineGold`, `shineCrystal`), Émeraude/Galaxie légendaires (`legend:true`, `legendTex`) ;
  flammes Lave (`LAVA_FLAMES`, `drawSkinGlowOver` après `drawLighting`) ; piment = `{recolor}` ; Nuit 400 pièces / Corail gratuite (`save.nuitPaid`) ; `save.allCoins` = « Complété ⭐⭐ » ; chant du coin (`SONG_TUNE`).
  Démo : connexion admin à part (`settings.demoAdmin`, `demoSaveView`) ; le mode créateur du jeu complet n'ouvre plus la démo.
  Démo : `skinOf()` renvoie toujours Indigo (boutique fermée, sauvegarde partagée avec le jeu complet).
- Ouverture du chapitre 1 (v53) : `12b_ouverture_saison1.js`, état `opening`, 10 s ; lancée seulement depuis le menu (`playChapter`), pas par `newRun` ; passable après une première vue (`save.openingSeen`), comme la fin de la saison 2.
- `demo.html` et `aventure.html` ouverts en local partagent la même sauvegarde : `s2Visible` renvoie toujours faux dans la démo (sauf admin connecté).
- Chapitre 3 de la saison 1 (v52) : 3-2 L'Escalier refaite (sans chauves-souris, un thème par étage), nouvelle 3-4 Le Chemin de Ronde, boss Gardien en 3-5 (`loadRoom(2,4)`).
  Gardien : 5 + 5 PV, plus de piques ; `p2crumble` = plateforme fragile en phase 2 (`back:600` = retour après 10 s) ; sauter sur lui en vol = `grab` puis `player.slam` (jeté au sol, un cœur).
  Une bombe casse aussitôt une plateforme `p2crumble` (`breakPlatform`) ; celle du milieu reste solide. Rasage : 7 / 9 px/image, attaque et côté au hasard (`b.same` : deux fois de suite au plus), attente variable, demi-tour possible en phase 2 (`b.turnT`).
  Gemme du chapitre 3 : dans 3-4, au-dessus de l'écran (y −68), la pièce à y 30 est le seul indice. Les autres gemmes n'ont pas été retouchées.
- Pause (v52) : lignes cliquables (`pauseBtns`), `pauseRestart` (boss : reprend la phase sans rendre de cœurs), `openPauseKeys` (page Commandes, retour à la pause via `menu.pauseKeys`).
- Fuite finale : lave à 1,35 px/image ; le robot sans erreur bloque vers 1,8.
- Bonus Le Cosmos (v52, SUPPRIMÉ en v62, ne plus s en servir) : salle 1 refaite d'après `capture pour correction/level design.png` (1210 × 680) ; `parTime` 90000 (1 min 30, choisi par l'utilisateur en v53). Tête en bas, le saut ne fait que 64 à 73 px.
  `route2` ignore les portes (`hp`) : les tester dans le vrai moteur. Après une téléportation dans un test, recaler la caméra, sinon les tirs disparaissent.
- Menu : la saison 2 n'apparaît qu'après la fin de la saison 1 (`s2Visible`, `refreshMainCh`) ; plus de barre de téléphone.
- v48 (retours GitHub de hugomslv) : touches dessinées cliquables dans les menus (`PROMPT_KEY`) ; touches au choix
  (page Commandes, `SET.keys`, `gameKey`) ; option saut automatique (`SET.autoJump`) ; cartes de chapitres nettes (`zoom`) ;
  numéro de version `v0.9.NN` en bas à gauche (`VERSION`, mis par le build d’après `versions/`) ; tag GitHub `v0.9.NN`
  (0.9 = démo ; passer en 1.0.0 quand le jeu complet sort en ligne). Mot de passe admin : seule l’empreinte SHA-256 (`ADMIN_HASH`).
- `perso/` (ignoré par git) : notes pour l'utilisateur, dont `perso/A_TESTER.md` (liste de choses à tester).
- `capture pour correction/` (ignoré par git) : captures d’écran que l’utilisateur dépose pour signaler un défaut.
- S2 monde 1 : 1-1 Tête en bas, 1-2 Chemin des Nuages, 1-3 Les Planches (validée et adorée), 1-4 Les Parachutes,
  1-5 Le Pont Retourné (nouvelles, à faire valider), 1-6 La Tempête Rose (ex-1-4, validée).
- S2 monde 2 : validé (un cœur par salle). v42 : 2-2 poteaux infranchissables par le haut + fin bas-haut-bas-haut ; 2-3 piques côté milieu, on grimpe entre poteau et mur. Cinématique en 2-1 : la pie vole le double saut (`djSteal`), Gaston le rend en 2-3.
- Glacier : raccourcis de 3-2 et 3-3 bouchés (v42) ; 3-4 La Tour de Glace (nouvelle, dessin de l'utilisateur), boss Yéti en 3-5.
- S2 monde 4 : la pie (4-3) a 3 phases (3 / 3 / 5 PV) ; la phase 3 enchaîne les plongeons (validée et adorée).
- Saison 1 : boss final : phase 1 change de côté (`sideT`), phase 2 sol tout en lave (`hotFloor.lava`), envol sur une plateforme (`launchTo`) puis lave rapide ; avant : sol brûlant (`hotFloor`) et attaque spéciale toutes les 10 s
  (pluie de feu, anneaux, spirale) ; fin de saison 1 avec feux d'artifice, « QUOI ?! » et carton « À suivre… ».
- Boutique : pièces → tirelire (`save.bank`), couleurs à acheter (`price`) ou à débloquer avec les gemmes (`gems`).
- Bonus = mode speedrun (`13c_speedrun.js`) : chrono + temps intermédiaires, médailles, fantôme (`save.speed`), R = recommencer, un coup = mort sans cœurs.
- Tir : attrape les pièces, ennemi abattu = +1 pièce, super tir en gardant la touche (`CHARGE_FULL`).
