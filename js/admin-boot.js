// Page d'administration : active la route admin, absente du site public.
window.__ADMIN_PAGE__ = true;
if (!location.hash.startsWith('#/admin')) location.hash = '#/admin';
