import { store } from '../store.js';
import { escapeHtml } from '../utils.js';

let selectedNodeKey = null;

function buildGraphModel(data) {
  const nodes = [];
  const edges = [];

  const projects = data.projects || [];
  const edu = data.education || [];
  const exp = data.experiences || [];
  const skills = data.profile?.skills || [];

  const width = 960;
  const height = 500;

  // Left column: Education & Experiences
  const contextItems = [
    ...exp.map((x) => ({ ...x, kind: 'exp', label: x.title })),
    ...edu.map((x) => ({ ...x, kind: 'edu', label: x.title }))
  ];
  contextItems.forEach((item, i) => {
    const y = ((i + 1) / (contextItems.length + 1)) * height;
    nodes.push({
      key: `${item.kind}:${item.id}`,
      rawId: item.id,
      kind: item.kind,
      label: item.label,
      x: 165,
      y
    });
  });

  // Center column: Projects
  projects.forEach((p, i) => {
    const y = ((i + 1) / (projects.length + 1)) * height;
    nodes.push({
      key: `proj:${p.id}`,
      rawId: p.id,
      kind: 'proj',
      label: p.title,
      x: width / 2,
      y
    });
  });

  // Right column: Skills
  skills.forEach((sk, i) => {
    const y = ((i + 1) / (skills.length + 1)) * height;
    nodes.push({
      key: `skill:${sk.name}`,
      rawId: sk.name,
      kind: 'skill',
      label: sk.name,
      x: width - 165,
      y
    });
  });

  const nodeSet = new Set(nodes.map((n) => n.key));

  projects.forEach((p) => {
    const pKey = `proj:${p.id}`;
    (p.relatedProjectIds || []).forEach((rid) => {
      const tKey = `proj:${rid}`;
      if (nodeSet.has(tKey) && pKey < tKey) {
        edges.push({ from: pKey, to: tKey, type: 'proj-proj' });
      }
    });
    (p.relatedEducationIds || []).forEach((eid) => {
      const tKey = `edu:${eid}`;
      if (nodeSet.has(tKey)) edges.push({ from: pKey, to: tKey, type: 'proj-edu' });
    });
    (p.relatedExperienceIds || []).forEach((xid) => {
      const tKey = `exp:${xid}`;
      if (nodeSet.has(tKey)) edges.push({ from: pKey, to: tKey, type: 'proj-exp' });
    });
    (p.tags || []).forEach((tag) => {
      const tKey = `skill:${tag}`;
      if (nodeSet.has(tKey)) edges.push({ from: pKey, to: tKey, type: 'proj-skill' });
    });
  });

  return { nodes, edges, width, height };
}

function nodeColor(kind) {
  if (kind === 'proj') return '#E05A33';
  if (kind === 'edu') return '#60A5FA';
  if (kind === 'exp') return '#34D399';
  return '#F59E0B';
}

