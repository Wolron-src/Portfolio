// Administration : contrôle des liaisons, accueil (projets mis en avant, « En ce moment »), maintenance et accès.
// Le contenu des pages se modifie dans les fichiers de data/, pas ici.
import { store } from '../store.js';
import * as auth from '../auth.js';
import { escapeHtml, showToast } from '../utils.js';
import { renderAdminGraph, bindAdminGraphEvents, renderLinkChecks } from './adminGraph.js';

let activeTab = 'links';

function renderLoginGate() {
  const vault = auth.hasVault();
  const legacy = auth.legacyTokenRemoved ? `
    <p class="admin-alert">Par sécurité, l'ancien code d'accès et le jeton GitHub qui étaient enregistrés en clair dans ce navigateur ont été effacés. Saisis à nouveau ton jeton ci-dessous.</p>` : '';
  const tokenForm = `
    <form id="admin-login-token" class="admin-login-form" autocomplete="off">
      <div class="form-field">
        <label for="login-gh-token">Jeton GitHub (fine-grained)</label>
        <input id="login-gh-token" class="input" type="password" required autocomplete="off" spellcheck="false" autocapitalize="off" placeholder="github_pat_…" />
      </div>
      <label class="admin-check"><input id="login-remember" type="checkbox" checked /> Mémoriser sur cet appareil, chiffré par une phrase secrète</label>
      <div id="login-pass-fields" style="display:grid;gap:10px;">
        <div class="form-field">
          <label for="login-new-pass">Phrase secrète (12 caractères minimum)</label>
          <input id="login-new-pass" class="input" type="password" minlength="12" autocomplete="new-password" />
        </div>
        <div class="form-field">
          <label for="login-new-pass2">Confirmer la phrase secrète</label>
          <input id="login-new-pass2" class="input" type="password" minlength="12" autocomplete="new-password" />
        </div>
      </div>
      <button type="submit" class="btn btn-primary">Vérifier et entrer</button>
      <details class="admin-help">
        <summary>Créer le jeton GitHub</summary>
        <ol>
          <li>GitHub → Settings → Developer settings → Personal access tokens → <strong>Fine-grained tokens</strong> → Generate new token.</li>
          <li>Repository access : <strong>Only select repositories</strong> → <code>${auth.REPO.owner}/${auth.REPO.repo}</code>.</li>
          <li>Permissions : <strong>Contents : Read and write</strong> (publication) et <strong>Issues : Read and write</strong> (maintenance sans commit). Metadata : Read est ajouté d'office. Rien d'autre.</li>
          <li>Expiration : 90 jours conseillés. Le jeton ne s'affiche qu'une fois : colle-le ici, ne l'enregistre nulle part ailleurs.</li>
        </ol>
      </details>
    </form>`;
  return `
    <section class="section">
      <div class="container" style="max-width:540px;">
        <div class="panel admin-login">
          <p class="page-eyebrow">Accès privé</p>
          <h1 style="margin:0 0 8px;font-size:1.6rem;">Administration</h1>
          <p style="margin:0 0 18px;color:var(--ink-secondary);font-size:0.93rem;">
            Réservé au propriétaire du dépôt <code>${auth.REPO.owner}/${auth.REPO.repo}</code> : l'accès est vérifié directement auprès de GitHub.
          </p>
          ${legacy}
          ${vault ? `
            <form id="admin-login-pass" class="admin-login-form">
              <input type="text" name="username" value="${escapeHtml(auth.vaultLogin())}" autocomplete="username" hidden />
              <div class="form-field">
                <label for="admin-pass-input">Phrase secrète</label>
                <input id="admin-pass-input" class="input" type="password" required autocomplete="current-password" autofocus />
              </div>
              <button type="submit" class="btn btn-primary">Déverrouiller</button>
            </form>
            <details class="admin-help" style="margin-top:16px;">
              <summary>Nouveau jeton, ou phrase secrète oubliée</summary>
              <p style="font-size:0.9rem;color:var(--ink-secondary);">La phrase secrète n'est enregistrée nulle part : si tu l'as oubliée, oublie cet appareil puis reconnecte-toi avec ton jeton GitHub (ou un nouveau).</p>
              <button type="button" id="btn-forget-device-login" class="btn btn-danger btn-sm">Oublier cet appareil</button>
              <div style="margin-top:14px;">${tokenForm}</div>
            </details>` : tokenForm}
        </div>
      </div>
    </section>
  `;
}

