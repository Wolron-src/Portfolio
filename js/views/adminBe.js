import { store } from '../store.js';
import { escapeHtml, slugify, showToast } from '../utils.js';
import { uploadFile } from '../upload.js';

let editingId = null; // null = liste, 'new' ou id

const FIELDS = [
  ['icon', "Icône (petite image carrée, facultative : sinon l'aperçu ou un pictogramme)", 'image/*'],
  ['poster', 'Image d’aperçu (affichée avant le chargement de la 3D, et si rien d’autre)', 'image/*'],
  ['model', 'Modèle 3D (.glb, moins de 10 Mo conseillé)', '.glb,.gltf,model/gltf-binary'],
  ['video', 'Vidéo de la 3D qui tourne (.mp4, facultative)', 'video/mp4,.mp4,.webm'],
  ['pdf', 'Dossier PDF', 'application/pdf,.pdf']
];

export function renderBeTab(data) {
  const list = data.bureauxEtudes || [];
  if (editingId) {
    const b = editingId === 'new' ? { visible: true } : (list.find((x) => x.id === editingId) || { visible: true });
    return renderForm(b);
  }
  return `
    <div class="panel" style="display:grid;gap:14px;">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
        <div>
          <h2 style="margin:0;font-size:1.2rem;">Bureaux d’études (${list.length})</h2>
          <p style="margin:4px 0 0;color:var(--ink-secondary);font-size:0.9rem;">Chaque entrée devient une icône en haut de la page « Bureaux d’études » et ouvre une grande fiche. L’onglet n’apparaît dans le menu que si au moins une entrée est visible.</p>
        </div>
        <button type="button" class="btn btn-primary btn-sm" data-be-add>+ Ajouter un bureau d’études</button>
      </div>
      ${list.length ? list.map((b, i) => `
        <div class="admin-row">
          <div>
            <strong>${escapeHtml(b.code ? `${b.code} · ` : '')}${escapeHtml(b.title || '(sans titre)')}</strong>
            <div class="meta-line">${b.visible === false ? 'Masqué' : 'Visible'}${b.model ? ' · 3D' : ''}${b.video ? ' · vidéo' : ''}${b.pdf ? ' · PDF' : ''}</div>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;">
            <button type="button" class="btn btn-ghost btn-sm" data-be-move="${i}" data-dir="-1" ${i === 0 ? 'disabled' : ''}>&uarr;</button>
            <button type="button" class="btn btn-ghost btn-sm" data-be-move="${i}" data-dir="1" ${i === list.length - 1 ? 'disabled' : ''}>&darr;</button>
            <button type="button" class="btn btn-secondary btn-sm" data-be-vis="${escapeHtml(b.id)}">${b.visible === false ? 'Afficher' : 'Masquer'}</button>
            <button type="button" class="btn btn-secondary btn-sm" data-be-edit="${escapeHtml(b.id)}">Éditer</button>
            <button type="button" class="btn btn-danger btn-sm" data-be-del="${escapeHtml(b.id)}">Supprimer</button>
          </div>
        </div>`).join('') : '<p style="color:var(--ink-secondary);">Aucun bureau d’études pour le moment.</p>'}
    </div>`;
}

function renderForm(b) {
  const input = (id, label, val, extra = '') => `
    <div class="form-field"><label for="${id}">${label}</label><input id="${id}" class="input" type="text" value="${escapeHtml(val || '')}" ${extra} /></div>`;
  const area = (id, label, val) => `
    <div class="form-field"><label for="${id}">${label}</label><textarea id="${id}" class="textarea">${escapeHtml(val || '')}</textarea></div>`;
  return `
    <form id="admin-be-form" class="panel" style="display:grid;gap:16px;" data-be-id="${escapeHtml(b.id || '')}">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <h2 style="margin:0;font-size:1.2rem;">${b.id ? 'Éditer : ' + escapeHtml(b.title || '') : 'Nouveau bureau d’études'}</h2>
        <button type="button" class="btn btn-ghost btn-sm" data-be-cancel><span class="chev chev-l" aria-hidden="true"></span> Retour</button>
      </div>
      <div class="form-grid">
        ${input('be-code', 'Repère (ex. BE1)', b.code)}
        ${input('be-year', 'Période (ex. 2025-2026)', b.year)}
        ${input('be-title-fr', 'Titre', b.title)}
        ${input('be-title-en', 'Titre (EN)', b.titleEn)}
        ${area('be-summary-fr', 'Présentation', b.summary)}
        ${area('be-summary-en', 'Présentation (EN)', b.summaryEn)}
        ${input('be-skills-fr', 'Compétences acquises (séparées par des points-virgules)', (b.skills || []).join('; '))}
        ${input('be-skills-en', 'Compétences acquises (EN)', (b.skillsEn || []).join('; '))}
        ${FIELDS.map(([k, label, accept]) => `
          <div class="form-field full">
            <label for="be-${k}">${label}</label>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <input id="be-${k}" class="input" style="flex:1;" type="text" value="${escapeHtml(b[k] || '')}" placeholder="assets/uploads/…" />
              <label class="btn btn-secondary btn-sm" style="cursor:pointer;">Téléverser<input type="file" accept="${accept}" data-be-up="be-${k}" class="hidden" /></label>
            </div>
          </div>`).join('')}
        <div class="form-field">
          <label style="display:inline-flex;gap:8px;align-items:center;"><input id="be-visible" type="checkbox" ${b.visible === false ? '' : 'checked'} /> Visible sur le site</label>
        </div>
      </div>
      <div style="display:flex;gap:10px;"><button type="submit" class="btn btn-primary">Enregistrer</button><button type="button" class="btn btn-ghost" data-be-cancel>Annuler</button></div>
    </form>`;
}

