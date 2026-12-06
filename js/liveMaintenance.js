// Maintenance « en direct », sans aucun commit.
//
// L'état est porté par une issue GitHub du dépôt, intitulée ISSUE_TITLE et créée par le propriétaire :
//  - issue ouverte  → site en maintenance (le corps de l'issue contient le titre et le message, en JSON) ;
//  - issue fermée (ou absente) → site accessible.
// Ouvrir ou fermer une issue ne touche pas aux fichiers du dépôt : aucun commit, et le changement est
// immédiat (pas d'attente de déploiement GitHub Pages).
// Sécurité : n'importe qui peut ouvrir une issue sur un dépôt public, donc seules les issues créées par
// le propriétaire du dépôt sont prises en compte (filtre creator + vérification de l'auteur).
import { REPO } from './auth.js';

const ISSUE_TITLE = 'site-maintenance';
const API = `https://api.github.com/repos/${REPO.owner}/${REPO.repo}/issues`;
const isOwners = (i) => i && !i.pull_request && i.title === ISSUE_TITLE
  && String(i.user?.login || '').toLowerCase() === REPO.owner.toLowerCase();

function parseBody(body) {
  try {
    const m = /\{[\s\S]*\}/.exec(body || '');
    return m ? JSON.parse(m[0]) : {};
  } catch (_) { return {}; }
}

// Lecture publique (sans jeton). En cas d'échec (réseau, limite de l'API), le site reste accessible.
export async function readLiveMaintenance(timeoutMs = 2500) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`${API}?state=open&creator=${encodeURIComponent(REPO.owner)}&per_page=20`, {
      headers: { Accept: 'application/vnd.github+json' }, cache: 'no-store', signal: ctrl.signal
    });
    if (!res.ok) return null;
    const issue = (await res.json()).find(isOwners);
    return issue ? { ...parseBody(issue.body), enabled: true, issue: issue.number } : { enabled: false };
  } catch (_) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function call(token, url, method = 'GET', body) {
  const res = await fetch(url, {
    method,
    cache: 'no-store',
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined
  });
  if (res.status === 403 || res.status === 404) {
    throw new Error('Ton jeton GitHub doit avoir la permission « Issues : Read and write » sur le dépôt (et les issues doivent être activées).');
  }
  if (res.status === 410) throw new Error('Les issues sont désactivées sur le dépôt : active-les dans Settings → General → Features.');
  if (!res.ok) throw new Error(`GitHub a refusé la demande (HTTP ${res.status}).`);
  return res.status === 204 ? null : res.json();
}

// Active (fields.enabled = true) ou coupe la maintenance. Jeton requis (session admin).
export async function setLiveMaintenance(token, fields) {
  const all = await call(token, `${API}?state=all&creator=${encodeURIComponent(REPO.owner)}&per_page=50`);
  const existing = (all || []).find(isOwners);
  if (!fields.enabled) {
    if (existing && existing.state === 'open') await call(token, `${API}/${existing.number}`, 'PATCH', { state: 'closed', state_reason: 'completed' });
    return { enabled: false };
  }
  const { enabled, ...msg } = fields;
  const body = 'État de maintenance du portfolio, piloté depuis la page d’administration. '
    + 'Issue ouverte = site en maintenance, issue fermée = site en ligne. Ne pas modifier à la main.\n\n'
    + '```json\n' + JSON.stringify(msg, null, 2) + '\n```\n';
  let issue;
  if (existing) {
    issue = await call(token, `${API}/${existing.number}`, 'PATCH', { state: 'open', body });
  } else {
    issue = await call(token, API, 'POST', { title: ISSUE_TITLE, body });
    // Verrouille les commentaires : personne d'autre ne peut écrire dans ce ticket.
    await call(token, `${API}/${issue.number}/lock`, 'PUT', { lock_reason: 'resolved' }).catch(() => {});
  }
  return { ...msg, enabled: true, issue: issue.number };
}
