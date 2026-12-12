import { escapeHtml, t } from '../utils.js';
import { ensureModelViewer } from '../modelviewer.js';
import { navigate } from '../router.js';
import { carouselControls } from '../carousel.js';

const GLYPH = `<svg viewBox="0 0 48 48" width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
  <circle cx="24" cy="24" r="11"/><circle cx="24" cy="24" r="4"/><path d="M4 24h6M38 24h6M24 4v6M24 38v6" stroke-dasharray="4 2"/></svg>`;

export const BE_SLUG = 'bureau-detude';
export const BE_BASE = `#/projets/${BE_SLUG}`;

export function visibleBes(data) {
  return (data.bureauxEtudes || []).filter((b) => b.visible !== false);
}

const pick = (lang, fr, en) => (lang === 'en' && Array.isArray(en) && en.length ? en : (fr || []));

function iconHtml(b) {
  const src = b.icon || b.poster;
  return src ? `<img src="${escapeHtml(src)}" alt="" width="64" height="64" loading="lazy" />` : GLYPH;
}

export function renderBeView(data, lang, id, project = {}) {
  const en = lang === 'en';
  const list = visibleBes(data);
  const current = list.find((b) => b.id === id);
  return `
    <section class="page-header">
      <div class="container">
        <a href="#/projets" class="breadcrumb"><span class="chev chev-l" aria-hidden="true"></span> ${en ? 'All projects' : 'Tous les projets'}</a>
        <p class="page-eyebrow">${en ? 'CAD · Engineering design' : 'CAO · Bureaux d’études'}</p>
        <h1>${escapeHtml(project.title || (en ? 'Engineering design projects' : 'Bureaux d’études'))}</h1>
        <p>${escapeHtml(t(lang, project.summaryFr, project.summaryEn))}</p>
      </div>
    </section>
    ${list.length ? `
    <section class="section">
      <div class="container">
        ${renderBeCarousel(list, lang)}
      </div>
    </section>` : ''}
    <section class="section">
      <div class="container">
        ${list.length ? `
          <h2 class="be-rail-title">${en ? 'All engineering design projects' : 'Tous les bureaux d’études'}</h2>
          <ul class="be-rail" role="list">
            ${list.map((b) => `
              <li>
                <a class="be-icon" href="${BE_BASE}/${encodeURIComponent(b.id)}" data-be-id="${escapeHtml(b.id)}" ${current && current.id === b.id ? 'aria-current="true"' : ''}>
                  <span class="be-thumb">${iconHtml(b)}</span>
                  <span class="be-label">${escapeHtml(b.code ? `${b.code}` : '')}${b.code ? ' · ' : ''}${escapeHtml(b.title || '')}</span>
                </a>
              </li>`).join('')}
          </ul>` : `<p class="empty">${en ? 'No engineering design project published yet.' : 'Aucun bureau d’études publié pour le moment.'}</p>`}
      </div>
    </section>
    <div id="be-modal-root">${current ? renderModal(current, list, lang) : ''}</div>`;
}

// Carrousel : une diapositive par BE. Média = vidéo (rotation 3D en MP4/WebM) si renseignée, sinon l'image de présentation.
function slideMedia(b) {
  if (b.video) {
    // Vidéo pas encore déposée : onerror la retire et l'image de présentation qui suit s'affiche.
    return `<video src="${escapeHtml(b.video)}" ${b.poster ? `poster="${escapeHtml(b.poster)}"` : ''} muted loop playsinline preload="metadata" aria-label="${escapeHtml(b.title || '')}" onerror="this.remove()"></video>${
      b.poster ? `<img class="media-fallback" src="${escapeHtml(b.poster)}" alt="${escapeHtml(b.title || '')}" loading="lazy" />` : `<span class="be-slide-glyph media-fallback">${GLYPH}</span>`}`;
  }
  if (b.poster) return `<img src="${escapeHtml(b.poster)}" alt="${escapeHtml(b.title || '')}" loading="lazy" />`;
  return `<span class="be-slide-glyph">${GLYPH}</span>`;
}

