import { store } from './store.js';
import { showToast } from './utils.js';

// Téléverse un fichier : sur GitHub si le jeton est configuré, sinon aperçu local (petits fichiers seulement).
export async function uploadFile(file) {
  const gh = store.getGithubConfig();
  if (gh.owner && gh.repo && gh.token) {
    showToast('Envoi du fichier sur GitHub…');
    const path = await store.uploadImageToGithub(file);
    showToast(`Fichier envoyé : ${path}`, 'success');
    return path;
  }
  if (file.size > 1.5 * 1024 * 1024) {
    throw new Error('Fichier trop lourd pour un aperçu local : configure le jeton GitHub (onglet GitHub Sync) pour le téléverser.');
  }
  return await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => { showToast('Fichier chargé en aperçu local.'); resolve(String(reader.result || '')); };
    reader.onerror = () => reject(new Error('Lecture du fichier impossible'));
    reader.readAsDataURL(file);
  });
}
