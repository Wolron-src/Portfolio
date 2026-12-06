// Arbre étagé paramétrique : deux poignées modifient le diamètre et la longueur du tronçon central,
// les cotes, la masse, les trajectoires de tournage (style FAO) et le temps d'usinage se recalculent.
// Phase 10 : brut serré dans le mandrin à gauche, outil à charioter venant de la droite.
// Seul le côté droit (Ø central + Ø16 + face) est accessible ; le Ø20 est usiné en reprise (phase 20).
// Dessin en SVG, sans dépendance. L'outil est animé (une seule transform par image, pause hors écran).
const S = 5.2;            // px par mm
const X0 = 46, CY = 150;  // origine et axe
const A = { d: 20, l: 30 }, C = { d: 16, l: 26 };
const LIM = { d: [26, 44], l: [22, 50] };
const CH = 1.5;           // chanfrein, mm

// Hypothèses d'usinage (tournage, acier C45, plaquette carbure)
const CUT = {
  bars: [25, 30, 35, 40, 45, 50, 55, 60],  // barres standard (Ø mm)
  face: 1.5,                                // surépaisseur de dressage par face (mm)
  ap: 2,                                    // profondeur de passe radiale en ébauche (mm)
  allow: 0.3,                               // surépaisseur radiale laissée pour la finition (mm)
  clear: 1,                                 // dégagement (mm)
  rough: { vc: 200, f: 0.25 },              // m/min, mm/tr
  finish: { vc: 250, f: 0.1 },
  nMax: 3000,                               // tr/min
  rapid: 10000,                             // mm/min
  toolChange: 6,                            // s, un changement d'outil ébauche → finition
  jawGap: 6,                                // mm laissés entre les mors et l'épaulement
};

// Vitesse d'affichage de l'outil animé (px SVG par seconde) : volontairement lente.
const ANIM = { rapid: 260, rough: 95, finish: 60, pauseEnd: 1800 };

const TXT = {
  fr: { hint: 'Faites glisser les deux points bleus : les cotes, la masse, les trajectoires d’usinage et le temps de cycle se recalculent.', mat: 'Matière', matV: 'Acier C45', mass: 'Masse', len: 'Longueur', time: 'Temps phase 10 estimé', bar: 'Brut', passes: 'Passes d’ébauche', gripD: 'Diamètre du tronçon central', gripL: 'Longueur du tronçon central', unit: 'mm', kg: 'kg', dec: ',', toggle: 'Trajectoires', play: 'Simulation', lRough: 'Ébauche', lFinish: 'Finition', lRapid: 'Rapide', lStock: 'Brut', lJaw: 'Mors', reprise: 'Reprise phase 20', hyp: 'Phase 10 : brut serré dans le mandrin, outil venant de la droite — seul le côté droit est accessible, le Ø20 et la face gauche sont usinés en reprise (phase 20, non comptée). Hypothèses : plaquette carbure — ébauche Vc 200 m/min, f 0,25 mm/tr, ap 2 mm ; finition Vc 250 m/min, f 0,1 mm/tr ; N max 3000 tr/min ; rapide 10 m/min ; hors temps de montage. Une seule moitié est tracée (symétrie de révolution).' },
  en: { hint: 'Drag the two blue dots: dimensions, mass, toolpaths and cycle time update live.', mat: 'Material', matV: 'C45 steel', mass: 'Mass', len: 'Length', time: 'Est. op. 10 time', bar: 'Stock', passes: 'Roughing passes', gripD: 'Centre section diameter', gripL: 'Centre section length', unit: 'mm', kg: 'kg', dec: '.', toggle: 'Toolpaths', play: 'Simulation', lRough: 'Roughing', lFinish: 'Finishing', lRapid: 'Rapid', lStock: 'Stock', lJaw: 'Jaws', reprise: 'Op. 20 (re-chuck)', hyp: 'Op. 10: stock held in the chuck, tool coming from the right — only the right-hand side is reachable; the Ø20 and the left face are turned after re-chucking (op. 20, not counted). Assumptions: carbide insert — roughing Vc 200 m/min, f 0.25 mm/rev, ap 2 mm; finishing Vc 250 m/min, f 0.1 mm/rev; max 3000 rpm; rapid 10 m/min; setup time excluded. Only one half is drawn (axial symmetry).' }
};

