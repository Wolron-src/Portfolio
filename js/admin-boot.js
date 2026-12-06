// Page d'administration : active la route admin, absente du site public.
// Refuse d'être affichée dans un cadre (protection contre le « clickjacking » : un site tiers qui
// afficherait l'admin en transparence pour faire cliquer à l'insu de l'utilisateur).
if (window.top !== window.self) {
  document.documentElement.style.display = 'none';
  try { window.top.location = window.self.location.href; } catch (_) {}
  throw new Error('Administration affichée dans un cadre : bloquée.');
}
window.__ADMIN_PAGE__ = true;
if (!location.hash.startsWith('#/admin')) location.hash = '#/admin';
