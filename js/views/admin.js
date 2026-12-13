import { store } from '../store.js';
import * as auth from '../auth.js';
import { escapeHtml, slugify, showToast } from '../utils.js';
import { renderAdminGraph, bindAdminGraphEvents } from './adminGraph.js';
import { PRESETS, deriveDark, getPalette, applyPalette } from '../theme.js';
import { translateFrToEn, getLastEngine } from '../translate.js';
import { renderBeTab, bindBeEvents } from './adminBe.js';

let activeTab = 'general';
let editingProjectId = null;
let workingBlocks = [];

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

function renderGeneralTab(data) {
  const site = data.site || {};
  const m = site.maintenance || {};
  const contact = data.contact || {};
  const projects = data.projects || [];
  const featuredIds = Array.isArray(site.featuredIds) ? site.featuredIds : [];

  const renderFeaturedSelect = (slotIdx, label) => `
    <div class="form-field">
      <label for="f-feat-${slotIdx}">${label}</label>
      <select id="f-feat-${slotIdx}" class="select">
        ${projects.map((p) => `
          <option value="${escapeHtml(p.id)}" ${featuredIds[slotIdx] === p.id ? 'selected' : ''}>${escapeHtml(p.title)}</option>
        `).join('')}
      </select>
    </div>
  `;

  return `
    <form id="admin-general-form" class="panel" style="display:grid;gap:20px;">
      <div>
        <h2 style="margin:0 0 6px;font-size:1.2rem;">Sélection des 3 projets mis en avant (Accueil)</h2>
        <p style="margin:0 0 12px;color:var(--ink-secondary);font-size:0.9rem;">
          Le projet n°1 est affiché en grand format en tête de page, suivi des projets n°2 et n°3.
        </p>
        <div class="grid-3">
          ${renderFeaturedSelect(0, 'Projet mis en avant #1 (principal)')}
          ${renderFeaturedSelect(1, 'Projet mis en avant #2')}
          ${renderFeaturedSelect(2, 'Projet mis en avant #3')}
        </div>
      </div>

      <hr style="border:none;border-top:1px solid var(--border);margin:0;" />

      <div>
        <h2 style="margin:0 0 10px;font-size:1.2rem;">Mode Maintenance</h2>
        <div class="admin-live-maint ${store.liveMaintenance?.enabled ? 'is-on' : ''}">
          <div>
            <strong>En ligne : ${store.liveMaintenance?.enabled ? 'site en maintenance' : (store.liveMaintenance ? 'site accessible' : 'état non vérifié')}</strong>
            <div style="font-size:0.86rem;color:var(--ink-secondary);">
              Bascule immédiate pour les visiteurs, sans aucun commit ni publication, avec le titre et le message ci-dessous.
            </div>
          </div>
          ${store.liveMaintenance?.enabled
            ? '<button type="button" id="btn-maint-live-off" class="btn btn-primary btn-sm">Remettre le site en ligne</button>'
            : '<button type="button" id="btn-maint-live-on" class="btn btn-danger btn-sm">Mettre en maintenance maintenant</button>'}
        </div>
        <div class="admin-row" style="margin-bottom:14px;">
          <div>
            <strong>Activer la page de maintenance</strong>
            <div style="font-size:0.86rem;color:var(--ink-secondary);">
              Réglage du brouillon, appliqué à la prochaine publication. Pendant la maintenance, les visiteurs ne voient que l'avis ; depuis la page admin déverrouillée, tu gardes l'accès complet au site.
            </div>
          </div>
          <label style="display:inline-flex;align-items:center;gap:8px;cursor:pointer;font-weight:600;">
            <input id="f-maint-enabled" type="checkbox" ${m.enabled ? 'checked' : ''} style="width:18px;height:18px;" />
            <span>${m.enabled ? 'Actif' : 'Inactif'}</span>
          </label>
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
            <label for="f-maint-eta">Information de retour (optionnel)</label>
            <input id="f-maint-eta" class="input" type="text" value="${escapeHtml(m.eta || '')}" />
          </div>
          <div class="form-field" style="justify-content:flex-end;">
            <label style="display:flex;align-items:center;gap:8px;cursor:pointer;">
              <input id="f-maint-contact" type="checkbox" ${m.showContact ? 'checked' : ''} />
              <span>Afficher Email / LinkedIn pendant la maintenance</span>
            </label>
          </div>
        </div>
      </div>

      <hr style="border:none;border-top:1px solid var(--border);margin:0;" />

      <div>
        <h2 style="margin:0 0 12px;font-size:1.2rem;">En-tête Accueil &amp; Coordonnées</h2>
        <div class="form-grid">
          <div class="form-field">
            <label for="f-site-brand">Nom affiché</label>
            <input id="f-site-brand" class="input" type="text" value="${escapeHtml(site.brand || '')}" />
          </div>
          <div class="form-field">
            <label for="f-hero-eyebrow">Sur-titre Accueil</label>
            <input id="f-hero-eyebrow" class="input" type="text" value="${escapeHtml(site.heroEyebrow || '')}" />
          </div>
          <div class="form-field full">
            <label for="f-hero-title">Titre principal Accueil</label>
            <input id="f-hero-title" class="input" type="text" value="${escapeHtml(site.heroTitle || '')}" />
          </div>
          <div class="form-field">
            <label for="f-now-fr">« En ce moment » (FR, au-dessus des projets à la une ; vide = masqué)</label>
            <input id="f-now-fr" class="input" type="text" value="${escapeHtml(site.nowFr || '')}" />
          </div>
          <div class="form-field">
            <label for="f-now-en">« En ce moment » (EN)</label>
            <input id="f-now-en" class="input" type="text" value="${escapeHtml(site.nowEn || '')}" />
          </div>
          <div class="form-field full">
            <label for="f-now-link">Lien « En ce moment » (ex. #/projets/sim-racing)</label>
            <input id="f-now-link" class="input" type="text" value="${escapeHtml(site.nowLink || '')}" />
          </div>
          <div class="form-field">
            <label for="f-hero-desc-fr">Introduction (FR)</label>
            <textarea id="f-hero-desc-fr" class="textarea">${escapeHtml(site.heroDescriptionFr || '')}</textarea>
          </div>
          <div class="form-field">
            <label for="f-hero-desc-en">Introduction (EN)</label>
            <textarea id="f-hero-desc-en" class="textarea">${escapeHtml(site.heroDescriptionEn || '')}</textarea>
          </div>
          <div class="form-field">
            <label for="f-contact-email">Email</label>
            <input id="f-contact-email" class="input" type="email" value="${escapeHtml(contact.email || '')}" />
          </div>
          <div class="form-field">
            <label for="f-contact-email-uni">Email universitaire</label>
            <input id="f-contact-email-uni" class="input" type="email" value="${escapeHtml(contact.emailUniversity || '')}" />
          </div>
          <div class="form-field">
            <label for="f-contact-email-pro">Email professionnel</label>
            <input id="f-contact-email-pro" class="input" type="email" value="${escapeHtml(contact.emailPro || '')}" />
          </div>
          <div class="form-field">
            <label for="f-contact-linkedin">LinkedIn URL</label>
            <input id="f-contact-linkedin" class="input" type="url" value="${escapeHtml(contact.linkedin || '')}" />
          </div>
          <div class="form-field full">
            <label for="f-contact-github">GitHub URL (optionnel)</label>
            <input id="f-contact-github" class="input" type="url" value="${escapeHtml(contact.github || '')}" />
          </div>
        </div>
      </div>

      <div>
        <button type="submit" class="btn btn-primary">Enregistrer en brouillon</button>
      </div>
    </form>
  `;
}