function shortLabel(text, max = 26) {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

export function renderAdminGraph(data) {
  const { nodes, edges, width, height } = buildGraphModel(data);
  const byKey = Object.fromEntries(nodes.map((n) => [n.key, n]));

  if (!selectedNodeKey || !byKey[selectedNodeKey]) {
    selectedNodeKey = nodes.find((n) => n.kind === 'proj')?.key || nodes[0]?.key || null;
  }

  const connectedKeys = new Set();
  if (selectedNodeKey) {
    connectedKeys.add(selectedNodeKey);
    edges.forEach((e) => {
      if (e.from === selectedNodeKey) connectedKeys.add(e.to);
      if (e.to === selectedNodeKey) connectedKeys.add(e.from);
    });
  }

  const selectedNode = selectedNodeKey ? byKey[selectedNodeKey] : null;
  const projects = data.projects || [];
  const selectedProj = selectedNode?.kind === 'proj'
    ? projects.find((p) => p.id === selectedNode.rawId)
    : null;

  return `
    <div class="obsidian-shell">
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;">
        <div>
          <strong style="font-size:1.05rem;">Graphe des liaisons</strong>
          <div style="font-size:0.84rem;color:#A1A1AA;">
            Cliquez sur un nœud pour inspecter ses liens. Sélectionnez un projet pour ajouter ou retirer des liaisons.
          </div>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:12px;font-size:0.78rem;color:#D4D4D8;">
          <span>● <span style="color:#E05A33;">Projets</span></span>
          <span>● <span style="color:#34D399;">Expériences</span></span>
          <span>● <span style="color:#60A5FA;">Formations</span></span>
          <span>● <span style="color:#F59E0B;">Compétences</span></span>
        </div>
      </div>

      <div class="obsidian-canvas-wrap">
        <svg class="obsidian-svg" viewBox="0 0 ${width} ${height}" preserveAspectRatio="xMidYMid meet">
          ${edges.map((e) => {
            const a = byKey[e.from];
            const b = byKey[e.to];
            if (!a || !b) return '';
            const active = selectedNodeKey && (e.from === selectedNodeKey || e.to === selectedNodeKey);
            const curveX = (a.x + b.x) / 2;
            const pathD = a.x === b.x
              ? `M ${a.x} ${a.y} Q ${a.x - 70} ${(a.y + b.y) / 2} ${b.x} ${b.y}`
              : `M ${a.x} ${a.y} C ${curveX} ${a.y}, ${curveX} ${b.y}, ${b.x} ${b.y}`;
            return `<path d="${pathD}" fill="none" stroke="${active ? '#E05A33' : '#2E3038'}" stroke-width="${active ? '2' : '1'}" opacity="${active ? '0.95' : '0.65'}" />`;
          }).join('')}

          ${nodes.map((n) => {
            const isSelected = n.key === selectedNodeKey;
            const isDim = selectedNodeKey && !connectedKeys.has(n.key);
            const fill = nodeColor(n.kind);
            return `
              <g class="graph-node" data-node-key="${escapeHtml(n.key)}" style="cursor:pointer;opacity:${isDim ? '0.32' : '1'};">
                <circle cx="${n.x}" cy="${n.y}" r="${isSelected ? 9 : 6}" fill="${fill}" stroke="${isSelected ? '#FFFFFF' : '#111215'}" stroke-width="2" />
                <text x="${n.kind === 'skill' ? n.x + 12 : (n.kind === 'proj' ? n.x : n.x - 12)}"
                      y="${n.kind === 'proj' ? n.y - 12 : n.y + 4}"
                      text-anchor="${n.kind === 'skill' ? 'start' : (n.kind === 'proj' ? 'middle' : 'end')}"
                      fill="${isSelected ? '#FFFFFF' : '#D4D4D8'}"
                      font-family="IBM Plex Sans, sans-serif"
                      font-size="11.5"
                      font-weight="${isSelected ? '600' : '400'}">
                  ${escapeHtml(shortLabel(n.label))}
                </text>
              </g>
            `;
          }).join('')}
        </svg>
      </div>

      ${selectedProj ? `
        <div style="background:#18191D;border:1px solid #2C2D35;border-radius:6px;padding:16px;display:grid;gap:12px;">
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;">
            <strong>Liaisons du projet : ${escapeHtml(selectedProj.title)}</strong>
            <span style="font-size:0.8rem;color:#A1A1AA;">Rien n'est en ligne avant « Publier »</span>
          </div>

          <div style="display:grid;gap:10px;">
            <div>
              <div style="font-size:0.8rem;color:#A1A1AA;margin-bottom:6px;">Projets similaires liés :</div>
              <div style="display:flex;flex-wrap:wrap;gap:6px;">
                ${projects.filter((p) => p.id !== selectedProj.id).map((other) => {
                  const linked = (selectedProj.relatedProjectIds || []).includes(other.id);
                  return `
                    <button type="button" data-toggle-link="proj" data-source-id="${escapeHtml(selectedProj.id)}" data-target-id="${escapeHtml(other.id)}"
                      style="padding:4px 10px;border-radius:4px;border:1px solid ${linked ? '#E05A33' : '#32343D'};background:${linked ? '#2A1B17' : '#111215'};color:${linked ? '#FDBA74' : '#A1A1AA'};cursor:pointer;font-size:0.8rem;">
                      ${linked ? '✓ ' : '+ '}${escapeHtml(other.title)}
                    </button>
                  `;
                }).join('')}
              </div>
            </div>

            <div>
              <div style="font-size:0.8rem;color:#A1A1AA;margin-bottom:6px;">Formations &amp; Expériences liées :</div>
              <div style="display:flex;flex-wrap:wrap;gap:6px;">
                ${(data.education || []).map((ed) => {
                  const linked = (selectedProj.relatedEducationIds || []).includes(ed.id);
                  return `
                    <button type="button" data-toggle-link="edu" data-source-id="${escapeHtml(selectedProj.id)}" data-target-id="${escapeHtml(ed.id)}"
                      style="padding:4px 10px;border-radius:4px;border:1px solid ${linked ? '#60A5FA' : '#32343D'};background:${linked ? '#172554' : '#111215'};color:${linked ? '#BFDBFE' : '#A1A1AA'};cursor:pointer;font-size:0.8rem;">
                      ${linked ? '✓ ' : '+ '}Formation : ${escapeHtml(ed.title)}
                    </button>
                  `;
                }).join('')}
                ${(data.experiences || []).map((ex) => {
                  const linked = (selectedProj.relatedExperienceIds || []).includes(ex.id);
                  return `
                    <button type="button" data-toggle-link="exp" data-source-id="${escapeHtml(selectedProj.id)}" data-target-id="${escapeHtml(ex.id)}"
                      style="padding:4px 10px;border-radius:4px;border:1px solid ${linked ? '#34D399' : '#32343D'};background:${linked ? '#064E3B' : '#111215'};color:${linked ? '#A7F3D0' : '#A1A1AA'};cursor:pointer;font-size:0.8rem;">
                      ${linked ? '✓ ' : '+ '}Exp. : ${escapeHtml(ex.title)}
                    </button>
                  `;
                }).join('')}
              </div>
            </div>

            <div>
              <div style="font-size:0.8rem;color:#A1A1AA;margin-bottom:6px;">Compétences liées :</div>
              <div style="display:flex;flex-wrap:wrap;gap:6px;">
                ${(data.profile?.skills || []).map((sk) => {
                  const linked = (selectedProj.tags || []).includes(sk.name);
                  return `
                    <button type="button" data-toggle-link="skill" data-source-id="${escapeHtml(selectedProj.id)}" data-target-id="${escapeHtml(sk.name)}"
                      style="padding:4px 10px;border-radius:4px;border:1px solid ${linked ? '#F59E0B' : '#32343D'};background:${linked ? '#451A03' : '#111215'};color:${linked ? '#FDE68A' : '#A1A1AA'};cursor:pointer;font-size:0.8rem;">
                      ${linked ? '✓ ' : '+ '}${escapeHtml(sk.name)}
                    </button>
                  `;
                }).join('')}
              </div>
            </div>
          </div>
        </div>
      ` : `
        <div style="background:#18191D;border:1px solid #2C2D35;border-radius:6px;padding:14px;font-size:0.88rem;color:#A1A1AA;">
          Nœud sélectionné : <strong style="color:#FFFFFF;">${escapeHtml(selectedNode?.label || 'Aucun')}</strong> — Cliquez sur un nœud Projet (orange, au centre) pour éditer ses connexions.
        </div>
      `}
    </div>
  `;
}

export function bindAdminGraphEvents(rerender) {
  document.querySelectorAll('.graph-node').forEach((g) => {
    g.addEventListener('click', () => {
      selectedNodeKey = g.dataset.nodeKey;
      rerender();
    });
  });

  document.querySelectorAll('[data-toggle-link]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const kind = btn.dataset.toggleLink;
      const sourceId = btn.dataset.sourceId;
      const targetId = btn.dataset.targetId;
      const next = store.data;
      const proj = next.projects.find((p) => p.id === sourceId);
      if (!proj) return;

      const toggleInArray = (arr, val) => {
        const list = Array.isArray(arr) ? arr : [];
        return list.includes(val) ? list.filter((x) => x !== val) : [...list, val];
      };

      if (kind === 'proj') {
        proj.relatedProjectIds = toggleInArray(proj.relatedProjectIds, targetId);
      } else if (kind === 'edu') {
        proj.relatedEducationIds = toggleInArray(proj.relatedEducationIds, targetId);
        const edu = (next.education || []).find((e) => e.id === targetId);
        if (edu) edu.relatedProjectIds = toggleInArray(edu.relatedProjectIds, sourceId);
      } else if (kind === 'exp') {
        proj.relatedExperienceIds = toggleInArray(proj.relatedExperienceIds, targetId);
        const exp = (next.experiences || []).find((e) => e.id === targetId);
        if (exp) exp.relatedProjectIds = toggleInArray(exp.relatedProjectIds, sourceId);
      } else if (kind === 'skill') {
        proj.tags = toggleInArray(proj.tags, targetId);
      }

      rerender();
    });
  });
}

