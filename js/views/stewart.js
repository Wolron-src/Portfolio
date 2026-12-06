// Plateforme de Stewart (Gough-Stewart) à 6 actionneurs rotatifs : démonstration interactive.
// Cinématique inverse calculée en direct (matrice de rotation + équation de bras de servo),
// rendu 3D en Canvas 2D (projection orthographique), sans dépendance.
// Léger : rien n'est redessiné si rien ne change ; l'animation se met en pause hors écran.

const G = {
  rb: 60,      // rayon des axes de servos sur la base (mm)
  rp: 42,      // rayon des rotules sur la plateforme (mm)
  dB: 12,      // demi-écart angulaire d'une paire de servos (°)
  a: 18,       // longueur du palonnier (mm)
  s: 92,       // longueur des biellettes (mm)
};
const LIM = { x: 15, y: 15, z: 12, roll: 14, pitch: 14, yaw: 20 };
const RAD = Math.PI / 180;

const TXT = {
  fr: {
    hint: 'Déplacez les curseurs ou laissez l’animation tourner : les angles des 6 servos sont recalculés par cinématique inverse. Glissez sur la vue pour la faire pivoter.',
    x: 'X (mm)', y: 'Y (mm)', z: 'Z (mm)', roll: 'Roulis (°)', pitch: 'Tangage (°)', yaw: 'Lacet (°)',
    anim: 'Animation', reset: 'Recentrer', servos: 'Angles des servos', ok: 'Pose atteignable', ko: 'Pose hors d’atteinte : un palonnier ne peut pas rejoindre sa biellette',
    aria: 'Vue 3D d’une plateforme de Stewart à six servomoteurs rotatifs',
    cap: 'Géométrie : base Ø120 mm, plateforme Ø84 mm, palonniers 18 mm, biellettes 92 mm. Pour chaque servo i : l = T + R·Pᵢ − Bᵢ, puis αᵢ = asin(L / √(M² + N²)) − atan2(N, M), avec L = |l|² − (s² − a²), M = 2a·l_z, N = 2a·(cos βᵢ·l_x + sin βᵢ·l_y).',
  },
  en: {
    hint: 'Move the sliders or let the animation run: the 6 servo angles are recomputed by inverse kinematics. Drag the view to rotate it.',
    x: 'X (mm)', y: 'Y (mm)', z: 'Z (mm)', roll: 'Roll (°)', pitch: 'Pitch (°)', yaw: 'Yaw (°)',
    anim: 'Animation', reset: 'Re-centre', servos: 'Servo angles', ok: 'Reachable pose', ko: 'Unreachable pose: a servo horn cannot reach its rod',
    aria: '3D view of a Stewart platform with six rotary servo motors',
    cap: 'Geometry: Ø120 mm base, Ø84 mm platform, 18 mm horns, 92 mm rods. For each servo i: l = T + R·Pᵢ − Bᵢ, then αᵢ = asin(L / √(M² + N²)) − atan2(N, M), with L = |l|² − (s² − a²), M = 2a·l_z, N = 2a·(cos βᵢ·l_x + sin βᵢ·l_y).',
  },
};

// ---------- Géométrie et cinématique inverse ----------
export function buildGeometry() {
  const B = [], P = [], beta = [];
  for (let k = 0; k < 3; k++) {
    const c = k * 120;
    for (const sgn of [-1, 1]) {
      const tb = (c + sgn * G.dB) * RAD;
      B.push([G.rb * Math.cos(tb), G.rb * Math.sin(tb), 0]);
      beta.push(tb + sgn * Math.PI / 2);                 // palonnier tangent, tourné vers l'extérieur de la paire
      const tp = (c + sgn * 30) * RAD;                   // rotule décalée dans le sens du palonnier
      P.push([G.rp * Math.cos(tp), G.rp * Math.sin(tp), 0]);
    }
  }
  // Hauteur de repos : palonniers horizontaux (α = 0)
  const i = 0;
  const hx = B[i][0] + G.a * Math.cos(beta[i]), hy = B[i][1] + G.a * Math.sin(beta[i]);
  const h0 = Math.sqrt(G.s ** 2 - (P[i][0] - hx) ** 2 - (P[i][1] - hy) ** 2);
  return { B, P, beta, h0 };
}

