// Vérifie la cohérence du contenu de data/ (le site n'a pas de tests automatisés).
// Usage, depuis la racine du dépôt : node tools/check-data.js
// ERREUR = le site sera cassé ou incomplet ; ATTENTION = à corriger quand possible (traduction, média pas encore déposé).
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const errors = [];
const warnings = [];
const BLOCK_TYPES = ['text', 'figure', 'video', 'gallery', 'checklist', 'model3d', 'subproject', 'code', 'fao-demo', 'stewart-demo'];

function load(rel) {
  try { return JSON.parse(readFileSync(join(root, rel), 'utf8')); }
  catch (e) { errors.push(`${rel} : JSON illisible (${e.message})`); return null; }
}
const listJson = (dir) => readdirSync(join(root, dir)).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5));

const index = load('data/index.json') || {};
const home = load('data/accueil.json') || {};
const parcours = load('data/parcours.json') || {};
const files = { 'data/accueil.json': home, 'data/parcours.json': parcours };
['site', 'contact', 'atelier', 'creations'].forEach((n) => { files[`data/${n}.json`] = load(`data/${n}.json`); });

// 1. index.json et fichiers des projets / bureaux d'études : chacun doit avoir l'autre.
const projects = [];
for (const [key, dir] of [['projets', 'data/projets'], ['be', 'data/be']]) {
  const listed = index[key] || [];
  const onDisk = listJson(dir);
  listed.filter((id) => !onDisk.includes(id)).forEach((id) => errors.push(`index.json liste « ${id} » mais ${dir}/${id}.json n'existe pas`));
  onDisk.filter((id) => !listed.includes(id)).forEach((id) => warnings.push(`${dir}/${id}.json existe mais n'est pas listé dans index.json : il n'apparaît pas sur le site`));
  listed.filter((id) => onDisk.includes(id)).forEach((id) => {
    const obj = load(`${dir}/${id}.json`);
    if (!obj) return;
    files[`${dir}/${id}.json`] = obj;
    if (key === 'projets') projects.push(obj);
  });
}

// 2. Références entre contenus.
const projectIds = new Set(projects.map((p) => p.id));
const eduIds = new Set((parcours.education || []).map((e) => e.id));
const expIds = new Set((parcours.experiences || []).map((e) => e.id));
const checkRefs = (where, ids, known, what) => (ids || []).forEach((id) => { if (!known.has(id)) errors.push(`${where} : ${what} « ${id} » introuvable`); });
checkRefs('accueil.json featuredIds', home.featuredIds, projectIds, 'projet');
if (home.nowLink?.startsWith('#/projets/') && !projects.some((p) => p.slug === home.nowLink.slice(10))) errors.push(`accueil.json nowLink : projet « ${home.nowLink} » introuvable`);
projects.forEach((p) => {
  const where = `projets/${p.id}.json`;
  if (!p.slug) errors.push(`${where} : champ « slug » manquant (adresse de la page)`);
  checkRefs(where, p.relatedProjectIds, projectIds, 'projet lié');
  checkRefs(where, p.relatedEducationIds, eduIds, 'formation liée');
  checkRefs(where, p.relatedExperienceIds, expIds, 'expérience liée');
  (p.blocks || p.sections || []).forEach((b, i) => {
    if (!BLOCK_TYPES.includes(b.type)) errors.push(`${where} bloc ${i + 1} : type « ${b.type} » inconnu (connus : ${BLOCK_TYPES.join(', ')})`);
  });
});

// 3. Parcours de tout le contenu : médias locaux absents, traductions manquantes.
// Seuls les textes rédigés sont contrôlés (titres, noms et libellés courts sont souvent identiques en anglais).
const PROSE = new Set(['heading', 'body', 'caption', 'coverCaption', 'description', 'summary', 'intro', 'text', 'message', 'bio', 'items']);
// Un tableau d'objets porte ses propres champs En : seuls les tableaux de textes comptent.
const filled = (v) => (Array.isArray(v) ? v.some((x) => typeof x === 'string') : typeof v === 'string' && v.trim() !== '');

const walk = (node, rel, path) => {
  if (Array.isArray(node)) return node.forEach((v, i) => walk(v, rel, `${path}[${i}]`));
  if (!node || typeof node !== 'object') return;
  for (const [k, v] of Object.entries(node)) {
    const here = path ? `${path}.${k}` : k;
    if (typeof v === 'string' && v.startsWith('assets/') && !existsSync(join(root, decodeURI(v.split(/[?#]/)[0])))) warnings.push(`${rel} ${here} : fichier ${v} absent`);
    const base = k.endsWith('Fr') ? k.slice(0, -2) : k;
    if (!k.endsWith('En') && (k.endsWith('Fr') || PROSE.has(k)) && filled(v) && !filled(node[`${base}En`])) warnings.push(`${rel} ${here} : traduction anglaise ${base}En manquante`);
    walk(v, rel, here);
  }
};
Object.entries(files).forEach(([rel, obj]) => walk(obj, rel, ''));

warnings.forEach((w) => console.log(`ATTENTION  ${w}`));
errors.forEach((e) => console.log(`ERREUR     ${e}`));
console.log(`\n${errors.length} erreur(s), ${warnings.length} avertissement(s).`);
process.exit(errors.length ? 1 : 0);