const TABS = [['links', 'Liaisons'], ['home', 'Accueil'], ['maint', 'Maintenance'], ['access', 'Accès']];

function renderPendingBar() {
  const n = store.pendingFiles().length;
  if (!n) return '';
  return `
    <div class="admin-alert" style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;">
      <span><strong>Modifications non publiées</strong> : ${n} fichier${n > 1 ? 's' : ''} de data/ à republier.</span>
      <span style="display:flex;gap:8px;">
        <button type="button" id="btn-publish" class="btn btn-primary btn-sm">Publier</button>
        <button type="button" id="btn-discard" class="btn btn-ghost btn-sm">Annuler</button>
      </span>
    </div>
  `;
}

function renderHomeTab(data) {
  const site = data.site || {};
  const projects = (data.projects || []).filter((p) => p.visible !== false);
  const featured = Array.isArray(site.featuredIds) ? site.featuredIds : [];
  const select = (i, label) => `
    <div class="form-field">
      <label for="f-feat-${i}">${label}</label>
      <select id="f-feat-${i}" class="select">
        ${projects.map((p) => `<option value="${escapeHtml(p.id)}" ${featured[i] === p.id ? 'selected' : ''}>${escapeHtml(p.title)}</option>`).join('')}
      </select>
    </div>
  `;
  return `
    <form id="admin-home-form" class="panel" style="display:grid;gap:20px;">
      <div>
        <h2 style="margin:0 0 6px;font-size:1.2rem;">Projets mis en avant</h2>
        <p style="margin:0 0 12px;color:var(--ink-secondary);font-size:0.9rem;">Le n°1 est affiché en grand en tête de l'accueil, suivi des n°2 et n°3.</p>
        <div class="grid-3">
          ${select(0, 'N°1 (principal)')}
          ${select(1, 'N°2')}
          ${select(2, 'N°3')}
        </div>
      </div>
      <hr style="border:none;border-top:1px solid var(--border);margin:0;" />
      <div>
        <h2 style="margin:0 0 6px;font-size:1.2rem;">Bandeau « En ce moment »</h2>
        <p style="margin:0 0 12px;color:var(--ink-secondary);font-size:0.9rem;">Affiché au-dessus des projets mis en avant. Les deux langues vides : bandeau masqué.</p>
        <div class="form-grid">
          <div class="form-field">
            <label for="f-now-fr">Texte (FR)</label>
            <input id="f-now-fr" class="input" type="text" value="${escapeHtml(site.nowFr || '')}" />
          </div>
          <div class="form-field">
            <label for="f-now-en">Texte (EN)</label>
            <input id="f-now-en" class="input" type="text" value="${escapeHtml(site.nowEn || '')}" />
          </div>
          <div class="form-field full">
            <label for="f-now-link">Lien (facultatif, ex. #/projets/sim-racing)</label>
            <input id="f-now-link" class="input" type="text" value="${escapeHtml(site.nowLink || '')}" />
          </div>
        </div>
      </div>
      <div><button type="submit" class="btn btn-primary">Publier</button></div>
    </form>
  `;
}

