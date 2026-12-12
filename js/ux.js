// Confort de navigation, commun à toutes les pages publiques :
//  - retour en arrière intelligent : chaque page de l'historique retrouve sa position de lecture ;
//  - barre de progression de lecture (pages projet) ;
//  - sommaire latéral des pages projet, avec la section en cours surlignée ;
//  - compteurs animés (rapides au début, ralentis sur la fin) ;
//  - aperçu vidéo au survol des cartes projet (chargé seulement au survol) ;
//  - animations coûteuses mises en pause hors de l'écran ;
//  - MODE DÉMO (?demo dans l'adresse) : apparition douce des blocs et transitions entre pages,
//    en test avant validation. Sans ?demo, le site public n'est pas concerné.
// Tout respecte le réglage « réduire les animations » de l'appareil.

const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// ---------- Mode démo ----------
const DEMO_KEY = 'gj_demo_anim';
(() => {
  const q = new URLSearchParams(location.search);
  if (!q.has('demo')) return;
  try {
    if (q.get('demo') === 'off') sessionStorage.removeItem(DEMO_KEY);
    else sessionStorage.setItem(DEMO_KEY, '1');
  } catch (_) {}
})();
export const demoOn = () => { try { return sessionStorage.getItem(DEMO_KEY) === '1'; } catch (_) { return false; } };

// ---------- Retour en arrière intelligent ----------
// La position est enregistrée dans l'entrée d'historique courante (history.state) :
// un lien suivi crée une nouvelle entrée (on part du haut), un retour retrouve la position enregistrée.
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
let saveTimer = 0;
let userMoved = false;
function saveScroll() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try { history.replaceState({ ...(history.state || {}), scrollY: Math.round(window.scrollY) }, ''); } catch (_) {}
  }, 120);
}

export function restoreScroll(samePath) {
  const saved = history.state?.scrollY;
  if (typeof saved !== 'number') {
    if (!samePath) window.scrollTo({ top: 0, behavior: 'instant' });
    return;
  }
  // Les images peuvent encore agrandir la page : on réapplique quelques fois, sauf si l'utilisateur a déjà défilé.
  userMoved = false;
  const apply = () => { if (!userMoved) window.scrollTo({ top: saved, behavior: 'instant' }); };
  apply();
  requestAnimationFrame(apply);
  setTimeout(apply, 150);
  setTimeout(apply, 450);
}

// ---------- Barre de progression de lecture ----------
let bar = null;
function updateProgress() {
  if (!bar) return;
  const on = Boolean(document.querySelector('#app .reader'));
  bar.hidden = !on;
  if (!on) return;
  const max = document.documentElement.scrollHeight - window.innerHeight;
  bar.style.transform = `scaleX(${max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0})`;
}

