import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, readdir, rename, rm, stat, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const root = fileURLToPath(new URL('../', import.meta.url));
const require = createRequire(import.meta.url);
const cli = require.resolve('archify/bin/archify.mjs');
const archifyVersion = require('archify/package.json').version;
const directory = join(root, 'public', 'archify');
const manifestDirectory = join(root, 'src', 'generated');
const cache = join(root, 'node_modules', '.cache');
const hash = (value) => createHash('sha256').update(value).digest('hex');
const identifier = '[A-Za-z][A-Za-z0-9_-]*';

const newTabLabels = { en: 'Open diagram in a new tab', fr: 'Ouvrir le diagramme dans un nouvel onglet' };

// Keep the native motion governor and use the presentation layout in every viewer.
const viewerOverrides = [
  ['<meta name="color-scheme" content="dark light">', '<meta name="color-scheme" content="dark">'],
  [/<script>\s*\/\/ Resolve the theme before first paint[\s\S]*?<\/script>/g,
    `<script>
document.documentElement.setAttribute('data-present', 'true');
if (window.parent !== window) document.documentElement.setAttribute('data-waitwhat-embedded', '');
</script>`],
  [/<button id="btn-present"[\s\S]*?<\/button>/g, `<a id="open-diagram" href="" target="_blank" rel="noopener"
       aria-label="[OPEN DIAGRAM LABEL]" title="[OPEN DIAGRAM LABEL]">
      <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor"
           stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M11 3h6v6m0-6-8 8m-1-6H4v11h11v-4"/>
      </svg>
    </a>`],
  [':scope > .toolbar-group > button,', ':scope > .toolbar-group > button, :scope > .toolbar-group > #open-diagram,'],
  ["event.target.closest('button'));", "event.target.closest('button, a'));"],
  [/<button class="diagram-guide-action" type="button" data-guide-action="present"[\s\S]*?<\/button>/g, ''],
  [/\/\* =+\s+Presentation Stage — a shareable, viewport-filling live view\.[\s\S]*?\n    \}\)\(\);/g, ''],
  ["        if (action === 'present') return Archify.presentation.enter();\n", ''],
  ["          f: 'present',\n", ''],
  ["      } else if (e.key === 'f' || e.key === 'F') {\n        e.preventDefault();\n        Archify.presentation.toggle();\n", ''],
  ["      } else if (e.key === 'Escape' && Archify.presentation.active()) {\n        e.preventDefault();\n        Archify.presentation.exit();\n", ''],
  [/<button id="btn-theme"[\s\S]*?<\/button>/g, ''],
  [/\/\* =+\s+Theme toggle — persists to localStorage, respects system pref[\s\S]*?\n    \}\)\(\);/g, ''],
  [/<span><kbd>T<\/kbd>[^<]+<\/span>/g, ''],
  ["        if (action === 'theme') return Archify.theme.toggle();\n", ''],
  ["          t: 'theme',\n", ''],
  ["      } else if (e.key === 't' || e.key === 'T') {\n        e.preventDefault();\n        Archify.theme.toggle();\n", ''],
  [/<div class="preset-wrap">[\s\S]*?\n      <\/div>\n    <\/div>/g, ''],
  [/\/\* =+\s+Visual style try-on — one topology, four bundled presets\.[\s\S]*?\n    \}\)\(\);/g, ''],
  [', :scope > .toolbar-group > .preset-wrap > #btn-preset', ''],
  ["        if (Archify.preset && Archify.preset.isOpen()) Archify.preset.close(false);\n", ''],
  ['        if (action === \'preset\') return Archify.preset.cycle();\n', ''],
  ["          s: 'preset',\n", ''],
  [/<span><kbd>S<\/kbd>[^<]+<\/span>/g, ''],
  ["      if (Archify.preset && Archify.preset.isOpen() && e.key !== 'Escape' && e.key !== 's' && e.key !== 'S') {\n        Archify.preset.close(false);\n      }\n", ''],
  ["      } else if (e.key === 's' || e.key === 'S') {\n        e.preventDefault();\n        Archify.preset.cycle();\n", ''],
  ["      } else if (e.key === 'Escape' && Archify.preset.isOpen()) {\n        e.preventDefault();\n        Archify.preset.close(true);\n", ''],
  [/<div class="export-wrap">[\s\S]*?\n      <\/div>\n    <\/div>/g, ''],
  [/\/\* =+\s+Export — Share Card \/ PNG \/ JPEG \/ WebP \/ SVG \/ WebM and clipboard[\s\S]*?\n    \}\)\(\);/g, ''],
  [', :scope > .export-wrap > #btn-export', ''],
  [', #btn-export, #export-menu', ''],
  [/        if \(Archify\.exportMenu && Archify\.exportMenu\.isOpen\(\)\) Archify\.exportMenu\.close\(false\);\n/g, '', 3],
  [/        if \(Archify\.exportMenu && typeof Archify\.exportMenu\.syncReachShare === 'function'\) \{\n          Archify\.exportMenu\.syncReachShare\(\);\n        \}\n/g, '', 2],
  [/        if \(Archify\.exportMenu && typeof Archify\.exportMenu\.syncRouteShare === 'function'\) Archify\.exportMenu\.syncRouteShare\(\);\n/g, '', 2],
  ["        if (action === 'export') return Archify.exportMenu.open();\n", ''],
  ["          e: 'export',\n", ''],
  [/<span><kbd>E<\/kbd>[^<]+<\/span>/g, ''],
  ["      } else if (e.key === 'e' || e.key === 'E') {\n        e.preventDefault();\n        if (!Archify.exportMenu.isOpen()) Archify.exportMenu.open();\n", ''],
  ['Keyboard: T toggles theme, S cycles style, F toggles the stage, E opens export. ', ''],
  ["readerPaused = readStored() !== 'live';", "readerPaused = readStored() === 'still';"],
  ["if (readerPaused) localStorage.removeItem(STORAGE_KEY);", "if (readerPaused) localStorage.setItem(STORAGE_KEY, 'still');"],
  ['</head>', `<style>
.toolbar #open-diagram { display: none; }
html[data-waitwhat-embedded] .toolbar #open-diagram {
  display: inline-grid;
  place-items: center;
  align-self: center;
  min-width: 2.75rem;
  min-height: 2.75rem;
  color: var(--text);
  border-radius: 0.5rem;
}
.toolbar #open-diagram:hover,
.toolbar #open-diagram:focus-visible { background: color-mix(in srgb, var(--text) 12%, transparent); }
.toolbar #open-diagram:focus-visible { outline: 2px solid currentColor; outline-offset: -2px; }
html[data-present="true"]:not([data-embed="true"]) .diagram-container[data-wide-diagram="true"] > svg {
  width: 100%;
  height: 100%;
  min-width: 0;
}
</style>
</head>`],
];
const overrideKey = viewerOverrides.map(([original, replacement]) => [String(original), replacement]);