function renderMaintTab() {
  const live = store.liveMaintenance;
  const on = Boolean(live?.enabled);
  // Textes proposés : ceux de la maintenance en cours, sinon ceux de site.json.
  const m = { ...(store.fileMaintenance || {}), ...(on ? live : {}) };
  return `
    <div class="panel" style="display:grid;gap:16px;">
      <div class="admin-live-maint ${on ? 'is-on' : ''}">
        <div>
          <strong>${on ? 'Site en maintenance' : (live ? 'Site accessible' : 'État non vérifié (GitHub injoignable)')}</strong>
          <div style="font-size:0.86rem;color:var(--ink-secondary);">Bascule immédiate pour les visiteurs, sans commit (issue GitHub). Connecté ici, tu gardes l'accès au site.</div>
        </div>
        ${on
          ? '<button type="button" id="btn-maint-live-off" class="btn btn-primary btn-sm">Remettre le site en ligne</button>'
          : '<button type="button" id="btn-maint-live-on" class="btn btn-danger btn-sm">Mettre en maintenance</button>'}
      </div>
      <div class="form-grid">
        <div class="form-field">
          <label for="f-maint-title-fr">Titre (FR)</label>
          <input id="f-maint-title-fr" class="input" type="text" value="${escapeHtml(m.titleFr || '')}" />
        </div>
        <div class="form-field">
          <label for="f-maint-title-en">Titre (EN)</label>
          <input id="f-maint-title-en" class="input" type="text" value="${escapeHtml(m.titleEn || '')}" />
        </div>
        <div class="form-field">
          <label for="f-maint-msg-fr">Message (FR)</label>
          <textarea id="f-maint-msg-fr" class="textarea">${escapeHtml(m.messageFr || '')}</textarea>
        </div>
        <div class="form-field">
          <label for="f-maint-msg-en">Message (EN)</label>
          <textarea id="f-maint-msg-en" class="textarea">${escapeHtml(m.messageEn || '')}</textarea>
        </div>
        <div class="form-field">
          <label for="f-maint-eta">Retour prévu (facultatif)</label>
          <input id="f-maint-eta" class="input" type="text" value="${escapeHtml(m.eta || '')}" />
        </div>
        <div class="form-field" style="justify-content:flex-end;">
          <label class="admin-check">
            <input id="f-maint-contact" type="checkbox" ${m.showContact ? 'checked' : ''} />
            <span>Afficher e-mail et LinkedIn pendant la maintenance</span>
          </label>
        </div>
      </div>
    </div>
  `;
}

function renderAccessTab() {
  const { owner, repo, branch } = auth.REPO;
  return `
    <div class="panel" style="display:grid;gap:12px;">
      <p style="margin:0;color:var(--ink-secondary);font-size:0.9rem;">
        Connecté en tant que <strong>${escapeHtml(auth.currentLogin())}</strong> sur <code>${escapeHtml(owner)}/${escapeHtml(repo)}</code> (branche <code>${escapeHtml(branch)}</code>).
      </p>
      <ul class="clean-list" style="font-size:0.9rem;color:var(--ink-secondary);">
        <li>Le jeton GitHub n'est jamais stocké en clair : en mémoire pendant la session, et ${auth.hasVault() ? '<strong>chiffré sur cet appareil</strong> (AES-256, phrase secrète).' : '<strong>non mémorisé</strong> sur cet appareil.'}</li>
        <li>Verrouillage automatique après 30 minutes d'inactivité ou à la fermeture de l'onglet.</li>
        <li>En cas de doute (appareil perdu, jeton exposé) : révoque le jeton sur GitHub, il devient inutilisable partout.</li>
      </ul>
      <form id="admin-pass-form" style="display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end;">
        <div class="form-field" style="min-width:240px;">
          <label for="new-local-pass">${auth.hasVault() ? 'Nouvelle phrase secrète' : 'Mémoriser le jeton avec une phrase secrète'} (12 caractères min.)</label>
          <input id="new-local-pass" class="input" type="password" minlength="12" required autocomplete="new-password" />
        </div>
        <button type="submit" class="btn btn-secondary btn-sm">${auth.hasVault() ? 'Changer' : 'Mémoriser'}</button>
      </form>
      <div style="display:flex;flex-wrap:wrap;gap:10px;">
        <button type="button" id="btn-lock-admin" class="btn btn-ghost btn-sm">Verrouiller maintenant</button>
        ${auth.hasVault() ? '<button type="button" id="btn-forget-device" class="btn btn-danger btn-sm">Oublier cet appareil</button>' : ''}
      </div>
    </div>
  `;
}

