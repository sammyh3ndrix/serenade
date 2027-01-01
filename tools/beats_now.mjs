// What every beat plays now, as JSON for backlog.py: the styles, how many genres lean on each, and the well-known genres that only borrow one.
import { readFileSync } from 'node:fs';
import { buildGraph } from '../public/graph.js';
import { GROOVES, grooveFor } from '../public/grooves.js';
import { VOICES, isPitched } from '../public/band.js';
const data = JSON.parse(readFileSync(new URL('../public/data/genres.json', import.meta.url))), graph = buildGraph(data), styles = {}, borrowers = {};
const line = p => `${p.label};${p.voice}${p.args ? ':' + p.args.join('/') : ''}${p.chord ? '.' + p.chord : ''}${p.shift ? '@' + p.shift : ''};${p.steps}`;
for (const g of GROOVES.values()) styles[g.id] = { name: g.name, bpm: g.bpm, per: g.per, swing: g.swing, parts: g.parts.map(line), uses: 0 };
data.genres.forEach((g, i) => { const { groove, own } = grooveFor(graph, i); if (styles[groove.id]) styles[groove.id].uses++; if (!own) borrowers[g[0]] = { name: g[1], links: g[7], borrows: groove.id }; });
console.log(JSON.stringify({ styles, borrowers, voices: { struck: [...VOICES].filter(v => !isPitched(v)), played: [...VOICES].filter(isPitched) } }));
