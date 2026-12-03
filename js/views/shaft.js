// Arbre étagé paramétrique : deux poignées modifient le diamètre et la longueur du tronçon central,
// les cotes et la masse se recalculent. Dessin en SVG, sans dépendance.
const S = 5.2;            // px par mm
const X0 = 46, CY = 150;  // origine et axe
const A = { d: 20, l: 30 }, C = { d: 16, l: 26 };
const LIM = { d: [26, 44], l: [22, 50] };
const CH = 1.5;           // chanfrein, mm

const TXT = {
  fr: { hint: 'Faites glisser les deux points bleus : les cotes et la masse se recalculent.', mat: 'Matière', matV: 'Acier', mass: 'Masse', len: 'Longueur', gripD: 'Diamètre du tronçon central', gripL: 'Longueur du tronçon central', unit: 'mm', kg: 'kg', dec: ',' },
  en: { hint: 'Drag the two blue dots: dimensions and mass update live.', mat: 'Material', matV: 'Steel', mass: 'Mass', len: 'Length', gripD: 'Centre section diameter', gripL: 'Centre section length', unit: 'mm', kg: 'kg', dec: '.' }
};

const fmt = (n, dec, p = 0) => n.toFixed(p).replace('.', dec);

export function renderShaft(lang) {
  const t = TXT[lang === 'en' ? 'en' : 'fr'];
  return `
    <figure class="hero-drawing shaft" id="shaft" data-lang="${lang === 'en' ? 'en' : 'fr'}">
      <p class="hint">${t.hint}</p>
      <svg viewBox="0 0 640 350" role="group" aria-label="${lang === 'en' ? 'Stepped shaft drawing' : 'Mise en plan d’un arbre étagé'}">
        <g id="sh-dyn"></g>
        <g id="sh-grips">
          <g class="grip" id="sh-gd" tabindex="0" role="slider" aria-label="${t.gripD}" aria-orientation="vertical">
            <circle class="pulse" r="14"/><circle class="halo" r="26"/><circle class="dot" r="11"/><circle r="30" fill="transparent"/>
          </g>
          <g class="grip" id="sh-gl" tabindex="0" role="slider" aria-label="${t.gripL}" aria-orientation="horizontal">
            <circle class="halo" r="26"/><circle class="dot" r="11"/><circle r="30" fill="transparent"/>
          </g>
        </g>
      </svg>
      <dl class="shaft-data">
        <div><dt>${t.mat}</dt><dd>${t.matV}</dd></div>
        <div><dt>${t.len}</dt><dd id="sh-len"></dd></div>
        <div><dt>${t.mass}</dt><dd id="sh-mass"></dd></div>
      </dl>
    </figure>`;
}

