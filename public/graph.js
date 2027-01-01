// Genre graph: a directed graph held as adjacency lists. No DOM in here.
export const TYPES = ['Subgenre of', 'Influenced by', 'Fusion of', 'Curated lineage'];
const SUB = 0, CURATED = 3;

export function buildGraph(data) {
  const nodes = data.genres.map(([slug, name, when, order, family, desc, place, links, wikidata, musicbrainz, aka = [], story], i) =>
    ({ i, slug, name, when, order, family, desc, place, links, wikidata, musicbrainz, aka, story, parents: [], kids: [] }));
  for (const [c, p, type, late] of data.edges) {
    // `late` links were filled in from what genres led to. Beats and sound breakdowns are borrowed along the others first.
    nodes[c].parents.push(late ? { to: p, type, late } : { to: p, type });
    nodes[p].kids.push({ to: c, type });
  }
  // Curated links first, then the best-known genres.
  const rank = (a, b) => (b.type === CURATED) - (a.type === CURATED) || nodes[b.to].links - nodes[a.to].links;
  for (const n of nodes) { n.parents.sort(rank); n.kids.sort(rank); const first = n.parents.filter(p => !p.late); n.first = first.length ? first : n.parents; }
  const bySlug = new Map(nodes.map(n => [n.slug, n.i]));
  // Where links to a genre that was merged into another one go now.
  const merged = new Map(nodes.flatMap(n => n.aka.map(old => [old.toLowerCase().replaceAll(' ', '-'), n.i])));
  return { nodes, bySlug, merged };
}

// Breadth-first walk. `seen` makes loops in the source data harmless.
export function walk(graph, start, key, cap = Infinity, skip = new Set()) {
  const seen = new Set([start, ...skip]), from = new Map(), ids = [], queue = [start];
  let total = 0;
  for (let head = 0; head < queue.length; head++) {
    for (const { to, type } of graph.nodes[queue[head]][key] ?? graph.nodes[queue[head]].parents) {
      if (seen.has(to)) continue;
      seen.add(to);
      queue.push(to);
      if (++total <= cap) { ids.push(to); from.set(to, { near: queue[head], type }); }
    }
  }
  return { ids, from, total };
}

/** A name as people type it: no accents, capitals or marks, and A$AP is asap. */
export const fold = s => s.replace(/\$/g, 's').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

export function search(graph, query, limit = 12) {
  const q = fold(query);
  if (!q) return [];
  const hits = [];
  for (const n of graph.nodes) {
    if (n.made) continue;
    n.keys ??= [n.name, ...n.aka].map(fold);
    let best = 9;
    for (const name of n.keys) {
      const at = name.indexOf(q);
      if (at >= 0) best = Math.min(best, name === q ? 0 : at === 0 ? 1 : name[at - 1] === ' ' ? 2 : 3);
    }
    if (best < 9) hits.push([best, -n.links, n.i]);
  }
  return hits.sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, limit).map(h => h[2]);
}

// Tree positions for the cloud rap view, placed by hand.
export const CLOUD = { rage: [1.2, 4.9, 1.2], pluggnb: [2.8, 4, -.8], 'emo-rap': [-2.5, 3.3, .8], plugg: [1.8, 2.5, -.3], 'sad-rap-drain-gang': [-1.5, 1.8, -1], 'cloud-rap': [0, 0, 0], chillwave: [2.6, .2, 1.6], trap: [-2.6, -1.3, -.6], 'based-music': [-1.5, -2, 2], 'memphis-rap': [-3.5, -2.7, -1.4], 'chopped-and-screwed': [-1.1, -3.4, -2.6], hyphy: [-2.8, -4.1, 2.8], 'bay-area-rap': [-3.5, -5, 2.2], 'southern-hip-hop': [-2, -5.7, -1.5], 'west-coast-hip-hop': [-3, -6.4, 1.3], 'hip-hop': [-1, -7.4, 0], 'dub-and-toasting': [.8, -8.4, 1.7], funk: [-2.7, -8.8, 1.4], disco: [-.8, -9.3, -1.9], soul: [-3, -9.9, 1.1], rnb: [-2.4, -10.8, .5], blues: [-1.7, -11.7, 0], shoegaze: [2.6, -2.3, -1.3], 'trip-hop': [1.3, -3.2, 2.1], 'dream-pop': [3.1, -4.2, -.7], ambient: [3.5, -5.3, 1.8], 'post-punk': [2.4, -6.2, -2], 'psychedelic-rock': [3.7, -7, -.4] };
const CLOUD_LINKS = 'cloud-rap>sad-rap-drain-gang cloud-rap>plugg cloud-rap>emo-rap plugg>pluggnb plugg>rage cloud-rap>trap cloud-rap>based-music cloud-rap>memphis-rap cloud-rap>chopped-and-screwed based-music>hyphy hyphy>bay-area-rap bay-area-rap>west-coast-hip-hop trap>southern-hip-hop memphis-rap>southern-hip-hop chopped-and-screwed>southern-hip-hop southern-hip-hop>hip-hop west-coast-hip-hop>hip-hop hip-hop>dub-and-toasting hip-hop>funk hip-hop>disco funk>soul soul>rnb rnb>blues cloud-rap>chillwave cloud-rap>shoegaze cloud-rap>trip-hop cloud-rap>ambient shoegaze>dream-pop trip-hop>hip-hop dream-pop>ambient dream-pop>post-punk dream-pop>psychedelic-rock';

