// Enregistre le service worker qui force la revalidation des fichiers du site à chaque chargement
// (voir sw.js). Script classique, chargé avant app.js.
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch(() => {});
  });
}
