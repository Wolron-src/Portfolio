import { escapeHtml, t, CATEGORY_EN, sectionCounter } from '../utils.js';

export function renderAboutView(data, lang) {
  const en = lang === 'en';
  const profile = data.profile || {};
  const projectsById = Object.fromEntries((data.projects || []).map((p) => [p.id, p]));
  const num = sectionCounter();
  const bios = en && profile.bioEn?.length ? profile.bioEn : (profile.bioFr || []);

  const skillGroups = {};
  for (const sk of (profile.skills || [])) {
    const cat = sk.category || (en ? 'Other' : 'Autres');
    if (!skillGroups[cat]) skillGroups[cat] = [];
    skillGroups[cat].push(sk);
  }
  const catLabel = (c) => (en ? (CATEGORY_EN[c] || c) : c);

  const renderTimeline = (items) => `
    <div class="timeline">
      ${(items || []).filter((i) => i.visible !== false).map((item) => {
        const linked = (item.relatedProjectIds || [])
          .map((id) => projectsById[id])
          .filter((p) => p && p.visible !== false);
        const place = item.company || item.institution || '';
        const site = /^https?:\/\//i.test(item.website || '') ? item.website : '';
        const logos = (item.logos || []).map((l) => (typeof l === 'string' ? { src: l } : (l || {}))).filter((l) => l.src);
        return `
          <article class="timeline-card${logos.length ? ' has-logos' : ''}">
            <div class="timeline-body">
              ${item.period ? `<div class="meta-line">${escapeHtml(t(lang, item.period, item.periodEn))}</div>` : ''}
              <h3>${escapeHtml(t(lang, item.title, item.titleEn))}</h3>
              <div class="timeline-place">${site
                ? `<a href="${escapeHtml(site)}" target="_blank" rel="noopener noreferrer">${escapeHtml(place)}<span class="ext-icon" aria-hidden="true"> ↗</span></a>`
                : escapeHtml(place)}</div>
              ${(t(lang, item.descriptionFr, item.descriptionEn)) ? `<p style="margin:0 0 12px;color:var(--ink-secondary);max-width:var(--measure);">${escapeHtml(t(lang, item.descriptionFr, item.descriptionEn))}</p>` : ''}
              ${linked.length ? `
                <div class="tag-row">
                  ${linked.map((p) => `<a href="#/projets/${encodeURIComponent(p.slug)}" class="tag">${en ? 'Project' : 'Projet'} : ${escapeHtml(p.title)}</a>`).join('')}
                </div>` : ''}
            </div>
            ${logos.length ? `<div class="timeline-logos">${logos.map((logo) => {
              const img = `<img src="${escapeHtml(logo.src)}" alt="${escapeHtml(en ? `${place} logo` : `Logo ${place}`)}" loading="lazy"${logo.bg === 'dark' ? ' class="logo-dark"' : ''} onerror="this.remove()" />`;
              const href = logo.href || site;
              return href
                ? `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer" title="${escapeHtml(en ? 'Visit website' : 'Voir le site')}">${img}</a>`
                : img;
            }).join('')}</div>` : ''}
          </article>`;
      }).join('')}
    </div>`;

  const soft = (profile.softSkills || []).filter((s) => s.visible !== false);
  const certs = (profile.certifications || []).filter((c) => c && c.name && c.visible !== false);

  // Chaque compétence mène à ce qui la montre : les projets qui la portent en étiquette, ou les machines de l'Atelier.
  const projectTags = new Set((data.projects || []).filter((p) => p.visible !== false).flatMap((p) => p.tags || []));
  const skillHref = (cat, name) => (projectTags.has(name) ? `#/projets?skill=${encodeURIComponent(name)}`
    : cat === 'Machines' ? '#/atelier?section=atelier-machines' : '');
  const rawBlock = (cat, list) => `
      <div class="skill-group">
        <h3>${escapeHtml(catLabel(cat))}</h3>
        ${cat === 'Savoir-faire'
          ? `<ul class="skill-list">${list.map((s) => `<li>${escapeHtml(s.name)}</li>`).join('')}</ul>`
          : `<div class="tag-row">${list.map((s) => {
              const href = skillHref(cat, s.name);
              return href ? `<a href="${href}" class="tag">${escapeHtml(s.name)}</a>` : `<span class="tag">${escapeHtml(s.name)}</span>`;
            }).join('')}</div>`}
      </div>`;

  return `
    <section class="page-header">
      <div class="container">
        <p class="page-eyebrow">${en ? 'Education · Experience' : 'Formation · Expériences'}</p>
        <h1>${en ? 'Background' : 'Parcours'}</h1>
        <p>${escapeHtml(t(lang, profile.roleFr, profile.roleEn))}, ${escapeHtml(profile.school || '')}</p>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="panel">
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;margin-bottom:14px;">
            <h2 class="panel-title">${escapeHtml(profile.name || 'Grégory Jousse')}</h2>
            <span class="meta-line">${escapeHtml(t(lang, profile.availabilityFr, profile.availabilityEn))}</span>
          </div>
          <div class="prose">${bios.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}</div>
        </div>
      </div>
    </section>

    <section class="section" id="etudes">
      <div class="container">
        <div class="section-head"><h2>${num()}${en ? 'Education' : 'Mes études'}</h2></div>
        ${renderTimeline(data.education)}
      </div>
    </section>

    <section class="section section-band" id="experiences">
      <div class="container">
        <div class="section-head"><h2>${num()}${en ? 'Experience' : 'Mes expériences'}</h2></div>
        ${renderTimeline(data.experiences)}
      </div>
    </section>

    ${soft.length ? `
    <section class="section" id="transverses">
      <div class="container">
        <div class="section-head"><h2>${num()}${en ? 'Soft skills' : 'Compétences transverses'}</h2></div>
        <div class="grid-3">
          ${soft.map((s) => `
            <div class="soft-card">
              <h3>${escapeHtml(t(lang, s.nameFr || s.name, s.nameEn))}</h3>
              ${t(lang, s.proofFr, s.proofEn) ? `<p>${escapeHtml(t(lang, s.proofFr, s.proofEn))}</p>` : ''}
              ${(s.links || []).length ? `
                <ul class="soft-links" aria-label="${en ? 'Examples in this portfolio' : 'Exemples dans ce portfolio'}">
                  ${s.links.map((l) => `<li><a href="${escapeHtml(l.href)}${l.scroll ? `?section=${encodeURIComponent(l.scroll)}` : ''}" class="text-link">${escapeHtml(l.label)} <span class="chev" aria-hidden="true"></span></a></li>`).join('')}
                </ul>` : ''}
            </div>`).join('')}
        </div>
      </div>
    </section>` : ''}

    ${certs.length ? `
    <section class="section" id="certifications">
      <div class="container">
        <div class="section-head"><h2>${num()}${en ? 'Certifications' : 'Certifications'}</h2></div>
        <ul class="cert-list">
          ${certs.map((c) => `
            <li class="cert-item">
              <span class="cert-badge" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22"><circle cx="12" cy="9" r="6" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M8.5 13.8 7 21l5-2.6 5 2.6-1.5-7.2M9.6 9l1.7 1.7 3.2-3.4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
              <div>
                <strong>${c.url ? `<a href="${escapeHtml(c.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(en ? (c.nameEn || c.name) : c.name)} <span class="chev chev-ne" aria-hidden="true"></span></a>` : escapeHtml(en ? (c.nameEn || c.name) : c.name)}</strong>
                <span class="meta-line">${[c.issuer, c.year].filter(Boolean).map(escapeHtml).join(' · ')}</span>
              </div>
            </li>`).join('')}
        </ul>
      </div>
    </section>` : ''}

    <section class="section section-band" id="competences">
      <div class="container">
        <div class="section-head">
          <h2>${num()}${en ? 'Technical skills' : 'Compétences techniques'}</h2>
          <span class="meta-line">${en ? 'Click a software to filter projects' : 'Cliquez sur un logiciel pour filtrer les projets'}</span>
        </div>
        <div class="grid-3">
          ${Object.entries(skillGroups).map(([cat, list]) => rawBlock(cat, list)).join('')}
        </div>
      </div>
    </section>

  `;
}
