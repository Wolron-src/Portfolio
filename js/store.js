import { splitData, loadSplit } from './dataFiles.js';
import { REPO, getToken, isUnlocked } from './auth.js';
import { readLiveMaintenance, setLiveMaintenance } from './liveMaintenance.js';

const LANG_KEY = 'gj_portfolio_lang_v1';

function utf8ToBase64(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

export const store = {
  publishedData: null,
  publishedFiles: new Map(),
  data: null,
  lang: localStorage.getItem(LANG_KEY) || 'fr',
  // Vrai seulement si une session admin est ouverte dans cet onglet (jeton GitHub vérifié, voir auth.js).
  get isAdmin() { return isUnlocked(); },

  // Les visiteurs voient toujours la version publiée ; l'admin voit ses modifications pas encore publiées.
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

    this.data = structuredClone(this.publishedData);
    localStorage.removeItem('gj_portfolio_draft_v1'); // ancien brouillon local, abandonné en déc. 2026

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

  // Fichiers de data/ modifiés dans l'admin et pas encore publiés.
  // La maintenance publiée reste celle du fichier : l'état « en direct » (issue GitHub) n'est jamais commité.
  pendingFiles() {
    if (!this.data) return [];
    const files = splitData({ ...this.data, site: { ...this.data.site, maintenance: this.fileMaintenance } });
    const changed = [...files].filter(([path, txt]) => path !== 'data/index.json' && this.publishedFiles.get(path) !== txt);
    const removed = [...this.publishedFiles.keys()].filter((path) => !files.has(path));
    return [...changed.map(([path, txt]) => ({ path, txt })), ...removed.map((path) => ({ path, removed: true }))];
  },

  discardChanges() {
    this.data = structuredClone(this.publishedData);
  },

  // Dépôt fixe (voir auth.js) ; le jeton ne vit qu'en mémoire, pendant la session admin.
  getGithubConfig() {
    return { ...REPO, token: getToken() };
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
    const pending = this.pendingFiles();
    if (!pending.length) return 0;
    for (const f of pending) {
      if (f.removed) await this.deleteFileOnGithub(cfg, f.path, commitMessage);
      else await this.commitFileToGithub(cfg, f.path, utf8ToBase64(f.txt), commitMessage);
      if (f.removed) this.publishedFiles.delete(f.path); else this.publishedFiles.set(f.path, f.txt);
    }
    this.publishedData = structuredClone(this.data);
    this.applyLiveMaintenance();
    return pending.length;
  },

  // Active ou coupe la maintenance pour les visiteurs, immédiatement et sans aucun commit (issue GitHub).
  async setMaintenanceLive(fields) {
    const token = getToken();
    if (!token) throw new Error('Session admin verrouillée.');
    this.liveMaintenance = await setLiveMaintenance(token, fields);
    this.applyLiveMaintenance();
  }
};