function radial(graph, focus, { ids, from }, height, tree) {
  const below = new Map();
  for (const id of ids) {
    const near = from.get(id).near;
    if (!below.has(near)) below.set(near, []);
    below.get(near).push(id);
  }
  below.get(focus)?.sort((a, b) => graph.nodes[a].family.localeCompare(graph.nodes[b].family));
  const leaves = id => (below.get(id) ?? []).reduce((s, k) => s + leaves(k), 0) || 1;
  const place = (id, a, b, depth) => {
    let start = a;
    const all = leaves(id);
    for (const k of below.get(id) ?? []) {
      const end = start + (b - a) * leaves(k) / all, t = (start + end) / 2, r = Math.min(3.8, 1.3 + depth * .8);
      tree.set(k, [r * Math.cos(t), height.get(k), r * Math.sin(t)]);
      place(k, start, end, depth + 1);
      start = end;
    }
  };
  place(focus, Math.PI / 2, Math.PI * 2.5, 1);
}

// Everything the renderer needs to draw one genre at the centre.
export function layout(graph, focus, amount = 1) {
  const { nodes, bySlug } = graph, node = nodes[focus];
  const handmade = node.slug === 'cloud-rap' && amount === 1;
  const up = walk(graph, focus, 'parents', Math.round(18 * amount));
  const placed = above => Object.keys(CLOUD).filter(s => s !== 'chillwave' && (above ? CLOUD[s][1] > 0 : CLOUD[s][1] < 0))
    .map(s => bySlug.get(s)).filter(i => i !== undefined);
  if (handmade) up.ids = placed(false);
  const down = walk(graph, focus, 'kids', Math.round(12 * amount), new Set(up.ids));
  if (handmade) down.ids = placed(true);
  const extent = Math.max(1, amount);
  const step = Math.min(.95, 14.4 * Math.sqrt(extent) / Math.max(1, up.ids.length + down.ids.length));
  const byTime = (sign, w) => [...w.ids].sort((a, b) => sign * (nodes[a].order - nodes[b].order) || a - b);

  const role = new Map([[focus, 'p']]), helix = new Map([[focus, [0, 0]]]), height = new Map();
  const older = byTime(-1, up), newer = byTime(1, down);
  const tally = {};
  for (const i of older) tally[nodes[i].family] = (tally[nodes[i].family] ?? 0) + 1;
  const ranked = Object.keys(tally).sort((a, b) => tally[b] - tally[a]);
  let mixed = ranked.length > 1, side = i => mixed ? Number(nodes[i].family !== ranked[0]) : null, strands = mixed ? [ranked[0], ranked[1]] : [ranked[0] ?? 'w', ranked[0] ?? 'w'];
  if (node.made) {
    // A splice gets one strand per parent: everything on it leads up to that parent.
    const { a, b } = node.made, far = start => { const w = walk(graph, start, 'parents'), d = new Map([[start, 0]]); for (const i of w.ids) d.set(i, d.get(w.from.get(i).near) + 1); return d; }, A = far(a), B = far(b), own = new Set([a, b]);
    side = i => i === a ? 0 : i === b ? 1 : Number((B.get(i) ?? 99) < (A.get(i) ?? 99));
    strands = [nodes[a].family, nodes[b].family === nodes[a].family ? 'p' : nodes[b].family];
    older.sort((x, y) => own.has(y) - own.has(x));
  }
  older.forEach((i, n) => {
    const y = -(1.1 + n * step);
    role.set(i, nodes[i].family); height.set(i, y);
    helix.set(i, [y, side(i) ?? n % 2]);
  });
  newer.forEach((i, n) => {
    const y = 1.2 + n * step;
    role.set(i, 'p'); height.set(i, y); helix.set(i, [y, n % 2]);
  });

  const tree = new Map([[focus, [0, 0, 0]]]), links = [];
  const chill = handmade ? bySlug.get('chillwave') : undefined;
  if (handmade) {
    if (chill !== undefined) { role.set(chill, nodes[chill].family); helix.set(chill, [-.6, 1]); }
    for (const [s, p] of Object.entries(CLOUD)) if (role.has(bySlug.get(s))) tree.set(bySlug.get(s), p);
    for (const pair of CLOUD_LINKS.split(' ')) {
      const [a, b] = pair.split('>').map(s => bySlug.get(s));
      if (role.has(a) && role.has(b)) links.push({ a, b, style: b === chill ? 'sibling' : 'main' });
    }
  } else {
    for (const [w, key] of [[up, 'parents'], [down, 'kids']]) {
      radial(graph, focus, w, height, tree);
      const inside = new Set(w.ids);
      for (const id of w.ids) {
        const near = w.from.get(id).near;
        links.push({ a: near, b: id, style: 'main' });
        for (const { to } of nodes[id][key]) if (inside.has(to) && w.from.get(to).near !== id) links.push({ a: id, b: to, style: 'extra' });
      }
    }
  }
  const above = newer.length ? 1.6 + (newer.length - 1) * step : 0, beneath = older.length ? 1.5 + (older.length - 1) * step : 0;
  const ys = [...tree.values()].map(p => p[1]);
  return {
    focus, ids: [...role.keys()], role, helix, tree, links, above, beneath,
    top: Math.max(above, ...ys), bottom: Math.max(beneath, ...ys.map(y => -y)),
    strands,
    hidden: { up: Math.max(0, up.total - up.ids.length), down: Math.max(0, down.total - down.ids.length) },
  };
}

export const directSubgenres = node => node.kids.filter(k => k.type === SUB);
