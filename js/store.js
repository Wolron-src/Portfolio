import { splitData, loadSplit } from './dataFiles.js';
import { REPO, getToken, isUnlocked } from './auth.js';
import { readLiveMaintenance, setLiveMaintenance } from './liveMaintenance.js';

const DRAFT_KEY = 'gj_portfolio_draft_v1';
const LANG_KEY = 'gj_portfolio_lang_v1';

function utf8ToBase64(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let bin = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

export const store = {
  publishedData: null,
  publishedFiles: new Map(),
  data: null,
  hasDraft: false,
  lang: localStorage.getItem(LANG_KEY) || 'fr',
  // Vrai seulement si une session admin est ouverte dans cet onglet (jeton GitHub vérifié, voir auth.js).
  get isAdmin() { return isUnlocked(); },

  // Les visiteurs (et le propriétaire hors connexion admin) voient toujours la version publiée, jamais un brouillon local.
  get viewData() { return this.isAdmin || window.__ADMIN_PAGE__ ? this.data : this.publishedData; },

  async init() {
    const getJson = async (path) => {
      // no-cache : le navigateur redemande toujours au serveur, qui répond 304 (quelques octets) si rien n'a changé.
      const res = await fetch(`./${path}`, { cache: 'no-cache' });
      if (!res.ok) throw new Error(`${path} : HTTP ${res.status}`);
      return res.json();
    };
    // Maintenance en direct (issue GitHub, voir liveMaintenance.js), lue en parallèle des données.
    const livePromise = readLiveMaintenance();
    this.publishedData = await loadSplit(getJson); // en cas d'échec, app.js affiche un message d'erreur
    this.publishedFiles = splitData(this.publishedData);
    this.fileMaintenance = structuredClone(this.publishedData.site?.maintenance || {});
    // Le site public n'attend GitHub que 0,8 s de plus que ses données ; une réponse tardive est appliquée
    // par app.js (lateLiveMaintenance). L'admin attend toujours la réponse : il affiche l'état exact.
    const LATE = Symbol('late');
    const live = window.__ADMIN_PAGE__ ? await livePromise
      : await Promise.race([livePromise, new Promise((r) => setTimeout(() => r(LATE), 800))]);
    this.lateLiveMaintenance = live === LATE ? livePromise : null;
    this.liveMaintenance = live === LATE ? null : live;
    this.applyLiveMaintenance();

    const rawDraft = localStorage.getItem(DRAFT_KEY);
    if (rawDraft) {
      try {
        this.data = JSON.parse(rawDraft);
        this.hasDraft = true;
      } catch {
        this.data = structuredClone(this.publishedData);
        this.hasDraft = false;
      }
    } else {
      this.data = structuredClone(this.publishedData);
      this.hasDraft = false;
    }

    if (!localStorage.getItem(LANG_KEY) && this.data?.site?.defaultLang) {
      this.lang = this.data.site.defaultLang;
    }
    return this.data;
  },

  // Fusionne l'état « en direct » dans la version publiée affichée aux visiteurs.
  applyLiveMaintenance() {
    if (!this.publishedData?.site) return;
    const live = this.liveMaintenance;
    this.publishedData.site.maintenance = live?.enabled
      ? { ...this.fileMaintenance, ...live, enabled: true }
      : structuredClone(this.fileMaintenance);
  },

  setLang(lang) {
    this.lang = lang === 'en' ? 'en' : 'fr';
    localStorage.setItem(LANG_KEY, this.lang);
  },

  saveDraft(newData) {
    this.data = structuredClone(newData);
    this.data.updatedAt = new Date().toISOString();
    localStorage.setItem(DRAFT_KEY, JSON.stringify(this.data));
    this.hasDraft = true;
  },

  discardDraft() {
    localStorage.removeItem(DRAFT_KEY);
    this.data = structuredClone(this.publishedData);
    this.hasDraft = false;
  },

  importJson(jsonText) {
    const parsed = JSON.parse(jsonText);
    if (!parsed || !parsed.site || !Array.isArray(parsed.projects)) {
      throw new Error('Format JSON invalide : champs "site" et "projects" requis.');
    }
    this.saveDraft(parsed);
  },

  exportJson() {
    return JSON.stringify(this.data, null, 2);
  },

  // Dépôt fixe (voir auth.js) ; le jeton ne vit qu'en mémoire, pendant la session admin.
  getGithubConfig() {
    return { ...REPO, token: getToken() };
  },

  async testGithubConnection(cfgInput) {
    const cfg = cfgInput || this.getGithubConfig();
    if (!cfg.owner || !cfg.repo || !cfg.token) {
      throw new Error('Renseignez owner, repo et token GitHub.');
    }
    const res = await fetch(`https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}`, {
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        Accept: 'application/vnd.github+json'
      }
    });
    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      throw new Error(errBody.message || `Erreur GitHub HTTP ${res.status}`);
    }
    const repoInfo = await res.json();
    return {
      fullName: repoInfo.full_name,
      defaultBranch: repoInfo.default_branch,
      permissions: repoInfo.permissions
    };
  },

  async getGithubFileSha(cfg, path) {
    const url = `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/contents/${path}?ref=${encodeURIComponent(cfg.branch || 'main')}`;
    const res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        Accept: 'application/vnd.github+json'
      }
    });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`Impossible de lire ${path} (HTTP ${res.status})`);
    const json = await res.json();
    return json.sha || null;
  },

  async commitFileToGithub(cfg, path, base64Content, message) {
    const sha = await this.getGithubFileSha(cfg, path);
    const url = `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/contents/${path}`;
    const body = {
      message,
      content: base64Content,
      branch: cfg.branch || 'main'
    };
    if (sha) body.sha = sha;

    const res = await fetch(url, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        Accept: 'application/vnd.github+json',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body)
    });
    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      throw new Error(errBody.message || `Échec commit ${path} (HTTP ${res.status})`);
    }
    return res.json();
  },

  async deleteFileOnGithub(cfg, path, message) {
    const sha = await this.getGithubFileSha(cfg, path);
    if (!sha) return;
    const url = `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/contents/${path}`;
    const res = await fetch(url, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${cfg.token}`, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, sha, branch: cfg.branch || 'main' })
    });
    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      throw new Error(errBody.message || `Échec suppression ${path} (HTTP ${res.status})`);
    }
  },

  async publishToGithub(commitMessage = 'Mise à jour du portfolio via Admin') {
    const cfg = this.getGithubConfig();
    if (!cfg.owner || !cfg.repo || !cfg.token) {
      throw new Error('Configuration GitHub incomplète (Paramètres GitHub).');
    }
    const next = splitData(this.data);
    const changed = [...next].filter(([path, txt]) => this.publishedFiles.get(path) !== txt);
    const removed = [...this.publishedFiles.keys()].filter((path) => !next.has(path));
    // index.json en dernier : le site ne référence jamais un fichier pas encore publié.
    changed.sort((x, y) => (x[0] === 'data/index.json') - (y[0] === 'data/index.json'));
    for (const [path, txt] of changed) {
      await this.commitFileToGithub(cfg, path, utf8ToBase64(txt), commitMessage);
      this.publishedFiles.set(path, txt);
    }
    for (const path of removed) {
      await this.deleteFileOnGithub(cfg, path, commitMessage);
      this.publishedFiles.delete(path);
    }
    this.publishedData = structuredClone(this.data);
    localStorage.removeItem(DRAFT_KEY);
    this.hasDraft = false;
    return true;
  },

  // Active ou coupe la maintenance pour les visiteurs, immédiatement et sans aucun commit (issue GitHub).
  async setMaintenanceLive(fields) {
    const token = getToken();
    if (!token) throw new Error('Session admin verrouillée.');
    this.liveMaintenance = await setLiveMaintenance(token, fields);
    this.applyLiveMaintenance();
  },

  async uploadImageToGithub(file) {
    const cfg = this.getGithubConfig();
    if (!cfg.owner || !cfg.repo || !cfg.token) {
      throw new Error('Configurez d’abord votre token GitHub pour téléverser une image sur le dépôt.');
    }
    const safeName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const targetPath = `assets/uploads/${safeName}`;
    const buffer = await file.arrayBuffer();
    const base64 = arrayBufferToBase64(buffer);
    await this.commitFileToGithub(cfg, targetPath, base64, `Ajout média ${safeName}`);
    return targetPath;
  }
};