function configureViewer(html, newTabLabel) {
  for (const [original, replacement, expected = 1] of viewerOverrides) {
    const matches = typeof original === 'string'
      ? html.split(original).length - 1
      : [...html.matchAll(original)].length;
    if (matches !== expected) {
      throw new Error(`Archify Viewer template changed; review the override for ${original}`);
    }
    html = html.replace(original, replacement);
  }
  return html.replaceAll('[OPEN DIAGRAM LABEL]', newTabLabel);
}

class UnsupportedDiagram extends Error {}

function requireSyntax(condition, line) {
  if (!condition) throw new UnsupportedDiagram(line);
}

// Deliberately limited to the native constructs used by imported studies.
// A novel construct must fall back to Mermaid rather than disappear from the diagram.
function flowchart(lines) {
  const nodePattern = new RegExp(`^(${identifier})(.*)$`);
  const edgePattern = /^(.*?)\s*(-->|-\.->)\s*(?:\|([^|]+)\|\s*)?(.+)$/;
  const components = new Map();
  const connections = [];
  const boundaries = [];
  let group;
  function node(text) {
    const match = nodePattern.exec(text);
    requireSyntax(match, text);
    const [, id, syntax] = match;
    if (syntax) {
      const shape = /^(?:\[\(([^()[\]]+)\)\]|\["([^"\n]+)"\]|\[([^"[\]]+)\]|\{"([^"\n]+)"\}|\{([^"{}]+)\})$/.exec(syntax);
      requireSyntax(shape, text);
      const label = shape.slice(1).find(Boolean);
      const type = shape[1] ? 'database' : 'backend';
      const decision = shape[4] || shape[5];
      const size = label.length > 32 ? [Math.ceil(label.length * 6.2) + 32, 60] : undefined;
      components.set(id, { id, label, type, size, ...(decision && { icon: 'decision' }) });
    }
    if (!components.has(id)) components.set(id, { id, label: id, type: 'backend' });
    group?.wraps.add(id);
    return id;
  }
  for (const line of lines) {
    const start = /^subgraph\s+\w+\[([^\]]+)\]$/.exec(line);
    if (start) {
      requireSyntax(!group, line);
      group = { kind: 'region', label: start[1], wraps: new Set() };
    } else if (line === 'end') {
      requireSyntax(group?.wraps.size, line);
      boundaries.push({ ...group, wraps: [...group.wraps] });
      group = undefined;
    } else {
      const edge = edgePattern.exec(line);
      if (!edge) {
        node(line);
        continue;
      }
      const [, from, operator, label, to] = edge;
      connections.push({
        id: `edge-${connections.length + 1}`, from: node(from.trim()), to: node(to.trim()),
        ...(label && { label }), ...(operator === '-.->' && { variant: 'dashed' }),
      });
    }
  }
  requireSyntax(!group && components.size, 'Unclosed subgraph or empty chart');
  return { schema_version: 1, diagram_type: 'architecture', layout: { mode: 'auto' }, components: [...components.values()], connections, boundaries };
}

