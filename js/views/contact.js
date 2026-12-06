import { escapeHtml, t } from '../utils.js';

export function renderContactView(data, lang) {
  const contact = data.contact || {};
  return `
    <section class="page-header">
      <div class="container">
        <p class="page-eyebrow">${lang === 'en' ? 'Work-study · Internship · Questions' : 'Alternance · Stage · Questions'}</p>
        <h1>Contact</h1>
        <p>${escapeHtml(t(lang, contact.introFr, contact.introEn))}</p>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="grid-2">
          <div class="panel" style="display:grid;gap:14px;align-content:start;">
            <h2 class="panel-title">${lang === 'en' ? 'Direct channels' : 'Coordonnées directes'}</h2>

            <div class="resource-item">
              <div>
                <div class="meta-line">Email</div>
                <strong>${escapeHtml(contact.email || '')}</strong>
              </div>
              <div style="display:flex;gap:8px;">
                <button type="button" class="btn btn-secondary btn-sm" id="copy-email-btn" data-email="${escapeHtml(contact.email || '')}">
                  ${lang === 'en' ? 'Copy' : 'Copier'}
                </button>
                <a href="mailto:${escapeHtml(contact.email || '')}" class="btn btn-primary btn-sm">
                  ${lang === 'en' ? 'Send mail' : 'Écrire'}
                </a>
              </div>
            </div>

            ${contact.linkedin ? `
              <div class="resource-item">
                <div>
                  <div class="meta-line">LinkedIn</div>
                  <strong>Grégory Jousse</strong>
                </div>
                <a href="${escapeHtml(contact.linkedin)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">
                  ${lang === 'en' ? 'Open profile' : 'Voir le profil'} &rarr;
                </a>
              </div>
            ` : ''}

            <div class="resource-item" data-cv>
              <div>
                <div class="meta-line">${lang === 'en' ? 'Résumé' : 'CV'}</div>
                <strong>${lang === 'en' ? 'Résumé (PDF)' : 'Mon CV (PDF)'}</strong>
              </div>
              <a href="assets/cv/CV-Gregory-Jousse.pdf" target="_blank" rel="noopener" class="btn btn-secondary btn-sm">${lang === 'en' ? 'Download' : 'Télécharger'}</a>
            </div>

            ${contact.github ? `
              <div class="resource-item">
                <div>
                  <div class="meta-line">GitHub</div>
                  <strong>${escapeHtml(contact.github)}</strong>
                </div>
                <a href="${escapeHtml(contact.github)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">
                  GitHub &rarr;
                </a>
              </div>
            ` : ''}
          </div>

          <div class="panel">
            <h2 class="panel-title" style="margin-bottom:8px;">${lang === 'en' ? 'Send a message' : 'Préparer un message'}</h2>
            <p style="margin:0 0 16px;color:var(--ink-secondary);font-size:0.92rem;">
              ${lang === 'en'
                ? 'Compose your message below to open it pre-filled in your mail application.'
                : 'Rédigez votre message ci-dessous pour l’ouvrir pré-rempli dans votre messagerie.'}
            </p>
            <form id="contact-mailto-form" style="display:grid;gap:12px;">
              <div class="form-field">
                <label for="c-subject">${lang === 'en' ? 'Subject' : 'Objet'}</label>
                <input id="c-subject" class="input" type="text" required placeholder="${lang === 'en' ? 'Contact via portfolio' : 'Prise de contact portfolio'}" />
              </div>
              <div class="form-field">
                <label for="c-body">${lang === 'en' ? 'Message' : 'Message'}</label>
                <textarea id="c-body" class="textarea" required placeholder="${lang === 'en' ? 'Hello Grégory…' : 'Bonjour Grégory…'}"></textarea>
              </div>
              <button type="submit" class="btn btn-primary">${lang === 'en' ? 'Open email client' : 'Ouvrir dans ma messagerie'}</button>
            </form>
          </div>
        </div>
      </div>
    </section>
  `;
}
