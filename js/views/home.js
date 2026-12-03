import { escapeHtml, t, renderProjectThumb } from '../utils.js';

function getFeaturedProjects(data) {
  const visible = (data.projects || []).filter((p) => p.visible !== false);
  const byId = Object.fromEntries(visible.map((p) => [p.id, p]));
  const ids = Array.isArray(data.site?.featuredIds) ? data.site.featuredIds : [];
  const chosen = ids.map((id) => byId[id]).filter(Boolean);
  for (const p of visible) {
    if (chosen.length >= 3) break;
    if (!chosen.some((x) => x.id === p.id)) chosen.push(p);
  }
  return chosen.slice(0, 3);
}

export function renderHomeView(data, lang) {
  const featured = getFeaturedProjects(data);
  const lead = featured[0];
  const secondary = featured.slice(1, 3);
  const latestExp = (data.experiences || [])[0];
  const latestEdu = (data.education || [])[0];

  return `
    <section class="hero">
      <div class="container">
        <p class="hero-eyebrow">${escapeHtml(data.site?.heroEyebrow || '')}</p>
        <h1>${escapeHtml(data.site?.heroTitle || data.site?.brand || 'Grégory Jousse')}</h1>
        <p class="hero-desc">${escapeHtml(t(lang, data.site?.heroDescriptionFr, data.site?.heroDescriptionEn))}</p>
        <div class="hero-actions">
          <a href="#/projets" class="btn btn-primary">${lang === 'en' ? 'View projects' : 'Découvrir les projets'}</a>
          <a href="#/parcours" class="btn btn-secondary">${lang === 'en' ? 'Background & CV' : 'Parcours & Compétences'}</a>
          <a href="#/contact" class="btn btn-ghost">${lang === 'en' ? 'Contact' : 'Me contacter'}</a>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="section-head">
          <h2>${lang === 'en' ? 'Featured projects' : 'Sélection de projets mis en avant'}</h2>
          <a href="#/projets" class="text-link">${lang === 'en' ? 'All projects' : 'Voir tous les projets'} &rarr;</a>
        </div>

        ${lead ? `
          <article class="featured-lead">
            <a href="#/projets/${encodeURIComponent(lead.slug)}" class="project-thumb" aria-label="${escapeHtml(lead.title)}">
              ${renderProjectThumb(lead)}
            </a>
            <div style="display:grid;gap:12px;">
              <div class="meta-line">${escapeHtml(lead.category || '')} · ${escapeHtml(lead.year || '')}</div>
              <h3><a href="#/projets/${encodeURIComponent(lead.slug)}">${escapeHtml(lead.title)}</a></h3>
              <p>${escapeHtml(t(lang, lead.summaryFr, lead.summaryEn))}</p>
              <div class="tag-row">
                ${(lead.tags || []).slice(0, 4).map((tag) => `
                  <a href="#/projets?skill=${encodeURIComponent(tag)}" class="tag">${escapeHtml(tag)}</a>
                `).join('')}
              </div>
              <div>
                <a href="#/projets/${encodeURIComponent(lead.slug)}" class="text-link">
                  ${lang === 'en' ? 'Read dossier' : 'Consulter le dossier'} &rarr;
                </a>
              </div>
            </div>
          </article>
        ` : ''}

        ${secondary.length ? `
          <div class="featured-subgrid">
            ${secondary.map((project) => `
              <article class="project-card">
                <a href="#/projets/${encodeURIComponent(project.slug)}" class="project-thumb" aria-label="${escapeHtml(project.title)}">
                  ${renderProjectThumb(project)}
                </a>
                <div class="project-card-body">
                  <div class="meta-line">${escapeHtml(project.category || '')} · ${escapeHtml(project.year || '')}</div>
                  <h3><a href="#/projets/${encodeURIComponent(project.slug)}">${escapeHtml(project.title)}</a></h3>
                  <p>${escapeHtml(t(lang, project.summaryFr, project.summaryEn))}</p>
                  <div style="margin-top:auto;padding-top:6px;">
                    <a href="#/projets/${encodeURIComponent(project.slug)}" class="text-link">
                      ${lang === 'en' ? 'Open dossier' : 'Consulter le dossier'} &rarr;
                    </a>
                  </div>
                </div>
              </article>
            `).join('')}
          </div>
        ` : ''}
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="section-head">
          <h2>${lang === 'en' ? 'Current position & Education' : 'Situation actuelle & Formation'}</h2>
          <a href="#/parcours" class="text-link">${lang === 'en' ? 'Full background' : 'Voir tout le parcours'} &rarr;</a>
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
