// Sécurité de l'administration.
//
// Le site est statique (GitHub Pages) : il n'y a aucun serveur pour vérifier un mot de passe, et tout le code
// (y compris celui de l'admin) est public. La seule vraie clé est donc le jeton GitHub (fine-grained PAT) :
// sans lui, impossible de publier quoi que ce soit. Ce module garantit que :
//  - aucun secret n'est écrit dans le code ni dans le dépôt (plus de code d'accès par défaut) ;
//  - l'accès est réservé au compte administrateur du dépôt (vérifié auprès de l'API GitHub) ;
//  - le jeton n'est jamais stocké en clair : il reste en mémoire de l'onglet le temps de la session,
//    et, si l'on choisit de le mémoriser, il est chiffré sur l'appareil (AES-GCM 256 bits, clé dérivée
//    de la phrase secrète par PBKDF2-SHA-256, 600 000 itérations). La phrase secrète n'est stockée nulle part ;
//  - la session se verrouille seule après 30 minutes d'inactivité, et à la fermeture de l'onglet.

export const REPO = { owner: 'Wolron-src', repo: 'Portfolio', branch: 'main' };

const VAULT_KEY = 'gj_admin_vault_v2';
const ITERATIONS = 600000;
const IDLE_MS = 30 * 60 * 1000;
const MAX_FAILS = 5;
const COOLDOWN_MS = 60 * 1000;

// Anciennes clés : code d'accès en clair, jeton GitHub en clair, faux drapeau de session. Supprimées au chargement.
const LEGACY_KEYS = ['gj_portfolio_local_pass_v1', 'gj_portfolio_github_cfg_v1'];
const LEGACY_SESSION_KEYS = ['gj_portfolio_admin_session_v1'];
export let legacyTokenRemoved = false;
try {
  const old = JSON.parse(localStorage.getItem('gj_portfolio_github_cfg_v1') || '{}');
  legacyTokenRemoved = Boolean(old.token);
} catch (_) {}
LEGACY_KEYS.forEach((k) => { try { localStorage.removeItem(k); } catch (_) {} });
LEGACY_SESSION_KEYS.forEach((k) => { try { sessionStorage.removeItem(k); } catch (_) {} });

// Session en mémoire uniquement (jamais dans localStorage / sessionStorage).
let session = null; // { token, login }
let idleTimer = null;
let onLock = null;
let fails = 0;
let blockedUntil = 0;

const enc = new TextEncoder();
const dec = new TextDecoder();
const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function deriveKey(passphrase, salt) {
  const base = await crypto.subtle.importKey('raw', enc.encode(passphrase), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: ITERATIONS, hash: 'SHA-256' },
    base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']
  );
}

function readVault() {
  try { return JSON.parse(localStorage.getItem(VAULT_KEY) || 'null'); } catch (_) { return null; }
}

export function hasVault() { return Boolean(readVault()); }
export function vaultLogin() { return readVault()?.login || ''; }
export function isUnlocked() { return Boolean(session); }
export function currentLogin() { return session?.login || ''; }
export function getToken() { return session?.token || ''; }

function guard() {
  const wait = blockedUntil - Date.now();
  if (wait > 0) throw new Error(`Trop d'essais. Réessaie dans ${Math.ceil(wait / 1000)} s.`);
}
function failed() {
  fails += 1;
  if (fails >= MAX_FAILS) { blockedUntil = Date.now() + COOLDOWN_MS; fails = 0; }
}

// Vérifie le jeton auprès de GitHub : il doit être valide ET appartenir à un administrateur du dépôt.
export async function verifyToken(token) {
  const t = String(token || '').trim();
  if (!/^(github_pat_|ghp_)[A-Za-z0-9_]{20,}$/.test(t)) throw new Error('Ce n’est pas un jeton GitHub valide.');
  const headers = { Authorization: `Bearer ${t}`, Accept: 'application/vnd.github+json' };
  const res = await fetch(`https://api.github.com/repos/${REPO.owner}/${REPO.repo}`, { headers, cache: 'no-store' });
  if (res.status === 401) throw new Error('Jeton refusé par GitHub (expiré ou révoqué).');
  if (!res.ok) throw new Error('Ce jeton n’a pas accès au dépôt du portfolio.');
  const repo = await res.json();
  const me = await fetch('https://api.github.com/user', { headers, cache: 'no-store' }).then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
  const isOwner = String(me.login || '').toLowerCase() === REPO.owner.toLowerCase();
  // permissions.admin : droits de l'utilisateur sur le dépôt. S'il est absent de la réponse, on exige d'être le propriétaire.
  const allowed = repo.permissions ? repo.permissions.admin === true : isOwner;
  if (!allowed) throw new Error('Accès réservé au propriétaire du dépôt.');
  return { token: t, login: me.login || REPO.owner };
}

function start(s, lockCallback) {
  session = s;
  fails = 0;
  onLock = lockCallback || onLock;
  touch();
}

// Repousse le verrouillage automatique (appelé à chaque interaction dans l'admin).
export function touch() {
  if (!session) return;
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => lock(true), IDLE_MS);
}

export function lock(auto = false) {
  session = null;
  clearTimeout(idleTimer);
  if (auto && onLock) onLock();
}

// Première connexion (ou nouveau jeton) : vérifie, ouvre la session et, si demandé, chiffre le jeton sur l'appareil.
export async function unlockWithToken(token, { remember = false, passphrase = '' } = {}, lockCallback) {
  guard();
  if (remember && passphrase.length < 12) throw new Error('La phrase secrète doit faire au moins 12 caractères.');
  let s;
  try { s = await verifyToken(token); } catch (e) { failed(); throw e; }
  if (remember) await saveVault(s, passphrase);
  start(s, lockCallback);
  return s.login;
}

// Connexions suivantes : la phrase secrète déchiffre le jeton, qui est revérifié auprès de GitHub.
export async function unlockWithPassphrase(passphrase, lockCallback) {
  guard();
  const v = readVault();
  if (!v) throw new Error('Aucun jeton mémorisé sur cet appareil.');
  let token;
  try {
    const key = await deriveKey(passphrase, unb64(v.salt));
    token = dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(v.iv) }, key, unb64(v.ct)));
  } catch (_) {
    failed();
    throw new Error('Phrase secrète incorrecte.');
  }
  const s = await verifyToken(token); // un jeton expiré ou révoqué est refusé ici
  start(s, lockCallback);
  return s.login;
}

async function saveVault(s, passphrase) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(passphrase, salt);
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(s.token));
  localStorage.setItem(VAULT_KEY, JSON.stringify({ v: 2, login: s.login, salt: b64(salt), iv: b64(iv), ct: b64(ct), savedAt: new Date().toISOString() }));
}

// Change la phrase secrète (session ouverte requise : le jeton en mémoire est rechiffré).
export async function changePassphrase(passphrase) {
  if (!session) throw new Error('Session verrouillée.');
  if (passphrase.length < 12) throw new Error('La phrase secrète doit faire au moins 12 caractères.');
  await saveVault(session, passphrase);
}

export function forgetDevice() {
  localStorage.removeItem(VAULT_KEY);
}
