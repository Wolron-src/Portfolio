// Page « Créations » : facette personnelle (figurines imprimées en résine et peintes, dessins).
// Contenu dans data/creations.json (bilingue via les champs …En). Chaque photo est optionnelle :
// tant que le fichier n'est pas déposé, onerror retire la vignette ; une section sans aucune photo
// affiche « Photos à venir » (voir .art-empty dans styles.css).
import { escapeHtml, t, splitParagraphs, sectionCounter } from '../utils.js';

// Une œuvre peut avoir plusieurs photos : la première en grand, les autres (« more ») en vignettes dessous.
function renderItem(it) {
  const label = it.title || it.caption || '';
  return `
    <figure class="art-card">
      <img src="${escapeHtml(it.image)}" alt="${escapeHtml(label)}" loading="lazy"${it.width && it.height ? ` width="${Number(it.width)}" height="${Number(it.height)}"` : ''}
        data-lightbox-src="${escapeHtml(it.image)}" data-lightbox-caption="${escapeHtml([it.title, it.caption].filter(Boolean).join(' — '))}"
        onerror="this.closest('figure').remove()" />
      ${(it.more || []).length ? `
        <div class="art-more">
          ${it.more.map((m) => `
            <img src="${escapeHtml(m.image)}" alt="${escapeHtml(m.caption || label)}" loading="lazy"${m.width && m.height ? ` width="${Number(m.width)}" height="${Number(m.height)}"` : ''}
              data-lightbox-src="${escapeHtml(m.image)}" data-lightbox-caption="${escapeHtml([it.title, m.caption].filter(Boolean).join(' — '))}"
              onerror="this.remove()" />`).join('')}
        </div>` : ''}
      ${it.title || it.caption ? `
        <figcaption>
          ${it.title ? `<strong>${escapeHtml(it.title)}</strong>` : ''}
          ${it.caption ? `<span>${escapeHtml(it.caption)}</span>` : ''}
        </figcaption>` : ''}
    </figure>`;
}

export function renderCreationsView(data, lang) {
  const en = lang === 'en';
  const c = data.creations || {};
  const sections = (c.sections || []).filter((s) => s.visible !== false);
  const num = sectionCounter();

  return `
    <section class="page-header">
      <div class="container">
        <p class="page-eyebrow">${en ? 'Creative hobbies' : 'Loisirs créatifs'}</p>
        <h1>${en ? 'Creative work' : 'Créations'}</h1>
        <p>${escapeHtml(t(lang, c.introFr, c.introEn))}</p>
      </div>
    </section>

    ${sections.map((s, i) => `
    <section class="section${i % 2 ? ' section-band' : ''}" id="creations-${escapeHtml(s.id)}">
      <div class="container">
        <div class="section-head"><h2>${num()}${escapeHtml(s.title || '')}</h2></div>
        ${s.body ? `<div class="prose art-intro">${splitParagraphs(s.body).map((p) => `<p>${escapeHtml(p)}</p>`).join('')}</div>` : ''}
        ${(s.steps || []).length ? `
          <ol class="art-steps" aria-label="${en ? 'Process' : 'Étapes'}">
            ${s.steps.map((st) => `
              <li>
                <strong>${escapeHtml(st.title || '')}</strong>
                ${st.text ? `<span>${escapeHtml(st.text)}</span>` : ''}
              </li>`).join('')}
          </ol>` : ''}
        <div class="art-grid">${(s.items || []).filter((it) => it.image && it.visible !== false).map(renderItem).join('')}</div>
        <p class="art-empty">${en ? 'Photos coming soon.' : 'Photos à venir.'}</p>
      </div>
    </section>`).join('')}
  `;
}
