# Portfolio — Grégory Jousse

Site portfolio statique et bilingue (FR / EN), administrable sans serveur, hébergé gratuitement.

- **Site public** : Accueil, Projets (et une page par projet), Bureaux d'études, Atelier, Parcours, Créations, Contact.
- **Administration** : page séparée `/admin/`, pour contrôler les liaisons, choisir les projets de l'accueil et mettre le site en maintenance.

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

Le contenu se modifie dans ces fichiers. L'administration ne touche qu'aux liaisons, à l'accueil (projets mis en avant, « En ce moment ») et, sans commit, à la maintenance.

---

## Hébergement

GitHub Pages : **Settings → Pages → Build and deployment → Deploy from a branch**, branche `main`, dossier `/ (root)`. Le site est en ligne en une minute environ après chaque modification poussée, sur `https://wolron-src.github.io/Portfolio/`.

Le fichier `_headers` (en-têtes de sécurité) ne sert que sur Cloudflare Pages ; GitHub Pages l'ignore. La page admin garde sa propre politique de sécurité dans `admin/index.html`.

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
6. Les modifications de l'admin restent dans l'onglet jusqu'à **Publier** : seuls les fichiers de `data/` modifiés sont commités, puis le site se met à jour. Rien n'est gardé dans le navigateur : fermer l'onglet ou se déconnecter abandonne ce qui n'est pas publié.

### Ce que permet l'admin

- **Liaisons** : graphe des projets, formations, expériences et compétences ; un clic sur un projet ajoute ou retire ses liaisons (formation et expérience sont mises à jour des deux côtés). Les contrôles signalent les liens cassés, les liaisons à sens unique, les projets sans compétence et les compétences liées à aucun projet.
- **Accueil** : les 3 projets mis en avant et le bandeau « En ce moment » (français et anglais obligatoires, lien vers une page du site).
- **Maintenance** : mise en maintenance immédiate, sans commit.
- **Accès** : verrouiller, changer la phrase secrète, oublier l'appareil.

---

## Médias

- **Vidéos** : MP4 H.264, 1 280 px, 15 à 25 Mo conseillés.
- **Modèles 3D** : `.glb` de moins de 10 Mo (SolidWorks : *Enregistrer sous* glTF/GLB s'il est proposé, sinon passer par Fusion 360 ou Blender). La visionneuse ne se charge que sur les pages qui en contiennent.
- **PDF** : un PDF classique s'ouvre dans le navigateur. Un PDF 3D (Acrobat) ne s'affiche en 3D que dans Adobe Reader : le bouton le télécharge dans ce cas.
- **Bureaux d'études** : une image d'aperçu sert d'icône et de repli.
