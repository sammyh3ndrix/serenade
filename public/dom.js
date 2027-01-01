// Small helpers shared by the genre map and the artist galaxy.
export const $ = id => document.getElementById(id);
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, small = matchMedia('(max-width: 760px), (max-width: 960px) and (max-height: 480px)');
/** A ring where a finger landed: a quick one to say a tap counted, or one that fills while something is being held loose. Returns a way to take it off. */
export function ping(x, y, hold = 0) {
  const ring = document.createElement('i'); ring.className = hold ? 'ping hold' : 'ping'; ring.setAttribute('aria-hidden', 'true'); ring.style.left = x + 'px'; ring.style.top = y + 'px'; if (hold) ring.style.setProperty('--hold', hold + 'ms');
  document.body.append(ring); if (!hold) setTimeout(() => ring.remove(), 450); return () => ring.remove();
}
export const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };
export const el = (tag, props = {}, ...children) => { const e = Object.assign(document.createElement(tag), props); e.append(...children); return e; };
export const svg = (tag, attrs = {}, ...children) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); e.append(...children); return e; };
export const hue = (node, c) => { node.style.setProperty('--c', c); return node; };
export const youtube = q => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(q);

/** A search box with a list under it. find(text) gives ids, tell(id) gives [name, small print], pick(id) is called with the choice. */
/** Opens "Make one like this", for a song if one is named. app.js listens for it. */
export const alike = (song = '', artist = '') => dispatchEvent(new CustomEvent('alike', { detail: [song, artist] }));
export function combo(q, results, { find, tell, pick, none }) {
  let found = [], active = 0;
  const close = () => { results.hidden = true; q.setAttribute('aria-expanded', 'false'); q.removeAttribute('aria-activedescendant'); };
  const choose = id => { close(); pick(id); };
  const render = () => {
    if (!q.value.trim()) return close();
    results.replaceChildren(...(found.length ? found.map((id, i) => { const [name, more] = tell(id), li = el('li', { id: results.id + i, role: 'option' }, name, el('span', { textContent: more })); li.setAttribute('aria-selected', i === active); li.onpointerdown = li.onmousedown = e => { if (e.pointerType === 'touch') return; e.preventDefault(); if (e.type === 'pointerdown') choose(id); }; li.onclick = () => choose(id); return li; }) : [el('li', { textContent: none })]));
    results.hidden = false; q.setAttribute('aria-expanded', 'true');
    if (found.length) { q.setAttribute('aria-activedescendant', results.id + active); $(results.id + active).scrollIntoView({ block: 'nearest' }); }
  };
  q.oninput = () => { found = find(q.value); active = 0; render(); };
  q.addEventListener('blur', close);
  q.onkeydown = e => {
    if (e.key === 'Escape' && !results.hidden) { e.preventDefault(); close(); }
    else if (e.key === 'Enter' && found.length && !results.hidden) { e.preventDefault(); choose(found[active]); }
    else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && found.length) { e.preventDefault(); active = (active + (e.key === 'ArrowDown' ? 1 : -1) + found.length) % found.length; render(); }
  };
}
