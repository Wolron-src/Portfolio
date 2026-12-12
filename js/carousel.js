// Carrousel horizontal réutilisable (accueil, bureaux d'études) :
// flèches centrées verticalement sur les côtés du cadre, indicateurs et pause centrés en bas du cadre ;
// défilement automatique, pause au survol / focus / hors écran / onglet caché, flèches, points, glisser au doigt.
// Les vidéos éventuelles des diapositives ne jouent que sur la diapositive visible.
import { escapeHtml } from './utils.js';

export const CAROUSEL_DELAY = 6000; // ms d'affichage par diapositive

export function carouselControls(titles, lang) {
  if (titles.length < 2) return '';
  const en = lang === 'en';
  return `
    <div class="carousel-controls">
      <button type="button" class="carousel-btn carousel-arrow carousel-prev" data-carousel="prev" aria-label="${en ? 'Previous' : 'Précédent'}"><span class="chev chev-l" aria-hidden="true"></span></button>
      <button type="button" class="carousel-btn carousel-arrow carousel-next" data-carousel="next" aria-label="${en ? 'Next' : 'Suivant'}"><span class="chev" aria-hidden="true"></span></button>
      <div class="carousel-bar">
        <div class="carousel-dots">
          ${titles.map((title, i) => `<button type="button" class="carousel-dot" data-carousel-go="${i}" aria-label="${escapeHtml(title)}"><span class="carousel-progress"></span></button>`).join('')}
        </div>
        <button type="button" class="carousel-btn carousel-pause" data-carousel="toggle" aria-pressed="false" aria-label="${en ? 'Pause autoplay' : 'Mettre en pause le défilement'}">&#10073;&#10073;</button>
      </div>
    </div>`;
}

export function mountCarousel(root, { delay = CAROUSEL_DELAY, startPaused = false } = {}) {
  if (!root) return;
  const track = root.querySelector('.carousel-track');
  const slides = [...root.querySelectorAll('.carousel-slide')];
  const dots = [...root.querySelectorAll('.carousel-dot')];
  const toggleBtn = root.querySelector('[data-carousel="toggle"]');
  const n = slides.length;
  if (n < 2) return;
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const syncVideos = () => slides.forEach((s, i) => s.querySelectorAll('video').forEach((v) => {
    if (i === idx && !reduce) v.play?.()?.catch?.(() => {}); else v.pause?.();
  }));
  let idx = 0, timer = 0, userPaused = !!reduce || startPaused, hover = false, focus = false, visible = true;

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
    if (running()) timer = setTimeout(() => go(idx + 1), delay);
  };
  function go(i) {
    if (!root.isConnected) { clearTimeout(timer); return; }
    idx = (i + n) % n;
    track.style.transform = `translateX(${-100 * idx}%)`;
    setInert();
    syncVideos();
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
  root.addEventListener('mouseenter', () => { hover = true; sync(); });
  root.addEventListener('mouseleave', () => { hover = false; restartProgress(); sync(); });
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
  root.style.setProperty('--carousel-delay', `${delay}ms`);
  go(0);
}
