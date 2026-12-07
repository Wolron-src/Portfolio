// Page « Atelier » : machines (et leur DCN), savoir-faire au pied de la machine, pièces usinées.
// Contenu dans data/atelier.json (bilingue via les champs …En).
import { escapeHtml, t, splitParagraphs, sectionCounter } from '../utils.js';

const GLYPH = `<svg viewBox="0 0 48 48" width="44" height="44" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
  <rect x="8" y="8" width="32" height="26" rx="2"/><path d="M14 40h20M24 34v6M16 16h10M16 22h16"/></svg>`;

const METRO_GLYPH = `<svg viewBox="0 0 48 48" width="44" height="44" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
  <path d="M6 38h36M10 38V30h28v8"/><circle cx="30" cy="16" r="7"/><path d="M30 23v7M30 16l3-3"/></svg>`;

// Pictogramme affiché tant que la photo n'est pas déposée (masqué en CSS dès qu'une image le précède).
const glyph = (svg) => `<span class="media-fallback">${svg}</span>`;

export function renderAtelierView(data, lang) {
  const en = lang === 'en';
  const a = data.atelier || {};
  const machines = (a.machines || []).filter((m) => m.visible !== false);
  const skills = (a.skills || []).filter((s) => s.visible !== false);
  const parts = (a.parts || []).filter((p) => p.visible !== false);
  const metro = a.metrology;
  const metroList = (metro && metro.equipment) || [];
  const num = sectionCounter();
  const stats = [
    [machines.length, en ? 'CNC machines' : 'machines CN'],
    [metroList.length, en ? 'metrology tools' : 'moyens de métrologie'],
    [skills.length, en ? 'hands-on skills' : 'savoir-faire'],
  ].filter(([v]) => v);

  return `
    <section class="page-header">
      <div class="container">
        <p class="page-eyebrow">${en ? 'Machining · Metrology' : 'Usinage · Métrologie'}</p>
        <h1>${en ? 'Workshop' : 'Atelier'}</h1>
        <p>${escapeHtml(t(lang, a.introFr, a.introEn))}</p>
        ${stats.length ? `<dl class="page-stats">${stats.map(([v, l]) => `<div><dt>${l}</dt><dd data-count="${v}">${v}</dd></div>`).join('')}</dl>` : ''}
        <nav class="atelier-toc" id="atelier-toc" aria-label="${en ? 'On this page' : 'Sur cette page'}">
          ${machines.length ? `<a href="#/atelier" data-scroll="atelier-machines" class="tag">${en ? 'Machines' : 'Machines'}</a>` : ''}
          ${metro && (metro.equipment || []).length ? `<a href="#/atelier" data-scroll="atelier-metrologie" class="tag">${en ? 'Metrology' : 'Métrologie'}</a>` : ''}
          ${skills.map((s) => `<a href="#/atelier" data-scroll="atelier-${escapeHtml(s.id)}" class="tag">${escapeHtml(s.title)}</a>`).join('')}
          ${a.level ? `<a href="#/atelier" data-scroll="atelier-niveau" class="tag">${escapeHtml(a.level.title || '')}</a>` : ''}
          <a href="#/atelier" data-scroll="atelier-pieces" class="tag">${en ? 'Parts produced' : 'Pièces produites'}</a>
        </nav>
      </div>
    </section>

    ${machines.length ? `
    <section class="section" id="atelier-machines">
      <div class="container">
        <div class="section-head"><h2>${num()}${en ? 'The machines' : 'Les machines'}</h2></div>
        <div class="grid-3">
          ${machines.map((m) => `
            <article class="machine-card">
              <div class="machine-media">${m.image ? `<img src="${escapeHtml(m.image)}" alt="${escapeHtml(m.name)}" loading="lazy" data-lightbox-src="${escapeHtml(m.image)}" data-lightbox-caption="${escapeHtml(m.name)}" onerror="this.remove()" />` : ''}${glyph(GLYPH)}</div>
              <div class="machine-body">
                ${m.type ? `<div class="meta-line">${escapeHtml(m.type)}</div>` : ''}
                <h3>${escapeHtml(m.name)}</h3>
                <dl class="machine-specs">
                  ${m.dcn ? `<div><dt>${en ? 'CNC control' : 'DCN'}</dt><dd>${escapeHtml(m.dcn)}</dd></div>` : ''}
                  ${m.axes ? `<div><dt>${en ? 'Axes' : 'Axes'}</dt><dd>${escapeHtml(m.axes)}</dd></div>` : ''}
                </dl>
                ${m.description ? `<p>${escapeHtml(m.description)}</p>` : ''}
              </div>
            </article>`).join('')}
        </div>
      </div>
    </section>` : ''}

    ${metroList.length ? `
    <section class="section section-band" id="atelier-metrologie">
      <div class="container">
        <div class="section-head"><h2>${num()}${escapeHtml(metro.title || '')}</h2></div>
        ${metro.intro ? `<p class="atelier-level-intro">${escapeHtml(metro.intro)}</p>` : ''}
        <div class="grid-3">
          ${metro.equipment.map((m) => `
            <article class="machine-card">
              <div class="machine-media">${m.image ? `<img src="${escapeHtml(m.image)}" alt="${escapeHtml(m.name)}" loading="lazy" data-lightbox-src="${escapeHtml(m.image)}" data-lightbox-caption="${escapeHtml(m.name)}" onerror="this.remove()" />` : ''}${glyph(METRO_GLYPH)}</div>
              <div class="machine-body">
                <h3>${escapeHtml(m.name)}${m.count ? ` <span class="machine-count">${escapeHtml(m.count)}</span>` : ''}</h3>
                ${m.description ? `<p>${escapeHtml(m.description)}</p>` : ''}
              </div>
            </article>`).join('')}
        </div>
      </div>
    </section>` : ''}

    ${skills.length ? `
    <section class="section" id="atelier-savoir-faire">
      <div class="container">
        <div class="section-head"><h2>${num()}${en ? 'Hands-on skills' : 'Savoir-faire'}</h2></div>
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
      </div>
    </section>` : ''}

    ${a.level ? `
    <section class="section section-band" id="atelier-niveau">
      <div class="container">
        <div class="section-head"><h2>${num()}${escapeHtml(a.level.title || '')}</h2></div>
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
      </div>
    </section>` : ''}

    <section class="section" id="atelier-pieces">
      <div class="container">
        <div class="section-head"><h2>${num()}${en ? 'Parts produced' : 'Pièces produites'}</h2></div>
        <p class="atelier-parts-intro">${en
          ? 'Parts I machined myself on machine tools (turning, milling), from the drawing to the finished part. My 3D-printed pieces are a hobby and are shown separately, under <a href="#/creations" class="text-link">Creations</a>.'
          : 'Des pièces que j’ai usinées moi-même sur machines-outils (tournage, fraisage), du plan à la pièce finie. Mes impressions 3D relèvent du loisir et sont présentées à part, dans <a href="#/creations" class="text-link">Créations</a>.'}</p>
        ${parts.length ? `
        <div class="grid-3">
          ${parts.map((p) => `
            <article class="machine-card">
              <div class="machine-media">${p.image ? `<img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" loading="lazy" data-lightbox-src="${escapeHtml(p.image)}" data-lightbox-caption="${escapeHtml(p.name)}" onerror="this.remove()" />` : ''}${glyph(GLYPH)}</div>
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
      </div>
    </section>
  `;
}

// Liens du sommaire : défilement vers la section sans changer de route,
// et repérage de la section en cours de lecture (classe is-current, mise en forme dans la nouvelle version).
let spy;
export function bindAtelier() {
  const links = [...document.querySelectorAll('#atelier-toc [data-scroll]')];
  links.forEach((el) => el.addEventListener('click', (e) => {
    e.preventDefault();
    document.getElementById(el.dataset.scroll)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }));
  spy?.disconnect();
  if (!('IntersectionObserver' in window) || !links.length) return;
  const targets = links.map((l) => document.getElementById(l.dataset.scroll)).filter(Boolean);
  spy = new IntersectionObserver((entries) => {
    const visible = entries.filter((en) => en.isIntersecting).map((en) => en.target.id);
    if (!visible.length) return;
    links.forEach((l) => l.classList.toggle('is-current', l.dataset.scroll === visible[0]));
  }, { rootMargin: '-35% 0px -60% 0px' });
  targets.forEach((tg) => spy.observe(tg));
}
