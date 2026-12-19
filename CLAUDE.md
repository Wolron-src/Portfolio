# Portfolio de Grégory Jousse : guide pour les IA

Ce fichier est la référence pour toute IA qui travaille sur ce dépôt. Claude Code le charge automatiquement ; les autres outils y sont renvoyés par `AGENTS.md`. Lis-le en entier avant de modifier quoi que ce soit, puis ouvre seulement les fichiers dont la tâche a besoin. `README.md` s'adresse au propriétaire (hébergement, jeton, utilisation de l'admin).

**Garde ce fichier à jour** : toute modification qui ajoute une page, un type de bloc, un fichier ou une convention met à jour `CLAUDE.md` dans le même changement.

## En bref

- Site **statique** : HTML + CSS + JavaScript natif (modules ES). **Aucun build, aucune dépendance npm, aucun test automatisé.** On modifie un fichier, il est servi tel quel.
- Hébergement : GitHub Pages (https://wolron-src.github.io/Portfolio/) depuis la branche `main`. Un `git push` publie le site. GitHub Pages ignore `_headers` (fichier gardé pour un éventuel passage sur Cloudflare Pages).
- Application d'une seule page avec routage par hash (`#/projets/<slug>`). Tout le HTML des pages est produit en JS, dans `js/views/*.js`, par des fonctions qui renvoient une chaîne.
- Contenu **bilingue FR / EN**, stocké en JSON dans `data/`. Le site lit ces fichiers au chargement.
- Une page d'administration séparée (`/admin/`), volontairement réduite (déc. 2026) : contrôle et modification des liaisons projets / formations / expériences / compétences, projets mis en avant et bandeau « En ce moment », maintenance, accès. Elle publie par l'API GitHub, avec un jeton personnel. **Le contenu des pages ne s'édite pas dans l'admin** : on modifie les fichiers de `data/`.

Aperçu en local : `python -m http.server 8000`, puis http://localhost:8000.

## Carte des fichiers

| Chemin | Rôle |
| --- | --- |
| `index.html` | Coquille du site public : en-tête, navigation, pied de page, squelette de chargement. |
| `admin/index.html` | Même coquille pour l'admin, avec une CSP stricte dans une balise meta (voir Pièges). |
| `styles.css` | **Toute** la feuille de style (~1 800 lignes, un seul fichier). |
| `js/app.js` | Point d'entrée : thème, en-tête et pied traduits, `render()` qui choisit la vue selon la route, puis montage des composants interactifs. |
| `js/router.js` | `parseRoute()` : hash → `{ name, params, query }`. |
| `js/store.js` | État : données publiées, modifications admin en mémoire (`pendingFiles()`, aucun brouillon local), langue, publication GitHub (`publishToGithub`, qui republie `site.maintenance` tel qu'il est dans le fichier, jamais l'état « en direct »). |
| `js/dataFiles.js` | `splitData` / `loadSplit` : découpe et réassemble le contenu en fichiers `data/*.json`. |
| `js/utils.js` | `escapeHtml`, `t(lang, fr, en)`, `localize`, `splitParagraphs`, `sectionCounter`, lightbox, toast, vignettes. |
| `js/ux.js` | Après chaque rendu : sommaire latéral et numéros des sections des pages projet, barre de lecture, restauration du défilement, transition entre pages. |
| `js/freshness.js` | Onglet resté ouvert pendant une publication : compare la version (ETag / Last-Modified) des fichiers chargés avec le serveur, au plus toutes les 2 min, et recharge la page à la navigation suivante s'ils ont changé. Inactif sur l'admin. |
| `js/carousel.js` | Carrousel (accueil, bureaux d'études). |
| `js/codeBlock.js` | Bloc « texte + fenêtre de code » (coloration maison). |
| `js/views/*.js` | Une vue par page : `home`, `about` (parcours), `projects` (liste), `projectDetail`, `be` (bureaux d'études), `atelier`, `creations`, `contact`, `maintenance`, `notFound`, `admin` (onglets Liaisons, Accueil, Maintenance, Accès), `adminGraph` (graphe des liaisons et contrôles automatiques, `linkIssues()`). |
| `js/views/shaft.js`, `stewart.js` | Démos en SVG : tournage FAO (animation seule, sans interaction) et plateforme de Stewart (interactive), montées par `app.js`. |
| `js/auth.js` | Session admin : jeton GitHub chiffré (AES-GCM, PBKDF2), dépôt cible `REPO`. |
| `js/liveMaintenance.js` | Mode maintenance « en direct » par une issue GitHub, **sans commit**. Le site public n'attend la réponse de GitHub que 0,8 s après ses données ; une réponse tardive qui active la maintenance déclenche un nouvel affichage (fin de `bootstrap` dans `app.js`). |
| `js/vendor/model-viewer.min.js` | Bibliothèque tierce minifiée (visionneuse 3D). Ne jamais la modifier ni la lire. |
| `sw.js` | Service worker « réseau d'abord » : les visiteurs reçoivent toujours la dernière version. |
| `tools/check-data.mjs` | Vérification du contenu de `data/` (voir « Vérifier une modification »). À compléter si un type de bloc ou un champ de liaison est ajouté. |
| `_headers` | En-têtes Cloudflare (CSP du site public, cache) : sans effet sur GitHub Pages. |
| `assets/` | Images, vidéos, modèles 3D, PDF, polices. |

## Le contenu (`data/`)

| Fichier | Contenu |
| --- | --- |
| `data/index.json` | **Ordre et liste** des projets (`projets`) et des bureaux d'études (`be`), par identifiant. |
| `data/projets/<id>.json` | Une page projet. |
| `data/be/<id>.json` | Une fiche de bureau d'études. |
| `data/accueil.json` | Accueil : titre, description, photo, projets mis en avant (`featuredIds`), bandeau « En ce moment » (`nowFr`, `nowEn`, `nowLink`). |
| `data/parcours.json` | `profile`, `education`, `experiences`. |
| `data/site.json` | Réglages globaux : nom, sous-titre, thème, glossaire, maintenance. |
| `data/contact.json`, `atelier.json`, `creations.json` | Contenu de ces pages. |

Conventions :
- **Bilingue** : un champ `xxx` (ou `xxxFr`) en français et son jumeau `xxxEn` en anglais. `localize()` remplace automatiquement `xxx` par `xxxEn` quand la langue est EN et que la traduction existe. Toute nouvelle donnée textuelle doit avoir sa version `En`.
- **Ajouter un projet** : créer `data/projets/<id>.json` **et** ajouter `<id>` dans `data/index.json` ; sinon le projet n'apparaît pas. `visible: false` le masque sans le supprimer.
- **Blocs d'une page projet** (`blocks[]`, champ `type`) : `text`, `figure`, `video`, `gallery`, `checklist`, `model3d`, `subproject`, `code`, `fao-demo`, `stewart-demo`. Rendu dans `renderBlock()` de `js/views/projectDetail.js`.
- Paragraphes : texte séparé par une ligne vide (`splitParagraphs`).
- **Compétences** (`profile.skills` de `parcours.json`) : une compétence peut avoir `logo` (fichier dans `assets/logos/logiciels/`) et `url` (site officiel). Dès qu'une compétence d'une catégorie en a un, la catégorie s'affiche en liste (une ligne par élément, logo si la catégorie en a, lien vers le site) au lieu d'étiquettes. Un nom de catégorie nouveau doit être ajouté à `CATEGORY_EN` (`utils.js`). Les catégories `Logiciels` et `Savoir-faire` occupent 2 colonnes sur 3 (`.skill-group-wide`), `Commandes numériques` renvoie vers les machines de l'Atelier.
- **Machines de l'Atelier** (`machines[]` de `atelier.json`) : champ facultatif `url` (site du fabricant), affiché en bas de la carte. `count` (« × 4 ») indique le nombre d'exemplaires. `family: "tour"` range la machine dans « Les tours » ; sans ce champ, elle va dans « Les fraiseuses ». `more[]` (`image`, `caption`, `captionEn`) ajoute d'autres photos en vignettes sous la principale. Les coins tôlerie / fonderie / soudure (`forming`) et la métrologie (`metrology`) partagent le même format : `title`, `intro`, `equipment[]`. Photos dans `assets/atelier/` : 1600 px maximum, **sans métadonnées** (celles du téléphone contiennent la position GPS) ; les originaux restent dans `assets/ateliers/`, ignoré par git.

## Recettes

- **Changer un texte ou une image du site** : modifier le JSON de `data/` concerné, jamais le code. Seuls les libellés d'interface (boutons, titres fixes) sont dans `js/views/*.js`, sous la forme `lang === 'en' ? '…' : '…'`.
- **Changer l'apparence** : `styles.css`. Lire d'abord « Pièges », point 1.
- **Nouveau type de bloc** : 1) son rendu dans `renderBlock()` (`projectDetail.js`) ; 2) ses styles ; 3) son nom dans `BLOCK_TYPES` de `tools/check-data.mjs`. Si le bloc est interactif, ajouter son `mountXxx()` dans `render()` de `app.js`, comme `mountShaft`.
- **Nouvelle page** : route dans `router.js`, `case` dans `render()` et titre dans `pageTitle()` (`app.js`), vue dans `js/views/`, liens de navigation dans **les trois menus** (bureau, mobile, pied de page) **des deux fichiers** `index.html` et `admin/index.html`, libellé EN dans `labels` de `updateChrome()` (`app.js`).
- **Nouveau champ de liaison** (un projet qui cite un autre contenu) : le vérifier dans `linkIssues()` (`adminGraph.js`) et dans `tools/check-data.mjs`.
- **Nouveau service externe** (iframe, API, CDN) : l'autoriser dans la CSP de `_headers` **et** dans celle de `admin/index.html`, sinon le navigateur le bloque.