function renderBeCarousel(list, lang) {
  const en = lang === 'en';
  return `
    <div class="carousel be-carousel" id="be-carousel" role="region" aria-roledescription="carousel" aria-label="${en ? 'Engineering design projects' : 'Bureaux d’études'}">
      <div class="carousel-viewport">
        <div class="carousel-track">
          ${list.map((b, i) => {
            const skills = pick(lang, b.skills, b.skillsEn).slice(0, 5);
            const summary = (b.summary || '').split(/\n{2,}/)[0] || '';
            return `
            <article class="featured-lead carousel-slide be-slide" role="group" aria-roledescription="slide" aria-label="${i + 1} / ${list.length}">
              <a class="be-slide-media" href="${BE_BASE}/${encodeURIComponent(b.id)}" aria-label="${escapeHtml(b.title || '')}">${slideMedia(b)}</a>
              <div style="display:grid;gap:12px;">
                <div class="meta-line">${escapeHtml(b.code || '')}${b.code && b.year ? ' · ' : ''}${escapeHtml(b.year || '')}</div>
                <h3><a href="${BE_BASE}/${encodeURIComponent(b.id)}">${escapeHtml(b.title || '')}</a></h3>
                ${summary ? `<p>${escapeHtml(summary)}</p>` : ''}
                ${skills.length ? `<div class="tag-row">${skills.map((s) => `<span class="tag">${escapeHtml(s)}</span>`).join('')}</div>` : ''}
                <div class="be-slide-actions">
                  <a class="btn btn-primary btn-sm" href="${BE_BASE}/${encodeURIComponent(b.id)}">${en ? 'Open the project' : 'Voir le bureau d’études'}</a>
                  ${b.pdf ? `<a class="btn btn-secondary btn-sm" href="${escapeHtml(b.pdf)}" target="_blank" rel="noopener">PDF</a>` : ''}
                </div>
              </div>
            </article>`;
          }).join('')}
        </div>
      </div>
      ${carouselControls(list.map((b) => b.title || b.code || ''), lang)}
    </div>`;
}

function viewer(b, lang) {
  const en = lang === 'en';
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const model = b.model ? `
    <model-viewer src="${escapeHtml(b.model)}" ${b.poster ? `poster="${escapeHtml(b.poster)}"` : ''} alt="${escapeHtml(b.title || '')}"
      camera-controls ${reduce ? '' : 'auto-rotate auto-rotate-delay="0" rotation-per-second="18deg"'} interaction-prompt="none"
      environment-image="neutral" shadow-intensity="0.7" exposure="1.05" touch-action="pan-y"></model-viewer>` : '';
  const video = b.video ? `
    <video src="${escapeHtml(b.video)}" ${b.poster ? `poster="${escapeHtml(b.poster)}"` : ''} muted loop playsinline controls ${reduce ? '' : 'autoplay'} preload="metadata" onerror="this.remove()"></video>${
      b.poster ? `<img class="media-fallback" src="${escapeHtml(b.poster)}" alt="${escapeHtml(b.title || '')}" loading="lazy" decoding="async" />` : `<span class="media-fallback">${en ? 'Preview coming soon' : 'Aperçu à venir'}</span>`}` : '';
  if (b.model && b.video) {
    return `
      <div class="be-tabs" role="tablist">
        <button type="button" role="tab" aria-selected="true" data-be-tab="model">3D</button>
        <button type="button" role="tab" aria-selected="false" data-be-tab="video">${en ? 'Video' : 'Vidéo'}</button>
      </div>
      <div class="be-pane" data-be-pane="model">${model}</div>
      <div class="be-pane hidden" data-be-pane="video">${video}</div>`;
  }
  if (model) return `<div class="be-pane">${model}</div>`;
  if (video) return `<div class="be-pane">${video}</div>`;
  if (b.poster) return `<div class="be-pane"><img src="${escapeHtml(b.poster)}" alt="${escapeHtml(b.title || '')}" /></div>`;
  return `<div class="be-pane be-empty">${en ? 'Preview coming soon' : 'Aperçu à venir'}</div>`;
}

