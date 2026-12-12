import { escapeHtml, t } from '../utils.js';

export function renderMaintenanceView(data, lang) {
  const m = data.site?.maintenance || {};
  const email = data.contact?.email || '';

  return `
    <div class="maintenance-wrap">
      <section class="maintenance-box">
        <div class="meta-line" style="margin-bottom:8px;">MAINTENANCE</div>
        <h1 style="margin:0 0 12px;font-size:1.65rem;">
          ${escapeHtml(t(lang, m.titleFr || 'Site en maintenance', m.titleEn || 'Site under maintenance'))}
        </h1>
        <p style="margin:0 0 18px;color:var(--ink-secondary);">
          ${escapeHtml(t(lang, m.messageFr || 'Mise à jour en cours.', m.messageEn || 'Update in progress.'))}
        </p>
        ${m.eta ? `<p class="meta-line" style="margin:0 0 18px;">${escapeHtml(m.eta)}</p>` : ''}

        ${m.showContact ? `
          <div style="display:flex;flex-wrap:wrap;gap:10px;">
            ${email ? `<a href="mailto:${escapeHtml(email)}" class="btn btn-primary btn-sm">${lang === 'en' ? 'Contact by email' : 'Contacter par email'}</a>` : ''}
            ${data.contact?.linkedin ? `<a href="${escapeHtml(data.contact.linkedin)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">LinkedIn <span class="chev" aria-hidden="true"></span></a>` : ''}
          </div>
        ` : ''}
      </section>
    </div>
  `;
}
