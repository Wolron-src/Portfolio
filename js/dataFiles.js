// Découpage du contenu : un fichier JSON par page (accueil, parcours, atelier, créations, contact), par projet et par BE.
// Le site assemble ces fichiers au chargement ; l'admin ne republie que ceux qui ont changé.
const HOME_KEYS = ['heroTitle', 'heroTitleEn', 'heroEyebrow', 'heroDescriptionFr', 'heroDescriptionEn', 'heroPhoto', 'featuredIds', 'nowFr', 'nowEn', 'nowLink'];

export const fileSafe = (id) => String(id || 'sans-id').replace(/[^a-zA-Z0-9._-]/g, '_');
const text = (obj) => JSON.stringify(obj, null, 2) + '\n';

export function splitData(d) {
  const files = new Map();
  const site = { ...(d.site || {}) };
  const home = {};
  HOME_KEYS.forEach((k) => { if (k in site) { home[k] = site[k]; delete site[k]; } });
  const projects = d.projects || [];
  const bes = d.bureauxEtudes || [];
  files.set('data/site.json', text(site));
  files.set('data/accueil.json', text(home));
  files.set('data/parcours.json', text({ profile: d.profile || {}, education: d.education || [], experiences: d.experiences || [] }));
  files.set('data/contact.json', text(d.contact || {}));
  files.set('data/atelier.json', text(d.atelier || {}));
  files.set('data/creations.json', text(d.creations || {}));
  projects.forEach((p) => files.set(`data/projets/${fileSafe(p.id || p.slug)}.json`, text(p)));
  bes.forEach((b) => files.set(`data/be/${fileSafe(b.id)}.json`, text(b)));
  files.set('data/index.json', text({
    version: d.version || 4,
    updatedAt: d.updatedAt || '',
    projets: projects.map((p) => fileSafe(p.id || p.slug)),
    be: bes.map((b) => fileSafe(b.id))
  }));
  return files;
}

export async function loadSplit(getJson) {
  const idx = await getJson('data/index.json');
  // Tout le reste en une seule vague de requêtes parallèles.
  const all = (list) => Promise.all(list);
  const [[site, home, parcours, contact], projects, bes, atelier, creations] = await all([
    all(['site', 'accueil', 'parcours', 'contact'].map((n) => getJson(`data/${n}.json`))),
    all((idx.projets || []).map((id) => getJson(`data/projets/${id}.json`))),
    all((idx.be || []).map((id) => getJson(`data/be/${id}.json`))),
    getJson('data/atelier.json').catch(() => ({})),
    getJson('data/creations.json').catch(() => ({}))
  ]);
  return {
    version: idx.version,
    updatedAt: idx.updatedAt,
    site: { ...site, ...home },
    profile: parcours.profile,
    education: parcours.education,
    experiences: parcours.experiences,
    projects,
    contact,
    bureauxEtudes: bes,
    atelier,
    creations
  };
}
