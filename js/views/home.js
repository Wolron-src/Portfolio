import { escapeHtml, t, renderProjectThumb } from '../utils.js';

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
  const latestExp = (data.experiences || [])[0];
  const latestEdu = (data.education || [])[0];

  return `
    <section class="hero">
      <div class="container">
        <h1 class="hero-name">${escapeHtml(data.profile?.name || 'Grégory Jousse')}</h1>
        <div class="hero-intro">
          <div class="hero-copy">
            <h2 class="hero-title">${escapeHtml(t(lang, data.site?.heroTitle, data.site?.heroTitleEn))}</h2>
            <p class="hero-desc">${escapeHtml(t(lang, data.site?.heroDescriptionFr, data.site?.heroDescriptionEn))}</p>
            <div class="hero-actions">
              <a href="#/projets" class="btn btn-primary">${lang === 'en' ? 'See my projects' : 'Voir mes projets'}</a>
              <a href="#/parcours" class="btn btn-secondary">${lang === 'en' ? 'About me' : 'À propos de moi'}</a>
              <a href="#/contact" class="btn btn-ghost">${lang === 'en' ? 'Contact' : 'Me contacter'}</a>
            </div>
          </div>
          <figure class="hero-photo">
            <img src="${escapeHtml(data.site?.heroPhoto || 'assets/photo-profil.jpg')}" alt="${escapeHtml(data.profile?.name || 'Grégory Jousse')}" onerror="this.remove()" />
            <figcaption class="hero-photo-empty">${lang === 'en' ? 'Photo' : 'Photo'}</figcaption>
          </figure>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="section-head">
          <h2>${lang === 'en' ? 'Featured projects' : 'Sélection de projets mis en avant'}</h2>
          <a href="#/projets" class="text-link">${lang === 'en' ? 'All projects' : 'Voir tous les projets'}</a>
        </div>

        ${featured.length ? `
          <div class="carousel" id="featured-carousel" role="region" aria-roledescription="carousel" aria-label="${lang === 'en' ? 'Featured projects' : 'Projets mis en avant'}">
            <div class="carousel-viewport">
              <div class="carousel-track">
                ${featured.map((p, i) => `
                  <article class="featured-lead carousel-slide" role="group" aria-roledescription="slide" aria-label="${i + 1} / ${featured.length}">
                    <a href="#/projets/${encodeURIComponent(p.slug)}" class="project-thumb" aria-label="${escapeHtml(p.title)}">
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
            ${featured.length > 1 ? `
              <div class="carousel-controls">
                <button type="button" class="carousel-btn" data-carousel="prev" aria-label="${lang === 'en' ? 'Previous project' : 'Projet précédent'}">&#8592;</button>
                <div class="carousel-dots">
                  ${featured.map((p, i) => `<button type="button" class="carousel-dot" data-carousel-go="${i}" aria-label="${escapeHtml(p.title)}"><span class="carousel-progress"></span></button>`).join('')}
                </div>
                <button type="button" class="carousel-btn" data-carousel="next" aria-label="${lang === 'en' ? 'Next project' : 'Projet suivant'}">&#8594;</button>
                <button type="button" class="carousel-btn carousel-pause" data-carousel="toggle" aria-pressed="false" aria-label="${lang === 'en' ? 'Pause autoplay' : 'Mettre en pause le défilement'}">&#10073;&#10073;</button>
              </div>` : ''}
          </div>
        ` : ''}
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="section-head">
          <h2>${lang === 'en' ? 'Current position & Education' : 'Situation actuelle & Formation'}</h2>
          <a href="#/parcours" class="text-link">${lang === 'en' ? 'Full background' : 'Voir tout le parcours'}</a>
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

// Carrousel des projets mis en avant : défilement horizontal automatique, pause au survol / focus / hors écran.
const CAROUSEL_DELAY = 6000; // ms d'affichage par projet

export function mountFeaturedCarousel() {
  const root = document.getElementById('featured-carousel');
  if (!root) return;
  const track = root.querySelector('.carousel-track');
  const slides = [...root.querySelectorAll('.carousel-slide')];
  const dots = [...root.querySelectorAll('.carousel-dot')];
  const toggleBtn = root.querySelector('[data-carousel="toggle"]');
  const n = slides.length;
  if (n < 2) return;
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let idx = 0, timer = 0, userPaused = !!reduce, hover = false, focus = false, visible = true;

  const setInert = () => slides.forEach((s, i) => {
    const on = i === idx;
    s.toggleAttribute('inert', !on);
    s.setAttribute('aria-hidden', on ? 'false' : 'true');
  });
  const restartProgress = () => {
    dots.forEach((d, i) => {
      d.classList.toggle('is-active', i === idx);
      d.setAttribute('aria-current', i === idx ? 'true' : 'false');
      const bar = d.querySelector('.carousel-progress');
      bar.style.animation = 'none';
      void bar.offsetWidth;          // relance l'animation CSS
      bar.style.animation = '';
    });
  };
  const running = () => !userPaused && !hover && !focus && visible && !document.hidden && root.isConnected;
  const sync = () => {
    root.classList.toggle('is-paused', !running());
    clearTimeout(timer);
    if (running()) timer = setTimeout(() => go(idx + 1), CAROUSEL_DELAY);
  };
  function go(i) {
    if (!root.isConnected) { clearTimeout(timer); return; }
    idx = (i + n) % n;
    track.style.transform = `translateX(${-100 * idx}%)`;
    setInert();
    restartProgress();
    sync();
  }

  root.querySelector('[data-carousel="prev"]')?.addEventListener('click', () => go(idx - 1));
  root.querySelector('[data-carousel="next"]')?.addEventListener('click', () => go(idx + 1));
  dots.forEach((d) => d.addEventListener('click', () => go(Number(d.dataset.carouselGo))));
  toggleBtn?.addEventListener('click', () => {
    userPaused = !userPaused;
    toggleBtn.setAttribute('aria-pressed', String(userPaused));
    toggleBtn.innerHTML = userPaused ? '&#9654;' : '&#10073;&#10073;';
    restartProgress();
    sync();
  });
  if (userPaused && toggleBtn) { toggleBtn.setAttribute('aria-pressed', 'true'); toggleBtn.innerHTML = '&#9654;'; }

  const vp = root.querySelector('.carousel-viewport');
  vp.addEventListener('mouseenter', () => { hover = true; sync(); });
  vp.addEventListener('mouseleave', () => { hover = false; restartProgress(); sync(); });
  root.addEventListener('focusin', () => { focus = true; sync(); });
  root.addEventListener('focusout', (e) => { if (!root.contains(e.relatedTarget)) { focus = false; restartProgress(); sync(); } });
  root.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { go(idx - 1); e.preventDefault(); }
    if (e.key === 'ArrowRight') { go(idx + 1); e.preventDefault(); }
  });

  // Glissement au doigt / à la souris
  let x0 = null;
  vp.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') x0 = e.clientX; });
  vp.addEventListener('pointerup', (e) => {
    if (x0 === null) return;
    const dx = e.clientX - x0; x0 = null;
    if (Math.abs(dx) > 50) go(idx + (dx < 0 ? 1 : -1));
  });
  vp.addEventListener('pointercancel', () => { x0 = null; });

  const onVis = () => { if (!root.isConnected) { document.removeEventListener('visibilitychange', onVis); return; } restartProgress(); sync(); };
  document.addEventListener('visibilitychange', onVis);
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(([e]) => {
      if (!root.isConnected) { io.disconnect(); return; }
      visible = e.isIntersecting; restartProgress(); sync();
    }, { threshold: 0.35 });
    io.observe(root);
  }
  root.style.setProperty('--carousel-delay', `${CAROUSEL_DELAY}ms`);
  go(0);
}