const fmt = (n, dec, p = 0) => n.toFixed(p).replace('.', dec);
const fmtTime = (sec) => {
  const s = Math.round(sec);
  const m = Math.floor(s / 60);
  return m ? `${m} min ${String(s % 60).padStart(2, '0')} s` : `${s} s`;
};

export function renderShaft(lang) {
  const t = TXT[lang === 'en' ? 'en' : 'fr'];
  return `
    <figure class="hero-drawing shaft" id="shaft" data-lang="${lang === 'en' ? 'en' : 'fr'}">
      <div class="shaft-top">
        <p class="hint">${t.hint}</p>
        <div class="tp-controls">
          <label class="tp-toggle"><input type="checkbox" id="sh-tp" checked /> ${t.toggle}</label>
          <label class="tp-toggle"><input type="checkbox" id="sh-play" checked /> ${t.play}</label>
        </div>
      </div>
      <svg viewBox="0 0 640 350" role="group" aria-label="${lang === 'en' ? 'Stepped shaft drawing with turning toolpaths' : 'Mise en plan d’un arbre étagé avec trajectoires de tournage'}">
        <g id="sh-dyn"></g>
        <g id="sh-tool" class="tool" aria-hidden="true">
          <polygon class="tool-holder" points="7,-13 15,-4 30,-4 30,-46 16,-46 7,-24"/>
          <polygon class="tool-insert" points="0,0 15,-4 7,-13"/>
        </g>
        <g id="sh-grips">
          <g class="grip" id="sh-gd" tabindex="0" role="slider" aria-label="${t.gripD}" aria-orientation="vertical">
            <circle class="pulse" r="14"/><circle class="halo" r="26"/><circle class="dot" r="11"/><circle r="30" fill="transparent"/>
          </g>
          <g class="grip" id="sh-gl" tabindex="0" role="slider" aria-label="${t.gripL}" aria-orientation="horizontal">
            <circle class="halo" r="26"/><circle class="dot" r="11"/><circle r="30" fill="transparent"/>
          </g>
        </g>
      </svg>
      <div class="tp-legend" aria-hidden="true">
        <span><i class="lg-stock"></i>${t.lStock}</span>
        <span><i class="lg-jaw"></i>${t.lJaw}</span>
        <span><i class="lg-rough"></i>${t.lRough}</span>
        <span><i class="lg-finish"></i>${t.lFinish}</span>
        <span><i class="lg-rapid"></i>${t.lRapid}</span>
      </div>
      <dl class="shaft-data">
        <div><dt>${t.mat}</dt><dd>${t.matV}</dd></div>
        <div><dt>${t.len}</dt><dd id="sh-len"></dd></div>
        <div><dt>${t.mass}</dt><dd id="sh-mass"></dd></div>
        <div><dt>${t.bar}</dt><dd id="sh-bar"></dd></div>
        <div><dt>${t.passes}</dt><dd id="sh-passes"></dd></div>
        <div class="sh-time"><dt>${t.time}</dt><dd id="sh-time"></dd></div>
      </dl>
      <figcaption class="tp-hyp">${t.hyp}</figcaption>
    </figure>`;
}

