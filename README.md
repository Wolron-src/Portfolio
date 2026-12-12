# Portfolio — Grégory Jousse

Site portfolio statique et bilingue (FR / EN), administrable sans serveur, hébergé gratuitement.

- **Site public** : Accueil, Projets (et une page par projet), Bureaux d'études, Atelier, Parcours, Créations, Contact.
- **Administration** : page séparée `/admin/`, pour modifier le contenu et le publier sur GitHub.

Pour les assistants IA et le détail technique (structure, format des données, conventions) : voir [CLAUDE.md](CLAUDE.md).

---

## Aperçu local

Dans un terminal ouvert dans ce dossier :

```bash
python -m http.server 8000
```

puis ouvrir http://localhost:8000. Ouvrir `index.html` par un double-clic ne fonctionne pas : le site doit lire ses fichiers `data/` par un serveur.

Après une modification du contenu, `node tools/check-data.mjs` signale les erreurs : projet absent de la liste, lien vers un élément qui n'existe pas, média manquant, traduction anglaise manquante.

---

## Où se trouve le contenu

| Fichier | Contenu |
| --- | --- |
| `data/index.json` | Liste et ordre des projets et des bureaux d'études |
| `data/projets/<id>.json` | Une page de projet |
| `data/be/<id>.json` | Une fiche de bureau d'études |
| `data/accueil.json` | Page d'accueil (titre, description, projets mis en avant, « En ce moment ») |
| `data/parcours.json` | Profil, études, expériences, compétences |
| `data/atelier.json`, `data/creations.json`, `data/contact.json` | Ces pages |
| `data/site.json` | Réglages globaux : nom, thème, glossaire, maintenance |

L'administration modifie ces fichiers ; à la publication, elle ne republie que ceux qui ont changé.

---

## Hébergement

### Cloudflare Pages (recommandé)

Le dépôt GitHub reste la source : Cloudflare publie le site à chaque modification poussée sur `main`.

1. Crée un compte gratuit sur cloudflare.com, puis **Workers & Pages → Create → Pages → Connect to Git** et choisis le dépôt.
2. Réglages de build : preset *None*, commande de build vide, dossier de sortie `/` (racine).
3. Le site est publié sur `https://<nom-du-projet>.pages.dev`.
4. Le fichier `_headers` active les en-têtes de sécurité (CSP, anti-iframe). `robots.txt` et `noindex` écartent la page admin des moteurs de recherche.

Chaque fichier doit faire moins de 25 Mo sur Cloudflare Pages : compresse les vidéos et les modèles 3D.

### GitHub Pages (alternative)

**Settings → Pages → Build and deployment → Deploy from a branch**, branche `main`, dossier `/ (root)`. Le site est en ligne en une minute environ sur `https://<pseudo>.github.io/<dépôt>/`.

---

## Administration (`/admin/`)

### Sécurité

Aucun mot de passe n'est stocké dans le code ni dans le dépôt. La seule clé est un **jeton GitHub** (fine-grained PAT), vérifié auprès de GitHub à chaque connexion :
- l'accès est réservé à l'administrateur du dépôt `Wolron-src/Portfolio` (constante `REPO` dans `js/auth.js`) ;
- le jeton n'est jamais stocké en clair : en mémoire pendant la session et, si on le souhaite, **chiffré sur l'appareil** (AES-GCM 256 bits, clé dérivée d'une phrase secrète par PBKDF2-SHA-256, 600 000 itérations). La phrase secrète n'est enregistrée nulle part ;
- verrouillage automatique après 30 min d'inactivité ou à la fermeture de l'onglet, blocage de 60 s après 5 essais ratés ;
- la page applique une politique de sécurité (CSP) : seuls les scripts du site s'exécutent et le jeton ne peut être envoyé qu'à `api.github.com` ; elle refuse d'être affichée dans un cadre.

Jeton perdu, appareil perdu ou doute : **révoque le jeton sur GitHub**, il devient inutilisable partout. Phrase secrète oubliée : *Oublier cet appareil* sur l'écran de connexion, puis reconnexion avec le jeton.

### Créer le jeton et se connecter

1. Sur GitHub : **Settings (du compte) → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**.
2. **Only select repositories** → uniquement le dépôt du portfolio. Expiration conseillée : 90 jours.
3. **Repository permissions** : **Contents** et **Issues** en **Read and write**, rien d'autre. *Issues* sert au mode maintenance en direct : le bouton de l'admin ouvre ou ferme l'issue `site-maintenance` du dépôt, sans aucun commit (voir `js/liveMaintenance.js`).
4. Génère le jeton (`github_pat_...`) : il ne s'affiche qu'une fois.
5. Ouvre `/admin/`, colle le jeton, choisis une phrase secrète (12 caractères minimum) pour le mémoriser chiffré sur cet appareil. Les fois suivantes, la phrase secrète suffit.
6. À chaque modification, clique sur **Publier sur GitHub** : les fichiers de `data/` modifiés (et les fichiers téléversés dans `assets/uploads/`) sont commités, puis le site se met à jour.

### Protéger la page avec Cloudflare Access (facultatif)

1. Dashboard Cloudflare → **Zero Trust** → **Access** → **Applications** → **Add an application → Self-hosted**.
2. Domaine : ton `*.pages.dev`, chemin : `admin`.
3. Politique : *Allow*, règle *Emails* = ton adresse. Cloudflare envoie un code à usage unique à chaque connexion.
4. Vérifie dans une fenêtre privée que `/admin/` demande bien le code et que le reste du site reste public.

Les fichiers du site (dont le code de l'admin) restent publics : seule la page est verrouillée. La publication reste protégée par le jeton GitHub.

### Ce que permet l'admin

- Accueil (dont les 3 projets mis en avant), projets, bureaux d'études, parcours et compétences : ajout, modification, réorganisation, masquage, suppression. L'Atelier, les Créations et le Contact se modifient directement dans leur fichier `data/`.
- Graphe des liens entre projets, formations et expériences ; export / import JSON.
- Blocs des pages projet : texte, image, galerie, vidéo, modèle 3D, sous-projet, liste, texte + fenêtre de code, démos interactives.
- Traduction FR → EN à la saisie (bouton *Traduire*), avec un glossaire technique imposé. Le résultat est enregistré tel quel : le visiteur reçoit un texte fixe.
- Apparence : palettes de couleurs (fond, texte, accent), le mode sombre en est déduit.
- Mode maintenance immédiat, sans commit.

---

## Médias

- **Vidéos** : MP4 H.264, 1 280 px, 15 à 25 Mo conseillés.
- **Modèles 3D** : `.glb` de moins de 10 Mo (SolidWorks : *Enregistrer sous* glTF/GLB s'il est proposé, sinon passer par Fusion 360 ou Blender). La visionneuse ne se charge que sur les pages qui en contiennent.
- **PDF** : un PDF classique s'ouvre dans le navigateur. Un PDF 3D (Acrobat) ne s'affiche en 3D que dans Adobe Reader : le bouton le télécharge dans ce cas.
- **Bureaux d'études** : une image d'aperçu sert d'icône et de repli.
