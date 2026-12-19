// Page « Atelier » : machines (et leur DCN), savoir-faire au pied de la machine, pièces usinées.
// Contenu dans data/atelier.json (bilingue via les champs …En).
import { escapeHtml, t, splitParagraphs } from '../utils.js';

const GLYPH = `<svg viewBox="0 0 48 48" width="44" height="44" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
  <rect x="8" y="8" width="32" height="26" rx="2"/><path d="M14 40h20M24 34v6M16 16h10M16 22h16"/></svg>`;

const METRO_GLYPH = `<svg viewBox="0 0 48 48" width="44" height="44" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
  <path d="M6 38h36M10 38V30h28v8"/><circle cx="30" cy="16" r="7"/><path d="M30 23v7M30 16l3-3"/></svg>`;

// Pictogramme affiché tant que la photo n'est pas déposée (masqué en CSS dès qu'une image le précède).
const glyph = (svg) => `<span class="media-fallback">${svg}</span>`;

// Photo principale d'une carte ; les autres (« more ») en vignettes dessous, comme dans Créations.
const photo = (src, label) => `<img src="${escapeHtml(src)}" alt="${escapeHtml(label)}" loading="lazy" data-lightbox-src="${escapeHtml(src)}" data-lightbox-caption="${escapeHtml(label)}" onerror="this.remove()" />`;
const photos = (m, svg) => `<div class="machine-media">${m.image ? photo(m.image, m.name) : ''}${glyph(svg)}</div>
              ${(m.more || []).length ? `<div class="art-more">${m.more.map((x) => photo(x.image, [m.name, x.caption].filter(Boolean).join(', '))).join('')}</div>` : ''}`;

// Section de cartes simples (tôlerie, métrologie) : { title, intro, equipment[] }.
const equipmentSection = (id, group, svg) => (group?.equipment?.length ? `
    <section class="reader-section" id="${id}">
        <h2>${escapeHtml(group.title || '')}</h2>
        ${group.intro ? `<p class="atelier-level-intro">${escapeHtml(group.intro)}</p>` : ''}
        <div class="grid-3">
          ${group.equipment.map((m) => `
            <article class="machine-card">
              ${photos(m, svg)}
              <div class="machine-body">
                <h3>${escapeHtml(m.name)}${m.count ? ` <span class="machine-count">${escapeHtml(m.count)}</span>` : ''}</h3>
                ${m.description ? `<p>${escapeHtml(m.description)}</p>` : ''}
              </div>
            </article>`).join('')}
        </div>
    </section>` : '');

