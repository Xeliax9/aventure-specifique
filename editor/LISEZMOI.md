# Éditeur de niveaux — mode d'emploi

L'éditeur sert à dessiner et modifier les salles du jeu (les fichiers de `levels/`). Il ne fait pas partie du jeu :
rien de ce dossier n'est mis dans `aventure.html`.

## 1. L'ouvrir

1. Dans le dossier du projet, lancer une fois : `node outils/build.js --editeur`
   (ça prépare `dist/editeur_moteur.html`, le moteur du jeu dont l'éditeur se sert pour dessiner et tester).
2. Double-cliquer sur `editor/editor.html` (avec **Chrome** ou **Edge**).

À refaire (étape 1) quand le moteur du jeu a changé, ou pour que la liste « Salles… » montre les dernières salles du dossier
`levels/` (sinon, voir « Dossier… » plus bas).

## 2. L'écran

- **En haut** : Nouveau, Salles… (ouvrir une salle du jeu), Ouvrir JSON, Enregistrer, Exporter, Dossier…, Annuler,
  Rétablir, la grille, et le gros bouton **▶ TESTER LE NIVEAU**. Le petit compteur ✖ / ▲ = erreurs / avertissements.
- **À gauche** : les outils et la palette (blocs, piques, ennemis, boss, orbes, panneaux, objets, pièces…).
- **Au milieu** : la salle, dessinée par le vrai jeu. Les numéros sur les plateformes sont leurs index.
- **À droite** : l'inspecteur (les réglages de l'élément choisi, ou de la salle si rien n'est choisi).
- **En bas** : le validateur. Un clic sur une ligne montre l'élément concerné.

## 3. Outils et raccourcis

| Touche | Action |
|---|---|
| V | Sélection : cliquer, glisser pour déplacer, carré autour de plusieurs éléments, Maj = ajouter |
| B | Placer l'élément choisi dans la palette (glisser = tracer un bloc, des piques, un rideau) |
| E ou clic droit | Gomme |
| I | Pipette : reprendre un élément comme modèle |
| Molette | Zoom (Ctrl + molette aussi) |
| Se déplacer | Espace + glisser, bouton du milieu, Maj + molette (gauche/droite), Alt + molette (haut/bas), glisser à deux doigts sur le pavé tactile, ou les flèches quand rien n'est sélectionné |
| G | Grille 10 px, 20 px ou libre (Alt pendant un geste = libre) |
| Aimant des piques | Des piques posées, glissées ou étirées à 8 px ou moins d'un bord de plateforme ou de mur s'y collent (dessus, dessous pour celles du plafond, sur la face pour celles de côté) et restent dans sa largeur ; une plateforme déplacée emmène ses piques collées. Alt pendant le geste = pas d'aimant |
| Flèches | Avec un élément choisi : le bouger d'1 px (Maj : d'un pas de grille). Sans rien de choisi : déplacer la vue |
| Suppr | Supprimer ; Ctrl+D = dupliquer |
| Ctrl+Z / Ctrl+Y | Annuler / rétablir |
| Page préc. / Page suiv. | Changer l'ordre d'une plateforme dans la liste |
| H | Voir toute la salle ; F = centrer sur la sélection |
| Ctrl+S | Enregistrer ; Ctrl+Maj+S = exporter (télécharger) |
| F5 | Tester depuis le départ ; Maj+F5 = depuis le curseur |

Les poignées rondes servent à régler : le trajet d'une plateforme mobile (jaune), la course d'un ennemi (bleu),
le vol d'une chauve-souris (violet). Un ennemi glissé sur une autre plateforme s'y accroche ; quand on ajoute,
supprime ou réordonne des plateformes, les ennemis gardent la bonne plateforme tout seuls.

## Les mécanismes (palette « Mécanismes »)

Ils marchent par **liens** : un interrupteur et ce qu'il ouvre portent le même nom (a, b, c…). Dans l'éditeur, un trait
pointillé de la couleur du lien les relie, et le nom est écrit au-dessus de chacun (la même couleur que dans le jeu).

- **Herse + dalle** : pose une dalle-bouton sur le sol et, à droite, une herse qui ferme le passage, avec un lien nouveau.
  Debout sur la dalle, XELIAX fait monter la herse. Mets un bloc juste au-dessus de la herse : elle y rentre en montant.
- **Pont-levis + cible** : pose un pont-levis (relevé au départ) et une cible à tirer, avec un lien nouveau. Un tir
  dans la cible baisse le pont. Dans l'éditeur, le tablier baissé est montré en pointillés.
- **Contrepoids (paire)** : pose deux plateformes pendues à la même corde (même nom dans « pulley »). Celle où l'on se
  pose descend, l'autre monte, d'au plus « drop » px (90 par défaut). « top » règle la hauteur des poulies.