function rotation(roll, pitch, yaw) {   // R = Rz(yaw)·Ry(pitch)·Rx(roll)
  const [cr, sr, cp, sp, cy, sy] = [Math.cos(roll), Math.sin(roll), Math.cos(pitch), Math.sin(pitch), Math.cos(yaw), Math.sin(yaw)];
  return [
    [cy * cp, cy * sp * sr - sy * cr, cy * sp * cr + sy * sr],
    [sy * cp, sy * sp * sr + cy * cr, sy * sp * cr - cy * sr],
    [-sp, cp * sr, cp * cr],
  ];
}

export function solveStewart(geo, pose) {
  const R = rotation(pose.roll * RAD, pose.pitch * RAD, pose.yaw * RAD);
  const T = [pose.x, pose.y, geo.h0 + pose.z];
  const out = { ok: true, alpha: [], A: [], Pw: [] };
  for (let i = 0; i < 6; i++) {
    const p = geo.P[i];
    const q = [0, 1, 2].map((r) => T[r] + R[r][0] * p[0] + R[r][1] * p[1] + R[r][2] * p[2]);
    const l = [q[0] - geo.B[i][0], q[1] - geo.B[i][1], q[2] - geo.B[i][2]];
    const L = l[0] ** 2 + l[1] ** 2 + l[2] ** 2 - (G.s ** 2 - G.a ** 2);
    const M = 2 * G.a * l[2];
    const N = 2 * G.a * (Math.cos(geo.beta[i]) * l[0] + Math.sin(geo.beta[i]) * l[1]);
    const ratio = L / Math.sqrt(M * M + N * N);
    let al;
    if (Math.abs(ratio) > 1) { out.ok = false; al = Math.sign(ratio) * Math.PI / 2 - Math.atan2(N, M); }
    else al = Math.asin(ratio) - Math.atan2(N, M);
    const ca = Math.cos(al);
    out.alpha.push(al);
    out.A.push([geo.B[i][0] + G.a * ca * Math.cos(geo.beta[i]), geo.B[i][1] + G.a * ca * Math.sin(geo.beta[i]), geo.B[i][2] + G.a * Math.sin(al)]);
    out.Pw.push(q);
  }
  return out;
}

// ---------- Rendu HTML ----------
export function renderStewart(lang) {
  const en = lang === 'en';
  const t = TXT[en ? 'en' : 'fr'];
  const slider = (k) => `
    <label class="sw-slider"><span>${t[k]}</span>
      <input type="range" data-sw="${k}" min="${-LIM[k]}" max="${LIM[k]}" step="0.5" value="0" />
      <output data-sw-out="${k}">0</output>
    </label>`;
  return `
    <figure class="stewart" id="stewart" data-lang="${en ? 'en' : 'fr'}">
      <div class="shaft-top">
        <p class="hint">${t.hint}</p>
        <div class="tp-controls">
          <label class="tp-toggle"><input type="checkbox" id="sw-anim" checked /> ${t.anim}</label>
          <button type="button" class="btn btn-ghost btn-sm" id="sw-reset">${t.reset}</button>
        </div>
      </div>
      <div class="sw-body">
        <canvas class="sw-canvas" role="img" aria-label="${t.aria}"></canvas>
        <div class="sw-panel">
          <div class="sw-sliders">${['x', 'y', 'z', 'roll', 'pitch', 'yaw'].map(slider).join('')}</div>
          <div class="sw-servos">
            <div class="meta-line">${t.servos}</div>
            ${[1, 2, 3, 4, 5, 6].map((i) => `
              <div class="sw-servo"><span>S${i}</span><span class="sw-bar"><i data-sw-bar="${i - 1}"></i></span><output data-sw-angle="${i - 1}"></output></div>`).join('')}
          </div>
          <p class="sw-status" id="sw-status" role="status"></p>
        </div>
      </div>
      <figcaption class="tp-hyp">${t.cap}</figcaption>
    </figure>`;
}