function renderBlockEditorCard(block, index, total) {
  const typeLabels = {
    text: 'Texte',
    figure: 'Image + Légende',
    video: 'Vidéo MP4 / WebM',
    subproject: 'Sous-projet (Vidéo / Image / PDF-Word)',
    gallery: 'Galerie de captures',
    checklist: 'Liste à puces',
    model3d: 'Modèle 3D (GLB)',
    'fao-demo': 'Démo interactive FAO (tournage)',
    'stewart-demo': 'Démo interactive plateforme de Stewart',
    code: 'Texte + fenêtre de code'
  };

  let fieldsHtml = '';
  if (block.type === 'text' || block.type === 'fao-demo' || block.type === 'stewart-demo') {
    fieldsHtml = `
      <div class="form-field">
        <label>Contenu (paragraphes séparés par ligne vide)</label>
        <textarea class="textarea" data-block-field="body" data-block-idx="${index}">${escapeHtml(block.body || '')}</textarea>
      </div>
    `;
  } else if (block.type === 'figure' || block.type === 'video' || block.type === 'model3d' || block.type === 'code') {
    const accept = block.type === 'video' ? 'video/mp4,video/webm,.mp4,.webm' : (block.type === 'model3d' ? '.glb,.gltf,model/gltf-binary' : (block.type === 'code' ? '.xml,.txt,.ini,.cfg,.conf,.json,.sh,.py,.c,.h,.ino,.js' : 'image/*'));
    fieldsHtml = `
      <div class="form-grid">
        <div class="form-field full">
          <label>Fichier ou URL (${block.type === 'video' ? 'MP4 / WebM' : (block.type === 'model3d' ? 'GLB, moins de 10 Mo conseillé' : (block.type === 'code' ? 'fichier texte : XML, INI, code…' : 'Image'))})</label>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <input class="input" style="flex:1;" type="text" data-block-field="src" data-block-idx="${index}" value="${escapeHtml(block.src || '')}" placeholder="assets/uploads/..." />
            <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
              Téléverser
              <input type="file" accept="${accept}" data-block-upload="${index}" data-target-field="src" class="hidden" />
            </label>
          </div>
        </div>
        <div class="form-field full">
          <label>${block.type === 'code' ? 'Nom affiché dans la fenêtre' : 'Légende'}</label>
          <input class="input" type="text" data-block-field="caption" data-block-idx="${index}" value="${escapeHtml(block.caption || '')}" />
        </div>
        ${block.type === 'code' ? `<div class="form-field full">
          <label>Langage (coloration)</label>
          <input class="input" type="text" data-block-field="codeLang" data-block-idx="${index}" value="${escapeHtml(block.codeLang || '')}" placeholder="XML, INI, Python…" />
        </div>` : ''}
        <div class="form-field full">
          <label>Texte explicatif</label>
          <textarea class="textarea" data-block-field="body" data-block-idx="${index}">${escapeHtml(block.body || '')}</textarea>
        </div>
      </div>
    `;
  } else if (block.type === 'subproject') {
    const filesText = (block.files || []).map((f) => `${f.label} | ${f.url} | ${f.kind || 'PDF'}`).join('\n');
    fieldsHtml = `
      <div class="form-grid">
        <div class="form-field full">
          <label>Description du sous-projet</label>
          <textarea class="textarea" data-block-field="description" data-block-idx="${index}">${escapeHtml(block.description || block.body || '')}</textarea>
        </div>
        <div class="form-field">
          <label>Vidéo MP4 / WebM (chemin ou URL)</label>
          <div style="display:flex;gap:8px;">
            <input class="input" type="text" data-block-field="videoUrl" data-block-idx="${index}" value="${escapeHtml(block.videoUrl || '')}" />
            <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
              MP4
              <input type="file" accept="video/mp4,video/webm,.mp4,.webm" data-block-upload="${index}" data-target-field="videoUrl" class="hidden" />
            </label>
          </div>
        </div>
        <div class="form-field">
          <label>Capture / Image (chemin ou URL)</label>
          <div style="display:flex;gap:8px;">
            <input class="input" type="text" data-block-field="image" data-block-idx="${index}" value="${escapeHtml(block.image || '')}" />
            <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
              IMG
              <input type="file" accept="image/*" data-block-upload="${index}" data-target-field="image" class="hidden" />
            </label>
          </div>
        </div>
        <div class="form-field full">
          <label>Légende média</label>
          <input class="input" type="text" data-block-field="caption" data-block-idx="${index}" value="${escapeHtml(block.caption || '')}" />
        </div>
        <div class="form-field full">
          <label>Fichiers PDF / Word associés (1 par ligne : <code>Libellé | URL | PDF ou DOCX</code>)</label>
          <textarea class="textarea mono" style="font-size:0.84rem;" data-block-field="filesText" data-block-idx="${index}">${escapeHtml(filesText)}</textarea>
        </div>
      </div>
    `;
  } else if (block.type === 'gallery') {
    const galleryText = (block.images || []).map((img) => `${img.src} | ${img.caption || ''}`).join('\n');
    fieldsHtml = `
      <div class="form-field">
        <label>Images (1 par ligne : <code>chemin_ou_url | légende</code>)</label>
        <textarea class="textarea mono" style="font-size:0.84rem;" data-block-field="galleryText" data-block-idx="${index}">${escapeHtml(galleryText)}</textarea>
        <div style="margin-top:6px;">
          <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
            + Téléverser une capture dans la galerie
            <input type="file" accept="image/*" data-gallery-upload="${index}" class="hidden" />
          </label>
        </div>
      </div>
    `;
  } else if (block.type === 'checklist') {
    const colsText = (block.columns || []).map((c) => `# ${c.title}\n${(c.items || []).join('\n')}`).join('\n\n');
    fieldsHtml = `
      <div class="form-field">
        <label>Colonnes (# Titre suivi des lignes, bloc vide entre 2 colonnes)</label>
        <textarea class="textarea mono" style="font-size:0.84rem;min-height:130px;" data-block-field="checklistText" data-block-idx="${index}">${escapeHtml(colsText)}</textarea>
      </div>
    `;
  }

  return `
    <div class="block-editor-card">
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;">
        <span class="meta-line">Bloc #${index + 1} · ${escapeHtml(typeLabels[block.type] || block.type)}</span>
        <div style="display:flex;gap:6px;">
          <button type="button" class="btn btn-ghost btn-sm" data-move-block="${index}" data-dir="-1" ${index === 0 ? 'disabled' : ''}>&uarr;</button>
          <button type="button" class="btn btn-ghost btn-sm" data-move-block="${index}" data-dir="1" ${index === total - 1 ? 'disabled' : ''}>&darr;</button>
          <button type="button" class="btn btn-danger btn-sm" data-remove-block="${index}">Supprimer</button>
        </div>
      </div>
      <div class="form-field">
        <label>Titre du bloc</label>
        <input class="input" type="text" data-block-field="heading" data-block-idx="${index}" value="${escapeHtml(block.heading || '')}" />
      </div>
      ${fieldsHtml}
      ${renderBlockEnglish(block, index)}
    </div>
  `;
}

