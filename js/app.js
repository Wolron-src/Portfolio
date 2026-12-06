import { store } from './store.js';
import { parseRoute, navigate } from './router.js';
import { openLightbox, closeLightbox, showToast, t, localize } from './utils.js';
import { applyPalette } from './theme.js';
import { mountShaft } from './views/shaft.js';
import { mountStewart } from './views/stewart.js';
import { mountCarousel } from './carousel.js';
import { renderAtelierView, bindAtelier } from './views/atelier.js';
import { renderBeView, bindBe, visibleBes, BE_SLUG } from './views/be.js';
import { ensureModelViewer } from './modelviewer.js';
import { renderHomeView, mountFeaturedCarousel } from './views/home.js';
import { renderAboutView } from './views/about.js';
import { renderProjectsView } from './views/projects.js';
import { renderProjectDetailView } from './views/projectDetail.js';
import { renderContactView } from './views/contact.js';
import { renderMaintenanceView } from './views/maintenance.js';
import { renderAdminView, bindAdminEvents } from './views/admin.js';

const THEME_KEY = 'gj_theme';
let currentTheme = localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light';

function applyTheme(theme) {
  currentTheme = theme === 'dark' ? 'dark' : 'light';
  if (currentTheme === 'dark') {
    document.documentElement.setAttribute('data-theme', 'dark');
  } else {
    document.documentElement.removeAttribute('data-theme');
  }
  try {
    localStorage.setItem(THEME_KEY, currentTheme);
  } catch (_) {}

  applyPalette(store.viewData?.site, currentTheme);
  const btn = document.getElementById('theme-toggle');
  if (btn) {
    if (store.lang === 'en') {
      btn.textContent = currentTheme === 'dark' ? 'Light' : 'Dark';
    } else {
      btn.textContent = currentTheme === 'dark' ? 'Clair' : 'Sombre';
    }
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
  if (langBtn) langBtn.textContent = lang.toUpperCase();

  const labels = {
    home: lang === 'en' ? 'Home' : 'Accueil',
    projects: lang === 'en' ? 'Projects' : 'Projets',
    atelier: lang === 'en' ? 'Workshop' : 'Atelier',
    about: lang === 'en' ? 'About' : 'À propos',
    contact: 'Contact'
  };
  // Libellés et attributs fixes de l'interface (en-tête, menu mobile, visionneuse)
  const en = lang === 'en';
  const ui = [
    ['.brand', 'aria-label', en ? 'Grégory Jousse home page' : 'Accueil Grégory Jousse'],
    ['.nav-desktop', 'aria-label', en ? 'Main navigation' : 'Navigation principale'],
    ['#lang-toggle', 'title', en ? 'Passer en français' : 'Switch to English'],
    ['#theme-toggle', 'title', en ? 'Change theme' : 'Changer de thème'],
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

function bindGlobalInteractions(route) {
  document.querySelectorAll('[data-lightbox-src]').forEach((el) => {
    el.addEventListener('click', () => {
      openLightbox(el.dataset.lightboxSrc, el.dataset.lightboxCaption || '');
    });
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
      navigate(`/projets${qs ? `?${qs}` : ''}`);
    };

    let timer;
    searchInput?.addEventListener('input', () => {
      clearTimeout(timer);
      timer = setTimeout(() => updateQuery({ q: searchInput.value.trim() }), 180);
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
    document.getElementById('copy-email-btn')?.addEventListener('click', async (e) => {
      const email = e.currentTarget.dataset.email;
      try {
        await navigator.clipboard.writeText(email);
        showToast(store.lang === 'en' ? 'Email copied.' : 'Email copié.', 'success');
      } catch {
        showToast(email);
      }
    });

    document.getElementById('contact-mailto-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = store.viewData?.contact?.email || 'gregory.jousse.p@gmail.com';
      const subject = encodeURIComponent(document.getElementById('c-subject').value.trim());
      const body = encodeURIComponent(document.getElementById('c-body').value.trim());
      window.location.href = `mailto:${email}?subject=${subject}&body=${body}`;
    });
  }
}

function loadModelViewerIfNeeded() {
  if (document.querySelector('model-viewer')) ensureModelViewer().catch(() => {});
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
    case 'contact':
      html = renderContactView(data, lang);
      break;
    case 'admin':
      html = renderAdminView(rawData);
      break;
    default:
      html = renderHomeView(data, lang);
      break;
  }

  app.innerHTML = html;
  window.scrollTo({ top: 0, behavior: 'instant' });
  document.documentElement.lang = lang;
  if (effectiveRoute === 'projectDetail') loadModelViewerIfNeeded();
  if (effectiveRoute === 'home') mountFeaturedCarousel();
  if (effectiveRoute === 'atelier') bindAtelier();
  mountShaft(); // démonstration FAO (page du projet TopSolid), sans effet si absente
  mountStewart(); // plateforme de Stewart (page Glados-Home), sans effet si absente
  if (isBePage) {
    bindBe(route, data, lang);
    // Carrousel des BE : à l'arrêt tant qu'une fiche (fenêtre) est ouverte par-dessus
    mountCarousel(document.getElementById('be-carousel'), { startPaused: Boolean(document.getElementById('be-modal')) });
  }
  else document.body.classList.remove('modal-open');

  bindGlobalInteractions(route);
  if (effectiveRoute === 'admin') {
    bindAdminEvents(render);
  }
}

function setupShell() {
  const drawer = document.getElementById('mobile-drawer');
  const menuBtn = document.getElementById('mobile-menu-btn');

  const toggleDrawer = (open) => {
    if (!drawer) return;
    drawer.classList.toggle('hidden', !open);
    drawer.setAttribute('aria-hidden', String(!open));
    menuBtn?.setAttribute('aria-expanded', String(open));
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
    applyTheme(currentTheme === 'dark' ? 'light' : 'dark');
  });

  document.getElementById('lightbox-close')?.addEventListener('click', closeLightbox);
  document.getElementById('lightbox')?.addEventListener('click', (e) => {
    if (e.target.id === 'lightbox') closeLightbox();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeLightbox();
      toggleDrawer(false);
    }
    if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'a') {
      if (window.__ADMIN_PAGE__) navigate('/admin');
      else window.location.href = './admin/';
    }
  });
}

(async function bootstrap() {
  setupShell();
  await store.init();
  window.addEventListener('hashchange', render);
  render();
})();
