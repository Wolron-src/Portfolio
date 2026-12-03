// Traduction FR -> EN avec glossaire technique imposé.
// 1) API de traduction intégrée au navigateur (Chrome récent, hors ligne) si disponible.
// 2) Sinon service public MyMemory. Le résultat est une proposition : l'admin la relit, puis la publie.
let nativeTranslator = null;

function escapeRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

function protect(text, glossary) {
  const terms = [...(glossary || [])].filter((g) => g.fr && g.en).sort((a, b) => b.fr.length - a.fr.length);
  const map = [];
  let out = text;
  terms.forEach((g) => {
    const re = new RegExp(`(^|[^\\p{L}\\p{N}])(${escapeRe(g.fr)})(?=$|[^\\p{L}\\p{N}])`, 'giu');
    out = out.replace(re, (_, pre, found) => {
      const key = `QZ${map.length}ZQ`;
      const plural = /s$/i.test(found) && !/s$/i.test(g.fr);
      map.push(g.en + (plural && !/s$/.test(g.en) ? 's' : ''));
      return `${pre}${key}`;
    });
  });
  return { out, map };
}

function restore(text, map) {
  return text.replace(/QZ\s?(\d+)\s?ZQ/gi, (_, i) => map[Number(i)] ?? '');
}

async function viaNative(text) {
  if (!('Translator' in self)) return null;
  try {
    if (!nativeTranslator) {
      const avail = await self.Translator.availability({ sourceLanguage: 'fr', targetLanguage: 'en' });
      if (avail === 'unavailable') return null;
      nativeTranslator = await self.Translator.create({ sourceLanguage: 'fr', targetLanguage: 'en' });
    }
    return await nativeTranslator.translate(text);
  } catch { return null; }
}

async function viaMyMemory(text) {
  const chunks = text.match(/[^.!?\n]+[.!?]*\s*|\n+/g) || [text];
  const parts = [];
  let buf = '';
  for (const c of chunks) {
    if ((buf + c).length > 420) { parts.push(buf); buf = c; } else buf += c;
  }
  if (buf) parts.push(buf);
  const res = [];
  for (const p of parts) {
    if (!p.trim()) { res.push(p); continue; }
    const r = await fetch(`https://api.mymemory.translated.net/get?langpair=fr|en&q=${encodeURIComponent(p.trim())}`);
    if (!r.ok) throw new Error('Service de traduction indisponible');
    const j = await r.json();
    const t = j?.responseData?.translatedText;
    if (!t || /MYMEMORY WARNING|QUERY LENGTH LIMIT/i.test(t)) throw new Error('Quota du service de traduction atteint');
    res.push(t + (/\s$/.test(p) ? ' ' : ''));
  }
  return res.join('');
}

export async function translateFrToEn(text, glossary) {
  const src = String(text || '').trim();
  if (!src) return '';
  const paras = src.split(/\n{2,}/);
  const out = [];
  for (const para of paras) {
    const { out: protectedText, map } = protect(para, glossary);
    let tr = await viaNative(protectedText);
    if (tr == null) tr = await viaMyMemory(protectedText);
    out.push(restore(tr, map));
  }
  return out.join('\n\n');
}
