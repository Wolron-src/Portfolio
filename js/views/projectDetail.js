import { renderShaft } from './shaft.js';
import { renderStewart } from './stewart.js';
import { escapeHtml, t, splitParagraphs } from '../utils.js';
import { renderCodeWindow } from '../codeBlock.js';
import { renderNotFoundView } from './notFound.js';

function renderLinks(block) {
  return (block.links || []).length ? `<p class="block-links">${block.links.map((l) => `<a class="text-link" href="${escapeHtml(l.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(l.label || l.url)} <span class="chev chev-ne" aria-hidden="true"></span></a>`).join(' · ')}</p>` : '';
}

function renderBlock(block, lang) {
  if (block.type === 'code') {
    const paragraphs = splitParagraphs(block.body || '');
    return `
      <section class="reader-section">
        <h2>${escapeHtml(block.heading || '')}</h2>
        <div class="code-split">
          <div class="prose">${paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}${renderLinks(block)}</div>
          ${renderCodeWindow(block, lang)}
        </div>
      </section>
    `;
  }
  if (block.type === 'stewart-demo') {
    const paragraphs = splitParagraphs(block.body || '');
    return `
      <section class="reader-section">
        <h2>${escapeHtml(block.heading || '')}</h2>
        <div class="prose">${paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}</div>
        ${renderStewart(lang)}
        ${renderLinks(block)}
      </section>
    `;
  }
  if (block.type === 'fao-demo') {
    const paragraphs = splitParagraphs(block.body || '');
    return `
      <section class="reader-section">
        <h2>${escapeHtml(block.heading || '')}</h2>
        <div class="prose">${paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}</div>
        <div class="fao-demo">${renderShaft(lang)}</div>
      </section>
    `;
  }
  if (block.type === 'figure') {
    const paragraphs = splitParagraphs(block.body || '');
    return `
      <section class="reader-section">
        <h2>${escapeHtml(block.heading || '')}</h2>
        ${paragraphs.length ? `<div class="prose">${paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}</div>` : ''}
        ${renderLinks(block)}
        ${block.src ? `
          <figure class="figure-block">
            <img src="${escapeHtml(block.src)}" alt="${escapeHtml(block.caption || block.heading || '')}" loading="lazy" data-lightbox-src="${escapeHtml(block.src)}" data-lightbox-caption="${escapeHtml(block.caption || '')}" onerror="this.closest('figure').remove()" />
            ${block.caption ? `<figcaption>${escapeHtml(block.caption)}</figcaption>` : ''}
          </figure>
        ` : ''}
      </section>
    `;
  }

  if (block.type === 'model3d') {
    const paragraphs = splitParagraphs(block.body || '');
    return `
      <section class="reader-section">
        <h2>${escapeHtml(block.heading || '')}</h2>
        ${paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}
        ${renderLinks(block)}
        ${/sketchfab\.com|skfb\.ly/i.test(block.src || '') ? (() => {
          const uid = (String(block.src).match(/([0-9a-f]{32})(?:[/?#]|$)/i) || [])[1];
          const open = `<a class="btn btn-secondary" href="${escapeHtml(block.src)}" target="_blank" rel="noopener noreferrer">Sketchfab <span class="chev chev-ne" aria-hidden="true"></span></a>`;
          return uid ? `
          <div class="model-wrap sketchfab-wrap">
            <iframe class="sketchfab-frame" title="${escapeHtml(block.caption || block.heading || '3D')}" src="https://sketchfab.com/models/${uid}/embed?autospin=0.4&autostart=0&ui_theme=dark" allow="autoplay; fullscreen; xr-spatial-tracking" allowfullscreen loading="lazy" referrerpolicy="no-referrer"></iframe>
            <div class="model-hint"><span>${escapeHtml(block.caption || '')}</span><span>3D · Sketchfab</span></div>
          </div>` : `<p>${open}</p>`;
        })() : block.src ? `
          <div class="model-wrap">
            <model-viewer src="${escapeHtml(block.src)}" ${block.poster ? `poster="${escapeHtml(block.poster)}"` : ''} alt="${escapeHtml(block.caption || block.heading || '3D')}" camera-controls touch-action="pan-y" auto-rotate auto-rotate-delay="4000" shadow-intensity="0.6" exposure="1" loading="lazy"></model-viewer>
            <div class="model-hint"><span>${escapeHtml(block.caption || '')}</span><span>3D · glisser / pincer</span></div>
          </div>` : ''}
      </section>`;
  }

  if (block.type === 'video') {
    const paragraphs = splitParagraphs(block.body || '');
    return `
      <section class="reader-section">
        <h2>${escapeHtml(block.heading || '')}</h2>
        ${paragraphs.length ? `<div class="prose">${paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}</div>` : ''}
        ${block.src ? `
          <figure class="figure-block">
            <video controls preload="metadata" playsinline>
              <source src="${escapeHtml(block.src)}" />
            </video>
            ${block.caption ? `<figcaption>${escapeHtml(block.caption)}</figcaption>` : ''}
          </figure>
        ` : ''}
      </section>
    `;
  }

  if (block.type === 'subproject') {
    const paragraphs = splitParagraphs(block.description || block.body || '');
    const files = block.files || [];
    return `
      <section class="reader-section">
        <div class="subproject-box">
          <h2 style="margin-top:0;">${escapeHtml(block.heading || '')}</h2>
          ${paragraphs.length ? `<div class="prose">${paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}</div>` : ''}

          ${block.videoUrl ? `
            <figure class="figure-block">
              <video controls preload="metadata" playsinline>
                <source src="${escapeHtml(block.videoUrl)}" onerror="this.closest('figure').remove()" />
              </video>
              ${block.caption ? `<figcaption>${escapeHtml(block.caption)}</figcaption>` : ''}
            </figure>
          ` : ''}

          ${block.image ? `
            <figure class="figure-block">
              <img src="${escapeHtml(block.image)}" alt="${escapeHtml(block.caption || block.heading || '')}" loading="lazy" data-lightbox-src="${escapeHtml(block.image)}" data-lightbox-caption="${escapeHtml(block.caption || '')}" onerror="this.closest('figure').remove()" />
              ${block.caption ? `<figcaption>${escapeHtml(block.caption)}</figcaption>` : ''}
            </figure>
          ` : ''}

          ${files.length ? `
            <div style="display:grid;gap:8px;margin-top:16px;">
              ${files.map((f) => `
                <div class="resource-item">
                  <div>
                    <span class="kind-pill">${escapeHtml(f.kind || 'DOC')}</span>
                    <strong>${escapeHtml(f.label)}</strong>
                  </div>
                  <a href="${escapeHtml(f.url)}" target="_blank" rel="noopener noreferrer" class="text-link">${lang === 'en' ? 'Open' : 'Ouvrir'} <span class="chev" aria-hidden="true"></span></a>
                </div>
              `).join('')}
            </div>
          ` : ''}
        </div>
      </section>
    `;
  }

  if (block.type === 'gallery') {
    const images = block.images || [];
    return `
      <section class="reader-section">
        <h2>${escapeHtml(block.heading || '')}</h2>
        <div class="grid-2">
          ${images.map((img) => `
            <figure class="figure-block" style="margin:0;">
              <img src="${escapeHtml(img.src)}" alt="${escapeHtml(img.caption || '')}" loading="lazy" data-lightbox-src="${escapeHtml(img.src)}" data-lightbox-caption="${escapeHtml(img.caption || '')}" onerror="this.closest('figure').remove()" />
              ${img.caption ? `<figcaption>${escapeHtml(img.caption)}</figcaption>` : ''}
            </figure>
          `).join('')}
        </div>
      </section>
    `;
  }

  if (block.type === 'checklist') {
    const cols = block.columns || [];
    return `
      <section class="reader-section">
        <h2>${escapeHtml(block.heading || '')}</h2>
        <div class="${cols.length > 1 ? 'grid-2' : ''}" style="display:grid;gap:16px;">
          ${cols.map((col) => `
            <div class="checklist-col">
              <h3>${escapeHtml(col.title)}</h3>
              <ul class="clean-list">
                ${(col.items || []).map((line) => `<li>${escapeHtml(line)}</li>`).join('')}
              </ul>
            </div>
          `).join('')}
        </div>
      </section>
    `;
  }

  const paragraphs = splitParagraphs(block.body || '');
  return `
    <section class="reader-section">
      <h2>${escapeHtml(block.heading || '')}</h2>
      <div class="prose">
        ${paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}
      </div>
      ${renderLinks(block)}
    </section>
  `;
}

