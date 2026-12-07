// Bloc « code » des pages projet : texte à gauche, fenêtre de code à droite.
// Le fichier (block.src) est chargé à l'affichage ; tant qu'il n'existe pas, la fenêtre affiche un emplacement réservé.
// Coloration volontairement simple (commentaires, balises XML, chaînes, nombres) : pas de dépendance externe.
import { escapeHtml } from './utils.js';

const MAX_BYTES = 200 * 1024;

function highlight(code, lang) {
  const esc = escapeHtml(code);
  const l = String(lang || '').toLowerCase();
  if (/xml|html|gimx/.test(l)) {
    return esc
      .replace(/(&lt;!--[\s\S]*?--&gt;)/g, '<span class="tok-com">$1</span>')
      .replace(/(&lt;\/?)([\w:.-]+)/g, (m, a, b) => `${a}<span class="tok-tag">${b}</span>`)
      .replace(/([\w:.-]+)=(&quot;[^&]*?&quot;)/g, '<span class="tok-attr">$1</span>=<span class="tok-str">$2</span>');
  }
  // Langages à commentaires # ou // (ini, conf, sh, python, c, js…)
  return esc.split('\n').map((line) => {
    const m = /^(.*?)(\s*(?:#|\/\/|;).*)$/.exec(line);
    const [body, com] = m && !/["']/.test(m[1]) ? [m[1], m[2]] : [line, ''];
    return body
      .replace(/(&quot;.*?&quot;|'[^']*')/g, '<span class="tok-str">$1</span>')
      .replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="tok-num">$1</span>')
      + (com ? `<span class="tok-com">${com}</span>` : '');
  }).join('\n');
}

export function renderCodeWindow(block, lang) {
  const en = lang === 'en';
  const name = block.caption || (block.src ? block.src.split('/').pop() : 'config');
  return `
    <figure class="code-window" data-code-src="${escapeHtml(block.src || '')}" data-code-lang="${escapeHtml(block.codeLang || '')}">
      <div class="code-titlebar">
        <span class="code-dots" aria-hidden="true"><i></i><i></i><i></i></span>
        <span class="code-name">${escapeHtml(name)}</span>
        ${block.codeLang ? `<span class="code-lang">${escapeHtml(block.codeLang)}</span>` : ''}
        <button type="button" class="code-copy" data-code-copy hidden>${en ? 'Copy' : 'Copier'}</button>
      </div>
      <div class="code-body">
        <div class="code-empty">
          <span class="code-empty-icon" aria-hidden="true">&lt;/&gt;</span>
          <strong>${en ? 'Configuration file coming soon' : 'Fichier de configuration à venir'}</strong>
          <span>${en ? 'The commented code will appear here.' : 'Le code commenté s’affichera ici.'}</span>
        </div>
      </div>
    </figure>`;
}

export function mountCodeBlocks(root = document) {
  root.querySelectorAll('.code-window[data-code-src]').forEach(async (win) => {
    const src = win.dataset.codeSrc;
    if (!src || win.dataset.loaded) return;
    win.dataset.loaded = '1';
    try {
      const res = await fetch(src, { cache: 'no-cache' });
      if (!res.ok) return;
      const text = (await res.text()).replace(/\r\n?/g, '\n').replace(/\n+$/, '');
      if (!text || text.length > MAX_BYTES || /^\s*<!doctype html/i.test(text)) return;
      const lines = text.split('\n');
      win.querySelector('.code-body').innerHTML = `<pre class="code-pre" tabindex="0"><code>${highlight(text, win.dataset.codeLang)
        .split('\n').map((l, i) => `<span class="code-line"><span class="code-ln" aria-hidden="true">${i + 1}</span>${l || ' '}</span>`).join('\n')}</code></pre>`;
      win.classList.add('is-loaded');
      win.style.setProperty('--ln-w', `${String(lines.length).length + 1}ch`);
      const btn = win.querySelector('[data-code-copy]');
      if (btn && navigator.clipboard) {
        btn.hidden = false;
        const label = btn.textContent;
        btn.addEventListener('click', async () => {
          try { await navigator.clipboard.writeText(text); btn.textContent = '✓'; } catch (_) { /* ignoré */ }
          setTimeout(() => { btn.textContent = label; }, 1500);
        });
      }
    } catch (_) { /* fichier absent : l'emplacement réservé reste affiché */ }
  });
}
