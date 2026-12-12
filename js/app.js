import { store } from './store.js';
import { parseRoute, navigate } from './router.js';
import { openLightbox, closeLightbox, showToast, t, localize } from './utils.js';
import { applyPalette } from './theme.js';
import { mountShaft } from './views/shaft.js';
import { mountCodeBlocks } from './codeBlock.js';
import { mountStewart } from './views/stewart.js';
import { mountCarousel } from './carousel.js';
import { renderAtelierView, bindAtelier } from './views/atelier.js';
import { renderCreationsView } from './views/creations.js';
import { renderBeView, bindBe, visibleBes, BE_SLUG } from './views/be.js';
import { ensureModelViewer } from './modelviewer.js';
import { renderHomeView, mountFeaturedCarousel } from './views/home.js';
import { renderAboutView } from './views/about.js';
import { renderProjectsView } from './views/projects.js';
import { renderProjectDetailView } from './views/projectDetail.js';
import { renderContactView } from './views/contact.js';
import { renderMaintenanceView } from './views/maintenance.js';
import { renderAdminView, bindAdminEvents } from './views/admin.js';
import { renderNotFoundView } from './views/notFound.js';
import { initUx, afterRender, restoreScroll, transitionRender } from './ux.js';
import { watchForUpdates, updateReady } from './freshness.js';

const THEME_KEY = 'gj_theme';
// Thème : choix enregistré du visiteur, sinon réglage clair/sombre du système (voir aussi js/theme-init.js).
const savedTheme = () => { try { return localStorage.getItem(THEME_KEY); } catch (_) { return null; } };
const systemDark = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
let currentTheme = ['dark', 'light'].includes(savedTheme()) ? savedTheme() : (systemDark?.matches ? 'dark' : 'light');
systemDark?.addEventListener?.('change', (e) => { if (!savedTheme()) applyTheme(e.matches ? 'dark' : 'light'); });

const ICON_SUN = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
const ICON_MOON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';

function applyTheme(theme, persist = false) {
  currentTheme = theme === 'dark' ? 'dark' : 'light';
  if (currentTheme === 'dark') {
    document.documentElement.setAttribute('data-theme', 'dark');
  } else {
    document.documentElement.removeAttribute('data-theme');
  }
  if (persist) {
    try { localStorage.setItem(THEME_KEY, currentTheme); } catch (_) {}
  }

  applyPalette(store.viewData?.site, currentTheme);
  const btn = document.getElementById('theme-toggle');
  if (btn) {
    const en = store.lang === 'en';
    const label = currentTheme === 'dark'
      ? (en ? 'Switch to light theme' : 'Passer en thème clair')
      : (en ? 'Switch to dark theme' : 'Passer en thème sombre');
    btn.innerHTML = currentTheme === 'dark' ? ICON_SUN : ICON_MOON;
    btn.setAttribute('aria-label', label);
    btn.title = label;
  }
}