// Calcule la phase 10 (en mm : u = abscisse depuis la face gauche finie, r = rayon) :
// liste ordonnée des mouvements et temps de cycle.
function computeToolpaths(d, l) {
  const total = A.l + l + C.l;
  const rA = A.d / 2, rB = d / 2, rC = C.d / 2;
  const dMax = Math.max(A.d, d, C.d);
  const barD = CUT.bars.find((b) => b >= dMax + 3) || dMax + 5;
  const R = barD / 2;
  const uL = -CUT.face, uR = total + CUT.face;   // extrémités du brut
  const uStart = uR + CUT.clear;                 // point d'attaque, à droite
  const uStop = A.l;                             // limite gauche accessible : épaulement Ø central / Ø20
  const safe = R + CUT.clear;
  const home = [uStart + 4, safe + 3];

  // Tronçons accessibles depuis la droite, de droite à gauche.
  const reach = [
    { u0: A.l + l, u1: total, r: rC },
    { u0: A.l, u1: A.l + l, r: rB },
  ];

  const moves = [];  // { kind: 'rapid'|'rough'|'finish', a:[u,r], b:[u,r] }
  let pos = home;
  const go = (kind, p) => { moves.push({ kind, a: pos, b: p }); pos = p; };
  const rapid = (p) => {   // rapide sans collision : on dégage au-dessus du brut avant tout déplacement axial vers la gauche
    if (Math.abs(p[0] - pos[0]) > 1e-6) {
      if (p[0] < pos[0] - 1e-6 && pos[1] < safe) go('rapid', [pos[0], safe]);
      go('rapid', [p[0], pos[1] < safe && p[0] < pos[0] ? safe : pos[1]]);
    }
    if (Math.abs(p[1] - pos[1]) > 1e-6) go('rapid', p);
  };

  // 1. Dressage de la face droite
  rapid([total, safe]);
  go('rough', [total, 0]);
  go('rapid', [total + CUT.clear, 0]);
  go('rapid', [total + CUT.clear, safe]);

  // 2. Chariotage d'ébauche, de droite à gauche, jusqu'au premier épaulement rencontré.
  const finals = reach.map((s) => s.r + CUT.allow);
  const levels = [];
  for (let r = R - CUT.ap; r > Math.min(...finals); r -= CUT.ap) levels.push(r);
  levels.push(...finals);
  const lv = [...new Set(levels.map((r) => Math.round(r * 1000) / 1000))].filter((r) => r < R).sort((a, b) => b - a);
  let passes = 0;
  for (const lvl of lv) {
    let stop = uStop;
    for (const s of reach) { if (s.r + CUT.allow > lvl + 1e-6) { stop = s.u1; break; } }
    if (stop >= uStart - 0.01) continue;
    rapid([uStart, lvl + CUT.clear]);
    go('rapid', [uStart, lvl]);
    go('rough', [stop, lvl]);
    go('rapid', [stop + CUT.clear * 0.7, lvl + CUT.clear]);
    go('rapid', [uStart, lvl + CUT.clear]);
    passes++;
  }

  // 3. Finition du contour accessible (chanfrein, Ø16, épaulement, Ø central)
  const prof = [[uStart, rC - CH], [total, rC - CH], [total - CH, rC], [A.l + l, rC], [A.l + l, rB], [uStop, rB]];
  rapid([uStart, safe]);
  go('rapid', prof[0]);
  for (let i = 1; i < prof.length; i++) go('finish', prof[i]);
  go('rapid', [uStop, safe]);
  go('rapid', home);

  // Temps : t = L / (f·N), N = 1000·Vc / (π·D), plafonnée ; rapides à vitesse constante.
  let sec = CUT.toolChange;
  for (const m of moves) {
    const len = Math.hypot(m.b[0] - m.a[0], m.b[1] - m.a[1]);
    if (m.kind === 'rapid') { sec += (len / CUT.rapid) * 60; continue; }
    const c = m.kind === 'finish' ? CUT.finish : CUT.rough;
    const D = Math.max(m.a[1] + m.b[1], 4);   // diamètre moyen du mouvement
    const N = Math.min(CUT.nMax, (1000 * c.vc) / (Math.PI * D));
    sec += (len / (c.f * N)) * 60;
  }

  return { moves, barD, R, uL, uR, rA, passes, sec, jaw: [uL - 1, A.l - CUT.jawGap] };
}

