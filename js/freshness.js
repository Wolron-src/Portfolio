// Onglet resté ouvert pendant une publication : le code et les données sont en mémoire et ne se
// rafraîchissent pas seuls. On compare donc la version (ETag ou Last-Modified) des fichiers chargés
// avec celle du serveur : au retour sur l'onglet et en naviguant, au plus une fois toutes les 2 min.
// Si un fichier a changé, la page est rechargée à la navigation suivante (jamais pendant la lecture).
const MIN_INTERVAL = 2 * 60 * 1000;
const known = new Map(); // adresse du fichier -> version vue au chargement
let lastCheck = 0;
let ready = false;
performance.setResourceTimingBufferSize?.(1000); // dès l'import : les images ne doivent pas chasser les scripts de la liste

export const updateReady = () => ready;

// Fichiers du site déjà chargés : la page, ses scripts, ses styles et ses données.
function loadedFiles() {
  const urls = performance.getEntriesByType('resource').map((e) => e.name.split(/[?#]/)[0])
    .filter((u) => u.startsWith(location.origin) && /\.(js|css|json)$/.test(u));
  return [...new Set([location.origin + location.pathname, ...urls])];
}

const versionOf = (url) => fetch(url, { method: 'HEAD', cache: 'no-store' })
  .then((r) => (r.ok ? r.headers.get('etag') || r.headers.get('last-modified') : null))
  .catch(() => null); // hors ligne : on ne conclut rien

async function check() {
  if (ready || document.hidden || Date.now() - lastCheck < MIN_INTERVAL) return;
  lastCheck = Date.now();
  const urls = loadedFiles();
  const versions = await Promise.all(urls.map(versionOf));
  urls.forEach((url, i) => {
    const v = versions[i];
    if (!v) return;
    if (!known.has(url)) known.set(url, v); // fichier chargé depuis la dernière vérification
    else if (known.get(url) !== v) ready = true;
  });
}

export function watchForUpdates() {
  if (window.__ADMIN_PAGE__) return; // l'admin ne se recharge jamais seul : un formulaire peut être en cours
  // Versions de référence, relevées juste après le premier affichage.
  setTimeout(() => { lastCheck = 0; check(); }, 3000);
  document.addEventListener('visibilitychange', check);
  window.addEventListener('hashchange', check);
}