function updateChrome(data, lang, routeName) {
  const brandEl = document.getElementById('header-brand');
  const subEl = document.getElementById('header-sub');
  const footerBrand = document.getElementById('footer-brand');
  const footerTagline = document.getElementById('footer-tagline');
  const langBtn = document.getElementById('lang-toggle');

  if (brandEl) brandEl.textContent = data.site?.brand || 'Grégory Jousse';
  if (subEl) {
    subEl.textContent = lang === 'en'
      ? 'B.Tech GMP · Ampere Energy'
      : 'BUT GMP · Alternant Ampere Energy';
  }
  if (footerBrand) footerBrand.textContent = data.site?.brand || 'Grégory Jousse';
  if (footerTagline) footerTagline.textContent = t(lang, data.site?.taglineFr, data.site?.taglineEn);
  if (langBtn) {
    langBtn.innerHTML = ['fr', 'en'].map((l) => `<span class="lang-opt${l === lang ? ' is-on' : ''}">${l.toUpperCase()}</span>`).join('');
    langBtn.setAttribute('aria-label', lang === 'en' ? 'Passer le site en français' : 'Switch the site to English');
  }

  const labels = {
    home: lang === 'en' ? 'Home' : 'Accueil',
    projects: lang === 'en' ? 'Projects' : 'Projets',
    atelier: lang === 'en' ? 'Workshop' : 'Atelier',
    creations: lang === 'en' ? 'Creative work' : 'Créations',
    about: lang === 'en' ? 'Background' : 'Parcours',
    contact: 'Contact',
    skip: lang === 'en' ? 'Skip to content' : 'Aller au contenu'
  };
  // Libellés et attributs fixes de l'interface (en-tête, menu mobile, visionneuse)
  const en = lang === 'en';
  const ui = [
    ['.brand', 'aria-label', en ? 'Grégory Jousse home page' : 'Accueil Grégory Jousse'],
    ['.nav-desktop', 'aria-label', en ? 'Main navigation' : 'Navigation principale'],
    ['#lang-toggle', 'title', en ? 'Passer en français' : 'Switch to English'],
    ['#cv-link', 'aria-label', en ? 'Download my résumé (PDF)' : 'Télécharger mon CV (PDF)'],
    ['#mobile-menu-btn', 'text', 'Menu'],
    ['.mobile-panel', 'aria-label', en ? 'Mobile menu' : 'Menu mobile'],
    ['.mobile-panel-head strong', 'text', 'Navigation'],
    ['.mobile-panel-head [data-close-drawer]', 'text', en ? 'Close' : 'Fermer'],
    ['#lightbox', 'aria-label', en ? 'Image preview' : 'Aperçu image'],
    ['#lightbox-close', 'aria-label', en ? 'Close' : 'Fermer'],
    ['#lightbox-close', 'text', en ? 'Close' : 'Fermer'],
  ];
  ui.forEach(([sel, attr, val]) => document.querySelectorAll(sel).forEach((el) => {
    if (attr === 'text') el.textContent = val; else el.setAttribute(attr, val);
  }));
  // Pied de page : coordonnées directes
  const social = document.getElementById('footer-social');
  if (social) {
    const c = data.contact || {};
    social.innerHTML = [
      c.email ? `<a href="mailto:${c.email}">${c.email}</a>` : '',
      c.linkedin ? `<a href="${c.linkedin}" target="_blank" rel="noopener noreferrer">LinkedIn</a>` : '',
      `<a href="assets/cv/CV-Gregory-Jousse.pdf" target="_blank" rel="noopener" data-cv>${en ? 'Résumé (PDF)' : 'CV (PDF)'}</a>`,
    ].filter(Boolean).join('');
  }

  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) {
    if (!metaDesc.dataset.fr) metaDesc.dataset.fr = metaDesc.content;
    metaDesc.content = en
      ? 'Portfolio of Grégory Jousse — Mechanical and Production Engineering (B.Tech GMP) student at IUT de Cachan (Université Paris-Saclay) and mechatronics design apprentice at Ampere Energy.'
      : metaDesc.dataset.fr;
  }

  document.querySelectorAll('[data-nav-label]').forEach((el) => {
    const key = el.dataset.navLabel;
    if (labels[key]) el.textContent = labels[key];
  });

  document.querySelectorAll('[data-route]').forEach((el) => {
    const target = el.dataset.route;
    const isActive = target === routeName || (target === 'projects' && routeName === 'projectDetail');
    el.classList.toggle('active', isActive);
    if (isActive) el.setAttribute('aria-current', 'page'); else el.removeAttribute('aria-current');
  });

  applyTheme(currentTheme);

  const banner = document.getElementById('admin-banner');
  const adminHref = window.__ADMIN_PAGE__ ? '#/admin' : './admin/#/admin';
  const maintActive = Boolean(data.site?.maintenance?.enabled);
  if (banner) {
    if (maintActive && store.isAdmin) {
      banner.classList.remove('hidden');
      banner.innerHTML = `
        <span><strong>Mode maintenance actif</strong> — Aperçu administrateur</span>
        <a href="${adminHref}" class="btn btn-secondary btn-sm">Ouvrir Admin</a>
      `;
    } else if (store.hasDraft && store.isAdmin) {
      banner.classList.remove('hidden');
      banner.innerHTML = `
        <span><strong>Brouillon local actif</strong> — Non encore publié sur GitHub</span>
        <a href="${adminHref}" class="btn btn-secondary btn-sm">Publier</a>
      `;
    } else {
      banner.classList.add('hidden');
      banner.innerHTML = '';
    }
  }
}

let searchFocus = null; // position du curseur dans la recherche de projets, gardée d'un affichage à l'autre