export function mountShaft() {
  const root = document.getElementById('shaft');
  if (!root) return;
  const t = TXT[root.dataset.lang];
  const svg = root.querySelector('svg');
  const dyn = root.querySelector('#sh-dyn');
  const tool = root.querySelector('#sh-tool');
  const gd = root.querySelector('#sh-gd');
  const gl = root.querySelector('#sh-gl');
  const tpToggle = root.querySelector('#sh-tp');
  const playToggle = root.querySelector('#sh-play');
  const st = { d: 36, l: 36 };
  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (reduceMotion) playToggle.checked = false;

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

  // (u, r) en mm → coordonnées SVG (demi-profil supérieur)
  const px = ([u, r]) => [X0 + u * S, CY - r * S];

  function toolpathSvg(tp) {
    const [sx0] = px([tp.uL, 0]), [sx1] = px([tp.uR, 0]);
    const stock = `<rect class="tp-stock" x="${sx0}" y="${CY - tp.R * S}" width="${sx1 - sx0}" height="${2 * tp.R * S}"/>`;
    const [jx0] = px([tp.jaw[0], 0]), [jx1] = px([tp.jaw[1], 0]);
    const jh = 16, jy = CY - tp.R * S;
    const jaws = `<rect class="tp-jaw" x="${jx0}" y="${jy - jh}" width="${jx1 - jx0}" height="${jh}"/>
      <rect class="tp-jaw" x="${jx0}" y="${CY + tp.R * S}" width="${jx1 - jx0}" height="${jh}"/>`;
    // Zone non accessible en phase 10 (Ø20) : hachurée + étiquette
    const [ax0] = px([0, 0]), [ax1] = px([A.l, 0]);
    const yTop = CY - tp.R * S, yA = CY - tp.rA * S;
    const reprise = `<rect class="tp-reprise" x="${ax0}" y="${yTop}" width="${ax1 - ax0}" height="${yA - yTop}"/>
      ${yA - yTop > 16 ? `<text class="tp-label" x="${(ax0 + ax1) / 2}" y="${(yTop + yA) / 2 + 4}" text-anchor="middle">${t.reprise}</text>` : ''}`;
    const segs = tp.moves.map((m) => {
      const [x1, y1] = px(m.a), [x2, y2] = px(m.b);
      return `<line class="tp-${m.kind}" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`;
    }).join('');
    // Ordre : brut (contour) → matière restante animée → zone de reprise → mors → trajectoires statiques
    return `<g class="toolpaths">${stock}<path id="sh-material" class="tp-material" d=""/>${reprise}${jaws}<g class="tp-static">${segs}</g></g>`;
  }

  // ---------- Animation de l'outil ----------
  // Trace progressive + enlèvement de matière. La matière restante est un profil de hauteurs
  // (rayon restant) échantillonné tous les DU mm ; l'outil, de largeur TOOL_W vers la droite,
  // abaisse ce profil là où il passe en avance de travail.
  const DU = 0.25, TOOL_W = 2.5;
  let path = [];        // segments : kind, a/b en px, ma/mb en mm, durée en ms
  let pathDur = 0;
  let t0 = null, raf = 0, visible = true;
  let sim = null;       // état de la simulation pour le cycle courant
  let geo = null;       // { uL, uR, R }
  let els = {};         // éléments SVG (recréés à chaque draw)

  function buildAnim(tp) {
    path = tp.moves.map((m) => {
      const a = px(m.a), b = px(m.b);
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      return { kind: m.kind, a, b, ma: m.a, mb: m.b, dur: (len / ANIM[m.kind]) * 1000 };
    }).filter((s) => s.dur > 0);
    pathDur = path.reduce((s, x) => s + x.dur, 0) + ANIM.pauseEnd;
    geo = { uL: tp.uL, uR: tp.uR, R: tp.R };
    els = {
      material: root.querySelector('#sh-material'),
      trail: Object.fromEntries(['rapid', 'rough', 'finish'].map((k) => [k, root.querySelector(`#sh-trail .tp-${k}`)])),
      current: root.querySelector('#sh-trail .tp-current'),
    };
    t0 = null;
    resetSim();
    placeTool(path[0]?.a || [0, 0]);
    applyMode();
  }

  function resetSim() {
    const n = Math.ceil((geo.uR - geo.uL) / DU) + 1;
    sim = { cycle: -1, idx: 0, done: 0, h: new Float32Array(n).fill(geo.R), d: { rapid: '', rough: '', finish: '' }, dirty: true };
    for (const k in els.trail) els.trail[k]?.setAttribute('d', '');
    els.current?.setAttribute('x2', els.current.getAttribute('x1'));
  }

  // Enlève la matière balayée par la pointe de l'outil de p vers q (mm).
  function cut(p, q) {
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const n = Math.max(1, Math.ceil(len / DU));
    const h = sim.h;
    for (let i = 0; i <= n; i++) {
      const u = p[0] + (q[0] - p[0]) * i / n, r = p[1] + (q[1] - p[1]) * i / n;
      const i0 = Math.max(0, Math.ceil((u - geo.uL) / DU)), i1 = Math.min(h.length - 1, Math.floor((u + TOOL_W - geo.uL) / DU));
      for (let j = i0; j <= i1; j++) if (h[j] > r) { h[j] = r; sim.dirty = true; }
    }
  }

  function renderMaterial() {
    if (!sim.dirty || !els.material) return;
    sim.dirty = false;
    const h = sim.h, x = (j) => (X0 + (geo.uL + j * DU) * S).toFixed(1);
    let top = '', bot = '', j0 = 0;
    for (let j = 1; j <= h.length; j++) {
      if (j < h.length && Math.abs(h[j] - h[j0]) < 1e-4) continue;
      const yT = (CY - Math.max(0, h[j0]) * S).toFixed(1), yB = (CY + Math.max(0, h[j0]) * S).toFixed(1);
      const xe = x(Math.min(j, h.length - 1));
      top += `L${x(j0)},${yT} L${xe},${yT} `;
      bot = `L${xe},${yB} L${x(j0)},${yB} ` + bot;
      j0 = j;
    }
    els.material.setAttribute('d', `M${x(0)},${CY} ${top}${bot}Z`);
  }

  // Avance la simulation jusqu'au temps k (ms) du cycle ; renvoie la position de l'outil (px).
  function advance(k) {
    let acc = 0;
    for (let i = 0; i < path.length; i++) {
      const s = path[i];
      if (k > acc + s.dur && i >= sim.done) {            // segment terminé : on le fige dans la trace
        if (s.kind !== 'rapid') cut(i === sim.idx && sim.from ? sim.from : s.ma, s.mb);
        sim.d[s.kind] += `M${s.a[0].toFixed(1)},${s.a[1].toFixed(1)}L${s.b[0].toFixed(1)},${s.b[1].toFixed(1)}`;
        els.trail[s.kind]?.setAttribute('d', sim.d[s.kind]);
        sim.done = i + 1; sim.from = null;
      }
      if (k <= acc + s.dur) {                            // segment en cours
        const f = (k - acc) / s.dur;
        const p = [s.a[0] + (s.b[0] - s.a[0]) * f, s.a[1] + (s.b[1] - s.a[1]) * f];
        const m = [s.ma[0] + (s.mb[0] - s.ma[0]) * f, s.ma[1] + (s.mb[1] - s.ma[1]) * f];
        if (sim.idx !== i) { sim.idx = i; sim.from = s.ma; }
        if (s.kind !== 'rapid') { cut(sim.from || s.ma, m); sim.from = m; }
        if (els.current) {
          els.current.setAttribute('class', `tp-current tp-${s.kind}`);
          els.current.setAttribute('x1', s.a[0].toFixed(1)); els.current.setAttribute('y1', s.a[1].toFixed(1));
          els.current.setAttribute('x2', p[0].toFixed(1)); els.current.setAttribute('y2', p[1].toFixed(1));
        }
        return p;
      }
      acc += s.dur;
    }
    if (els.current) els.current.setAttribute('x2', els.current.getAttribute('x1'));
    return path[path.length - 1]?.b || [0, 0];
  }

  function placeTool([x, y]) { tool.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`); }
  function frame(now) {
    raf = 0;
    if (!root.isConnected) return;               // la page a changé : on s'arrête
    if (t0 === null) { t0 = now; resetSim(); sim.cycle = 0; }
    const el = now - t0;
    const cycle = Math.floor(el / pathDur);
    if (cycle !== sim.cycle) { resetSim(); sim.cycle = cycle; }
    placeTool(advance(el % pathDur));
    renderMaterial();
    schedule();
  }
  // Simulation active : trace progressive + matière ; sinon trajectoires complètes statiques.
  function applyMode() {
    const playing = playToggle.checked;
    root.classList.toggle('sim-on', playing);
    if (!playing && sim) { resetSim(); els.material?.setAttribute('d', ''); }
  }
  function schedule() {
    const on = playToggle.checked && tpToggle.checked && visible && root.isConnected;
    tool.style.display = tpToggle.checked ? '' : 'none';
    if (on && !raf) raf = requestAnimationFrame(frame);
    if (!on && raf) { cancelAnimationFrame(raf); raf = 0; }
  }
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (!root.isConnected) { io.disconnect(); return; }
      if (visible) t0 = null;
      schedule();
    });
    io.observe(root);
  }

  function draw() {
    const { d, l } = st;
    const xa = X0 + A.l * S, xb = xa + l * S, xc = xb + C.l * S;
    const rA = A.d / 2 * S, rB = d / 2 * S, rC = C.d / 2 * S, c = CH * S;
    const top = `M${X0},${CY - rA + c} L${X0 + c},${CY - rA} L${xa},${CY - rA} L${xa},${CY - rB} L${xb},${CY - rB} L${xb},${CY - rC} L${xc - c},${CY - rC} L${xc},${CY - rC + c}`;
    const bot = `L${xc},${CY + rC - c} L${xc - c},${CY + rC} L${xb},${CY + rC} L${xb},${CY + rB} L${xa},${CY + rB} L${xa},${CY + rA} L${X0 + c},${CY + rA} L${X0},${CY + rA - c} Z`;
    const yb = CY + rB;
    const total = A.l + l + C.l;
    const tp = computeToolpaths(d, l);
    const showTp = tpToggle.checked;
    dyn.innerHTML = `
      ${showTp ? toolpathSvg(tp) : ''}
      <path class="outline" d="${top} ${bot}"/>
      <line class="edge" x1="${X0 + c}" y1="${CY - rA}" x2="${X0 + c}" y2="${CY + rA}"/>
      <line class="edge" x1="${xc - c}" y1="${CY - rC}" x2="${xc - c}" y2="${CY + rC}"/>
      ${showTp ? `<g class="toolpaths"><g id="sh-trail"><path class="tp-rapid" d=""/><path class="tp-rough" d=""/><path class="tp-finish" d=""/><line class="tp-current" x1="0" y1="0" x2="0" y2="0"/></g><g class="tp-static">${tp.moves.filter((m) => m.kind === 'finish').map((m) => {
        const [x1, y1] = px(m.a), [x2, y2] = px(m.b);
        return `<line class="tp-finish" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`;
      }).join('')}</g></g>` : ''}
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
    root.querySelector('#sh-bar').textContent = `Ø${tp.barD} × ${fmt(tp.uR - tp.uL, t.dec, 0)}`;
    root.querySelector('#sh-passes').textContent = `${tp.passes}`;
    root.querySelector('#sh-time').textContent = `≈ ${fmtTime(tp.sec)}`;
    buildAnim(tp);
    schedule();
  }

  const clamp = (v, [a, b]) => Math.max(a, Math.min(b, Math.round(v)));
  const toSvg = (e) => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };

  // Pendant un glissement, on ne redessine qu'une fois par image.
  let pending = false;
  const redraw = () => { if (pending) return; pending = true; requestAnimationFrame(() => { pending = false; draw(); }); };

  gd.addEventListener('pointerdown', (e) => { e.preventDefault(); gd.setPointerCapture(e.pointerId); gd.classList.add('drag'); root.querySelector('.pulse')?.remove(); });
  gd.addEventListener('pointermove', (e) => { if (!gd.classList.contains('drag')) return; const v = clamp(2 * (CY - toSvg(e).y) / S, LIM.d); if (v !== st.d) { st.d = v; redraw(); } });
  gl.addEventListener('pointerdown', (e) => { e.preventDefault(); gl.setPointerCapture(e.pointerId); gl.classList.add('drag'); root.querySelector('.pulse')?.remove(); });
  gl.addEventListener('pointermove', (e) => { if (!gl.classList.contains('drag')) return; const v = clamp((toSvg(e).x - (X0 + A.l * S)) / S, LIM.l); if (v !== st.l) { st.l = v; redraw(); } });
  [gd, gl].forEach((g) => { ['pointerup', 'pointercancel'].forEach((ev) => g.addEventListener(ev, () => g.classList.remove('drag'))); });

  const keys = (g, key, lim) => g.addEventListener('keydown', (e) => {
    const step = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key];
    if (step) { st[key] = clamp(st[key] + step, lim); draw(); e.preventDefault(); }
    else if (e.key === 'Home') { st[key] = lim[0]; draw(); e.preventDefault(); }
    else if (e.key === 'End') { st[key] = lim[1]; draw(); e.preventDefault(); }
  });
  keys(gd, 'd', LIM.d); keys(gl, 'l', LIM.l);
  tpToggle.addEventListener('change', () => { root.classList.toggle('tp-off', !tpToggle.checked); draw(); });
  playToggle.addEventListener('change', () => { t0 = null; applyMode(); if (playToggle.checked) resetSim(); else placeTool(path[0]?.a || [0, 0]); schedule(); });
  draw();
}

export { computeToolpaths as _computeToolpaths };
