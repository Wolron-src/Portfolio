export function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function slugify(text = '') {
  return String(text)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'projet';
}

export function t(lang, fr, en) {
  if (lang === 'en' && en && String(en).trim()) return en;
  return fr || en || '';
}

export function splitParagraphs(text = '') {
  return String(text)
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
}

export function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 0.2s ease';
    setTimeout(() => el.remove(), 220);
  }, 3200);
}

export function openLightbox(src, caption = '') {
  const box = document.getElementById('lightbox');
  const img = document.getElementById('lightbox-img');
  const cap = document.getElementById('lightbox-caption');
  if (!box || !img) return;
  img.src = src;
  img.alt = caption || (document.documentElement.lang === 'en' ? 'Project image' : 'Image du projet');
  if (cap) cap.textContent = caption;
  box.classList.remove('hidden');
}

export function closeLightbox() {
  document.getElementById('lightbox')?.classList.add('hidden');
}

export function renderProjectThumb(project) {
  // Image absente (pas encore déposée) : onerror retire l'image et le bloc de remplacement s'affiche.
  const img = project.coverImage
    ? `<img src="${escapeHtml(project.coverImage)}" alt="${escapeHtml(project.title)}" loading="lazy" onerror="this.remove()" />`
    : '';
  return `${img}
    <div class="thumb-placeholder media-fallback">
      <span>${escapeHtml(project.category || '')}</span>
      <strong>${escapeHtml(project.title)}</strong>
    </div>
  `;
}

// Remplace, en anglais, chaque champ X par X+"En" lorsqu'il existe (title/titleEn, heading/headingEn...).
export function localize(node, lang) {
  if (lang !== 'en') return node;
  if (Array.isArray(node)) return node.map((n) => localize(n, lang));
  if (node && typeof node === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(node)) out[k] = localize(v, lang);
    for (const k of Object.keys(node)) {
      if (/(Fr|En)$/.test(k)) continue;
      const alt = node[k + 'En'];
      if (typeof alt === 'string' && alt.trim()) out[k] = alt;
      else if (Array.isArray(alt) && alt.length) out[k] = localize(alt, lang);
    }
    return out;
  }
  return node;
}

export const CATEGORY_EN = {
  'Logiciels': 'Software',
  'Machines': 'Machines',
  'Savoir-faire': 'Know-how',
  'Fabrication additive & électronique': 'Additive manufacturing & electronics'
};

// Numérotation des titres de section (« 01 », « 02 »…), un compteur par page.
export function sectionCounter() {
  let n = 0;
  return () => `<span class="section-num" aria-hidden="true">${String(++n).padStart(2, '0')}</span>`;
}
