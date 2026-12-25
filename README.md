# L'aventure spécifique

Un jeu de plateforme en français, créé par **XELIAX9**.
Le héros, XELIAX, avait posé sa ficelle aux olives sur son coussin. Le lendemain, elle a disparu : il part la retrouver.

## [Jouer maintenant](https://xeliax9.github.io/aventure-specifique/)

Gratuit, dans le navigateur, sur ordinateur, au clavier ou à la manette. Rien à installer.

## Attention
Le jeu comporte des chutes de fps, si c'est votre cas, il vous faut quitter le niveau et re-cliquer sur le lien ci dessus. (tout est sauvegardé ne vous inquiétez pas) cela devraient redescendre considérablement les fps vous permettant à nouveau de jouer.
____


![Les Plaines : XELIAX saute au-dessus des champs, devant un village et un moulin](docs/plaines.jpg)

| Les Grottes | La Tour | La Forteresse |
|---|---|---|
| ![Les Grottes : une grande salle sombre, des dalles fragiles et une chauve-souris](docs/grottes.jpg) | ![La Tour : des plateformes au-dessus d'une ville, au coucher du soleil](docs/tour.jpg) | ![La Forteresse : portes en bois, lave et volcan au loin](docs/forteresse.jpg) |

## La saison 1 est complète

- Quatre chapitres, trois boss, et une course-poursuite contre la lave.
- Trois étoiles par chapitre : le finir à temps, ramasser toutes les pièces, trouver la gemme secrète.
- Quinze couleurs pour XELIAX, à gagner ou à acheter avec les pièces.
- Le coin de XELIAX : on le nourrit, on le chatouille, on lui téléphone.
- XELIAX parle, avec une vraie voix.

La saison 2 arrive bientôt.

## Commandes

| Action | Clavier | Manette (Xbox / PlayStation) |
|---|---|---|
| Aller à gauche, à droite | A / D ou ◀ ▶ | stick gauche ou croix |
| Sauter, double saut | W, Espace ou ▲ | A / Croix |
| Tirer (garder : super tir) | J | X / Carré (ou LB / L1) |
| Parler | E | Y / Triangle |
| Pause | P ou Échap | Start / Options |

Les touches et les boutons se changent dans **Paramètres, puis Commandes**. Le volume du son et celui de la musique se
règlent dans **Paramètres, puis Son**, ou pendant la pause.

La progression est gardée dans le navigateur. Le jeu ne se joue pas sur téléphone ni sur tablette.
S'il rame : **Paramètres, puis Jeu, puis Qualité : Économie**.

## Signaler un bug ou donner un avis

Ouvre une [issue](https://github.com/Xeliax9/aventure-specifique/issues/new) (un compte GitHub gratuit suffit).
Les changements de chaque version sont dans les [Releases](https://github.com/Xeliax9/aventure-specifique/releases).
Le numéro de version s'affiche en bas à gauche du menu.

---

## Pour les développeurs

Le jeu est découpé en petits fichiers dans `src/`. Le script `outils/build.js` les rassemble en un seul fichier,
`dist/aventure.html`, à ouvrir dans un navigateur. Aucune connexion n'est nécessaire pour jouer.

### Construire

```
node outils/build.js           # le jeu complet -> dist/aventure.html
node outils/build.js --saison1 # la saison 1 (celle du site)
node outils/build.js --demo    # la démo (chapitres 1 et 2)
```

Il faut [Node.js](https://nodejs.org). Le dossier `dist/` n'est pas versionné : il est généré par le build.

### Tests

```
npm install                    # une fois
npm test                       # les trois builds puis toutes les suites (outils/tests/tout.js)
```

### Publier

Le site est publié automatiquement (GitHub Actions) à chaque tag poussé, par exemple :
`git tag -a v1.0.1 -m "…" && git push origin v1.0.1`. Le numéro suit le dernier fichier de `versions/` (`v1.0.1.txt`).

### Où est quoi

| Dossier / fichier | Contenu |
|---|---|
| `src/page.html`, `src/style.css` | la page (mise en page, écran « joue sur un PC » des téléphones) |
| `src/ordre.json` | l'ordre dans lequel les fichiers sont assemblés |
| `src/js/00_bases.js` | maths, canvas, constantes de la physique (saut, gravité, dash…) |
| `src/js/01_…` à `14_…` | couleurs et sons, chargement, effets, dialogues, mise à jour du jeu, boss, dessins, menus, manette, contrôles |
| `levels/index.json` | l'ordre des chapitres (figé : les sauvegardes s'en servent) |
| `levels/<chapitre>/chapitre.json` | un chapitre ou un monde (nom, décor, pouvoirs, liste des salles) |
| `levels/<chapitre>/<NN>-<nom>.json` | une salle par fichier (ex. `levels/s1-1/01-premiers-pas.json`) |
| `src/js/00b_niveaux.js` | le chargeur des niveaux (le build y range le contenu de `levels/`) |
| `versions/` | ce qui a changé à chaque version |
| `outils/tests/` | tests automatiques |
| `outils/verif/route2.js` | vérifie qu'une salle est faisable : `npm run route` |
| `outils/robot/` | un robot qui joue un parcours dans le vrai moteur |