function renderBlockEnglish(block, index) {
  const fields = [['headingEn', 'Titre', false]];
  if (block.type === 'text' || block.type === 'fao-demo' || block.type === 'stewart-demo') fields.push(['bodyEn', 'Contenu', true]);
  else if (block.type === 'figure' || block.type === 'video' || block.type === 'model3d' || block.type === 'code') fields.push(['captionEn', 'Légende', false], ['bodyEn', 'Texte explicatif', true]);
  else if (block.type === 'subproject') fields.push(['descriptionEn', 'Description', true], ['captionEn', 'Légende média', false]);
  return `
    <details class="en-block" ${fields.some(([f]) => block[f]) ? '' : 'open'} style="border-top:1px dashed var(--border);padding-top:8px;">
      <summary style="cursor:pointer;font-size:0.85rem;color:var(--ink-secondary);">Version anglaise (traduite automatiquement, modifiable)</summary>
      <div style="display:grid;gap:10px;margin-top:8px;">
        ${fields.map(([f, label, multi]) => `
          <div class="form-field">
            <label>${label} (EN)</label>
            ${multi
              ? `<textarea class="textarea" data-block-field="${f}" data-block-idx="${index}">${escapeHtml(block[f] || '')}</textarea>`
              : `<input class="input" type="text" data-block-field="${f}" data-block-idx="${index}" value="${escapeHtml(block[f] || '')}" />`}
          </div>`).join('')}
      </div>
    </details>
  `;
}

function renderProjectEditor(data, project) {
  const isNew = !project;
  const p = project || {
    id: `proj-${Date.now()}`,
    slug: '',
    title: '',
    category: 'Conception Mécanique',
    year: String(new Date().getFullYear()),
    status: 'En cours',
    visible: true,
    coverImage: '',
    coverCaption: '',
    summaryFr: '',
    summaryEn: '',
    tags: [],
    specs: [],
    blocks: [{ type: 'text', heading: 'Présentation', body: '' }],
    deliverables: [],
    relatedProjectIds: [],
    relatedEducationIds: [],
    relatedExperienceIds: []
  };

  const specsText = (p.specs || []).map((s) => `${s.label}: ${s.value}`).join('\n');
  const delivText = (p.deliverables || []).map((d) => `${d.label} | ${d.url} | ${d.kind || 'LIEN'}`).join('\n');

  return `
    <div class="panel">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:16px;">
        <h2 style="margin:0;font-size:1.3rem;">${isNew ? 'Nouveau projet' : `Éditer : ${escapeHtml(p.title)}`}</h2>
        <button type="button" id="cancel-edit-project" class="btn btn-ghost btn-sm"><span class="chev chev-l" aria-hidden="true"></span> Retour</button>
      </div>

      <form id="admin-project-form" data-project-id="${escapeHtml(p.id)}" data-is-new="${isNew ? '1' : '0'}" style="display:grid;gap:16px;">
        <div class="form-grid">
          <div class="form-field">
            <label for="p-title">Titre *</label>
            <input id="p-title" class="input" type="text" required value="${escapeHtml(p.title)}" />
          </div>
          <div class="form-field">
            <label for="p-title-en">Titre (EN)</label>
            <input id="p-title-en" class="input" type="text" value="${escapeHtml(p.titleEn || '')}" />
          </div>
          <div class="form-field">
            <label for="p-slug">Slug URL (auto si vide)</label>
            <input id="p-slug" class="input mono" type="text" value="${escapeHtml(p.slug)}" />
          </div>
          <div class="form-field">
            <label for="p-category">Catégorie</label>
            <input id="p-category" class="input" type="text" value="${escapeHtml(p.category || '')}" />
          </div>
          <div class="form-field">
            <label for="p-category-en">Catégorie (EN)</label>
            <input id="p-category-en" class="input" type="text" value="${escapeHtml(p.categoryEn || '')}" />
          </div>
          <div class="form-field">
            <label for="p-year">Période / Année</label>
            <input id="p-year" class="input" type="text" value="${escapeHtml(p.year || '')}" />
          </div>
          <div class="form-field">
            <label for="p-status">Statut</label>
            <select id="p-status" class="select">
              ${['Terminé', 'Actif / Documenté', 'En cours', 'Académique'].map((st) => `
                <option value="${st}" ${p.status === st ? 'selected' : ''}>${st}</option>
              `).join('')}
            </select>
          </div>
          <div class="form-field" style="justify-content:flex-end;">
            <label style="display:flex;align-items:center;gap:8px;cursor:pointer;">
              <input id="p-visible" type="checkbox" ${p.visible !== false ? 'checked' : ''} />
              <span>Visible publiquement</span>
            </label>
          </div>

          <div class="form-field">
            <label for="p-cover">Image principale</label>
            <div style="display:flex;gap:8px;">
              <input id="p-cover" class="input" type="text" value="${escapeHtml(p.coverImage || '')}" placeholder="assets/..." />
              <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
                Téléverser
                <input id="p-cover-upload" type="file" accept="image/*" class="hidden" />
              </label>
            </div>
          </div>
          <div class="form-field">
            <label for="p-cover-cap">Légende image principale</label>
            <input id="p-cover-cap" class="input" type="text" value="${escapeHtml(p.coverCaption || '')}" />
          </div>

          <div class="form-field">
            <label for="p-summary-fr">Résumé (FR) *</label>
            <textarea id="p-summary-fr" class="textarea" required>${escapeHtml(p.summaryFr || '')}</textarea>
          </div>
          <div class="form-field">
            <label for="p-summary-en">Résumé (EN)</label>
            <textarea id="p-summary-en" class="textarea">${escapeHtml(p.summaryEn || '')}</textarea>
          </div>

          <div class="form-field full">
            <label for="p-tags">Compétences liées (séparées par des virgules)</label>
            <input id="p-tags" class="input" type="text" value="${escapeHtml((p.tags || []).join(', '))}" />
          </div>

          <div class="form-field">
            <label for="p-specs">Fiche technique (1 par ligne : <code>Libellé: Valeur</code>)</label>
            <textarea id="p-specs" class="textarea mono" style="font-size:0.84rem;">${escapeHtml(specsText)}</textarea>
          </div>
          <div class="form-field">
            <label for="p-deliverables">Livrables &amp; Liens externes (<code>Libellé | URL | PDF/DOCX/LIEN</code>)</label>
            <textarea id="p-deliverables" class="textarea mono" style="font-size:0.84rem;">${escapeHtml(delivText)}</textarea>
          </div>
        </div>

        <hr style="border:none;border-top:1px solid var(--border);margin:4px 0;" />

        <div>
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px;">
            <div>
              <h3 style="margin:0;font-size:1.1rem;">Blocs de la page (Éditeur modulaire type Wix)</h3>
              <span style="font-size:0.85rem;color:var(--ink-secondary);">Ajoutez, réordonnez ou retirez librement textes, captures, vidéos MP4/WebM et sous-projets.</span>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:6px;">
              <button type="button" class="btn btn-secondary btn-sm" data-add-block="text">+ Texte</button>
              <button type="button" class="btn btn-secondary btn-sm" data-add-block="figure">+ Image</button>
              <button type="button" class="btn btn-secondary btn-sm" data-add-block="video">+ Vidéo MP4</button>
              <button type="button" class="btn btn-secondary btn-sm" data-add-block="subproject">+ Sous-projet</button>
              <button type="button" class="btn btn-secondary btn-sm" data-add-block="gallery">+ Galerie</button>
              <button type="button" class="btn btn-secondary btn-sm" data-add-block="checklist">+ Liste</button>
              <button type="button" class="btn btn-secondary btn-sm" data-add-block="fao-demo">+ Démo FAO</button>
              <button type="button" class="btn btn-secondary btn-sm" data-add-block="stewart-demo">+ Démo Stewart</button>
              <button type="button" class="btn btn-secondary btn-sm" data-add-block="model3d">+ Modèle 3D</button>
              <button type="button" class="btn btn-secondary btn-sm" data-add-block="code">+ Code</button>
            </div>
          </div>

          <div style="display:grid;gap:12px;">
            ${workingBlocks.map((blk, i) => renderBlockEditorCard(blk, i, workingBlocks.length)).join('')}
          </div>
        </div>

        <div style="display:flex;gap:10px;flex-wrap:wrap;padding-top:8px;">
          <button type="submit" class="btn btn-primary">Enregistrer ce projet</button>
          <button type="button" id="cancel-edit-project-2" class="btn btn-ghost">Annuler</button>
        </div>
      </form>
    </div>
  `;
}