// ---------- Sommaire latéral des pages projet ----------
let tocSpy = null;
function slug(s) {
  return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48);
}
function mountReaderToc(app, lang) {
  tocSpy?.disconnect();
  const nav = app.querySelector('#reader-toc');
  if (!nav) return;
  const sections = [...app.querySelectorAll('.reader-main > .reader-section')]
    .map((s) => ({ s, h: s.querySelector('h2') })).filter(({ h }) => h && h.textContent.trim());
  // Numéros « 01 » à gauche des titres, alignés sur ceux du sommaire ; le texte reste lu sans le numéro.
  sections.forEach(({ h }, i) => h.querySelector('.section-num') || h.insertAdjacentHTML('afterbegin', `<span class="section-num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>`));
  const title = (h) => [...h.childNodes].filter((n) => !n.classList?.contains('section-num')).map((n) => n.textContent).join('').trim();
  if (sections.length < 3) { nav.closest('.reader-aside')?.remove(); app.querySelector('.reader')?.classList.remove('has-toc'); return; }
  sections.forEach(({ s, h }, i) => { s.id = s.id || `section-${i + 1}-${slug(title(h))}`; });
  nav.innerHTML = `
    <p class="reader-toc-title">${lang === 'en' ? 'On this page' : 'Sur cette page'}</p>
    <ol>${sections.map(({ s, h }, i) => `<li><a href="#" data-toc="${s.id}"><span class="toc-num">${String(i + 1).padStart(2, '0')}</span><span>${title(h).replace(/</g, '&lt;')}</span></a></li>`).join('')}</ol>`;
  const links = [...nav.querySelectorAll('[data-toc]')];
  links.forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault(); // le # de l'adresse sert au routeur : on défile sans le toucher
    const target = document.getElementById(a.dataset.toc);
    target?.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'start' });
    const h = target?.querySelector('h2');
    if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
  }));
  if (!('IntersectionObserver' in window)) return;
  const visible = new Set();
  tocSpy = new IntersectionObserver((entries) => {
    entries.forEach((en) => (en.isIntersecting ? visible.add(en.target.id) : visible.delete(en.target.id)));
    const current = sections.find(({ s }) => visible.has(s.id))?.s.id;
    if (current) links.forEach((l) => l.classList.toggle('is-current', l.dataset.toc === current));
  }, { rootMargin: '-20% 0px -65% 0px' });
  sections.forEach(({ s }) => tocSpy.observe(s));
}