function bindGlobalInteractions(route) {
  document.querySelectorAll('[data-lightbox-src]').forEach((el) => {
    const open = () => openLightbox(el.dataset.lightboxSrc, el.dataset.lightboxCaption || '');
    // Ouvrable au clavier comme un bouton (Entrée ou Espace).
    el.tabIndex = 0;
    el.setAttribute('role', 'button');
    el.addEventListener('click', open);
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
  });

  if (route.name === 'projects') {
    const searchInput = document.getElementById('project-search');
    const skillSelect = document.getElementById('project-skill-select');
    const updateQuery = (nextParams) => {
      const merged = new URLSearchParams();
      const cat = nextParams.category ?? route.query.category;
      const sk = nextParams.skill ?? route.query.skill;
      const q = nextParams.q ?? route.query.q;
      if (cat && cat !== 'Tous') merged.set('category', cat);
      if (sk) merged.set('skill', sk);
      if (q) merged.set('q', q);
      const qs = merged.toString();
      const target = `#/projets${qs ? `?${qs}` : ''}`;
      // Frappe dans la recherche : on remplace l'adresse (pas une entrée d'historique par mot tapé).
      if ('q' in nextParams) location.replace(target); else navigate(target);
    };

    // La page est réaffichée à chaque recherche : la case retrouve le focus et la position du curseur.
    if (searchFocus && searchInput) {
      searchInput.focus();
      searchInput.setSelectionRange(searchFocus.start, searchFocus.end);
    }
    searchFocus = null;
    let timer;
    searchInput?.addEventListener('input', () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        searchFocus = { start: searchInput.selectionStart, end: searchInput.selectionEnd };
        updateQuery({ q: searchInput.value });
      }, 180);
    });

    skillSelect?.addEventListener('change', () => updateQuery({ skill: skillSelect.value }));

    document.querySelectorAll('[data-filter-category]').forEach((btn) => {
      btn.addEventListener('click', () => updateQuery({ category: btn.dataset.filterCategory }));
    });

    document.querySelectorAll('[data-filter-skill]').forEach((btn) => {
      btn.addEventListener('click', () => updateQuery({ skill: btn.dataset.filterSkill }));
    });

    const reset = () => navigate('/projets');
    document.getElementById('reset-filters-btn')?.addEventListener('click', reset);
    document.getElementById('empty-reset-btn')?.addEventListener('click', reset);
  }

  if (route.name === 'contact') {
    document.querySelectorAll('[data-copy-email]').forEach((btn) => btn.addEventListener('click', async (e) => {
      const email = e.currentTarget.dataset.copyEmail;
      try {
        await navigator.clipboard.writeText(email);
        showToast(store.lang === 'en' ? 'Email copied.' : 'Email copié.', 'success');
      } catch {
        showToast(email);
      }
    }));

    document.getElementById('contact-mailto-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = document.getElementById('c-to')?.value || store.viewData?.contact?.email || 'gregory.jousse.p@gmail.com';
      const subject = encodeURIComponent(document.getElementById('c-subject').value.trim());
      const body = encodeURIComponent(document.getElementById('c-body').value.trim());
      window.location.href = `mailto:${email}?subject=${subject}&body=${body}`;
    });
  }
}

function loadModelViewerIfNeeded() {
  if (document.querySelector('model-viewer')) ensureModelViewer().catch(() => {});
}

let lastPath = null;
const BRAND = 'Grégory Jousse';
function pageTitle(routeName, data, route, lang, isBePage) {
  const en = lang === 'en';
  const find = (slug) => (data.projects || []).find((p) => (p.slug || p.id) === slug);
  const names = {
    projects: en ? 'Projects' : 'Projets',
    atelier: en ? 'Workshop' : 'Atelier',
    creations: en ? 'Creative work' : 'Créations',
    about: en ? 'Background' : 'Parcours',
    contact: 'Contact',
    admin: 'Administration',
    maintenance: en ? 'Maintenance' : 'Maintenance',
    notfound: en ? 'Page not found' : 'Page introuvable',
  };
  let name = names[routeName];
  if (routeName === 'projectDetail') {
    const p = find(route.params.slug);
    const be = isBePage && route.params.sub ? (data.bureauxEtudes || []).find((b) => b.id === route.params.sub) : null;
    name = be ? `${be.code ? be.code + ' · ' : ''}${be.title}` : (p ? p.title : (en ? 'Project not found' : 'Projet introuvable'));
  }
  return name ? `${name} — ${BRAND}` : `${BRAND} — Portfolio`;
}