function renderModal(b, list, lang) {
  const en = lang === 'en';
  const i = list.findIndex((x) => x.id === b.id);
  const prev = list[(i - 1 + list.length) % list.length];
  const next = list[(i + 1) % list.length];
  const skills = pick(lang, b.skills, b.skillsEn);
  const summary = (b.summary || '').split(/\n{2,}/).filter(Boolean);
  const chev = (d) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="${d}"/></svg>`;
  return `
    <div class="be-modal" id="be-modal" role="dialog" aria-modal="true" aria-labelledby="be-title">
      <div class="be-backdrop" data-be-close></div>
      <article class="be-card">
        <header class="be-head">
          ${b.code ? `<span class="be-code">${escapeHtml(b.code)}</span>` : ''}
          <h2 id="be-title">${escapeHtml(b.title || '')}</h2>
          <div class="be-nav">
            ${list.length > 1 ? `
              <a class="be-btn" href="${BE_BASE}/${encodeURIComponent(prev.id)}" aria-label="${en ? 'Previous project' : 'Projet précédent'}">${chev('M15 5l-7 7 7 7')}</a>
              <a class="be-btn" href="${BE_BASE}/${encodeURIComponent(next.id)}" aria-label="${en ? 'Next project' : 'Projet suivant'}">${chev('M9 5l7 7-7 7')}</a>` : ''}
            <button type="button" class="be-btn" data-be-close aria-label="${en ? 'Close' : 'Fermer'}">${chev('M6 6l12 12M18 6L6 18')}</button>
          </div>
        </header>
        <div class="be-body">
          <div class="be-view">${viewer(b, lang)}</div>
          <div class="be-info">
            ${b.year ? `<p class="meta-line">${escapeHtml(b.year)}</p>` : ''}
            ${summary.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}
            ${skills.length ? `
              <h3>${en ? 'Skills gained' : 'Compétences acquises'}</h3>
              <div class="tag-row">${skills.map((s) => `<span class="tag">${escapeHtml(s)}</span>`).join('')}</div>` : ''}
            ${b.pdf ? `
              <div class="be-actions">
                <a class="btn btn-primary" href="${escapeHtml(b.pdf)}" target="_blank" rel="noopener">${en ? 'Open the PDF' : 'Ouvrir le PDF'}</a>
                <a class="btn btn-secondary" href="${escapeHtml(b.pdf)}" download>${en ? 'Download' : 'Télécharger'}</a>
              </div>` : ''}
          </div>
        </div>
      </article>
    </div>`;
}

let keyHandler = null;

export function bindBe(route, data, lang) {
  document.body.classList.remove('modal-open');
  if (keyHandler) { document.removeEventListener('keydown', keyHandler); keyHandler = null; }
  const modal = document.getElementById('be-modal');
  if (!modal) return;

  document.body.classList.add('modal-open');
  const b = visibleBes(data).find((x) => x.id === route.params.id);
  if (b?.model) ensureModelViewer().catch(() => {});

  const close = () => navigate(`/projets/${BE_SLUG}`);
  modal.querySelectorAll('[data-be-close]').forEach((el) => el.addEventListener('click', close));
  modal.querySelectorAll('[data-be-tab]').forEach((tab) => {
    tab.addEventListener('click', () => {
      modal.querySelectorAll('[data-be-tab]').forEach((x) => x.setAttribute('aria-selected', String(x === tab)));
      modal.querySelectorAll('[data-be-pane]').forEach((p) => p.classList.toggle('hidden', p.dataset.bePane !== tab.dataset.beTab));
      modal.querySelector('video')?.[tab.dataset.beTab === 'video' ? 'play' : 'pause']?.();
    });
  });

  const focusables = () => [...modal.querySelectorAll('a[href], button, [tabindex="0"], video[controls]')].filter((el) => !el.closest('.hidden'));
  modal.querySelector('.be-btn[data-be-close]')?.focus();
  keyHandler = (e) => {
    if (e.key === 'Escape') { close(); return; }
    if (e.key === 'Tab') {
      const f = focusables();
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { last.focus(); e.preventDefault(); }
      else if (!e.shiftKey && document.activeElement === last) { first.focus(); e.preventDefault(); }
    }
  };
  document.addEventListener('keydown', keyHandler);
}