// ---------- Compteurs animés ----------
const easeOutExpo = (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x)); // très rapide au début, ralentit sur la fin
function mountCounters(app) {
  const els = [...app.querySelectorAll('[data-count]')];
  if (!els.length) return;
  if (reduceMotion() || !('IntersectionObserver' in window)) return; // valeur finale affichée telle quelle
  const run = (el) => {
    const end = Number(el.dataset.count) || 0;
    const dur = 1400;
    const t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      el.textContent = String(Math.round(end * easeOutExpo(p)));
      if (p < 1 && el.isConnected) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const io = new IntersectionObserver((entries) => entries.forEach((en) => {
    if (en.isIntersecting) { io.unobserve(en.target); run(en.target); }
  }), { threshold: 0.6 });
  els.forEach((el) => { el.textContent = '0'; io.observe(el); });
}

// ---------- Animations en boucle : seulement à l'écran ----------
let loopSpy = null;
function pauseOffscreenLoops(app) {
  loopSpy?.disconnect();
  if (!('IntersectionObserver' in window)) return;
  const els = app.querySelectorAll('.skeleton');
  if (!els.length) return;
  loopSpy = new IntersectionObserver((entries) => entries.forEach((en) => {
    en.target.style.animationPlayState = en.isIntersecting ? 'running' : 'paused';
  }));
  els.forEach((el) => loopSpy.observe(el));
}

// ---------- Aperçu vidéo au survol des cartes projet ----------
// La vidéo n'est téléchargée qu'au premier survol (preload="none" + src posée à ce moment-là).
const canHover = () => window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;
function bindPreviews() {
  document.addEventListener('mouseover', (e) => {
    const host = e.target.closest?.('[data-preview-host]');
    if (!host || host.contains(e.relatedTarget) || !canHover() || reduceMotion()) return;
    const v = host.querySelector('video.thumb-preview');
    if (!v) return;
    if (!v.src) {
      v.addEventListener('error', () => v.remove(), { once: true });
      v.src = v.dataset.src;
    }
    host.classList.add('is-previewing');
    v.play?.()?.catch?.(() => {});
  });
  document.addEventListener('mouseout', (e) => {
    const host = e.target.closest?.('[data-preview-host]');
    if (!host || host.contains(e.relatedTarget)) return;
    host.classList.remove('is-previewing');
    host.querySelector('video.thumb-preview')?.pause?.();
  });
}

// ---------- DÉMO : apparition douce ----------
const REVEAL = '.section-head, .now-strip, .panel, .project-card, .machine-card, .atelier-skill, .reader-section, .cert-item, .timeline-card, .art-card, .art-item, .resource-item, .grid-2 > *, .grid-3 > *';
function mountReveal(app) {
  if (!demoOn() || reduceMotion() || !('IntersectionObserver' in window)) return;
  const fold = window.innerHeight;
  // Seuls les blocs encore sous l'écran apparaissent en douceur : rien ne clignote au chargement.
  const all = [...app.querySelectorAll(REVEAL)];
  const set = new Set(all);
  // Un bloc déjà animé n'anime pas aussi ses enfants (pas de double fondu).
  const els = all.filter((el) => {
    for (let p = el.parentElement; p && p !== app; p = p.parentElement) if (set.has(p)) return false;
    return el.getBoundingClientRect().top > fold - 10;
  });
  const io = new IntersectionObserver((entries) => entries.forEach((en) => {
    if (!en.isIntersecting) return;
    io.unobserve(en.target);
    en.target.classList.add('is-in');
  }), { rootMargin: '0px 0px -8% 0px' });
  const perParent = new Map();
  els.forEach((el) => {
    const n = perParent.get(el.parentElement) || 0;
    perParent.set(el.parentElement, n + 1);
    el.style.setProperty('--reveal-delay', `${Math.min(n, 4) * 70}ms`);
    el.classList.add('reveal');
    io.observe(el);
  });
}

// ---------- DÉMO : transition entre pages ----------
// Fondu court du contenu (l'en-tête ne bouge pas) ; l'image d'un projet cliqué « glisse » vers la page du projet.
let morphFrom = null;
let lastHashPath = location.hash.split('?')[0];
export function transitionRender(render) {
  // Pas de transition pour un simple filtre ou l'ouverture d'une fiche BE sur la même page.
  const path = location.hash.split('?')[0].replace(/^#\/be\/.*/, '#/be');
  const samePage = path === lastHashPath || (path.startsWith('#/projets/bureau-detude') && lastHashPath.startsWith('#/projets/bureau-detude'));
  lastHashPath = path;
  if (samePage || !demoOn() || reduceMotion() || !document.startViewTransition) { render(); return; }
  const vt = document.startViewTransition(() => {
    render();
    if (morphFrom) {
      const dest = document.querySelector('#app .reader-cover img');
      if (dest) dest.style.viewTransitionName = 'project-media';
    }
  });
  vt.finished.finally(() => {
    morphFrom?.style.removeProperty('view-transition-name');
    document.querySelector('#app .reader-cover img')?.style.removeProperty('view-transition-name');
    morphFrom = null;
  });
}
function bindMorphSource() {
  document.addEventListener('click', (e) => {
    if (!demoOn()) return;
    const a = e.target.closest?.('a[href^="#/projets/"]');
    const img = a?.closest('.project-card, .featured-lead')?.querySelector('.project-thumb img');
    morphFrom = null;
    if (img && img.complete && img.naturalWidth) { img.style.viewTransitionName = 'project-media'; morphFrom = img; }
  }, true);
}

// ---------- Initialisation et appel après chaque affichage ----------
let started = false;
export function initUx() {
  if (started) return;
  started = true;
  bar = document.createElement('div');
  bar.className = 'read-progress';
  bar.setAttribute('aria-hidden', 'true');
  bar.hidden = true;
  document.body.appendChild(bar);
  let ticking = false;
  window.addEventListener('scroll', () => {
    saveScroll();
    if (!ticking) { ticking = true; requestAnimationFrame(() => { ticking = false; updateProgress(); }); }
  }, { passive: true });
  ['wheel', 'touchstart', 'keydown'].forEach((t) => window.addEventListener(t, () => { userMoved = true; }, { passive: true }));
  window.addEventListener('resize', updateProgress, { passive: true });
  bindPreviews();
  bindMorphSource();
  if (demoOn()) document.documentElement.classList.add('demo-anim');
}

export function afterRender(app, lang) {
  mountReaderToc(app, lang);
  mountCounters(app);
  pauseOffscreenLoops(app);
  mountReveal(app);
  updateProgress();
}