export function renderAtelierView(data, lang) {
  const en = lang === 'en';
  const a = data.atelier || {};
  const machines = (a.machines || []).filter((m) => m.visible !== false);
  const skills = (a.skills || []).filter((s) => s.visible !== false);
  const parts = (a.parts || []).filter((p) => p.visible !== false);

  return `
    <article class="reader has-toc">
      <aside class="reader-aside" aria-label="${en ? 'Table of contents' : 'Sommaire'}"><nav class="reader-toc" id="reader-toc"></nav></aside>
      <div class="reader-main">
      <div class="meta-line">${en ? 'Machining · Metrology' : 'Usinage · Métrologie'}</div>
      <h1 class="reader-title">${en ? 'Workshop' : 'Atelier'}</h1>
      <p class="reader-lead">${escapeHtml(t(lang, a.introFr, a.introEn))}</p>

    ${[
      ['atelier-machines', en ? 'Milling machines' : 'Les fraiseuses', machines.filter((m) => m.family !== 'tour')],
      ['atelier-tours', en ? 'Lathes' : 'Les tours', machines.filter((m) => m.family === 'tour')]
    ].map(([id, title, list]) => (list.length ? `
    <section class="reader-section" id="${id}">
        <h2>${title}</h2>
        <div class="grid-3">
          ${list.map((m) => `
            <article class="machine-card">
              ${photos(m, GLYPH)}
              <div class="machine-body">
                ${m.type ? `<div class="meta-line">${escapeHtml(m.type)}</div>` : ''}
                <h3>${escapeHtml(m.name)}${m.count ? ` <span class="machine-count">${escapeHtml(m.count)}</span>` : ''}</h3>
                <dl class="machine-specs">
                  ${m.dcn ? `<div><dt>${en ? 'CNC control' : 'DCN'}</dt><dd>${escapeHtml(m.dcn)}</dd></div>` : ''}
                  ${m.axes ? `<div><dt>${en ? 'Axes' : 'Axes'}</dt><dd>${escapeHtml(m.axes)}</dd></div>` : ''}
                </dl>
                ${m.description ? `<p>${escapeHtml(m.description)}</p>` : ''}
                ${/^https?:\/\//i.test(m.url || '') ? `<a href="${escapeHtml(m.url)}" class="text-link machine-link" target="_blank" rel="noopener noreferrer">${en ? 'Manufacturer website' : 'Site du fabricant'}<span class="chev chev-ne" aria-hidden="true"></span></a>` : ''}
              </div>
            </article>`).join('')}
        </div>
    </section>` : '')).join('')}

    ${equipmentSection('atelier-tolerie', a.forming, GLYPH)}

    ${equipmentSection('atelier-metrologie', a.metrology, METRO_GLYPH)}

    ${skills.length ? `
    <section class="reader-section" id="atelier-savoir-faire">
        <h2>${en ? 'Hands-on skills' : 'Savoir-faire'}</h2>
        <div class="atelier-skills">
          ${skills.map((s, i) => `
            <article class="atelier-skill" id="atelier-${escapeHtml(s.id)}">
              <div class="atelier-skill-num">${String(i + 1).padStart(2, '0')}</div>
              <div class="atelier-skill-body">
                <h3>${escapeHtml(s.title)}</h3>
                <div class="prose">${splitParagraphs(s.body || '').map((p) => `<p>${escapeHtml(p)}</p>`).join('')}</div>
                ${(s.items || []).length ? `<ul class="skill-list">${s.items.map((it) => `<li>${escapeHtml(it)}</li>`).join('')}</ul>` : ''}
                ${s.example ? `<div class="atelier-example"><strong>${en ? 'In practice' : 'En pratique'}</strong><p>${escapeHtml(s.example)}</p></div>` : ''}
              </div>
            </article>`).join('')}
        </div>
    </section>` : ''}

    ${a.level ? `
    <section class="reader-section" id="atelier-niveau">
        <h2>${escapeHtml(a.level.title || '')}</h2>
        ${a.level.intro ? `<p class="atelier-level-intro">${escapeHtml(a.level.intro)}</p>` : ''}
        <div class="grid-2">
          <div class="panel atelier-level atelier-level-can">
            <h3>${en ? 'What I do on my own' : 'Ce que je fais en autonomie'}</h3>
            <ul class="skill-list">${(a.level.can || []).map((x) => `<li>${escapeHtml(x)}</li>`).join('')}</ul>
          </div>
          <div class="panel atelier-level atelier-level-cannot">
            <h3>${en ? 'What I cannot do yet' : 'Ce que je ne sais pas encore faire'}</h3>
            <ul class="skill-list">${(a.level.cannot || []).map((x) => `<li>${escapeHtml(x)}</li>`).join('')}</ul>
          </div>
        </div>
        ${a.level.goal ? `<p class="atelier-goal">${escapeHtml(a.level.goal)}</p>` : ''}
    </section>` : ''}

    <section class="reader-section" id="atelier-pieces">
        <h2>${en ? 'Parts produced' : 'Pièces produites'}</h2>
        <p class="atelier-parts-intro">${en
          ? 'Parts I machined myself on machine tools (turning, milling), from the drawing to the finished part. My 3D-printed pieces are a hobby and are shown separately, under <a href="#/creations" class="text-link">Creations</a>.'
          : 'Des pièces que j’ai usinées moi-même sur machines-outils (tournage, fraisage), du plan à la pièce finie. Mes impressions 3D relèvent du loisir et sont présentées à part, dans <a href="#/creations" class="text-link">Créations</a>.'}</p>
        ${parts.length ? `
        <div class="grid-3">
          ${parts.map((p) => `
            <article class="machine-card">
              ${photos(p, GLYPH)}
              <div class="machine-body">
                ${p.machine ? `<div class="meta-line">${escapeHtml(p.machine)}</div>` : ''}
                <h3>${escapeHtml(p.name)}</h3>
                <dl class="machine-specs">
                  ${p.material ? `<div><dt>${en ? 'Material' : 'Matière'}</dt><dd>${escapeHtml(p.material)}</dd></div>` : ''}
                  ${p.tolerance ? `<div><dt>${en ? 'Tolerances' : 'Tolérances'}</dt><dd>${escapeHtml(p.tolerance)}</dd></div>` : ''}
                </dl>
                ${p.description ? `<p>${escapeHtml(p.description)}</p>` : ''}
                ${(p.operations || []).length ? `<div class="tag-row">${p.operations.map((o) => `<span class="tag">${escapeHtml(o)}</span>`).join('')}</div>` : ''}
              </div>
            </article>`).join('')}
        </div>` : `
        <div class="parts-empty">
          <span class="media-fallback-static" aria-hidden="true">${GLYPH}</span>
          <div>
            <strong>${en ? 'Photos coming soon' : 'Photos à venir'}</strong>
            <p>${en ? 'Photos of the parts I have machined, with material, tolerances and operations, will be added here.' : 'Les photos des pièces que j’ai usinées, avec la matière, les tolérances et les opérations réalisées, seront ajoutées ici.'}</p>
          </div>
        </div>`}
    </section>
      </div>
    </article>
  `;
}
