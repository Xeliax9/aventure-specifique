# L'aventure spécifique

Jeu de plateforme en français. Le héros, XELIAX, a perdu la ficelle aux olives et part la retrouver.
Il se joue dans le navigateur, sur ordinateur, au clavier ou à la manette.

**Jouer : https://xeliax9.github.io/aventure-specifique/**

![Capture du chapitre 1, « Les Plaines » : XELIAX sur le sol de la première salle, avec les pièces et le décor](docs/apercu-chapitre1.png)

La **saison 1** est complète : quatre chapitres, trois boss. La saison 2 arrive bientôt. Rien à installer : la page suffit.
La progression est gardée dans le navigateur. Le jeu ne se joue pas sur téléphone ni sur tablette.

| Action | Clavier | Manette (Xbox / PlayStation) |
|---|---|---|
| Aller à gauche, à droite | A / D ou ◀ ▶ | stick gauche ou croix |
| Sauter, double saut | W, Espace ou ▲ | A / Croix |
| Tirer (garder : super tir) | J | X / Carré (ou LB / L1) |
| Dash (saison 2) | K ou Maj | B / Rond (ou RB / R1) |
| Parler | E | Y / Triangle |
| Pause | P ou Échap | Start / Options |

Dans les menus, à la manette : A / Croix pour valider, B / Rond pour revenir.
Les touches du clavier se changent dans **Paramètres, puis Commandes**.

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

Le site est publié automatiquement (GitHub Actions) à chaque tag `v0.9.NN` poussé :
`git tag -a v0.9.NN -m "…" && git push origin v0.9.NN`. Le numéro NN suit les fichiers `versions/vNN.txt`.

### Où est quoi

| Dossier / fichier | Contenu |
|---|---|
| `src/page.html`, `src/style.css` | la page (mise en page, écran « joue sur un PC » des téléphones) |
| `src/ordre.json` | l'ordre dans lequel les fichiers sont assemblés |
| `src/js/00_bases.js` | maths, canvas, constantes de la physique (saut, gravité, dash…) |
| `src/js/01_…` à `14_…` | couleurs et sons, chargement, effets, dialogues, mise à jour du jeu, boss, dessins, menus, manette, contrôles |
| `levels/index.json` | l'ordre des chapitres (figé : les sauvegardes s'en servent) |
| `levels/<chapitre>/chapitre.json` | un chapitre ou un monde (nom, décor, pouvoirs, liste des salles) |
| `levels/<chapitre>/<NN>-<nom>.json` | une salle par fichier (ex. `levels/s2-1/02-le-chemin-des-nuages.json`) |
| `src/js/00b_niveaux.js` | le chargeur des niveaux (le build y range le contenu de `levels/`) |
| `versions/vNN.txt` | ce qui a changé à chaque version |
| `outils/tests/` | tests automatiques |
| `outils/verif/route2.js` | vérifie qu'une salle de la saison 2 est faisable : `npm run route` |
| `outils/robot/` | un robot qui joue un parcours dans le vrai moteur |