function sequence(lines) {
  const actor = new RegExp(`^participant\\s+(${identifier})\\s+as\\s+(.+)$`);
  const arrow = new RegExp(`^(${identifier}?)(-->>|->>)(${identifier}):\\s*(.+)$`);
  const note = new RegExp(`^Note over (${identifier}):\\s*(.+)$`);
  const participants = new Map();
  const messages = [];
  const segments = [];
  let segment;
  let y = 160;
  function startSegment(label, alternative = false) {
    // Reserve room for the title above the frame, clear of the previous message.
    y += 24;
    segment = { label, from: y - 10, alternative };
    y += 18;
  }
  function closeSegment() {
    const { label, from } = segment;
    segments.push({ label, from, to: y - 6 });
    y += 22;
    segment = undefined;
  }
  for (const line of lines) {
    const participant = actor.exec(line);
    const message = arrow.exec(line);
    const callout = note.exec(line);
    const branch = /^(opt|alt|else)\s+(.+)$/.exec(line);
    if (participant) {
      requireSyntax(!messages.length && !participants.has(participant[1]), line);
      participants.set(participant[1], { id: participant[1], type: 'backend', label: participant[2] });
    } else if (branch) {
      if (branch[1] === 'else') {
        requireSyntax(segment?.alternative, line);
        closeSegment();
      } else {
        requireSyntax(!segment, line);
      }
      startSegment(branch[2], branch[1] !== 'opt');
    } else if (line === 'end') {
      requireSyntax(segment, line);
      closeSegment();
    } else if (callout) {
      requireSyntax(segment && participants.has(callout[1]), line);
      segment.label += ` — ${participants.get(callout[1]).label}: ${callout[2]}`;
      y += 24;
    } else if (message) {
      const [, from, operator, to, label] = message;
      requireSyntax(participants.has(from) && participants.has(to), line);
      if (from === to) {
        const previous = messages.at(-1);
        requireSyntax(previous && !previous.note && (!segment || previous.y >= segment.from), line);
        previous.note = `${participants.get(from).label}: ${label}`;
        y += 38;
      } else {
        messages.push({ id: `message-${messages.length + 1}`, from, to, y, label, variant: operator === '-->>' ? 'return' : 'default' });
        y += 32;
      }
    } else {
      throw new UnsupportedDiagram(line);
    }
  }
  requireSyntax(!segment && participants.size >= 2 && messages.length, 'Unclosed branch or incomplete sequence');
  return { schema_version: 1, diagram_type: 'sequence', participants: [...participants.values()], messages, segments };
}