// ---------- Interaction / animation ----------
export function mountStewart() {
  const root = document.getElementById('stewart');
  if (!root) return;
  const t = TXT[root.dataset.lang] || TXT.fr;
  const canvas = root.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const geo = buildGeometry();
  const pose = { x: 0, y: 0, z: 0, roll: 0, pitch: 0, yaw: 0 };
  const view = { az: -35 * RAD, el: 24 * RAD };
  const animBox = root.querySelector('#sw-anim');
  const status = root.querySelector('#sw-status');
  const sliders = Object.fromEntries([...root.querySelectorAll('[data-sw]')].map((el) => [el.dataset.sw, el]));
  const outs = Object.fromEntries([...root.querySelectorAll('[data-sw-out]')].map((el) => [el.dataset.swOut, el]));
  const bars = [...root.querySelectorAll('[data-sw-bar]')];
  const angles = [...root.querySelectorAll('[data-sw-angle]')];
  const dec = root.dataset.lang === 'en' ? '.' : ',';
  const fmt = (v, p = 1) => v.toFixed(p).replace('.', dec);
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) animBox.checked = false;

  let W = 0, H = 0, dpr = 1, dirty = true, raf = 0, visible = true, t0 = null;

  function resize() {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = r.width; H = r.height;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    dirty = true; schedule();
  }

  // Projection orthographique (z vers le haut), centrée sous la plateforme
  function proj([x, y, z]) {
    const ca = Math.cos(view.az), sa = Math.sin(view.az), ce = Math.cos(view.el), se = Math.sin(view.el);
    const x1 = ca * x - sa * y, y1 = sa * x + ca * y;           // rotation autour de z
    const zc = z - geo.h0 * 0.45;
    const sc = Math.min(W, H) / 230;
    return [W / 2 + x1 * sc, H / 2 - (zc * ce - y1 * se) * sc, y1 * ce + zc * se];
  }

  function draw() {
    dirty = false;
    const cs = getComputedStyle(root);
    const ink = cs.getPropertyValue('--ink').trim() || '#111';
    const muted = cs.getPropertyValue('--ink-muted').trim() || '#888';
    const accent = cs.getPropertyValue('--accent').trim() || '#2563eb';
    const res = solveStewart(geo, pose);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';

    // Sol / base
    const disk = (r, z, fill, stroke, n = 48) => {
      ctx.beginPath();
      for (let k = 0; k <= n; k++) { const a = k / n * 2 * Math.PI; const [u, v] = proj([r * Math.cos(a), r * Math.sin(a), z]); k ? ctx.lineTo(u, v) : ctx.moveTo(u, v); }
      ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = stroke; ctx.lineWidth = 1.2; ctx.stroke();
    };
    disk(G.rb + 14, -6, 'rgba(127,127,127,.10)', muted);
    disk(G.rb + 14, 0, 'rgba(127,127,127,.16)', muted);

    // Servos (blocs) + palonniers
    const items = [];
    for (let i = 0; i < 6; i++) {
      const b = geo.B[i], ab = [b[0], b[1], b[2]];
      items.push({ z: proj(ab)[2], fn: () => {
        const c = Math.cos(geo.beta[i] + Math.PI / 2), s = Math.sin(geo.beta[i] + Math.PI / 2);
        const pts = [[-6, -3], [6, -3], [6, 3], [-6, 3]].map(([u, v]) => proj([b[0] + c * u * 1.4 - s * v * 1.4, b[1] + s * u * 1.4 + c * v * 1.4, -1]));
        ctx.beginPath(); pts.forEach(([u, v], k) => (k ? ctx.lineTo(u, v) : ctx.moveTo(u, v))); ctx.closePath();
        ctx.fillStyle = muted; ctx.globalAlpha = 0.55; ctx.fill(); ctx.globalAlpha = 1;
        const [x0, y0] = proj(b), [x1, y1] = proj(res.A[i]);
        ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      } });
      items.push({ z: (proj(res.A[i])[2] + proj(res.Pw[i])[2]) / 2, fn: () => {
        const [x1, y1] = proj(res.A[i]), [x2, y2] = proj(res.Pw[i]);
        ctx.strokeStyle = res.ok ? ink : '#dc2626'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        ctx.fillStyle = ink; [[x1, y1], [x2, y2]].forEach(([u, v]) => { ctx.beginPath(); ctx.arc(u, v, 2.6, 0, 7); ctx.fill(); });
      } });
    }
    items.sort((p, q) => p.z - q.z).forEach((it) => it.fn());

    // Plateforme (hexagone) + « œil »
    const Rm = rotation(pose.roll * RAD, pose.pitch * RAD, pose.yaw * RAD);
    const T = [pose.x, pose.y, geo.h0 + pose.z];
    const world = (p) => [0, 1, 2].map((r) => T[r] + Rm[r][0] * p[0] + Rm[r][1] * p[1] + Rm[r][2] * p[2]);
    ctx.beginPath(); res.Pw.map(proj).forEach(([u, v], k) => (k ? ctx.lineTo(u, v) : ctx.moveTo(u, v))); ctx.closePath();
    ctx.fillStyle = 'rgba(226,232,240,.85)'; ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 1.6; ctx.stroke();
    const eye = []; for (let k = 0; k <= 32; k++) { const a = k / 32 * 2 * Math.PI; eye.push(proj(world([14 * Math.cos(a), 14 * Math.sin(a), 0.5]))); }
    ctx.beginPath(); eye.forEach(([u, v], k) => (k ? ctx.lineTo(u, v) : ctx.moveTo(u, v))); ctx.fillStyle = '#334155'; ctx.fill();
    const [ex, ey] = proj(world([0, 0, 1])); ctx.beginPath(); ctx.arc(ex, ey, 4.5, 0, 7); ctx.fillStyle = '#fde68a'; ctx.shadowColor = '#fbbf24'; ctx.shadowBlur = 12; ctx.fill(); ctx.shadowBlur = 0;
    // Normale de la plateforme
    const [n0x, n0y] = proj(world([0, 0, 0])), [n1x, n1y] = proj(world([0, 0, 34]));
    ctx.strokeStyle = accent; ctx.setLineDash([5, 4]); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(n0x, n0y); ctx.lineTo(n1x, n1y); ctx.stroke(); ctx.setLineDash([]);

    // Panneau : angles des servos
    res.alpha.forEach((al, i) => {
      const deg = al / RAD;
      angles[i].textContent = `${fmt(deg)}°`;
      const pct = Math.max(-1, Math.min(1, deg / 90));
      bars[i].style.left = pct < 0 ? `${50 + pct * 50}%` : '50%';
      bars[i].style.width = `${Math.abs(pct) * 50}%`;
    });
    status.textContent = res.ok ? t.ok : t.ko;
    status.classList.toggle('is-ko', !res.ok);
  }

  const syncSliders = () => Object.entries(sliders).forEach(([k, el]) => { el.value = pose[k]; outs[k].textContent = fmt(pose[k]); });

  function frame(now) {
    raf = 0;
    if (!root.isConnected) return;
    if (animBox.checked) {
      if (t0 === null) t0 = now;
      const s = (now - t0) / 1000;
      // Mouvement lent et « vivant », façon GLaDOS qui observe
      pose.roll = 9 * Math.sin(s * 0.7);
      pose.pitch = 8 * Math.sin(s * 0.53 + 1.1);
      pose.yaw = 14 * Math.sin(s * 0.31);
      pose.x = 6 * Math.sin(s * 0.41 + 0.4);
      pose.y = 6 * Math.sin(s * 0.37 + 2.0);
      pose.z = 6 * Math.sin(s * 0.6);
      syncSliders();
      dirty = true;
    }
    if (dirty) draw();
    schedule();
  }
  function schedule() {
    const need = root.isConnected && visible && (animBox.checked || dirty);
    if (need && !raf) raf = requestAnimationFrame(frame);
  }

  Object.entries(sliders).forEach(([k, el]) => el.addEventListener('input', () => {
    animBox.checked = false; t0 = null;
    pose[k] = Number(el.value); outs[k].textContent = fmt(pose[k]);
    dirty = true; schedule();
  }));
  animBox.addEventListener('change', () => { t0 = null; dirty = true; schedule(); });
  root.querySelector('#sw-reset').addEventListener('click', () => {
    animBox.checked = false; Object.keys(pose).forEach((k) => { pose[k] = 0; }); syncSliders(); dirty = true; schedule();
  });

  // Rotation de la vue au glisser
  let drag = null;
  canvas.addEventListener('pointerdown', (e) => { drag = [e.clientX, e.clientY, view.az, view.el]; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    view.az = drag[2] - (e.clientX - drag[0]) * 0.01;
    if (e.pointerType === 'mouse') view.el = Math.max(-0.1, Math.min(1.3, drag[3] + (e.clientY - drag[1]) * 0.01));
    dirty = true; schedule();
  });
  ['pointerup', 'pointercancel'].forEach((ev) => canvas.addEventListener(ev, () => { drag = null; }));

  if ('ResizeObserver' in window) {
    const ro = new ResizeObserver(() => { if (!root.isConnected) { ro.disconnect(); return; } resize(); });
    ro.observe(canvas);
  }
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(([e]) => {
      if (!root.isConnected) { io.disconnect(); return; }
      visible = e.isIntersecting; t0 = null; schedule();
    });
    io.observe(root);
  }
  syncSliders();
  resize();
}
