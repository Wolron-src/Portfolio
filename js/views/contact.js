import { escapeHtml, t } from '../utils.js';

// Adresses e-mail affichées : personnelle, universitaire, professionnelle (celles qui sont renseignées).
export function contactEmails(contact, lang) {
  const en = lang === 'en';
  return [
    { email: contact.email, label: en ? 'Personal email' : 'E-mail personnel' },
    { email: contact.emailUniversity, label: en ? 'University email · Université Paris-Saclay' : 'E-mail universitaire · Université Paris-Saclay' },
    { email: contact.emailPro, label: en ? 'Work email · Ampere' : 'E-mail professionnel · Ampere' },
  ].filter((e) => e.email);
}

export function renderContactView(data, lang) {
  const contact = data.contact || {};
  const emails = contactEmails(contact, lang);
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

            ${emails.map((e) => `
            <div class="resource-item">
              <div class="contact-email">
                <div class="meta-line">${escapeHtml(e.label)}</div>
                <strong>${escapeHtml(e.email)}</strong>
              </div>
              <div style="display:flex;gap:8px;">
                <button type="button" class="btn btn-secondary btn-sm" data-copy-email="${escapeHtml(e.email)}">
                  ${lang === 'en' ? 'Copy' : 'Copier'}
                </button>
                <a href="mailto:${escapeHtml(e.email)}" class="btn btn-primary btn-sm">
                  ${lang === 'en' ? 'Send mail' : 'Écrire'}
                </a>
              </div>
            </div>`).join('')}

            ${contact.linkedin ? `
              <div class="resource-item">
                <div>
                  <div class="meta-line">LinkedIn</div>
                  <strong>Grégory Jousse</strong>
                </div>
                <a href="${escapeHtml(contact.linkedin)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">
                  ${lang === 'en' ? 'Open profile' : 'Voir le profil'} <span class="chev" aria-hidden="true"></span>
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
                  GitHub <span class="chev" aria-hidden="true"></span>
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
              ${emails.length > 1 ? `
              <div class="form-field">
                <label for="c-to">${lang === 'en' ? 'Send to' : 'Destinataire'}</label>
                <select id="c-to" class="select">
                  ${emails.map((e) => `<option value="${escapeHtml(e.email)}">${escapeHtml(e.label)} (${escapeHtml(e.email)})</option>`).join('')}
                </select>
              </div>` : ''}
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