export function renderProjectDetailView(data, lang, slug) {
  const visibleProjects = (data.projects || []).filter((p) => p.visible !== false);
  const idx = visibleProjects.findIndex((p) => p.slug === slug || p.id === slug);
  const project = idx >= 0 ? visibleProjects[idx] : null;

  if (!project) return renderNotFoundView(lang);

  const prevProject = idx > 0 ? visibleProjects[idx - 1] : null;
  const nextProject = idx < visibleProjects.length - 1 ? visibleProjects[idx + 1] : null;

  const projectsById = Object.fromEntries(visibleProjects.map((p) => [p.id, p]));
  const eduById = Object.fromEntries((data.education || []).map((e) => [e.id, e]));
  const expById = Object.fromEntries((data.experiences || []).map((e) => [e.id, e]));

  const relatedProjects = (project.relatedProjectIds || []).map((id) => projectsById[id]).filter(Boolean);
  const relatedEdu = (project.relatedEducationIds || []).map((id) => eduById[id]).filter(Boolean);
  const relatedExp = (project.relatedExperienceIds || []).map((id) => expById[id]).filter(Boolean);

  const blocks = project.blocks || project.sections || [];
  const deliverables = project.deliverables || [];

  return `
    <article class="reader has-toc">
      <aside class="reader-aside" aria-label="${lang === 'en' ? 'Table of contents' : 'Sommaire'}"><nav class="reader-toc" id="reader-toc"></nav></aside>
      <div class="reader-main">
      <a href="#/projets" class="breadcrumb"><span class="chev chev-l" aria-hidden="true"></span> ${lang === 'en' ? 'All projects' : 'Tous les projets'}</a>

      <div class="meta-line">
        ${escapeHtml(project.category || '')}${project.year ? ` · ${escapeHtml(project.year)}` : ''}${project.status ? ` · ${escapeHtml(project.status)}` : ''}
      </div>

      <h1 class="reader-title">${escapeHtml(project.title)}</h1>
      <p class="reader-lead">${escapeHtml(t(lang, project.summaryFr, project.summaryEn))}</p>

      ${(project.tags || []).length ? `
        <div class="tag-row">
          ${project.tags.map((tag) => `
            <a href="#/projets?skill=${encodeURIComponent(tag)}" class="tag">${escapeHtml(tag)}</a>
          `).join('')}
        </div>
      ` : ''}

      ${(project.specs || []).length ? `
        <div class="specs-strip">
          ${project.specs.map((sp) => `
            <div class="spec-cell">
              <small>${escapeHtml(sp.label)}</small>
              <strong>${escapeHtml(sp.value)}</strong>
            </div>
          `).join('')}
        </div>
      ` : ''}

      ${project.coverImage ? `
        <figure class="figure-block reader-cover" style="margin-top:0;">
          <img src="${escapeHtml(project.coverImage)}" fetchpriority="high" alt="${escapeHtml(project.coverCaption || project.title)}" data-lightbox-src="${escapeHtml(project.coverImage)}" data-lightbox-caption="${escapeHtml(project.coverCaption || project.title)}" onerror="this.closest('figure').remove()" />
          ${project.coverCaption ? `<figcaption>${escapeHtml(project.coverCaption)}</figcaption>` : ''}
        </figure>
      ` : ''}

      ${blocks.map((block) => renderBlock(block, lang)).join('')}

      ${deliverables.length ? `
        <section class="reader-section">
          <h2>${lang === 'en' ? 'Deliverables & External resources' : 'Livrables PDF / Fichiers & Ressources externes'}</h2>
          <div style="display:grid;gap:10px;">
            ${deliverables.map((deliv) => `
              <div class="resource-item">
                <div>
                  <span class="kind-pill">${escapeHtml(deliv.kind || (lang === 'en' ? 'LINK' : 'LIEN'))}</span>
                  <strong>${escapeHtml(deliv.label)}</strong>
                </div>
                <a href="${escapeHtml(deliv.url)}" target="_blank" rel="noopener noreferrer" class="text-link">
                  ${lang === 'en' ? 'Open' : 'Ouvrir'} <span class="chev" aria-hidden="true"></span>
                </a>
              </div>
            `).join('')}
          </div>
        </section>
      ` : ''}

      <section class="reader-section">
        <h2>${lang === 'en' ? 'Context & Similar projects' : 'Contexte & Projets similaires'}</h2>
        <div class="grid-2">
          <div class="panel">
            <h3 style="margin:0 0 10px;font-size:1rem;">${lang === 'en' ? 'Academic & professional context' : 'Cadre formatif & professionnel'}</h3>
            ${(relatedEdu.length || relatedExp.length) ? `
              <ul class="clean-list">
                ${relatedEdu.map((ed) => `
                  <li><a href="#/parcours" class="text-link">${escapeHtml(ed.title)}</a> — ${escapeHtml(ed.institution || '')} (${escapeHtml(ed.period)})</li>
                `).join('')}
                ${relatedExp.map((ex) => `
                  <li><a href="#/parcours" class="text-link">${escapeHtml(ex.title)}</a> — ${escapeHtml(ex.company || '')} (${escapeHtml(ex.period)})</li>
                `).join('')}
              </ul>
            ` : `<p style="margin:0;color:var(--ink-muted);font-size:0.9rem;">${lang === 'en' ? 'Personal initiative.' : 'Projet personnel indépendant.'}</p>`}
          </div>

          <div class="panel">
            <h3 style="margin:0 0 10px;font-size:1rem;">${lang === 'en' ? 'Similar projects' : 'Projets similaires'}</h3>
            ${relatedProjects.length ? `
              <ul class="clean-list">
                ${relatedProjects.map((rp) => `
                  <li><a href="#/projets/${encodeURIComponent(rp.slug)}" class="text-link">${escapeHtml(rp.title)}</a></li>
                `).join('')}
              </ul>
            ` : `<p style="margin:0;color:var(--ink-muted);font-size:0.9rem;">${lang === 'en' ? 'None linked.' : 'Aucun projet connexe renseigné.'}</p>`}
          </div>
        </div>
      </section>

      <div class="print-row no-print">
        <button type="button" class="link-pill" data-print>
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M7 9V3h10v6M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2M7 14h10v7H7z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>
          ${lang === 'en' ? 'Print this project / save as PDF' : 'Imprimer ce projet / enregistrer en PDF'}
        </button>
      </div>

      <nav class="prev-next" aria-label="${lang === 'en' ? 'Project navigation' : 'Navigation entre projets'}">
        <div>
          ${prevProject ? `<a href="#/projets/${encodeURIComponent(prevProject.slug)}" class="text-link"><span class="chev chev-l" aria-hidden="true"></span> ${escapeHtml(prevProject.title)}</a>` : ''}
        </div>
        <div style="text-align:right;">
          ${nextProject ? `<a href="#/projets/${encodeURIComponent(nextProject.slug)}" class="text-link">${escapeHtml(nextProject.title)} <span class="chev" aria-hidden="true"></span></a>` : ''}
        </div>
      </nav>
      </div>
    </article>
  `;
}