function render() {
  const app = document.getElementById('app');
  if (!app || !store.viewData) return;

  const route = parseRoute();
  const rawData = store.viewData;
  const lang = store.lang;
  const data = route.name === 'admin' ? rawData : localize(rawData, lang);
  const maintEnabled = Boolean(data.site?.maintenance?.enabled);

  let effectiveRoute = route.name;
  if (maintEnabled && !store.isAdmin && route.name !== 'admin') {
    effectiveRoute = 'maintenance';
  }

  updateChrome(data, lang, effectiveRoute);

  const header = document.getElementById('site-header');
  const footer = document.getElementById('site-footer');
  const hideChrome = effectiveRoute === 'maintenance' && !store.isAdmin;
  header?.classList.toggle('hidden', hideChrome);
  footer?.classList.toggle('hidden', hideChrome);

  const isBePage = effectiveRoute === 'projectDetail' && route.params.slug === BE_SLUG && visibleBes(data).length > 0
    && (data.projects || []).some((p) => (p.slug || p.id) === BE_SLUG);
  let html = '';
  switch (effectiveRoute) {
    case 'maintenance':
      html = renderMaintenanceView(data, lang);
      break;
    case 'about':
      html = renderAboutView(data, lang);
      break;
    case 'projects':
      html = renderProjectsView(data, lang, route.query);
      break;
    case 'projectDetail':
      if (isBePage) {
        html = renderBeView(data, lang, route.params.sub, data.projects.find((p) => (p.slug || p.id) === BE_SLUG));
      } else {
        html = renderProjectDetailView(data, lang, route.params.slug);
      }
      break;
    case 'atelier':
      html = renderAtelierView(data, lang);
      break;
    case 'creations':
      html = renderCreationsView(data, lang);
      break;
    case 'contact':
      html = renderContactView(data, lang);
      break;
    case 'admin':
      html = renderAdminView(rawData);
      break;
    case 'notfound':
      html = renderNotFoundView(lang);
      break;
    default:
      html = renderHomeView(data, lang);
      break;
  }

  app.innerHTML = html;
  const path = isBePage ? `#/projets/${BE_SLUG}` : location.hash.split('?')[0];
  // Retour en arrière : position de lecture retrouvée ; nouvelle page : haut de page ; même page (filtres, fenêtre BE) : on ne bouge pas.
  restoreScroll(lastPath !== null && path === lastPath);
  document.documentElement.lang = lang;
  document.title = pageTitle(effectiveRoute, data, route, lang, isBePage);
  // Après un changement de page (pas au premier affichage ni au changement de langue),
  // le focus va au titre : clavier et lecteurs d'écran repartent du nouveau contenu.
  // Les filtres (?q=, ?skill=) et la fenêtre d'un BE ne comptent pas comme un changement de page.
  if (lastPath !== null && path !== lastPath) {
    const h1 = app.querySelector('h1');
    if (h1) { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true }); }
  }
  lastPath = path;
  if (effectiveRoute === 'projectDetail') loadModelViewerIfNeeded();
  if (effectiveRoute === 'home') mountFeaturedCarousel();
  if (effectiveRoute === 'atelier') bindAtelier();
  if (route.query.section) {
    requestAnimationFrame(() => document.getElementById(route.query.section)?.scrollIntoView({ block: 'start' }));
  }
  mountCodeBlocks(app); // fenêtres de code des pages projet (fichier chargé s'il existe)
  mountShaft(); // démonstration FAO (page du projet TopSolid), sans effet si absente
  mountStewart(); // plateforme de Stewart (page Glados-Home), sans effet si absente
  if (isBePage) {
    bindBe(route, data, lang);
    // Carrousel des BE : à l'arrêt tant qu'une fiche (fenêtre) est ouverte par-dessus
    mountCarousel(document.getElementById('be-carousel'), { startPaused: Boolean(document.getElementById('be-modal')) });
  }
  else document.body.classList.remove('modal-open');

  bindGlobalInteractions(route);
  if (effectiveRoute !== 'admin') afterRender(app, lang);
  if (effectiveRoute === 'admin') {
    bindAdminEvents(render);
  }
}

