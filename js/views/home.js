import { escapeHtml, t, renderProjectThumb, sectionCounter } from '../utils.js';
import { mountCarousel, carouselControls } from '../carousel.js';

function getFeaturedProjects(data) {
  const visible = (data.projects || []).filter((p) => p.visible !== false);
  const byId = Object.fromEntries(visible.map((p) => [p.id, p]));
  const ids = Array.isArray(data.site?.featuredIds) ? data.site.featuredIds : [];
  const chosen = ids.map((id) => byId[id]).filter(Boolean);
  for (const p of visible) {
    if (chosen.length >= 5) break;
    if (!chosen.some((x) => x.id === p.id)) chosen.push(p);
  }
  return chosen.slice(0, 6);
}

export function renderHomeView(data, lang) {
  const featured = getFeaturedProjects(data);
  const num = sectionCounter();
  const latestExp = (data.experiences || [])[0];
  const latestEdu = (data.education || [])[0];

  return `
    <section class="hero">
      <div class="container">
        <div class="hero-intro">
          <div class="hero-main">
          ${data.profile?.availabilityFr ? `<p class="hero-status"><span class="status-dot" aria-hidden="true"></span>${escapeHtml(t(lang, data.profile.availabilityFr, data.profile.availabilityEn))}</p>` : ''}
          <h1 class="hero-name">${escapeHtml(data.profile?.name || 'Grégory Jousse')}</h1>
          <div class="hero-copy">
            <h2 class="hero-title">${escapeHtml(t(lang, data.site?.heroTitle, data.site?.heroTitleEn))}</h2>
            <p class="hero-desc">${escapeHtml(t(lang, data.site?.heroDescriptionFr, data.site?.heroDescriptionEn))}</p>
            <div class="hero-actions">
              <a href="#/projets" class="btn btn-primary">${lang === 'en' ? 'See my projects' : 'Voir mes projets'}</a>
              <a href="#/parcours" class="btn btn-secondary">${lang === 'en' ? 'My background' : 'Mon parcours'}</a>
              <a href="assets/cv/CV-Gregory-Jousse.pdf" class="btn btn-ghost" data-cv target="_blank" rel="noopener">${lang === 'en' ? 'Résumé (PDF)' : 'Mon CV (PDF)'}</a>
              <a href="#/contact" class="btn btn-ghost">${lang === 'en' ? 'Contact' : 'Me contacter'}</a>
            </div>
          </div>
          </div>
          <figure class="hero-photo">
            <img src="${escapeHtml(data.site?.heroPhoto || 'assets/photo-profil.jpg')}" alt="${escapeHtml(data.profile?.name || 'Grégory Jousse')}" fetchpriority="high" decoding="async" onerror="this.closest('figure').remove()" />
          </figure>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        ${data.site?.nowFr ? `
          <a class="now-strip" href="${escapeHtml(data.site.nowLink || '#/projets')}">
            <span class="now-label"><span class="now-pulse" aria-hidden="true"></span>${lang === 'en' ? 'Right now' : 'En ce moment'}</span>
            <span class="now-text">${escapeHtml(t(lang, data.site.nowFr, data.site.nowEn))}</span>
            <svg class="pill-arrow" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M3 8h9M8.5 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </a>` : ''}
        <div class="section-head">
          <h2>${num()}${lang === 'en' ? 'Featured projects' : 'Projets mis en avant'}</h2>
          <a href="#/projets" class="link-pill">${lang === 'en' ? 'All projects' : 'Voir tous les projets'}<svg class="pill-arrow" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M3 8h9M8.5 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></a>
        </div>

        ${featured.length ? `
          <div class="carousel" id="featured-carousel" role="region" aria-roledescription="carousel" aria-label="${lang === 'en' ? 'Featured projects' : 'Projets mis en avant'}">
            <div class="carousel-viewport">
              <div class="carousel-track">
                ${featured.map((p, i) => `
                  <article class="featured-lead carousel-slide" role="group" aria-roledescription="slide" aria-label="${i + 1} / ${featured.length}">
                    <a href="#/projets/${encodeURIComponent(p.slug)}" class="project-thumb" data-preview-host aria-label="${escapeHtml(p.title)}">
                      ${renderProjectThumb(p)}
                    </a>
                    <div style="display:grid;gap:12px;">
                      <div class="meta-line">${escapeHtml(p.category || '')} · ${escapeHtml(p.year || '')}</div>
                      <h3><a href="#/projets/${encodeURIComponent(p.slug)}">${escapeHtml(p.title)}</a></h3>
                      <p>${escapeHtml(t(lang, p.summaryFr, p.summaryEn))}</p>
                      <div class="tag-row">
                        ${(p.tags || []).slice(0, 4).map((tag) => `
                          <a href="#/projets?skill=${encodeURIComponent(tag)}" class="tag">${escapeHtml(tag)}</a>
                        `).join('')}
                      </div>
                      <div>
                        <a href="#/projets/${encodeURIComponent(p.slug)}" class="text-link">
                          ${lang === 'en' ? 'Read dossier' : 'Consulter le dossier'}
                        </a>
                      </div>
                    </div>
                  </article>
                `).join('')}
              </div>
            </div>
            ${carouselControls(featured.map((p) => p.title), lang)}
          </div>
        ` : ''}
      </div>
    </section>

    <section class="section section-band">
      <div class="container">
        <div class="section-head">
          <h2>${num()}${lang === 'en' ? 'Current position & Education' : 'Situation actuelle & Formation'}</h2>
          <a href="#/parcours" class="link-pill">${lang === 'en' ? 'Full background' : 'Voir tout le parcours'}<svg class="pill-arrow" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M3 8h9M8.5 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></a>
        </div>

        <div class="grid-2">
          ${latestExp ? `
            <div class="panel">
              <div class="meta-line">${escapeHtml(latestExp.period)}</div>
              <h3 style="margin:6px 0 4px;font-size:1.12rem;">${escapeHtml(latestExp.title)}</h3>
              <div style="font-size:0.92rem;font-weight:500;color:var(--ink-secondary);margin-bottom:8px;">${escapeHtml(latestExp.company || '')}</div>
              <p style="margin:0;color:var(--ink-secondary);font-size:0.94rem;">${escapeHtml(t(lang, latestExp.descriptionFr, latestExp.descriptionEn))}</p>
            </div>
          ` : ''}

          ${latestEdu ? `
            <div class="panel">
              <div class="meta-line">${escapeHtml(latestEdu.period)}</div>
              <h3 style="margin:6px 0 4px;font-size:1.12rem;">${escapeHtml(latestEdu.title)}</h3>
              <div style="font-size:0.92rem;font-weight:500;color:var(--ink-secondary);margin-bottom:8px;">${escapeHtml(latestEdu.institution || '')}</div>
              <p style="margin:0;color:var(--ink-secondary);font-size:0.94rem;">${escapeHtml(t(lang, latestEdu.descriptionFr, latestEdu.descriptionEn))}</p>
            </div>
          ` : ''}
        </div>
      </div>
    </section>
  `;
}

// Carrousel des projets mis en avant (logique partagée dans ../carousel.js)
export function mountFeaturedCarousel() {
  mountCarousel(document.getElementById('featured-carousel'), { delay: FEATURED_DELAY });
}

const FEATURED_DELAY = 3000; // ms par projet dans le carrousel de l'accueil
