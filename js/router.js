export function parseRoute() {
  const rawHash = window.location.hash || '#/';
  const cleaned = rawHash.startsWith('#') ? rawHash.slice(1) : rawHash;
  const [pathPart, queryPart = ''] = cleaned.split('?');
  const path = pathPart.startsWith('/') ? pathPart : `/${pathPart}`;
  const segments = path.split('/').filter(Boolean);
  const query = Object.fromEntries(new URLSearchParams(queryPart).entries());

  if (segments.length === 0) {
    return { name: 'home', sheet: 'FEUILLE 1/4', num: '01', params: {}, query };
  }
  if (segments[0] === 'be' || segments[0] === 'bureaux-etudes') {
    return { name: 'projectDetail', sheet: 'FEUILLE 2/4', num: '02', params: { slug: 'bureau-detude', sub: segments[1] ? decodeURIComponent(segments[1]) : '' }, query };
  }
  if (segments[0] === 'projets' && segments[1]) {
    return { name: 'projectDetail', sheet: 'FEUILLE 2/4', num: '02', params: { slug: decodeURIComponent(segments[1]), sub: segments[2] ? decodeURIComponent(segments[2]) : '' }, query };
  }
  if (segments[0] === 'projets') {
    return { name: 'projects', sheet: 'FEUILLE 2/4', num: '02', params: {}, query };
  }
  if (segments[0] === 'parcours' || segments[0] === 'a-propos') {
    return { name: 'about', sheet: 'FEUILLE 3/4', num: '03', params: {}, query };
  }
  if (segments[0] === 'atelier' || segments[0] === 'workshop') {
    return { name: 'atelier', sheet: 'ATELIER', num: '05', params: {}, query };
  }
  if (segments[0] === 'creations' || segments[0] === 'arts') {
    return { name: 'creations', sheet: 'CRÉATIONS', num: '06', params: {}, query };
  }
  if (segments[0] === 'contact') {
    return { name: 'contact', sheet: 'FEUILLE 4/4', num: '04', params: {}, query };
  }
  if (segments[0] === 'admin' && window.__ADMIN_PAGE__) {
    return { name: 'admin', sheet: 'ADMINISTRATION', num: '00', params: {}, query };
  }
  return { name: 'home', sheet: 'FEUILLE 1/4', num: '01', params: {}, query };
}

export function navigate(hashPath) {
  window.location.hash = hashPath.startsWith('#') ? hashPath : `#${hashPath}`;
}
