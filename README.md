# Portfolio — Grégory Jousse

Site portfolio statique, responsive (PC & mobile), interconnecté et administrable sans serveur payant, conçu pour être hébergé gratuitement sur **GitHub Pages**.

## Fonctionnalités principales

- **Pages interconnectées** :
  - `Accueil` (`#/`) : Présentation, fiche synthèse ingénierie, projets mis en avant, navigation par compétences.
  - `À propos` (`#/a-propos`) : Biographie bilingue (FR / EN), matrice de compétences cliquables, frise Formation (BUT GMP IUT de Cachan, Bac STI2D) et Expériences liées aux projets.
  - `Projets` (`#/projets`) : Recherche textuelle, filtrage par catégorie et par compétence (`?skill=...`).
  - `Dossier Projet` (`#/projets/<slug>`) : Lecture fluide avec barre de progression, sommaire latéral, spécifications techniques, galeries avec zoom, livrables PDF, et liens croisés (formations, expériences, projets connexes, suivant/précédent).
  - `Contact` (`#/contact`) : Copie d'email en un clic, LinkedIn, composeur mail rapide.
  - `Administration` (`#/admin` ou raccourci `Ctrl + Shift + A`) :
    - Activation / désactivation du **Mode Maintenance** (avec aperçu administrateur en direct).
    - Ajout, modification, réorganisation, masquage et suppression de projets, compétences, formations et expériences.
    - Publication directe sur GitHub via l'API REST GitHub (ou brouillon local + Export/Import JSON).

---

## Comment héberger gratuitement sur GitHub Pages

1. Créez un nouveau dépôt public sur GitHub (ex. `portfolio`).
2. Envoyez l'ensemble des fichiers de ce dossier sur la branche `main`.
3. Sur GitHub, allez dans **Settings → Pages**.
4. Dans **Build and deployment**, sélectionnez **Deploy from a branch**, choisissez `main` et le dossier `/ (root)`, puis cliquez sur **Save**.
5. Votre site sera en ligne en ~1 minute à l'adresse `https://<votre-pseudo>.github.io/<nom-du-repo>/`.

---

## Configurer l'espace Administration (`#/admin`)