function setupShell() {
  // Bouton « Imprimer ce projet » (pages projet) : la mise en page papier est dans styles.css (@media print).
  document.addEventListener('click', (e) => { if (e.target.closest?.('[data-print]')) window.print(); });
  // Lien d'évitement : le # de l'adresse sert au routeur, on déplace donc le focus sans changer d'adresse.
  document.querySelector('[data-skip-link]')?.addEventListener('click', (e) => { e.preventDefault(); document.getElementById('app').focus(); });
  const drawer = document.getElementById('mobile-drawer');
  const menuBtn = document.getElementById('mobile-menu-btn');

  const toggleDrawer = (open) => {
    if (!drawer) return;
    const wasOpen = !drawer.classList.contains('hidden');
    drawer.classList.toggle('hidden', !open);
    drawer.setAttribute('aria-hidden', String(!open));
    menuBtn?.setAttribute('aria-expanded', String(open));
    // Focus clavier : dans le menu à l'ouverture, rendu au bouton Menu à la fermeture.
    if (open) drawer.querySelector('.mobile-link')?.focus();
    else if (wasOpen) menuBtn?.focus();
  };

  menuBtn?.addEventListener('click', () => toggleDrawer(true));
  document.querySelectorAll('[data-close-drawer]').forEach((el) => {
    el.addEventListener('click', () => toggleDrawer(false));
  });

  document.getElementById('lang-toggle')?.addEventListener('click', () => {
    store.setLang(store.lang === 'fr' ? 'en' : 'fr');
    render();
  });

  document.getElementById('theme-toggle')?.addEventListener('click', () => {
    applyTheme(currentTheme === 'dark' ? 'light' : 'dark', true);
  });

  document.getElementById('lightbox-close')?.addEventListener('click', closeLightbox);
  document.getElementById('lightbox')?.addEventListener('click', (e) => {
    if (e.target.id === 'lightbox') closeLightbox();
  });

  document.addEventListener('keydown', (e) => {
    // Visionneuse ouverte : le focus reste sur son bouton Fermer (seul élément actif).
    if (e.key === 'Tab' && !document.getElementById('lightbox')?.classList.contains('hidden')) e.preventDefault();
    if (e.key === 'Escape') {
      closeLightbox();
      toggleDrawer(false);
    }
  });
}

(async function bootstrap() {
  setupShell();
  initUx();
  fetch('assets/cv/CV-Gregory-Jousse.pdf', { method: 'HEAD', cache: 'no-store' })
    .then((r) => { if (r.ok && !/html/.test(r.headers.get('content-type') || '')) document.documentElement.classList.add('has-cv'); })
    .catch(() => {});
  try {
    await store.init();
  } catch (err) {
    console.error('Chargement du contenu (data/) impossible :', err);
    const en = (localStorage.getItem('gj_portfolio_lang_v1') || 'fr') === 'en';
    document.getElementById('app').innerHTML = `
      <section class="section"><div class="container">
        <h1>${en ? 'Content unavailable' : 'Contenu indisponible'}</h1>
        <p>${en ? 'The page could not load its content. Check your connection, then reload.' : 'La page n’a pas pu charger son contenu. Vérifiez la connexion, puis rechargez la page.'}</p>
        <p>${en ? 'Opening the file directly does not work: use a local server (python -m http.server 8000).' : 'Ouvrir le fichier directement ne fonctionne pas : passez par un serveur local (python -m http.server 8000).'}</p>
        <button type="button" class="btn btn-primary" id="reload-btn">${en ? 'Reload' : 'Recharger'}</button>
      </div></section>`;
    document.getElementById('reload-btn').addEventListener('click', () => location.reload());
    return;
  }
  // Nouvelle version publiée pendant que l'onglet était ouvert : on recharge au lieu d'afficher l'ancienne.
  window.addEventListener('hashchange', () => (updateReady() ? location.reload() : transitionRender(render)));
  render();
  watchForUpdates();
  // Réponse tardive de GitHub (maintenance en direct) : on ne réaffiche que si le site doit passer en maintenance.
  store.lateLiveMaintenance?.then((live) => {
    store.liveMaintenance = live;
    store.applyLiveMaintenance();
    if (live?.enabled) render();
  });
})();