function convert(source) {
  const [header, ...lines] = source.trim().split('\n').map((line) => line.trim()).filter(Boolean);
  if (header === 'sequenceDiagram') return sequence(lines);
  if (/^(?:flowchart|graph) (?:TD|TB|LR)$/.test(header)) return flowchart(lines);
  throw new UnsupportedDiagram(header ?? 'Empty diagram');
}

function diagrams(markdown) {
  const fences = /^ {0,3}(`{3,}|~{3,})([^\n]*)\n([\s\S]*?)^ {0,3}\1[\t ]*$/gm;
  return [...markdown.matchAll(fences)].filter((match) => match[2].trim() === 'mermaid').map((match) => match[3]);
}

await mkdir(directory, { recursive: true });
await mkdir(cache, { recursive: true });
const manifest = {};
const outputs = new Map();
const staging = await mkdtemp(join(cache, 'archify-build-'));
try {
  for (const [language, collection] of [['en', 'studies'], ['fr', 'studies-fr']]) {
    const input = join(root, 'src', 'content', collection);
    for (const file of (await readdir(input)).filter((name) => name.endsWith('.md')).sort()) {
      const id = basename(file, '.md');
      const markdown = (await readFile(join(input, file), 'utf8')).replace(/\r\n/g, '\n');
      const sources = diagrams(markdown);
      if (!sources.length) continue;
      const title = parse(markdown.split(/^---\s*$/m)[1]).title;
      manifest[`${language}/${id}`] = [];
      for (const [index, source] of sources.entries()) {
        const entries = manifest[`${language}/${id}`];
        let diagram;
        try {
          diagram = convert(source);
        } catch (error) {
          if (!(error instanceof UnsupportedDiagram)) throw error;
          console.warn(`Mermaid fallback for ${file} (${language}, diagram ${index + 1}): ${error.message}`);
          entries.push(null);
          continue;
        }
        const meta = { title, feedback_links: false, visual_preset: 'signal-flow' };
        const newTabLabel = newTabLabels[language];
        const name = `${language}-${hash(JSON.stringify([meta, diagram, archifyVersion, overrideKey, newTabLabel])).slice(0, 20)}.html`;
        const destination = join(directory, name);
        const candidate = { ...diagram, meta: { ...meta, output: name } };
        let html;
        if (!await stat(destination).catch(() => undefined)) {
          await writeFile(join(staging, 'candidate.json'), JSON.stringify(candidate));
          try {
            execFileSync(process.execPath, [cli, 'render', diagram.diagram_type, 'candidate.json', name], { cwd: staging, stdio: 'pipe' });
          } catch (error) {
            const diagnostic = String(error.stderr ?? '').trim();
            if (!/layout validation failed|^\[[a-z]+\/[a-z-]+\]/im.test(diagnostic)) throw error;
            console.warn(`Mermaid fallback for ${file} (${language}, diagram ${index + 1}): ${diagnostic.split('\n')[0]}`);
            entries.push(null);
            continue;
          }
          const rendered = join(staging, name);
          html = configureViewer(await readFile(rendered, 'utf8'), newTabLabel);
          await writeFile(rendered, html);
          await rename(rendered, destination);
        }
        let aspect = outputs.get(name);
        if (aspect === undefined) {
          html ??= await readFile(destination, 'utf8');
          const viewBox = html.match(/<div class="diagram-container"[^>]*>\s*<svg viewBox="([^"]+)"/)?.[1];
          const [, , width, height] = viewBox?.trim().split(/\s+/).map(Number) ?? [];
          if (!(width > 0 && height > 0)) throw new Error(`Missing Archify diagram dimensions in ${name}`);
          aspect = height / width;
          outputs.set(name, aspect);
        }
        entries.push({ source: source.trim(), name, aspect });
      }
    }
  }
  await mkdir(manifestDirectory, { recursive: true });
  await writeFile(join(staging, 'manifest.json'), JSON.stringify(manifest));
  await rename(join(staging, 'manifest.json'), join(manifestDirectory, 'archify-manifest.json'));
  for (const file of await readdir(directory)) {
    if (/^(?:en|fr)-[a-f0-9]{20}\.html$/.test(file) && !outputs.has(file)) await rm(join(directory, file));
  }
  console.log(`Prepared ${outputs.size} Archify diagrams.`);
} finally {
  await rm(staging, { recursive: true, force: true });
}