export function renderAdminView(data) {
  if (!store.isAdmin) return renderLoginGate();

  return `
    <section class="page-header">
      <div class="container" style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:14px;">
        <div>
          <div class="meta-line">Espace privé (invisible aux visiteurs)</div>
          <h1>Administration du portfolio</h1>
        </div>
        <button type="button" id="top-logout-btn" class="btn btn-ghost btn-sm">Déconnexion</button>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="admin-tabs" role="tablist">
          ${TABS.map(([id, label]) => `<button type="button" role="tab" aria-selected="${activeTab === id}" class="admin-tab ${activeTab === id ? 'active' : ''}" data-admin-tab="${id}">${label}</button>`).join('')}
        </div>
        ${renderPendingBar()}
        ${activeTab === 'links' ? `${renderLinkChecks(data)}${renderAdminGraph(data)}` : ''}
        ${activeTab === 'home' ? renderHomeTab(data) : ''}
        ${activeTab === 'maint' ? renderMaintTab() : ''}
        ${activeTab === 'access' ? renderAccessTab() : ''}
      </div>
    </section>
  `;
}

export function bindAdminEvents(rerender) {
  const onAutoLock = () => { showToast('Session verrouillée après 30 minutes d’inactivité.'); rerender(); };
  const busy = (form, on) => form?.querySelectorAll('button, input').forEach((el) => { el.disabled = on; });

  const remember = document.getElementById('login-remember');
  const passFields = document.getElementById('login-pass-fields');
  remember?.addEventListener('change', () => passFields?.classList.toggle('hidden', !remember.checked));

  document.getElementById('admin-login-pass')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = document.getElementById('admin-pass-input');
    busy(e.target, true);
    try {
      const login = await auth.unlockWithPassphrase(input.value, onAutoLock);
      input.value = '';
      showToast(`Bienvenue ${login}.`, 'success');
      rerender();
    } catch (err) {
      busy(e.target, false);
      input.value = '';
      input.focus();
      showToast(err.message, 'error');
    }
  });

  document.getElementById('admin-login-token')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const tokenEl = document.getElementById('login-gh-token');
    const p1 = document.getElementById('login-new-pass');
    const p2 = document.getElementById('login-new-pass2');
    const keep = Boolean(remember?.checked);
    if (keep && p1.value !== p2.value) { showToast('Les deux phrases secrètes ne correspondent pas.', 'error'); return; }
    busy(e.target, true);
    try {
      const login = await auth.unlockWithToken(tokenEl.value, { remember: keep, passphrase: p1.value }, onAutoLock);
      showToast(`Bienvenue ${login}.`, 'success');
      rerender();
    } catch (err) {
      busy(e.target, false);
      showToast(err.message, 'error');
    } finally {
      tokenEl.value = ''; p1.value = ''; p2.value = '';
    }
  });

  document.getElementById('btn-forget-device-login')?.addEventListener('click', () => {
    if (!confirm('Effacer le jeton chiffré de cet appareil ?')) return;
    auth.forgetDevice();
    showToast('Appareil oublié.');
    rerender();
  });

  if (!store.isAdmin) return;

  document.querySelectorAll('[data-admin-tab]').forEach((btn) => {
    btn.addEventListener('click', () => { activeTab = btn.dataset.adminTab; rerender(); });
  });

  // Toute interaction repousse le verrouillage automatique.
  if (!window.__adminActivityBound) {
    window.__adminActivityBound = true;
    ['pointerdown', 'keydown', 'wheel'].forEach((ev) => document.addEventListener(ev, () => auth.touch(), { passive: true }));
  }

  document.getElementById('top-logout-btn')?.addEventListener('click', () => {
    if (store.pendingFiles().length && !confirm('Des modifications ne sont pas publiées. Se déconnecter quand même ?')) return;
    auth.lock();
    store.discardChanges();
    showToast('Session fermée.');
    rerender();
  });

  const publish = async (btn) => {
    if (btn) btn.disabled = true;
    try {
      showToast('Publication sur GitHub…');
      const n = await store.publishToGithub();
      showToast(n ? 'Publié : le site est à jour dans une minute environ.' : 'Rien à publier.', 'success');
      rerender();
    } catch (err) {
      if (btn) btn.disabled = false;
      showToast(err.message, 'error');
    }
  };
  document.getElementById('btn-publish')?.addEventListener('click', (e) => publish(e.currentTarget));
  document.getElementById('btn-discard')?.addEventListener('click', () => {
    if (!confirm('Annuler les modifications non publiées ?')) return;
    store.discardChanges();
    rerender();
  });

  if (activeTab === 'links') bindAdminGraphEvents(rerender);

  // Accueil
  document.getElementById('admin-home-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = (id) => document.getElementById(id).value.trim();
    const featured = [0, 1, 2].map((i) => val(`f-feat-${i}`));
    const nowFr = val('f-now-fr');
    const nowEn = val('f-now-en');
    const nowLink = val('f-now-link');
    if (new Set(featured).size !== 3) { showToast('Choisis trois projets différents.', 'error'); return; }
    if (Boolean(nowFr) !== Boolean(nowEn)) { showToast('« En ce moment » : remplis le français et l’anglais (ou aucun des deux).', 'error'); return; }
    if (nowLink && !nowLink.startsWith('#/')) { showToast('Le lien doit commencer par #/ (page du site).', 'error'); return; }
    if (nowLink.startsWith('#/projets/') && !store.data.projects.some((p) => p.slug === decodeURIComponent(nowLink.slice(10)))) {
      showToast('Le lien vise un projet qui n’existe pas.', 'error'); return;
    }
    Object.assign(store.data.site, { featuredIds: featured, nowFr, nowEn, nowLink });
    publish(e.submitter);
  });

  // Maintenance (issue GitHub, sans commit)
  const maintFields = () => ({
    titleFr: document.getElementById('f-maint-title-fr').value.trim(),
    titleEn: document.getElementById('f-maint-title-en').value.trim(),
    messageFr: document.getElementById('f-maint-msg-fr').value.trim(),
    messageEn: document.getElementById('f-maint-msg-en').value.trim(),
    eta: document.getElementById('f-maint-eta').value.trim(),
    showContact: document.getElementById('f-maint-contact').checked
  });
  const liveMaint = async (btn, enabled) => {
    if (enabled && !confirm('Mettre le site en maintenance pour tous les visiteurs ?')) return;
    btn.disabled = true;
    try {
      await store.setMaintenanceLive(enabled ? { ...maintFields(), enabled: true } : { enabled: false });
      showToast(enabled ? 'Maintenance activée pour les visiteurs.' : 'Site remis en ligne.', 'success');
      rerender();
    } catch (err) {
      btn.disabled = false;
      showToast(err.message, 'error');
    }
  };
  document.getElementById('btn-maint-live-on')?.addEventListener('click', (e) => liveMaint(e.currentTarget, true));
  document.getElementById('btn-maint-live-off')?.addEventListener('click', (e) => liveMaint(e.currentTarget, false));

  // Accès
  document.getElementById('btn-lock-admin')?.addEventListener('click', () => {
    if (store.pendingFiles().length && !confirm('Des modifications ne sont pas publiées. Verrouiller quand même ?')) return;
    auth.lock();
    store.discardChanges();
    showToast('Session verrouillée.');
    rerender();
  });
  document.getElementById('btn-forget-device')?.addEventListener('click', () => {
    if (!confirm('Effacer le jeton chiffré de cet appareil ? Il faudra ressaisir le jeton GitHub à la prochaine connexion.')) return;
    auth.forgetDevice();
    showToast('Appareil oublié.');
    rerender();
  });
  document.getElementById('admin-pass-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const el = document.getElementById('new-local-pass');
    try {
      await auth.changePassphrase(el.value);
      showToast('Phrase secrète enregistrée : le jeton est chiffré sur cet appareil.', 'success');
      rerender();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      el.value = '';
    }
  });
}