### Sécurité de l'accès
Le site est statique : aucun mot de passe n'est stocké dans le code ni dans le dépôt. La seule clé est un **jeton GitHub** (fine-grained PAT), vérifié auprès de GitHub à chaque connexion :
- l'accès est réservé à l'administrateur du dépôt `Wolron-src/Portfolio` (constante `REPO` dans `js/auth.js`) ;
- le jeton n'est jamais stocké en clair : en mémoire pendant la session, et, si on le souhaite, **chiffré sur l'appareil** (AES-GCM 256 bits, clé dérivée d'une phrase secrète par PBKDF2-SHA-256, 600 000 itérations). La phrase secrète n'est enregistrée nulle part ;
- verrouillage automatique après 30 min d'inactivité ou à la fermeture de l'onglet, blocage de 60 s après 5 essais ratés ;
- la page admin applique une politique de sécurité (CSP) : seuls les scripts du site s'exécutent et le jeton ne peut être envoyé qu'à `api.github.com` ; elle refuse d'être affichée dans un cadre.

Jeton perdu, appareil perdu ou doute : **révoque le jeton sur GitHub**, il devient inutilisable partout. Phrase secrète oubliée : *Oublier cet appareil* sur l'écran de connexion, puis reconnexion avec le jeton.

### Créer le jeton et se connecter
1. Sur GitHub, ouvrez **Settings (de votre compte) → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**.
2. **Only select repositories** → uniquement le dépôt du portfolio. Expiration conseillée : 90 jours.
3. Sous **Repository permissions**, réglez **Contents** et **Issues** sur **Read and write** (rien d'autre). *Issues* sert au mode maintenance « en direct » : le bouton de l'admin ouvre ou ferme l'issue `site-maintenance` du dépôt, sans aucun commit (voir `js/liveMaintenance.js`).
4. Générez le token (`github_pat_...`) : il ne s'affiche qu'une fois.
5. Ouvrez `/admin/`, collez le jeton, choisissez une phrase secrète (12 caractères minimum) pour le mémoriser chiffré sur cet appareil. Les fois suivantes, la phrase secrète suffit.
6. À chaque modification, cliquez sur **Publier sur GitHub** : les fichiers de `data/` modifiés (et vos images téléversées dans `assets/uploads/`) sont commités automatiquement et GitHub Pages met le site à jour.

---

## Aperçu local sur votre PC

Ouvrez un terminal dans ce dossier et lancez :

```bash
python -m http.server 8000
```

Puis ouvrez `http://localhost:8000` dans votre navigateur.


---

## Nouveautés de cette version

- **Thème bleu** : 6 palettes de trois couleurs (fond, texte, accent) + combinaison libre, dans `#/admin` → *Apparence & Glossaire*. Le mode sombre en est déduit.
- **Nom encadré** toujours visible en haut de page.
- **Traduction FR → EN à la saisie** dans l'admin (bouton *Traduire*, remplissage automatique après 1 s sans frappe). Le glossaire technique est imposé. Le résultat est enregistré tel quel : le visiteur reçoit un texte fixe.
- **Modèles 3D** : bloc *+ Modèle 3D* (fichier `.glb`). La visionneuse (`js/vendor/model-viewer.min.js`, ~0,9 Mo) ne se charge que sur les pages qui en contiennent.
- **Vidéos locales** : MP4 H.264, 1280 px, 15 à 25 Mo conseillés (limite GitHub : 100 Mo par fichier).
- **À propos** : Études / Expériences (logos Ampere et Renault Group) / Compétences transverses / Compétences brutes.


---

## Hébergement sur Cloudflare Pages (recommandé)

Le dépôt GitHub reste la source : Cloudflare publie le site à chaque modification poussée sur `main`.

1. Crée un compte gratuit sur cloudflare.com, puis **Workers & Pages → Create → Pages → Connect to Git** et choisis le dépôt.
2. Réglages de build : preset *None*, commande de build vide, dossier de sortie `/` (racine).
3. Le site est publié sur `https://<nom-du-projet>.pages.dev`.
4. Le fichier `_headers` active déjà les en-têtes de sécurité (HTTPS strict via Cloudflare, CSP, anti-iframe). `robots.txt` et `noindex` écartent la page admin des moteurs de recherche.

### Protéger l'administration (`/admin/`)

L'administration est une page séparée : `https://<nom-du-projet>.pages.dev/admin/`. Elle n'est plus accessible depuis le site public.

1. Dashboard Cloudflare → **Zero Trust** → **Access** → **Applications** → **Add an application → Self-hosted**.
2. Domaine : ton `*.pages.dev`, chemin : `admin`.
3. Politique : *Allow*, règle *Emails* = ton adresse. Cloudflare t'envoie un code à usage unique à chaque connexion.
4. Vérifie dans une fenêtre privée que `/admin/` demande bien le code, et que le reste du site reste public.

Limites à connaître : les fichiers du site (dont le code de l'admin) restent publics, seule la page est verrouillée. La publication elle-même reste protégée par le jeton GitHub. Chaque fichier doit faire moins de 25 Mo sur Cloudflare Pages : compresse les vidéos et les modèles 3D.


---

## Bureaux d'études

La page `#/be` affiche une rangée d'icônes ; chacune ouvre une grande fiche (modèle 3D qui tourne ou vidéo, compétences acquises, bouton PDF). Le lien n'apparaît dans le menu que si au moins un bureau d'études est visible.

Ajout : `/admin/` → onglet **Bureaux d'études** → *Ajouter*. Fichiers conseillés :
- **3D** : un `.glb` de moins de 10 Mo (SolidWorks : *Enregistrer sous*, format glTF/GLB s'il est proposé ; sinon passer par Fusion 360 ou Blender). Le modèle tourne seul et se manipule à la souris ou au doigt.
- **Vidéo** (si l'assemblage est trop lourd) : MP4 H.264, 1280 px, moins de 25 Mo.
- **PDF** : un PDF classique s'ouvre dans le navigateur. Un PDF 3D (Acrobat) ne s'affiche en 3D que dans Adobe Reader : le bouton le télécharge dans ce cas.
- Une image d'aperçu sert d'icône et de repli.


## Où se trouve le contenu

Un fichier par page, par projet et par bureau d'études :

| Fichier | Contenu |
| --- | --- |
| `data/accueil.json` | Page d'accueil (titre, description, projets mis en avant) |
| `data/parcours.json` | Page À propos : profil, études, expériences, compétences |
| `data/contact.json` | Page Contact |
| `data/projets/<id>.json` | Une page de projet |
| `data/be/<id>.json` | Une fiche de bureau d'études |
| `data/site.json` | Réglages globaux : nom, thème, glossaire, maintenance |
| `data/index.json` | Liste et ordre des projets et des BE |

L'admin ne republie que les fichiers modifiés. `js/fallbackData.js` n'est qu'une copie de secours pour l'ouverture locale sans serveur.