- **Mâchicoulis** : un bec au plafond qui verse de la lave en rythme. En le posant, la coulée descend jusqu'au premier sol.
  « period » = durée d'un cycle, « on » = durée de la coulée (en images, 60 = 1 seconde), « phase » décale le cycle
  (plusieurs becs avec des phases différentes font une vague). Il prévient toujours (il rougeoie et goutte) avant de verser.
- **Dalle seule, cible seule** : elle prend le dernier lien de la salle (pour ouvrir la même herse de deux endroits).
  **Herse seule, pont-levis seul** : ils prennent un lien nouveau ; écris ensuite le même nom sur une dalle ou une cible.
- « time » (dalle, cible) = combien de temps ça reste ouvert après (en images) ; vide = ouvert pour toujours.
  Une dalle sur laquelle on reste garde ouvert. Une herse ne se referme jamais sur XELIAX.

L'inspecteur dit, pour chaque mécanisme, ce qu'il ouvre ou ce qui l'ouvre (clic = aller le voir). Le validateur prévient :
herse ou pont sans interrupteur (erreur), interrupteur qui n'ouvre rien, contrepoids qui n'a pas exactement deux
plateformes, coulée qui ne touche aucun sol, herse sans maçonnerie au-dessus (simple remarque).

« Faisabilité (route2) » ne simule pas les mécanismes : il regarde la salle « tout ouvert » (herses levées, ponts baissés,
contrepoids immobiles, sans coulées) et le dit dans son message. Pour eux, tester avec ▶ TESTER LE NIVEAU.

## 4. Tester

**▶ TESTER LE NIVEAU** (ou F5) lance le vrai jeu sur la salle telle qu'elle est (pas besoin d'enregistrer).
Échap ou « ⏹ Arrêter le test » revient à l'éditeur au même endroit ; R recommence. Atteindre la porte termine le test.
« Pouvoirs » choisit le double saut, le tir, le mur et le dash pendant le test (par défaut : ceux qu'on a à ce moment du jeu).
Le test n'écrit **jamais** dans ta vraie sauvegarde.

« Faisabilité (route2) », en bas, cherche un chemin jusqu'à la sortie avec une copie de la physique (une grande salle peut
prendre deux minutes ; recliquer pour arrêter). Il ne simule ni les planches qui tombent, ni les portes en bois, ni les boss.

## 5. Enregistrer dans levels/

1. Cliquer **Dossier…** et choisir le dossier du projet (celui qui contient `levels/`). Chrome demande la permission
   d'écrire : accepter.
2. **Ctrl+S** écrit directement `levels/<chapitre>/<salle>.json` (une nouvelle salle est ajoutée à la fin de son chapitre).
3. Puis, pour que le jeu en profite : `node outils/build.js` (et les tests habituels).

Sans « Dossier… », Enregistrer télécharge le fichier JSON : le copier ensuite dans `levels/<chapitre>/`.

### Le plus simple : Exporter, puis double-clic sur `importer_salles.bat`

1. Dans l'éditeur, **Exporter** (Ctrl+Maj+S) : la salle arrive dans Téléchargements. On peut exporter autant de
   fois qu'on veut : « 02-effondrement(1).json », « (2) »… seul le plus récent compte.
2. Double-clic sur **`importer_salles.bat`** (à la racine du projet). Il :
   - met chaque salle exportée à sa place dans `levels/` (une nouvelle salle est ajoutée à la fin de son chapitre) ;
   - refuse un export plus ancien que la salle déjà dans le jeu ;
   - range une copie de tous les exports dans `perso/salles_importees/<date>/` et vide Téléchargements de ces fichiers ;
   - reconstruit le jeu, la démo et le moteur de l'éditeur, vérifie les niveaux ;
   - enregistre sur ton PC (commit local, rien n’est envoyé sur GitHub) : chaque import = une version de la salle, l’ancienne reste dans l’historique.
3. F5 dans l'éditeur et dans le jeu : la salle est à jour partout, plus besoin de la refaire.

En ligne de commande : `node outils/niveaux/importer.js` (`--essai` pour voir sans rien changer, l’envoi sur GitHub est coupé jusqu’à la v1.0.0).

On peut aussi glisser un fichier JSON dans la fenêtre pour l'ouvrir.

Le travail en cours est gardé tout seul (brouillon) : en rouvrant l'éditeur, on retrouve la salle là où on l'avait laissée.

## À savoir

- Les pièces et les objets ont un numéro qui sert aux sauvegardes des joueurs : ajouter les nouveaux à la fin plutôt
  que d'en retirer au milieu (le validateur prévient).
- Pas de piques sur un mur qu'on doit escalader, pas de piège invisible : le validateur aide, mais il faut tester.

## Agrandir la salle

Clique dans le vide (rien de sélectionné) : l'inspecteur montre la **Salle**. Dans « Taille de la salle », les boutons
« +200 à droite / à gauche / en bas / en haut » ajoutent de la place (à gauche et en haut, tout le contenu est décalé
pour rester au même endroit). On peut aussi taper la largeur et la hauteur à la main.
