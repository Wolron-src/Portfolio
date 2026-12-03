let loading = null;
// Charge la visionneuse 3D (≈0,9 Mo) uniquement quand une page en a besoin.
export function ensureModelViewer() {
  if (customElements.get('model-viewer')) return Promise.resolve();
  if (!loading) {
    loading = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.type = 'module';
      s.src = './js/vendor/model-viewer.min.js';
      s.onload = resolve;
      s.onerror = () => { loading = null; reject(new Error('Visionneuse 3D indisponible')); };
      document.head.appendChild(s);
    });
  }
  return loading;
}