function renderProjectsTab(data) {
  if (editingProjectId === '__NEW__') {
    return renderProjectEditor(data, null);
  }
  if (editingProjectId) {
    const found = (data.projects || []).find((p) => p.id === editingProjectId);
    if (found) return renderProjectEditor(data, found);
  }

  const projects = data.projects || [];
  const featuredIds = new Set(data.site?.featuredIds || []);

  return `
    <div class="panel" style="display:grid;gap:14px;">
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;">
        <div>
          <h2 style="margin:0;font-size:1.2rem;">Projets (${projects.length})</h2>
          <span style="font-size:0.86rem;color:var(--ink-secondary);">Gérez vos dossiers, captures, vidéos et sous-projets librement.</span>
        </div>
        <button id="btn-add-project" type="button" class="btn btn-primary btn-sm">+ Nouveau projet</button>
      </div>

      <div style="display:grid;gap:10px;">
        ${projects.map((p, idx) => `
          <div class="admin-row">
            <div>
              <strong>${escapeHtml(p.title)}</strong>
              <div class="meta-line">
                ${escapeHtml(p.category || '')} · ${escapeHtml(p.status || '')}
                ${featuredIds.has(p.id) ? ' · ★ Mis en avant' : ''}
                ${p.visible === false ? ' · Masqué' : ''}
              </div>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:6px;">
              <button type="button" class="btn btn-ghost btn-sm" data-move-project="${idx}" data-dir="-1" ${idx === 0 ? 'disabled' : ''}>&uarr;</button>
              <button type="button" class="btn btn-ghost btn-sm" data-move-project="${idx}" data-dir="1" ${idx === projects.length - 1 ? 'disabled' : ''}>&darr;</button>
              <button type="button" class="btn btn-secondary btn-sm" data-toggle-vis="${escapeHtml(p.id)}">${p.visible === false ? 'Afficher' : 'Masquer'}</button>
              <button type="button" class="btn btn-secondary btn-sm" data-edit-project="${escapeHtml(p.id)}">Éditer blocs</button>
              <button type="button" class="btn btn-danger btn-sm" data-delete-project="${escapeHtml(p.id)}">Supprimer</button>
            </div>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

function renderProfileTab(data) {
  const profile = data.profile || {};
  const skillsText = (profile.skills || []).map((s) => `${s.name} | ${s.category || 'Technique'} | ${s.nameEn || ''}`).join('\n');
  const softText = (profile.softSkills || []).map((s) => `${s.nameFr || ''} | ${s.nameEn || ''} | ${s.proofFr || ''} | ${s.proofEn || ''}`).join('\n');

  return `
    <div style="display:grid;gap:20px;">
      <form id="admin-profile-form" class="panel" style="display:grid;gap:14px;">
        <h2 style="margin:0;font-size:1.2rem;">Profil &amp; Compétences</h2>
        <div class="form-grid">
          <div class="form-field">
            <label for="pr-name">Nom</label>
            <input id="pr-name" class="input" type="text" value="${escapeHtml(profile.name || '')}" />
          </div>
          <div class="form-field">
            <label for="pr-school">Établissement</label>
            <input id="pr-school" class="input" type="text" value="${escapeHtml(profile.school || '')}" />
          </div>
          <div class="form-field">
            <label for="pr-role-fr">Rôle (FR)</label>
            <input id="pr-role-fr" class="input" type="text" value="${escapeHtml(profile.roleFr || '')}" />
          </div>
          <div class="form-field">
            <label for="pr-role-en">Rôle (EN)</label>
            <input id="pr-role-en" class="input" type="text" value="${escapeHtml(profile.roleEn || '')}" />
          </div>
          <div class="form-field">
            <label for="pr-avail-fr">Statut actuel (FR)</label>
            <input id="pr-avail-fr" class="input" type="text" value="${escapeHtml(profile.availabilityFr || '')}" />
          </div>
          <div class="form-field">
            <label for="pr-avail-en">Statut actuel (EN)</label>
            <input id="pr-avail-en" class="input" type="text" value="${escapeHtml(profile.availabilityEn || '')}" />
          </div>
          <div class="form-field full">
            <label for="pr-certs">Certifications (une par ligne : Nom | Organisme | Année | Lien | Nom en anglais)</label>
            <textarea id="pr-certs" class="textarea" placeholder="Certification Autodesk Fusion 360 | Organisme | 2026 | https://…">${escapeHtml((profile.certifications || []).map((c) => [c.name, c.issuer, c.year, c.url, c.nameEn].map((x) => x || '').join(' | ').replace(/( \| )+$/, '')).join('\n'))}</textarea>
          </div>
          <div class="form-field">
            <label for="pr-bio-fr">Biographie (FR)</label>
            <textarea id="pr-bio-fr" class="textarea">${escapeHtml((profile.bioFr || []).join('\n\n'))}</textarea>
          </div>
          <div class="form-field">
            <label for="pr-bio-en">Biographie (EN)</label>
            <textarea id="pr-bio-en" class="textarea">${escapeHtml((profile.bioEn || []).join('\n\n'))}</textarea>
          </div>
          <div class="form-field full">
            <label for="pr-skills">Compétences brutes (1 par ligne : <code>Nom | Catégorie | Name EN</code>). Catégories : Logiciels, Commandes numériques, Savoir-faire, Loisirs techniques…</label>
            <textarea id="pr-skills" class="textarea mono" style="min-height:160px;font-size:0.84rem;">${escapeHtml(skillsText)}</textarea>
          </div>
          <div class="form-field full">
            <label for="pr-soft">Compétences transverses (1 par ligne : <code>Nom FR | Name EN | Preuve FR | Proof EN</code>)</label>
            <textarea id="pr-soft" class="textarea mono" style="min-height:110px;font-size:0.84rem;">${escapeHtml(softText)}</textarea>
          </div>
        </div>
        <div>
          <button type="submit" class="btn btn-primary">Enregistrer le profil</button>
        </div>
      </form>

      <div class="panel" style="display:grid;gap:14px;">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <h3 style="margin:0;">Expériences (${(data.experiences || []).length})</h3>
          <button type="button" id="btn-add-exp" class="btn btn-secondary btn-sm">+ Ajouter expérience</button>
        </div>
        ${(data.experiences || []).map((ex) => `
          <div class="admin-row">
            <div>
              <strong>${escapeHtml(ex.title)}</strong>
              <div class="meta-line">${escapeHtml(ex.period)} · ${escapeHtml(ex.company || '')}</div>
            </div>
            <button type="button" class="btn btn-danger btn-sm" data-delete-exp="${escapeHtml(ex.id)}">Supprimer</button>
          </div>
        `).join('')}

        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;">
          <h3 style="margin:0;">Formations (${(data.education || []).length})</h3>
          <button type="button" id="btn-add-edu" class="btn btn-secondary btn-sm">+ Ajouter formation</button>
        </div>
        ${(data.education || []).map((ed) => `
          <div class="admin-row">
            <div>
              <strong>${escapeHtml(ed.title)}</strong>
              <div class="meta-line">${escapeHtml(ed.period)} · ${escapeHtml(ed.institution || '')}</div>
            </div>
            <button type="button" class="btn btn-danger btn-sm" data-delete-edu="${escapeHtml(ed.id)}">Supprimer</button>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

function renderAppearanceTab(data) {
  const site = data.site || {};
  const { light } = getPalette(site);
  const activeId = site.theme?.id;
  const glossText = (site.glossary || []).map((g) => `${g.fr} | ${g.en}`).join('\n');
  return `
    <div style="display:grid;gap:20px;">
      <div class="panel" style="display:grid;gap:14px;">
        <h2 style="margin:0;font-size:1.2rem;">Palette de couleurs</h2>
        <p style="margin:0;color:var(--ink-secondary);font-size:0.9rem;">Trois couleurs : fond, texte, accent. Le thème sombre en est déduit automatiquement. Le changement s'applique tout de suite ; il devient public après « Publier ».</p>
        <div class="palette-grid">
          ${PRESETS.map((p) => `
            <button type="button" class="palette-card ${activeId === p.id ? 'active' : ''}" data-palette="${p.id}">
              <div class="palette-swatches"><span style="background:${p.bg}"></span><span style="background:${p.ink}"></span><span style="background:${p.accent}"></span></div>
              <strong>${escapeHtml(p.name)}</strong>
            </button>`).join('')}
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:16px;align-items:end;">
          <div class="form-field"><label for="pal-bg">Fond</label><input id="pal-bg" type="color" value="${light.bg}" /></div>
          <div class="form-field"><label for="pal-ink">Texte</label><input id="pal-ink" type="color" value="${light.ink}" /></div>
          <div class="form-field"><label for="pal-accent">Accent</label><input id="pal-accent" type="color" value="${light.accent}" /></div>
          <button type="button" id="pal-apply" class="btn btn-secondary btn-sm">Appliquer ma combinaison</button>
        </div>
      </div>

      <form id="admin-glossary-form" class="panel" style="display:grid;gap:12px;">
        <h2 style="margin:0;font-size:1.2rem;">Glossaire de traduction</h2>
        <p style="margin:0;color:var(--ink-secondary);font-size:0.9rem;">Ces termes sont toujours traduits ainsi, quoi que propose le traducteur. Une ligne par terme : <code>français | anglais</code>.</p>
        <textarea id="gl-text" class="textarea mono" style="min-height:220px;font-size:0.84rem;">${escapeHtml(glossText)}</textarea>
        <div><button type="submit" class="btn btn-primary btn-sm">Enregistrer le glossaire</button></div>
      </form>
    </div>
  `;
}

function renderGithubTab() {
  const { owner, repo, branch } = auth.REPO;
  return `
    <div style="display:grid;gap:20px;">
      <div class="panel" style="display:grid;gap:14px;">
        <h2 style="margin:0;font-size:1.2rem;">Synchronisation GitHub Pages</h2>
        <p style="margin:0;color:var(--ink-secondary);font-size:0.9rem;">
          Connecté en tant que <strong>${escapeHtml(auth.currentLogin())}</strong> sur <code>${owner}/${repo}</code> (branche <code>${branch}</code>).
          Seuls les fichiers de <code>data/</code> modifiés sont republiés.
        </p>
        <div style="display:flex;flex-wrap:wrap;gap:10px;">
          <button type="button" id="btn-test-github" class="btn btn-ghost">Tester la connexion</button>
          <button type="button" id="btn-publish-github" class="btn btn-primary">Publier sur GitHub</button>
        </div>
        <div id="gh-status-msg" class="meta-line"></div>
      </div>

      <div class="panel" style="display:grid;gap:12px;">
        <h3 style="margin:0;">Sécurité de l'accès</h3>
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

      <div class="panel" style="display:grid;gap:12px;">
        <h3 style="margin:0;">Sauvegarde JSON</h3>
        <div style="display:flex;flex-wrap:wrap;gap:10px;">
          <button type="button" id="btn-export-json" class="btn btn-secondary btn-sm">Télécharger portfolio.json</button>
          <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
            Importer JSON
            <input id="input-import-json" type="file" accept="application/json,.json" class="hidden" />
          </label>
          <button type="button" id="btn-discard-draft" class="btn btn-danger btn-sm">Annuler brouillon local</button>
        </div>
      </div>
    </div>
  `;
}

export function renderAdminView(data) {
  if (!store.isAdmin) {
    return renderLoginGate();
  }

  return `
    <section class="page-header">
      <div class="container" style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:14px;">
        <div>
          <div class="meta-line">Espace privé (invisible aux visiteurs)</div>
          <h1>Administration du portfolio</h1>
          <p>${store.hasDraft ? 'Brouillon local actif dans ce navigateur.' : 'Synchronisé avec les fichiers de data/.'}</p>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;">
          <button type="button" id="top-publish-btn" class="btn btn-primary btn-sm">Publier sur GitHub</button>
          <button type="button" id="top-export-btn" class="btn btn-secondary btn-sm">Exporter JSON</button>
          <button type="button" id="top-logout-btn" class="btn btn-ghost btn-sm">Déconnexion</button>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="admin-tabs" role="tablist">
          <button type="button" class="admin-tab ${activeTab === 'general' ? 'active' : ''}" data-admin-tab="general">Accueil, 3 Favoris &amp; Maintenance</button>
          <button type="button" class="admin-tab ${activeTab === 'projects' ? 'active' : ''}" data-admin-tab="projects">Projets &amp; Blocs (Mini-Wix)</button>
          <button type="button" class="admin-tab ${activeTab === 'be' ? 'active' : ''}" data-admin-tab="be">Bureaux d’études</button>
          <button type="button" class="admin-tab ${activeTab === 'profile' ? 'active' : ''}" data-admin-tab="profile">Parcours &amp; Compétences</button>
          <button type="button" class="admin-tab ${activeTab === 'appearance' ? 'active' : ''}" data-admin-tab="appearance">Apparence &amp; Glossaire</button>
          <button type="button" class="admin-tab ${activeTab === 'graph' ? 'active' : ''}" data-admin-tab="graph">Graphe des liens (Obsidian)</button>
          <button type="button" class="admin-tab ${activeTab === 'github' ? 'active' : ''}" data-admin-tab="github">GitHub Sync &amp; JSON</button>
        </div>

        ${activeTab === 'general' ? renderGeneralTab(data) : ''}
        ${activeTab === 'projects' ? renderProjectsTab(data) : ''}
        ${activeTab === 'be' ? renderBeTab(data) : ''}
        ${activeTab === 'profile' ? renderProfileTab(data) : ''}
        ${activeTab === 'appearance' ? renderAppearanceTab(data) : ''}
        ${activeTab === 'graph' ? renderAdminGraph(data) : ''}
        ${activeTab === 'github' ? renderGithubTab() : ''}
      </div>
    </section>
  `;
}

function syncWorkingBlocksFromDom() {
  document.querySelectorAll('[data-block-field]').forEach((el) => {
    const idx = Number(el.dataset.blockIdx);
    const field = el.dataset.blockField;
    const blk = workingBlocks[idx];
    if (!blk) return;

    if (field === 'filesText') {
      blk.files = el.value.split('\n').map((l) => l.trim()).filter(Boolean).map((line) => {
        const [label, url, kind] = line.split('|').map((x) => (x || '').trim());
        return { label: label || url, url: url || '#', kind: kind || 'PDF' };
      });
    } else if (field === 'galleryText') {
      blk.images = el.value.split('\n').map((l) => l.trim()).filter(Boolean).map((line) => {
        const [src, caption] = line.split('|').map((x) => (x || '').trim());
        return { src, caption: caption || '' };
      });
    } else if (field === 'checklistText') {
      const groups = el.value.split(/\n{2,}/).map((g) => g.trim()).filter(Boolean);
      blk.columns = groups.map((g) => {
        const lines = g.split('\n').map((x) => x.trim()).filter(Boolean);
        const first = lines[0] || 'Liste';
        const hasTitle = first.startsWith('#');
        const title = hasTitle ? first.replace(/^#+\s*/, '') : 'Éléments';
        const items = hasTitle ? lines.slice(1) : lines;
        return { title, items };
      });
    } else {
      blk[field] = el.value;
    }
  });
}

async function handleFileUpload(file) {
  const gh = store.getGithubConfig();
  if (gh.owner && gh.repo && gh.token) {
    showToast('Envoi du fichier sur GitHub…');
    const path = await store.uploadImageToGithub(file);
    showToast(`Fichier envoyé : ${path}`, 'success');
    return path;
  }
  return await new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      showToast('Fichier chargé en aperçu local (Data URL).');
      resolve(String(reader.result || ''));
    };
    reader.readAsDataURL(file);
  });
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

  bindAppearance(rerender);
  bindTranslation();
  bindBeEvents(rerender);

  document.querySelectorAll('[data-admin-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeTab = btn.dataset.adminTab;
      editingProjectId = null;
      rerender();
    });
  });

  // Toute interaction repousse le verrouillage automatique.
  if (!window.__adminActivityBound) {
    window.__adminActivityBound = true;
    ['pointerdown', 'keydown', 'wheel'].forEach((ev) => document.addEventListener(ev, () => auth.touch(), { passive: true }));
  }

  document.getElementById('top-logout-btn')?.addEventListener('click', () => {
    auth.lock();
    showToast('Session fermée.');
    rerender();
  });

  const doExport = () => {
    const blob = new Blob([store.exportJson()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'portfolio.json';
    a.click();
    URL.revokeObjectURL(a.href);
    showToast('portfolio.json téléchargé.', 'success');
  };

  document.getElementById('top-export-btn')?.addEventListener('click', doExport);
  document.getElementById('btn-export-json')?.addEventListener('click', doExport);

  const doPublish = async () => {
    try {
      showToast('Publication sur GitHub…');
      await store.publishToGithub();
      showToast('Publié sur GitHub Pages.', 'success');
      rerender();
    } catch (err) {
      showToast(err.message, 'error');
      if (activeTab !== 'github') {
        activeTab = 'github';
        rerender();
      }
    }
  };

  document.getElementById('top-publish-btn')?.addEventListener('click', doPublish);
  document.getElementById('btn-publish-github')?.addEventListener('click', doPublish);

  // General & Maintenance
  document.getElementById('admin-general-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const next = structuredClone(store.data);
    next.site.featuredIds = [
      document.getElementById('f-feat-0').value,
      document.getElementById('f-feat-1').value,
      document.getElementById('f-feat-2').value
    ];
    next.site.brand = document.getElementById('f-site-brand').value.trim();
    next.site.heroEyebrow = document.getElementById('f-hero-eyebrow').value.trim();
    next.site.heroTitle = document.getElementById('f-hero-title').value.trim();
    next.site.heroDescriptionFr = document.getElementById('f-hero-desc-fr').value.trim();
    next.site.heroDescriptionEn = document.getElementById('f-hero-desc-en').value.trim();
    next.site.nowFr = document.getElementById('f-now-fr').value.trim();
    next.site.nowEn = document.getElementById('f-now-en').value.trim();
    next.site.nowLink = document.getElementById('f-now-link').value.trim();
    next.site.maintenance = {
      enabled: document.getElementById('f-maint-enabled').checked,
      titleFr: document.getElementById('f-maint-title-fr').value.trim(),
      titleEn: document.getElementById('f-maint-title-en').value.trim(),
      messageFr: document.getElementById('f-maint-msg-fr').value.trim(),
      messageEn: document.getElementById('f-maint-msg-en').value.trim(),
      eta: document.getElementById('f-maint-eta').value.trim(),
      showContact: document.getElementById('f-maint-contact').checked
    };
    next.contact.email = document.getElementById('f-contact-email').value.trim();
    next.contact.emailUniversity = document.getElementById('f-contact-email-uni').value.trim();
    next.contact.emailPro = document.getElementById('f-contact-email-pro').value.trim();
    next.contact.linkedin = document.getElementById('f-contact-linkedin').value.trim();
    next.contact.github = document.getElementById('f-contact-github').value.trim();
    store.saveDraft(next);
    showToast('Paramètres enregistrés.', 'success');
    rerender();
  });

  // Maintenance immédiate (sans publier le brouillon)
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

  // Projects list
  document.getElementById('btn-add-project')?.addEventListener('click', () => {
    editingProjectId = '__NEW__';
    workingBlocks = [{ type: 'text', heading: 'Présentation', body: '' }];
    rerender();
  });

  document.querySelectorAll('[data-edit-project]').forEach((b) => {
    b.addEventListener('click', () => {
      editingProjectId = b.dataset.editProject;
      const found = store.data.projects.find((p) => p.id === editingProjectId);
      workingBlocks = structuredClone(found?.blocks || found?.sections || []);
      rerender();
    });
  });

  document.querySelectorAll('[data-toggle-vis]').forEach((b) => {
    b.addEventListener('click', () => {
      const next = structuredClone(store.data);
      const p = next.projects.find((x) => x.id === b.dataset.toggleVis);
      if (p) p.visible = p.visible === false;
      store.saveDraft(next);
      rerender();
    });
  });

  document.querySelectorAll('[data-delete-project]').forEach((b) => {
    b.addEventListener('click', () => {
      if (!confirm('Supprimer ce projet ?')) return;
      const next = structuredClone(store.data);
      next.projects = next.projects.filter((x) => x.id !== b.dataset.deleteProject);
      store.saveDraft(next);
      rerender();
    });
  });

  document.querySelectorAll('[data-move-project]').forEach((b) => {
    b.addEventListener('click', () => {
      const idx = Number(b.dataset.moveProject);
      const dir = Number(b.dataset.dir);
      const next = structuredClone(store.data);
      const target = idx + dir;
      if (target >= 0 && target < next.projects.length) {
        [next.projects[idx], next.projects[target]] = [next.projects[target], next.projects[idx]];
        store.saveDraft(next);
        rerender();
      }
    });
  });

  // Project editor blocks
  const cancelEdit = () => {
    editingProjectId = null;
    rerender();
  };
  document.getElementById('cancel-edit-project')?.addEventListener('click', cancelEdit);
  document.getElementById('cancel-edit-project-2')?.addEventListener('click', cancelEdit);

  document.querySelectorAll('[data-add-block]').forEach((btn) => {
    btn.addEventListener('click', () => {
      syncWorkingBlocksFromDom();
      const type = btn.dataset.addBlock;
      if (type === 'figure') workingBlocks.push({ type: 'figure', heading: 'Nouvelle figure', src: '', caption: '', body: '' });
      else if (type === 'video') workingBlocks.push({ type: 'video', heading: 'Simulation vidéo', src: '', caption: '', body: '' });
      else if (type === 'subproject') workingBlocks.push({ type: 'subproject', heading: 'Nouveau sous-projet', description: '', videoUrl: '', image: '', caption: '', files: [] });
      else if (type === 'code') workingBlocks.push({ type: 'code', heading: 'Configuration', src: '', caption: '', codeLang: '', body: '' });
      else if (type === 'model3d') workingBlocks.push({ type: 'model3d', heading: 'Modèle 3D', src: '', caption: '', body: '' });
      else if (type === 'gallery') workingBlocks.push({ type: 'gallery', heading: 'Galerie de captures', images: [] });
      else if (type === 'stewart-demo') workingBlocks.push({ type: 'stewart-demo', heading: 'Plateforme de Stewart', body: '' });
      else if (type === 'fao-demo') workingBlocks.push({ type: 'fao-demo', heading: 'Démonstration interactive', body: '' });
      else if (type === 'checklist') workingBlocks.push({ type: 'checklist', heading: 'Liste technique', columns: [{ title: 'Éléments', items: ['Point 1'] }] });
      else workingBlocks.push({ type: 'text', heading: 'Nouvelle section', body: '' });
      rerender();
    });
  });

  document.querySelectorAll('[data-remove-block]').forEach((btn) => {
    btn.addEventListener('click', () => {
      syncWorkingBlocksFromDom();
      workingBlocks.splice(Number(btn.dataset.removeBlock), 1);
      rerender();
    });
  });

  document.querySelectorAll('[data-move-block]').forEach((btn) => {
    btn.addEventListener('click', () => {
      syncWorkingBlocksFromDom();
      const idx = Number(btn.dataset.moveBlock);
      const target = idx + Number(btn.dataset.dir);
      if (target >= 0 && target < workingBlocks.length) {
        [workingBlocks[idx], workingBlocks[target]] = [workingBlocks[target], workingBlocks[idx]];
        rerender();
      }
    });
  });

  document.getElementById('p-cover-upload')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const path = await handleFileUpload(file);
      document.getElementById('p-cover').value = path;
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  document.querySelectorAll('[data-block-upload]').forEach((inp) => {
    inp.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      syncWorkingBlocksFromDom();
      const idx = Number(inp.dataset.blockUpload);
      const field = inp.dataset.targetField;
      try {
        const path = await handleFileUpload(file);
        if (workingBlocks[idx]) workingBlocks[idx][field] = path;
        rerender();
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });

  document.querySelectorAll('[data-gallery-upload]').forEach((inp) => {
    inp.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      syncWorkingBlocksFromDom();
      const idx = Number(inp.dataset.galleryUpload);
      try {
        const path = await handleFileUpload(file);
        if (workingBlocks[idx]) {
          if (!Array.isArray(workingBlocks[idx].images)) workingBlocks[idx].images = [];
          workingBlocks[idx].images.push({ src: path, caption: file.name });
        }
        rerender();
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });

  document.getElementById('admin-project-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    syncWorkingBlocksFromDom();
    const form = e.currentTarget;
    const id = form.dataset.projectId;
    const isNew = form.dataset.isNew === '1';
    const title = document.getElementById('p-title').value.trim();
    const slug = slugify(document.getElementById('p-slug').value.trim() || title);

    const specs = document.getElementById('p-specs').value.split('\n').map((l) => l.trim()).filter(Boolean).map((line) => {
      const idx = line.indexOf(':');
      return idx === -1 ? { label: 'Info', value: line } : { label: line.slice(0, idx).trim(), value: line.slice(idx + 1).trim() };
    });

    const deliverables = document.getElementById('p-deliverables').value.split('\n').map((l) => l.trim()).filter(Boolean).map((line) => {
      const [label, url, kind] = line.split('|').map((x) => (x || '').trim());
      return { label: label || url, url: url || '#', kind: kind || 'LIEN' };
    });

    const next = structuredClone(store.data);
    const existing = next.projects.find((x) => x.id === id);

    const updated = {
      ...(existing || {}),
      id: isNew ? slug : id,
      slug,
      title,
      titleEn: document.getElementById('p-title-en').value.trim(),
      category: document.getElementById('p-category').value.trim(),
      categoryEn: document.getElementById('p-category-en').value.trim(),
      year: document.getElementById('p-year').value.trim(),
      status: document.getElementById('p-status').value,
      visible: document.getElementById('p-visible').checked,
      coverImage: document.getElementById('p-cover').value.trim(),
      coverCaption: document.getElementById('p-cover-cap').value.trim(),
      summaryFr: document.getElementById('p-summary-fr').value.trim(),
      summaryEn: document.getElementById('p-summary-en').value.trim(),
      tags: document.getElementById('p-tags').value.split(',').map((t) => t.trim()).filter(Boolean),
      specs,
      deliverables,
      blocks: structuredClone(workingBlocks),
      relatedProjectIds: existing?.relatedProjectIds || [],
      relatedEducationIds: existing?.relatedEducationIds || [],
      relatedExperienceIds: existing?.relatedExperienceIds || []
    };

    if (isNew) next.projects.unshift(updated);
    else {
      const i = next.projects.findIndex((x) => x.id === id);
      if (i >= 0) next.projects[i] = updated;
    }

    store.saveDraft(next);
    editingProjectId = null;
    showToast('Projet enregistré.', 'success');
    rerender();
  });

  // Profile
  document.getElementById('admin-profile-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const next = structuredClone(store.data);
    next.profile.name = document.getElementById('pr-name').value.trim();
    next.profile.school = document.getElementById('pr-school').value.trim();
    next.profile.roleFr = document.getElementById('pr-role-fr').value.trim();
    next.profile.roleEn = document.getElementById('pr-role-en').value.trim();
    next.profile.availabilityFr = document.getElementById('pr-avail-fr').value.trim();
    next.profile.availabilityEn = document.getElementById('pr-avail-en').value.trim();
    next.profile.certifications = document.getElementById('pr-certs').value.split('\n').map((l) => l.trim()).filter(Boolean).map((line) => {
      const [name, issuer, year, url, nameEn] = line.split('|').map((x) => (x || '').trim());
      return { name, issuer, year, url, ...(nameEn ? { nameEn } : {}) };
    });
    next.profile.bioFr = document.getElementById('pr-bio-fr').value.split(/\n{2,}/).map((x) => x.trim()).filter(Boolean);
    next.profile.bioEn = document.getElementById('pr-bio-en').value.split(/\n{2,}/).map((x) => x.trim()).filter(Boolean);
    next.profile.skills = document.getElementById('pr-skills').value.split('\n').map((l) => l.trim()).filter(Boolean).map((line) => {
      const [name, category, nameEn] = line.split('|').map((x) => (x || '').trim());
      // Logo et site officiel ne sont pas éditables ici : on garde ceux de la compétence du même nom.
      const { logo, url } = (store.data.profile?.skills || []).find((s) => s.name === name) || {};
      return { name, nameEn: nameEn || '', category: category || 'Technique', ...(logo ? { logo } : {}), ...(url ? { url } : {}) };
    });
    next.profile.softSkills = document.getElementById('pr-soft').value.split('\n').map((l) => l.trim()).filter(Boolean).map((line) => {
      const [nameFr, nameEn, proofFr, proofEn] = line.split('|').map((x) => (x || '').trim());
      // Les liens vers des exemples (links) ne sont pas éditables ici : on garde ceux de la compétence du même nom.
      const prev = (store.data.profile?.softSkills || []).find((s) => s.nameFr === nameFr);
      return { nameFr, nameEn: nameEn || '', proofFr: proofFr || '', proofEn: proofEn || '', ...(prev?.links ? { links: prev.links } : {}) };
    });
    store.saveDraft(next);
    showToast('Profil enregistré.', 'success');
    rerender();
  });

  document.getElementById('btn-add-exp')?.addEventListener('click', () => {
    const title = prompt('Intitulé du poste / stage :');
    if (!title) return;
    const period = prompt('Période :', '2026') || '';
    const company = prompt('Entreprise :', '') || '';
    const descriptionFr = prompt('Description :', '') || '';
    const next = structuredClone(store.data);
    next.experiences.unshift({ id: `exp-${Date.now()}`, period, title, company, descriptionFr, descriptionEn: '', tags: [], relatedProjectIds: [] });
    store.saveDraft(next);
    rerender();
  });

  document.getElementById('btn-add-edu')?.addEventListener('click', () => {
    const title = prompt('Intitulé de la formation :');
    if (!title) return;
    const period = prompt('Période :', '2026') || '';
    const institution = prompt('Établissement :', '') || '';
    const descriptionFr = prompt('Description :', '') || '';
    const next = structuredClone(store.data);
    next.education.unshift({ id: `edu-${Date.now()}`, period, title, institution, descriptionFr, descriptionEn: '', tags: [], relatedProjectIds: [] });
    store.saveDraft(next);
    rerender();
  });

  document.querySelectorAll('[data-delete-exp]').forEach((b) => {
    b.addEventListener('click', () => {
      const next = structuredClone(store.data);
      next.experiences = next.experiences.filter((x) => x.id !== b.dataset.deleteExp);
      store.saveDraft(next);
      rerender();
    });
  });

  document.querySelectorAll('[data-delete-edu]').forEach((b) => {
    b.addEventListener('click', () => {
      const next = structuredClone(store.data);
      next.education = next.education.filter((x) => x.id !== b.dataset.deleteEdu);
      store.saveDraft(next);
      rerender();
    });
  });

  if (activeTab === 'graph') {
    bindAdminGraphEvents(rerender);
  }

  // GitHub Sync
  document.getElementById('btn-test-github')?.addEventListener('click', async () => {
    const statusEl = document.getElementById('gh-status-msg');
    try {
      const info = await store.testGithubConnection();
      const msg = `Connecté à ${info.fullName}`;
      if (statusEl) statusEl.textContent = msg;
      showToast(msg, 'success');
    } catch (err) {
      if (statusEl) statusEl.textContent = `Erreur : ${err.message}`;
      showToast(err.message, 'error');
    }
  });

  document.getElementById('btn-lock-admin')?.addEventListener('click', () => {
    auth.lock();
    showToast('Session verrouillée.');
    rerender();
  });

  document.getElementById('btn-forget-device')?.addEventListener('click', () => {
    if (!confirm('Effacer le jeton chiffré de cet appareil ? Il faudra ressaisir le jeton GitHub à la prochaine connexion.')) return;
    auth.forgetDevice();
    showToast('Appareil oublié.');
    rerender();
  });

  document.getElementById('input-import-json')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      store.importJson(await file.text());
      showToast('JSON importé.', 'success');
      rerender();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  document.getElementById('btn-discard-draft')?.addEventListener('click', () => {
    if (!confirm('Annuler le brouillon local ?')) return;
    store.discardDraft();
    showToast('Brouillon supprimé.');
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


function bindAppearance(rerender) {
  const setTheme = (id, light) => {
    const next = structuredClone(store.data);
    const preset = PRESETS.find((x) => x.id === id);
    next.site.theme = { id, light, dark: preset?.dark || deriveDark(light) };
    store.saveDraft(next);
    applyPalette(next.site, document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');
    rerender();
  };
  document.querySelectorAll('[data-palette]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = PRESETS.find((x) => x.id === btn.dataset.palette);
      if (p) setTheme(p.id, { bg: p.bg, ink: p.ink, accent: p.accent });
    });
  });
  document.getElementById('pal-apply')?.addEventListener('click', () => {
    setTheme('custom', {
      bg: document.getElementById('pal-bg').value,
      ink: document.getElementById('pal-ink').value,
      accent: document.getElementById('pal-accent').value
    });
  });
  document.getElementById('admin-glossary-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const next = structuredClone(store.data);
    next.site.glossary = document.getElementById('gl-text').value.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
      const [fr, en] = l.split('|').map((x) => (x || '').trim());
      return { fr, en };
    }).filter((g) => g.fr && g.en);
    store.saveDraft(next);
    showToast('Glossaire enregistré.', 'success');
  });
}