export function mountShaft() {
  const root = document.getElementById('shaft');
  if (!root) return;
  const t = TXT[root.dataset.lang];
  const svg = root.querySelector('svg');
  const dyn = root.querySelector('#sh-dyn');
  const gd = root.querySelector('#sh-gd');
  const gl = root.querySelector('#sh-gl');
  const st = { d: 36, l: 36 };

  const arrow = (x, y, dir) => {   // pointe en (x,y), dir : 'l','r','u','d'
    const a = 9, b = 3.2;
    const p = { l: [[x, y], [x + a, y - b], [x + a, y + b]], r: [[x, y], [x - a, y - b], [x - a, y + b]],
                u: [[x, y], [x - b, y + a], [x + b, y + a]], d: [[x, y], [x - b, y - a], [x + b, y - a]] }[dir];
    return `<polygon class="arrow" points="${p.map((q) => q.join(',')).join(' ')}"/>`;
  };
  const hdim = (x1, x2, y, yFrom, label) => `
    <line class="dim" x1="${x1}" y1="${yFrom + 4}" x2="${x1}" y2="${y + 7}"/><line class="dim" x1="${x2}" y1="${yFrom + 4}" x2="${x2}" y2="${y + 7}"/>
    <line class="dim" x1="${x1}" y1="${y}" x2="${x2}" y2="${y}"/>${arrow(x1, y, 'l')}${arrow(x2, y, 'r')}
    <text class="dimtext" x="${(x1 + x2) / 2}" y="${y - 7}" text-anchor="middle">${label}</text>`;
  const vdim = (x, r, label) => {
    const w = label.length * 9.6 + 10;
    return `<line class="dim" x1="${x}" y1="${CY - r}" x2="${x}" y2="${CY + r}"/>${arrow(x, CY - r, 'u')}${arrow(x, CY + r, 'd')}
      <rect class="dimbg" x="${x + 6}" y="${CY - 14}" width="${w}" height="26"/><text class="dimtext" x="${x + 11}" y="${CY + 7}">${label}</text>`;
  };

  function draw() {
    const { d, l } = st;
    const xa = X0 + A.l * S, xb = xa + l * S, xc = xb + C.l * S;
    const rA = A.d / 2 * S, rB = d / 2 * S, rC = C.d / 2 * S, c = CH * S;
    const top = `M${X0},${CY - rA + c} L${X0 + c},${CY - rA} L${xa},${CY - rA} L${xa},${CY - rB} L${xb},${CY - rB} L${xb},${CY - rC} L${xc - c},${CY - rC} L${xc},${CY - rC + c}`;
    const bot = `L${xc},${CY + rC - c} L${xc - c},${CY + rC} L${xb},${CY + rC} L${xb},${CY + rB} L${xa},${CY + rB} L${xa},${CY + rA} L${X0 + c},${CY + rA} L${X0},${CY + rA - c} Z`;
    const yb = CY + rB;
    const total = A.l + l + C.l;
    dyn.innerHTML = `
      <path class="outline" d="${top} ${bot}"/>
      <line class="edge" x1="${X0 + c}" y1="${CY - rA}" x2="${X0 + c}" y2="${CY + rA}"/>
      <line class="edge" x1="${xc - c}" y1="${CY - rC}" x2="${xc - c}" y2="${CY + rC}"/>
      <line class="axis" x1="${X0 - 20}" y1="${CY}" x2="${xc + 20}" y2="${CY}"/>
      ${vdim(X0 + A.l * S / 2 - 14, rA, `Ø${A.d} h6`)}
      ${vdim((xa + xb) / 2 - 8, rB, `Ø${d}`)}
      ${vdim(xb + C.l * S / 2 - 10, rC, `Ø${C.d}`)}
      ${hdim(X0, xa, yb + 40, CY + rA, A.l)}
      ${hdim(xa, xb, yb + 40, yb, l)}
      ${hdim(xb, xc, yb + 40, CY + rC, C.l)}
      ${hdim(X0, xc, yb + 78, CY + rA, total)}`;
    gd.setAttribute('transform', `translate(${(xa + xb) / 2 + 40} ${CY - rB})`);
    gl.setAttribute('transform', `translate(${xb} ${CY + rB})`);
    gd.setAttribute('aria-valuemin', LIM.d[0]); gd.setAttribute('aria-valuemax', LIM.d[1]); gd.setAttribute('aria-valuenow', d); gd.setAttribute('aria-valuetext', `Ø${d} ${t.unit}`);
    gl.setAttribute('aria-valuemin', LIM.l[0]); gl.setAttribute('aria-valuemax', LIM.l[1]); gl.setAttribute('aria-valuenow', l); gl.setAttribute('aria-valuetext', `${l} ${t.unit}`);
    const vol = Math.PI / 4 * (A.d ** 2 * A.l + d ** 2 * l + C.d ** 2 * C.l);   // mm³
    const kg = vol * 7.85e-6;
    root.querySelector('#sh-len').textContent = `${total} ${t.unit}`;
    root.querySelector('#sh-mass').textContent = `${fmt(kg, t.dec, 3)} ${t.kg}`;
  }

  const clamp = (v, [a, b]) => Math.max(a, Math.min(b, Math.round(v)));
  const toSvg = (e) => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };

  gd.addEventListener('pointerdown', (e) => { e.preventDefault(); gd.setPointerCapture(e.pointerId); gd.classList.add('drag'); root.querySelector('.pulse')?.remove(); });
  gd.addEventListener('pointermove', (e) => { if (!gd.classList.contains('drag')) return; st.d = clamp(2 * (CY - toSvg(e).y) / S, LIM.d); draw(); });
  gl.addEventListener('pointerdown', (e) => { e.preventDefault(); gl.setPointerCapture(e.pointerId); gl.classList.add('drag'); root.querySelector('.pulse')?.remove(); });
  gl.addEventListener('pointermove', (e) => { if (!gl.classList.contains('drag')) return; st.l = clamp((toSvg(e).x - (X0 + A.l * S)) / S, LIM.l); draw(); });
  [gd, gl].forEach((g) => { ['pointerup', 'pointercancel'].forEach((ev) => g.addEventListener(ev, () => g.classList.remove('drag'))); });

  const keys = (g, key, lim) => g.addEventListener('keydown', (e) => {
    const step = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key];
    if (step) { st[key] = clamp(st[key] + step, lim); draw(); e.preventDefault(); }
    else if (e.key === 'Home') { st[key] = lim[0]; draw(); e.preventDefault(); }
    else if (e.key === 'End') { st[key] = lim[1]; draw(); e.preventDefault(); }
  });
  keys(gd, 'd', LIM.d); keys(gl, 'l', LIM.l);
  draw();
}
