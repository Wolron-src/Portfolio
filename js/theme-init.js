// Applique le thème avant le premier affichage (évite le flash blanc en mode sombre).
// Choix enregistré du visiteur, sinon réglage clair/sombre du système. Script classique, non différé.
(function () {
  try {
    var saved = localStorage.getItem('gj_theme');
    var dark = saved ? saved === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (dark) document.documentElement.setAttribute('data-theme', 'dark');
  } catch (e) {}
})();
