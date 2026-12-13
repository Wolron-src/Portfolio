import { escapeHtml, t, renderProjectThumb } from '../utils.js';

export function renderProjectsView(data, lang, query = {}) {
  const allProjects = (data.projects || []).filter((p) => p.visible !== false);
  const categories = ['Tous', ...new Set(allProjects.map((p) => p.category).filter(Boolean))];
  const allSkills = [...new Set(allProjects.flatMap((p) => p.tags || []))];

  const activeCategory = query.category || 'Tous';
  const activeSkill = query.skill || '';
  const searchTerm = (query.q || '').trim().toLowerCase();

  const filtered = allProjects.filter((p) => {
    if (activeCategory !== 'Tous' && p.category !== activeCategory) return false;
    if (activeSkill && !(p.tags || []).includes(activeSkill)) return false;
    if (searchTerm) {
      const text = [p.title, p.category, p.summaryFr, p.summaryEn, ...(p.tags || [])].join(' ').toLowerCase();
      if (!text.includes(searchTerm)) return false;
    }
    return true;
  });

  return `
    <section class="page-header">
      <div class="container">
        <p class="page-eyebrow">${lang === 'en' ? 'Technical projects' : 'Dossiers techniques'}</p>
        <h1>${lang === 'en' ? 'Projects' : 'Projets'}</h1>
        <p>
          ${lang === 'en'
            ? 'Academic engineering projects (CAD, CAM, robotics) and personal builds in additive manufacturing and mechatronics.'
            : 'Dossiers techniques académiques (CAO, FAO, robotique) et réalisations personnelles en fabrication additive et mécatronique.'}
        </p>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="filters-wrap">
          <div class="filters-top">
            <div style="flex:1;min-width:220px;">
              <input id="project-search" class="input" type="search" value="${escapeHtml(query.q || '')}" placeholder="${lang === 'en' ? 'Search a project, tool, keyword…' : 'Rechercher un projet, logiciel, machine…'}" aria-label="${lang === 'en' ? 'Search a project' : 'Rechercher un projet'}" />
            </div>
            <div style="min-width:230px;">
              <select id="project-skill-select" class="select" aria-label="${lang === 'en' ? 'Filter by skill' : 'Filtrer par compétence'}">
                <option value="">${lang === 'en' ? 'All skills' : 'Toutes les compétences'}</option>
                ${allSkills.map((sk) => `
                  <option value="${escapeHtml(sk)}" ${sk === activeSkill ? 'selected' : ''}>${escapeHtml(sk)}</option>
                `).join('')}
              </select>
            </div>
            ${(activeCategory !== 'Tous' || activeSkill || searchTerm) ? `
              <button id="reset-filters-btn" type="button" class="btn btn-ghost btn-sm">${lang === 'en' ? 'Reset' : 'Réinitialiser'}</button>
            ` : ''}
          </div>

          <div class="tag-row" role="group" aria-label="${lang === 'en' ? 'Categories' : 'Catégories'}">
            ${categories.map((cat) => `
              <button type="button" class="tag ${cat === activeCategory ? 'active' : ''}" data-filter-category="${escapeHtml(cat)}">
                ${escapeHtml(cat === 'Tous' && lang === 'en' ? 'All' : cat)}
              </button>
            `).join('')}
          </div>
        </div>

        ${filtered.length === 0 ? `
          <div class="panel" style="padding:36px;text-align:center;">
            <p style="margin:0 0 14px;color:var(--ink-secondary);">
              ${lang === 'en' ? 'No project matches your filters.' : 'Aucun projet ne correspond à ces critères.'}
            </p>
            <button id="empty-reset-btn" type="button" class="btn btn-secondary btn-sm">
              ${lang === 'en' ? 'Show all projects' : 'Afficher tous les projets'}
            </button>
          </div>
        ` : `
          <div class="grid-3">
            ${filtered.map((project) => `
              <article class="project-card">
                <a href="#/projets/${encodeURIComponent(project.slug)}" class="project-thumb" data-preview-host aria-label="${escapeHtml(project.title)}">
                  ${renderProjectThumb(project)}
                </a>
                <div class="project-card-body">
                  <div class="meta-line">${escapeHtml(project.category || '')} · ${escapeHtml(project.year || '')}</div>
                  <h3><a href="#/projets/${encodeURIComponent(project.slug)}">${escapeHtml(project.title)}</a></h3>
                  <p>${escapeHtml(t(lang, project.summaryFr, project.summaryEn))}</p>
                  <div class="tag-row">
                    ${(project.tags || []).slice(0, 3).map((tag) => `
                      <button type="button" class="tag ${tag === activeSkill ? 'active' : ''}" data-filter-skill="${escapeHtml(tag)}">${escapeHtml(tag)}</button>
                    `).join('')}
                  </div>
                  <div style="margin-top:auto;padding-top:8px;">
                    <a href="#/projets/${encodeURIComponent(project.slug)}" class="text-link">
                      ${lang === 'en' ? 'View project' : 'Consulter le dossier'} <span class="chev" aria-hidden="true"></span>
                    </a>
                  </div>
                </div>
              </article>
            `).join('')}
          </div>
        `}
      </div>
    </section>
  `;
}