// Traduction interactive : chaque champ français a son jumeau anglais, rempli au fil de la frappe.
function bindTranslation() {
  const pairs = [];
  document.querySelectorAll('[id$="-fr"]').forEach((src) => {
    const dst = document.getElementById(src.id.replace(/-fr$/, '-en'));
    if (dst) pairs.push([src, dst]);
  });
  [['p-title', 'p-title-en'], ['p-category', 'p-category-en']].forEach(([a, b]) => {
    const src = document.getElementById(a);
    const dst = document.getElementById(b);
    if (src && dst) pairs.push([src, dst]);
  });
  document.querySelectorAll('[data-block-field$="En"]').forEach((dst) => {
    const base = dst.dataset.blockField.replace(/En$/, '');
    const src = document.querySelector(`[data-block-field="${base}"][data-block-idx="${dst.dataset.blockIdx}"]`);
    if (src) pairs.push([src, dst]);
  });
  // résumé et description : le jumeau d'un champ "summary-fr" est "summary-en" (déjà couvert ci-dessus)

  pairs.forEach(([src, dst]) => {
    const status = document.createElement('span');
    status.className = 'tr-status';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-ghost btn-sm tr-btn';
    btn.textContent = 'Traduire';
    dst.insertAdjacentElement('afterend', btn);
    btn.insertAdjacentElement('afterend', status);

    const run = async (force) => {
      if (!src.value.trim()) return;
      if (!force && dst.value.trim() && dst.dataset.auto !== '1') return;
      status.textContent = 'Traduction…';
      try {
        const out = await translateFrToEn(src.value, store.data?.site?.glossary || []);
        dst.value = out;
        dst.dataset.auto = '1';
        status.textContent = `À relire · ${getLastEngine()}`;
      } catch (err) {
        status.textContent = err.message || 'Échec de la traduction';
      }
    };
    let timer;
    src.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => run(false), 1000); });
    dst.addEventListener('input', () => { dst.dataset.auto = '0'; status.textContent = ''; });
    btn.addEventListener('click', () => run(true));
  });
}