const val = (id) => (document.getElementById(id)?.value || '').trim();
const split = (s) => s.split(';').map((x) => x.trim()).filter(Boolean);

export function bindBeEvents(rerender) {
  const mutate = (fn) => { const next = structuredClone(store.data); next.bureauxEtudes = next.bureauxEtudes || []; fn(next.bureauxEtudes); store.saveDraft(next); rerender(); };

  document.querySelector('[data-be-add]')?.addEventListener('click', () => { editingId = 'new'; rerender(); });
  document.querySelectorAll('[data-be-cancel]').forEach((b) => b.addEventListener('click', () => { editingId = null; rerender(); }));
  document.querySelectorAll('[data-be-edit]').forEach((b) => b.addEventListener('click', () => { editingId = b.dataset.beEdit; rerender(); }));
  document.querySelectorAll('[data-be-vis]').forEach((b) => b.addEventListener('click', () => mutate((l) => { const x = l.find((y) => y.id === b.dataset.beVis); if (x) x.visible = x.visible === false; })));
  document.querySelectorAll('[data-be-del]').forEach((b) => b.addEventListener('click', () => {
    if (confirm('Supprimer ce bureau d’études ? Les fichiers déjà envoyés sur GitHub restent dans le dépôt.')) mutate((l) => { const i = l.findIndex((y) => y.id === b.dataset.beDel); if (i >= 0) l.splice(i, 1); });
  }));
  document.querySelectorAll('[data-be-move]').forEach((b) => b.addEventListener('click', () => mutate((l) => {
    const i = Number(b.dataset.beMove), j = i + Number(b.dataset.dir);
    if (j >= 0 && j < l.length) [l[i], l[j]] = [l[j], l[i]];
  })));

  document.querySelectorAll('[data-be-up]').forEach((inp) => inp.addEventListener('change', async () => {
    const file = inp.files?.[0]; if (!file) return;
    try { document.getElementById(inp.dataset.beUp).value = await uploadFile(file); }
    catch (err) { showToast(err.message, 'error'); }
    inp.value = '';
  }));

  document.getElementById('admin-be-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const title = val('be-title-fr');
    if (!title) { showToast('Le titre est obligatoire.', 'error'); return; }
    const oldId = e.currentTarget.dataset.beId;
    mutate((l) => {
      const existing = l.find((x) => x.id === oldId);
      let id = oldId || slugify(val('be-code') || title);
      if (!oldId) { let n = 2; const base = id; while (l.some((x) => x.id === id)) id = `${base}-${n++}`; }
      const item = {
        ...(existing || {}), id, code: val('be-code'), year: val('be-year'),
        title, titleEn: val('be-title-en'), summary: val('be-summary-fr'), summaryEn: val('be-summary-en'),
        skills: split(val('be-skills-fr')), skillsEn: split(val('be-skills-en')),
        icon: val('be-icon'), poster: val('be-poster'), model: val('be-model'), video: val('be-video'), pdf: val('be-pdf'),
        visible: document.getElementById('be-visible').checked
      };
      if (existing) Object.assign(existing, item); else l.push(item);
    });
    editingId = null; rerender();
    showToast('Bureau d’études enregistré.', 'success');
  });
}
