// Page 404 : adresse inconnue ou projet introuvable. Clin d'œil au contrôle qualité, avec un retour clair au menu.
export function renderNotFoundView(lang) {
  const en = lang === 'en';
  return `
    <section class="notfound">
      <div class="container notfound-inner">
        <figure class="notfound-drawing" aria-hidden="true">
          <svg viewBox="0 0 360 220" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
            <!-- Pièce : un arbre épaulé vu de face -->
            <path d="M60 80h70v-22h100v22h70v60h-70v22H130v-22H60z" class="nf-part"/>
            <path d="M40 110h280" stroke-dasharray="14 5 3 5" class="nf-axis"/>
            <!-- Cote -->
            <path d="M130 186v12M230 186v12M130 192h100" class="nf-dim"/>
            <path d="M136 188l-6 4 6 4M224 188l6 4-6 4" class="nf-dim"/>
            <text x="180" y="184" text-anchor="middle" class="nf-dim-text">404 ±0,00</text>
            <!-- Tampon -->
            <g transform="rotate(-12 268 46)" class="nf-stamp">
              <rect x="206" y="28" width="124" height="38" rx="4"/>
              <text x="268" y="53" text-anchor="middle">${en ? 'REJECTED' : 'NON CONFORME'}</text>
            </g>
          </svg>
        </figure>
        <div class="notfound-copy">
          <p class="page-eyebrow">${en ? 'Error 404 · Quality control' : 'Erreur 404 · Contrôle qualité'}</p>
          <h1>${en ? 'Part out of tolerance' : 'Pièce hors tolérance'}</h1>
          <p>${en
            ? 'This page was machined with a bit too much play: quality control could not find it anywhere in the workshop and sent it to the scrap bin. No worries, the rest of the production line works fine.'
            : 'Cette page a été usinée avec un peu trop de jeu : le contrôle qualité ne l’a retrouvée nulle part dans l’atelier et l’a envoyée au rebut. Pas d’inquiétude, le reste de la chaîne de production fonctionne très bien.'}</p>
          <div class="hero-actions">
            <a href="#/" class="btn btn-primary">${en ? 'Back to the home page' : 'Retour à l’accueil'}</a>
            <a href="#/projets" class="btn btn-secondary">${en ? 'See my projects' : 'Voir mes projets'}</a>
            <a href="#/contact" class="btn btn-ghost">${en ? 'Report the defect' : 'Signaler le défaut'}</a>
          </div>
        </div>
      </div>
    </section>`;
}