## Pièges

1. **`styles.css` est fait de couches successives.** Deux nettoyages (déc. 2026) ont retiré les déclarations mortes et fusionné tous les doublons qui pouvaient l'être sans changer le rendu. Il reste 57 sélecteurs (`.btn`, `.timeline-card`, `.brand`…) définis à plusieurs endroits, souvent dans des `@media` ou des sections « v2 » plus bas, parce que l'ordre des règles y compte (par exemple `.btn` puis `.btn-primary`). Avant de modifier un sélecteur, chercher **toutes** ses occurrences (`grep -n "\.selecteur" styles.css`) : la dernière règle de même spécificité l'emporte. Corriger la règle existante plutôt qu'en ajouter une qui la contredit.
2. **Deux coquilles HTML** : `index.html` et `admin/index.html` dupliquent l'en-tête et les menus. Les modifier ensemble.
3. **CSP de l'admin** : `admin/index.html` n'autorise que des scripts en ligne précis, identifiés par leur empreinte `sha256-…`. Modifier un script en ligne ou un attribut `on…=` de cette page oblige à recalculer l'empreinte, sinon le script est bloqué.
4. **Toujours échapper** les données insérées dans le HTML avec `escapeHtml()`. Le contenu vient de JSON publié aussi depuis l'admin.
5. **Pas de copie de secours du contenu** : si `data/` ne se charge pas (site ouvert par double-clic, hors ligne), `app.js` affiche « Contenu indisponible ». Toujours passer par un serveur local.
6. **Transition entre pages** : `transitionRender()` dans `ux.js` (API View Transitions, fin de `styles.css`). Pas de transition pour un simple filtre ni avec le réglage « réduire les animations ». Il n'y a plus de mode `?demo` (retiré en déc. 2026).
7. **Numéros de section** : sur les pages projet et l'Atelier (mise en page `reader` : sommaire à droite, barre de lecture), ils sont produits par `mountReaderToc()` dans `ux.js`, pour rester alignés sur le sommaire ; sur les autres pages, par `sectionCounter()` (`num()` dans les vues). Pas de compteur CSS.
8. **Flèches** : un seul style, le chevron CSS `<span class="chev" aria-hidden="true"></span>` (`chev-l` à gauche, `chev-ne` pour un lien externe). Pas de caractères →, ←, ↗.
9. **Accessibilité vérifiée (déc. 2026)** : tous les textes ont un contraste ≥ 4,5:1 en thème clair et sombre (`--ink-muted` à 68 %, `--accent-2` clair `#9E4508`). Ne pas éclaircir ces couleurs ni écrire de couleur en dur sans vérifier le contraste dans les deux thèmes. Zones cliquables ≥ 24 px, lien « Aller au contenu » (`.skip-link`), pas de défilement horizontal dès 360 px. Focus clavier géré : menu mobile (focus dans le menu, rendu au bouton), visionneuse d'images (ouvrable au clavier, focus rendu à l'image), recherche de projets (la page est réaffichée à chaque frappe : le focus et le curseur sont restaurés, l'adresse est remplacée sans créer d'entrée d'historique). Menu actif marqué `aria-current="page"`.

## Règles de travail avec Grégory

- Répondre en **français**.
- **Tout en français ET en anglais, dans le même changement** : chaque texte ajouté ou modifié (contenu de `data/`, libellé d'interface, `aria-label`, `title`, titre de page, nom de catégorie dans `CATEGORY_EN`) reçoit sa version anglaise tout de suite, jamais « plus tard ». Vérifier la page dans les deux langues.
- **Ne pas commiter ni pousser** sans demande explicite : c'est lui qui publie.
- Changement visuel ou animation notable : d'abord une **démo** (sur une seule page), puis attendre sa validation avant de l'étendre à tout le site.
- Design **sobre** : pas de pastilles lumineuses, d'effets voyants, de détournement du défilement ni de détails qui font « site généré par IA ».
  Concrètement (déc. 2026) : cartes à coins arrondis **sans ombre**, au survol seule la bordure change (pas de soulèvement ni de zoom d'image) ; petites lignes au-dessus des titres en **minuscules orange** (`--accent-2`), jamais en majuscules espacées ; pas de verre flouté (`backdrop-filter`) ; pas de chiffres animés ni d'apparition des blocs au défilement ; pas de pilules : boutons à coins de 6 px (`--radius-sm`), étiquettes et badges à 4 px (seul le badge de langage des fenêtres de code reste arrondi).
- Mode maintenance : passe par l'issue GitHub (`liveMaintenance.js`), **jamais** par un commit.
- Ne jamais publier l'adresse e-mail Ampere sans son autorisation.
- **Jamais de CV** (PDF ou page) sur le portfolio, ni de numéro de téléphone ou d'adresse postale : il ne veut pas que ces coordonnées circulent. Le CV a été retiré en déc. 2026, ne pas le rajouter.
- L'impression 3D est un loisir (page Créations) ; ne jamais la mélanger avec les pièces usinées (page Atelier).
- Liste des tâches en cours : fichier Excel `Portfolio - medias a fournir.xlsx`, onglet « À faire (prochaine session) », hors du dépôt, sur son PC.

## Vérifier une modification

Il n'y a pas de tests. Au minimum :
- `node tools/check-data.mjs` après toute modification de `data/` : les ERREURS (projet non listé, lien vers un élément inexistant, type de bloc inconnu) sont à corriger ; les ATTENTIONS (média pas encore déposé, traduction anglaise manquante) sont connues et ne bloquent pas ;
- `node --check js/<fichier>.js` pour chaque fichier JS modifié (syntaxe) ;
- `python -m http.server 8000`, puis ouvrir la page concernée en FR **et** en EN, en thème clair **et** sombre, et sur mobile si la mise en page change ;
- vérifier la console du navigateur (erreurs, CSP bloquée).