// Contrôles automatiques des liaisons : ce qui casse un lien (problèmes) et ce qui mérite un coup d'œil (remarques).
export function linkIssues(data) {
  const projects = data.projects || [];
  const edu = data.education || [];
  const exp = data.experiences || [];
  const skills = (data.profile?.skills || []).map((s) => s.name);
  const byId = Object.fromEntries(projects.map((p) => [p.id, p]));
  const problems = [];
  const notes = [];
  const unknown = (where, ids, known, what) => (ids || []).forEach((id) => { if (!known.has(id)) problems.push(`${where} : ${what} « ${id} » introuvable`); });
  const projectIds = new Set(Object.keys(byId));
  const ctx = [...edu.map((e) => ({ e, field: 'relatedEducationIds', what: 'Formation', the: 'la formation' })), ...exp.map((e) => ({ e, field: 'relatedExperienceIds', what: 'Expérience', the: "l'expérience" }))];

  projects.forEach((p) => {
    unknown(p.title, p.relatedProjectIds, projectIds, 'projet lié');
    unknown(p.title, p.relatedEducationIds, new Set(edu.map((e) => e.id)), 'formation liée');
    unknown(p.title, p.relatedExperienceIds, new Set(exp.map((e) => e.id)), 'expérience liée');
    (p.tags || []).filter((t) => !skills.includes(t)).forEach((t) => notes.push(`${p.title} : l'étiquette « ${t} » n'est pas une compétence du Parcours`));
    if (p.visible !== false && !(p.tags || []).some((t) => skills.includes(t))) notes.push(`${p.title} : aucune compétence liée`);
  });
  ctx.forEach(({ e, field, what, the }) => {
    unknown(`${what} ${e.title}`, e.relatedProjectIds, projectIds, 'projet lié');
    (e.relatedProjectIds || []).filter((id) => byId[id] && !(byId[id][field] || []).includes(e.id))
      .forEach((id) => problems.push(`${what} ${e.title} cite ${byId[id].title}, qui ne la cite pas en retour`));
    projects.filter((p) => (p[field] || []).includes(e.id) && !(e.relatedProjectIds || []).includes(p.id))
      .forEach((p) => problems.push(`${p.title} cite ${the} ${e.title}, qui ne le cite pas en retour`));
  });
  const site = data.site || {};
  unknown('Accueil (projets mis en avant)', site.featuredIds, projectIds, 'projet');
  (site.featuredIds || []).filter((id) => byId[id]?.visible === false).forEach((id) => problems.push(`Accueil : le projet mis en avant ${byId[id].title} est masqué`));
  if (site.nowLink?.startsWith('#/projets/') && !projects.some((p) => p.slug === decodeURIComponent(site.nowLink.slice(10)))) problems.push(`Accueil : le lien « En ce moment » vise un projet introuvable`);
  const used = new Set(projects.flatMap((p) => p.tags || []));
  const unused = skills.filter((s) => !used.has(s));
  return { problems, notes, unused };
}

export function renderLinkChecks(data) {
  const { problems, notes, unused } = linkIssues(data);
  const list = (items) => `<ul class="clean-list" style="font-size:0.9rem;display:grid;gap:4px;">${items.map((x) => `<li>${escapeHtml(x)}</li>`).join('')}</ul>`;
  return `
    <div class="panel" style="display:grid;gap:12px;margin-bottom:20px;">
      <h2 style="margin:0;font-size:1.2rem;">Contrôles</h2>
      ${problems.length ? `<div><strong>${problems.length} problème${problems.length > 1 ? 's' : ''}</strong>${list(problems)}</div>` : '<div>Aucun lien cassé ni liaison à sens unique.</div>'}
      ${notes.length ? `<details><summary>${notes.length} remarque${notes.length > 1 ? 's' : ''}</summary>${list(notes)}</details>` : ''}
      ${unused.length ? `<details><summary>${unused.length} compétence${unused.length > 1 ? 's' : ''} liée${unused.length > 1 ? 's' : ''} à aucun projet</summary><p style="margin:8px 0 0;font-size:0.9rem;color:var(--ink-secondary);">${escapeHtml(unused.join(', '))}</p></details>` : ''}
    </div>
  `;
}
