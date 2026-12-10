#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import YAML from 'yaml';
import { validHashtags } from './study-hashtags.mjs';

const registryRelative = '.agents/skills/import-ideas-studies/missing-studies.json';

function args(argv) {
  const values = { command: 'plan', root: process.cwd(), sourceRoot: null, translations: null, ackMissing: [] };
  const positional = [];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--root' || arg === '--source-root' || arg === '--translations' || arg === '--ack-missing') {
      const value = argv[++i];
      if (!value) throw new Error(`Missing value for ${arg}`);
      if (arg === '--root') values.root = path.resolve(value);
      else if (arg === '--source-root') values.sourceRoot = path.resolve(value);
      else if (arg === '--translations') values.translations = path.resolve(value);
      else values.ackMissing = value.split(',').filter(Boolean);
    } else positional.push(arg);
  }
  if (positional.length > 1 || (positional[0] && !['plan', 'apply'].includes(positional[0]))) throw new Error('Usage: node scripts/import-ideas-studies.mjs [plan|apply] [--root DIR] [--source-root DIR] [--translations FILE] [--ack-missing id,...]');
  values.command = positional[0] || 'plan';
  if (values.command === 'apply' && !values.translations) throw new Error('apply requires --translations FILE containing reviewed English and French content with source fingerprints');
  return values;
}

const sha256 = (data) => createHash('sha256').update(data).digest('hex');
const isExternal = (url) => /^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i.test(url);

async function referencedAssets(markdown, dir) {
  const references = new Set();
  const patterns = [/<(?:img|source)\b[^>]*?\bsrc=["']([^"']+)["']/gi, /!?\[[^\]]*\]\((?:<([^>]+)>|([^\s)]+))(?:\s+[^)]*)?\)/g];
  for (const pattern of patterns) {
    for (const match of markdown.matchAll(pattern)) {
      const url = match[1] || match[2] || match[3];
      if (!url || isExternal(url)) continue;
      const clean = decodeURIComponent(url.split(/[?#]/, 1)[0]);
      const absolute = path.resolve(dir, clean);
      if (!absolute.startsWith(`${dir}${path.sep}`)) continue;
      try {
        if ((await fs.stat(absolute)).isFile()) references.add(absolute);
      } catch { /* References without a local file are not fingerprint inputs. */ }
    }
  }
  return [...references].sort();
}

async function fingerprint(relativePath, sourcePath, sourceBytes, markdown) {
  const hash = createHash('sha256');
  hash.update('ideas-study-import-v1\0').update(relativePath).update('\0');
  hash.update(sourceBytes);
  const assets = await referencedAssets(markdown, path.dirname(sourcePath));
  const assetMetadata = [];
  for (const asset of assets) {
    const relativeAsset = path.relative(path.dirname(sourcePath), asset).split(path.sep).join('/');
    const bytes = await fs.readFile(asset);
    hash.update('\0asset\0').update(relativeAsset).update('\0').update(bytes);
    assetMetadata.push({ path: relativeAsset, sha256: sha256(bytes) });
  }
  return { sourceFingerprint: hash.digest('hex'), assets: assetMetadata };
}

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

async function scanSources(sourceRoot) {
  const rootStat = await fs.stat(sourceRoot).catch((error) => {
    if (error.code === 'ENOENT') throw new Error(`Ideas technical-studies source directory does not exist: ${sourceRoot}`);
    throw error;
  });
  if (!rootStat.isDirectory()) throw new Error(`Ideas technical-studies source path is not a directory: ${sourceRoot}`);
  const themes = await fs.readdir(sourceRoot, { withFileTypes: true });
  const studies = [];
  for (const theme of themes.filter((entry) => entry.isDirectory()).sort((a, b) => a.name.localeCompare(b.name))) {
    if (!slugPattern.test(theme.name)) throw new Error(`Invalid primaryTheme slug: ${theme.name}`);
    const themePath = path.join(sourceRoot, theme.name);
    for (const study of (await fs.readdir(themePath, { withFileTypes: true })).filter((entry) => entry.isDirectory()).sort((a, b) => a.name.localeCompare(b.name))) {
      if (!slugPattern.test(study.name)) throw new Error(`Invalid sourceId slug: ${study.name}`);
      const sourcePath = path.join(themePath, study.name, 'README.md');
      try {
        const bytes = await fs.readFile(sourcePath);
        const markdown = bytes.toString('utf8');
        const frontmatter = markdown.match(/^---\s*\r?\n([\s\S]*?)\r?\n---(?=\r?\n|$)/);
        if (!frontmatter) throw new Error('missing YAML frontmatter');
        const metadata = YAML.parse(frontmatter[1]);
        const themes = metadata.secondary_themes ?? metadata.secondaryThemes;
        if (!Array.isArray(themes) || themes.some((value) => typeof value !== 'string')) throw new Error('secondary_themes must be a string array');
        const calculated = await fingerprint(path.posix.join(theme.name, study.name), sourcePath, bytes, markdown);
        studies.push({ sourceId: study.name, primaryTheme: theme.name, sourcePath, sourceBytes: bytes, sourceMarkdown: markdown.slice(frontmatter[0].length), sourceMetadata: metadata, ...calculated });
      } catch (error) {
        if (error.code === 'ENOENT') continue;
        throw new Error(`Cannot read ${sourcePath}: ${error.message}`);
      }
    }
  }
  return studies;
}

async function readRegistry(root) {
  try {
    const value = JSON.parse(await fs.readFile(path.join(root, registryRelative), 'utf8'));
    if (value.version !== 1 || !Array.isArray(value.missingSourceIds) || value.missingSourceIds.some((id) => typeof id !== 'string')) throw new Error('invalid registry shape');
    return [...new Set(value.missingSourceIds)].sort();
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw new Error(`Cannot read missing-study registry: ${error.message}`);
  }
}

async function buildPlan(root, sourceRoot) {
  const studies = await scanSources(sourceRoot);
  const ids = new Set();
  for (const study of studies) {
    if (ids.has(study.sourceId)) throw new Error(`Source ID collision: ${study.sourceId}`);
    ids.add(study.sourceId);
  }
  const registry = await readRegistry(root);
  const directory = path.join(root, 'src/content/studies');
  const frenchDirectory = path.join(root, 'src/content/studies-fr');
  let existing = [];
  try { existing = (await fs.readdir(directory)).filter((name) => name.endsWith('.md')).map((name) => name.slice(0, -3)); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  const existingIds = new Set(existing);
  const items = [];
  for (const study of studies) {
    const target = path.join(directory, `${study.sourceId}.md`);
    const frenchTarget = path.join(frenchDirectory, `${study.sourceId}.md`);
    let previous;
    try {
      const text = await fs.readFile(target, 'utf8');
      const frontmatter = text.match(/^---\s*\r?\n([\s\S]*?)\r?\n---(?=\r?\n|$)/);
      if (!frontmatter) throw new Error(`Existing study ${target} has no frontmatter`);
      previous = YAML.parse(frontmatter[1]);
      if (previous.sourceId !== study.sourceId) throw new Error(`Destination identity collision at ${target}`);
    } catch (error) { if (error.code !== 'ENOENT') throw error; }
    let previousFrench;
    try {
      const text = await fs.readFile(frenchTarget, 'utf8');
      const frontmatter = text.match(/^---\s*\r?\n([\s\S]*?)\r?\n---(?=\r?\n|$)/);
      if (!frontmatter) throw new Error(`Existing French study ${frenchTarget} has no frontmatter`);
      previousFrench = YAML.parse(frontmatter[1]);
      if (previousFrench.sourceId !== study.sourceId) throw new Error(`French destination identity collision at ${frenchTarget}`);
    } catch (error) { if (error.code !== 'ENOENT') throw error; }
    const previousPathFingerprint = previous && previous.primaryTheme !== study.primaryTheme
      ? (await fingerprint(path.posix.join(previous.primaryTheme, study.sourceId), study.sourcePath, study.sourceBytes, study.sourceMarkdown)).sourceFingerprint
      : null;
    const parentOnlyMove = previousPathFingerprint === previous?.sourceFingerprint;
    const status = !previous ? (existingIds.has(study.sourceId) ? 'collision' : 'new')
      : parentOnlyMove ? 'moved'
        : previous.primaryTheme !== study.primaryTheme ? 'changed-and-moved'
          : previous.sourceFingerprint === study.sourceFingerprint ? 'unchanged' : 'changed';
    const sourceFrenchFields = frenchMetadata(study);
    const frenchMetadataMatches = (candidate, ignored = []) => Object.entries(sourceFrenchFields)
      .filter(([key]) => !ignored.includes(key))
      .every(([key, value]) => JSON.stringify(candidate[key]) === JSON.stringify(value));
    let frenchStatus = 'missing';
    if (previousFrench) {
      const oldTheme = previousFrench.primaryTheme;
      const frenchPathFingerprint = typeof oldTheme === 'string' && slugPattern.test(oldTheme) && oldTheme !== study.primaryTheme
        ? (await fingerprint(path.posix.join(oldTheme, study.sourceId), study.sourcePath, study.sourceBytes, study.sourceMarkdown)).sourceFingerprint
        : null;
      const frenchParentOnlyMove = frenchPathFingerprint === previousFrench.sourceFingerprint
        && frenchMetadataMatches(previousFrench, ['primaryTheme', 'sourceFingerprint']);
      frenchStatus = frenchParentOnlyMove ? 'moved'
        : previousFrench.sourceFingerprint === study.sourceFingerprint && frenchMetadataMatches(previousFrench)
          ? 'current' : 'stale';
    }
    items.push({ sourceId: study.sourceId, primaryTheme: study.primaryTheme, status, sourceFingerprint: study.sourceFingerprint, assets: study.assets, previousFingerprint: previous?.sourceFingerprint ?? null, frenchStatus, previousFrenchFingerprint: previousFrench?.sourceFingerprint ?? null });
  }
  const present = new Set(studies.map(({ sourceId }) => sourceId));
  const missing = [...existingIds].filter((sourceId) => !present.has(sourceId)).sort();
  const confirmedMissing = registry.filter((sourceId) => missing.includes(sourceId));
  const returned = registry.filter((sourceId) => present.has(sourceId));
  return {
    version: 1,
    sourceRoot,
    items,
    missing,
    confirmedMissing,
    unacknowledgedMissing: missing.filter((id) => !registry.includes(id)),
    returned,
    missingFrench: items.filter((item) => item.frenchStatus === 'missing').map((item) => item.sourceId),
    staleFrench: items.filter((item) => item.frenchStatus === 'stale').map((item) => item.sourceId),
    movedFrench: items.filter((item) => item.frenchStatus === 'moved').map((item) => item.sourceId),
  };
}

function frenchMetadata(study) {
  return {
    sourceId: study.sourceId,
    title: study.sourceMetadata.title,
    description: study.sourceMetadata.description,
    created: study.sourceMetadata.created,
    updated: study.sourceMetadata.updated,
    primaryTheme: study.primaryTheme,
    secondaryThemes: study.sourceMetadata.secondary_themes ?? study.sourceMetadata.secondaryThemes,
    sourceFingerprint: study.sourceFingerprint,
  };
}

function makeFrenchDocument(study, content) {
  const fields = frenchMetadata(study);
  if (typeof fields.title !== 'string' || typeof fields.description !== 'string' || !fields.created || !fields.updated
    || !Array.isArray(fields.secondaryThemes) || fields.secondaryThemes.some((value) => typeof value !== 'string')) {
    throw new Error(`Invalid source metadata for French study ${study.sourceId}`);
  }
  if (typeof content !== 'string') throw new Error(`French translation for ${study.sourceId} requires reviewed Markdown content`);
  const yaml = YAML.stringify(fields, { lineWidth: 0 }).trimEnd();
  const body = content.startsWith('\n') ? content : `\n\n${content}\n`;
  return `---\n${yaml}\n---${body}`;
}

function makeDocument(study, content, englishMetadata) {
  const fields = {
    sourceId: study.sourceId,
    title: englishMetadata.title,
    description: englishMetadata.description,
    created: study.sourceMetadata.created,
    updated: study.sourceMetadata.updated,
    primaryTheme: study.primaryTheme,
    secondaryThemes: englishMetadata.secondaryThemes,
    ...(englishMetadata.hashtags === undefined ? {} : { hashtags: englishMetadata.hashtags }),
    sourceFingerprint: study.sourceFingerprint,
  };
  if (typeof fields.title !== 'string' || typeof fields.description !== 'string' || !fields.created || !fields.updated || !Array.isArray(fields.secondaryThemes) || fields.secondaryThemes.some((value) => typeof value !== 'string')) throw new Error(`Invalid English translation metadata for ${study.sourceId}`);
  const yaml = YAML.stringify(fields, { lineWidth: 0 }).trimEnd();
  const body = content.startsWith('\n') ? content : `\n\n${content}\n`;
  return `---\n${yaml}\n---${body}`;
}

function sourceThemeCount(study) {
  const themes = study.sourceMetadata.secondary_themes ?? study.sourceMetadata.secondaryThemes;
  if (!Array.isArray(themes) || themes.some((value) => typeof value !== 'string')) throw new Error(`Invalid secondary theme list for ${study.sourceId}`);
  return themes.length;
}

function validateTranslation(study, entry) {
  if (typeof entry?.title !== 'string' || !entry.title.trim() || typeof entry.description !== 'string' || !entry.description.trim()
    || !Array.isArray(entry.secondaryThemes) || entry.secondaryThemes.length !== sourceThemeCount(study)
    || entry.secondaryThemes.some((value) => typeof value !== 'string' || !value.trim())) {
    throw new Error(`Translation for ${study.sourceId} requires English title, description, and ${sourceThemeCount(study)} secondaryThemes`);
  }
  if (!validHashtags(entry.hashtags)) throw new Error(`Translation for ${study.sourceId} requires 2–3 distinct hashtags`);
}

async function applyPlan(root, sourceRoot, translations, ackMissing) {
  const plan = await buildPlan(root, sourceRoot);
  const entries = Array.isArray(translations) ? translations : translations.translations;
  if (!Array.isArray(entries)) throw new Error('Translation file must be a JSON array or an object containing a "translations" array');
  const frenchEntries = Array.isArray(translations) ? [] : (translations.french ?? []);
  if (!Array.isArray(frenchEntries)) throw new Error('french must be an array');
  const metadataEntries = Array.isArray(translations) ? [] : (translations.metadataUpdates ?? []);
  if (!Array.isArray(metadataEntries)) throw new Error('metadataUpdates must be an array');
  const byId = new Map();
  for (const entry of entries) {
    if (!entry || typeof entry.sourceId !== 'string' || typeof entry.sourceFingerprint !== 'string' || byId.has(entry.sourceId)) throw new Error('Translation entries require unique sourceId and sourceFingerprint values');
    byId.set(entry.sourceId, entry);
  }
  const frenchById = new Map();
  for (const entry of frenchEntries) {
    if (!entry || typeof entry.sourceId !== 'string' || typeof entry.sourceFingerprint !== 'string' || frenchById.has(entry.sourceId)
      || Object.keys(entry).some((key) => !['sourceId', 'sourceFingerprint', 'content'].includes(key))) {
      throw new Error('French translation entries require unique sourceId, sourceFingerprint, and reviewed content values');
    }
    frenchById.set(entry.sourceId, entry);
  }
  const metadataById = new Map();
  for (const entry of metadataEntries) {
    if (!entry || typeof entry.sourceId !== 'string' || typeof entry.sourceFingerprint !== 'string' || metadataById.has(entry.sourceId) || byId.has(entry.sourceId)
      || Object.keys(entry).some((key) => !['sourceId', 'sourceFingerprint', 'hashtags'].includes(key)) || !validHashtags(entry.hashtags)) {
      throw new Error('Metadata updates require unique sourceId, sourceFingerprint, and 2–3 distinct hashtags');
    }
    metadataById.set(entry.sourceId, entry);
  }
  const current = new Map((await scanSources(sourceRoot)).map((study) => [study.sourceId, study]));
  const writes = [];
  for (const item of plan.items) {
    if (item.status === 'collision') throw new Error(`Destination collision for ${item.sourceId}`);
    const study = current.get(item.sourceId);
    if (!study || study.sourceFingerprint !== item.sourceFingerprint) throw new Error(`Stale source revision for ${item.sourceId}; regenerate plan and translation`);

    const metadataUpdate = metadataById.get(item.sourceId);
    if (metadataUpdate) {
      if (item.status !== 'unchanged' || metadataUpdate.sourceFingerprint !== study.sourceFingerprint) throw new Error(`Metadata update requires an unchanged source and current fingerprint for ${item.sourceId}`);
      const target = path.join(root, `src/content/studies/${item.sourceId}.md`);
      const old = await fs.readFile(target, 'utf8');
      const frontmatter = old.match(/^---\s*\r?\n([\s\S]*?)\r?\n---(?=\r?\n|$)/);
      if (!frontmatter) throw new Error(`Existing study ${item.sourceId} has no frontmatter`);
      if (YAML.parse(frontmatter[1]).hashtags !== undefined) throw new Error(`Existing study ${item.sourceId} already has hashtags`);
      const newline = frontmatter[0].includes('\r\n') ? '\r\n' : '\n';
      const hashtags = YAML.stringify({ hashtags: metadataUpdate.hashtags }, { lineWidth: 0 }).trimEnd().replace(/\n/g, newline);
      const closing = frontmatter[0].length - 3;
      writes.push({ target, document: `${old.slice(0, closing)}${hashtags}${newline}${old.slice(closing)}` });
    } else if (item.status === 'moved') {
      const target = path.join(root, `src/content/studies/${item.sourceId}.md`);
      const old = await fs.readFile(target, 'utf8');
      const frontmatter = old.match(/^---\s*\r?\n([\s\S]*?)\r?\n---(?=\r?\n|$)/);
      if (!frontmatter) throw new Error(`Existing study ${item.sourceId} has no frontmatter`);
      const previous = YAML.parse(frontmatter[1]);
      writes.push({ target, document: makeDocument(study, old.slice(frontmatter[0].length), previous) });
    } else if (item.status !== 'unchanged') {
      const entry = byId.get(item.sourceId);
      if (!entry || entry.sourceFingerprint !== study.sourceFingerprint || typeof entry.content !== 'string') throw new Error(`Missing reviewed translation or stale fingerprint for ${item.sourceId}`);
      validateTranslation(study, entry);
      writes.push({ target: path.join(root, `src/content/studies/${item.sourceId}.md`), document: makeDocument(study, entry.content, entry) });
    }

    if (item.frenchStatus === 'missing' || item.frenchStatus === 'stale') {
      const entry = frenchById.get(item.sourceId);
      if (!entry || entry.sourceFingerprint !== study.sourceFingerprint || typeof entry.content !== 'string') {
        throw new Error(`Missing reviewed French content or stale fingerprint for ${item.sourceId}`);
      }
      writes.push({ target: path.join(root, `src/content/studies-fr/${item.sourceId}.md`), document: makeFrenchDocument(study, entry.content) });
    } else if (item.frenchStatus === 'moved') {
      const target = path.join(root, `src/content/studies-fr/${item.sourceId}.md`);
      const old = await fs.readFile(target, 'utf8');
      const frontmatter = old.match(/^---\s*\r?\n([\s\S]*?)\r?\n---(?=\r?\n|$)/);
      if (!frontmatter) throw new Error(`Existing French study ${item.sourceId} has no frontmatter`);
      writes.push({ target, document: makeFrenchDocument(study, old.slice(frontmatter[0].length)) });
    }
  }
  for (const id of byId.keys()) if (!plan.items.some((item) => item.sourceId === id && item.status !== 'unchanged')) throw new Error(`Unexpected translation entry for ${id}`);
  for (const id of frenchById.keys()) if (!plan.items.some((item) => item.sourceId === id && ['missing', 'stale'].includes(item.frenchStatus))) throw new Error(`Unexpected French translation entry for ${id}`);
  for (const id of metadataById.keys()) if (!plan.items.some((item) => item.sourceId === id && item.status === 'unchanged')) throw new Error(`Unexpected metadata update for ${id}`);
  const ack = new Set(ackMissing);
  for (const id of ack) if (!plan.missing.includes(id)) throw new Error(`Cannot acknowledge ${id}: it is not currently missing`);
  // Validate the entire batch before making any destination or registry changes.
  for (const { target } of writes) await fs.mkdir(path.dirname(target), { recursive: true });
  const staged = [];
  try {
    for (const write of writes) {
      const temp = `${write.target}.${process.pid}.tmp`;
      await fs.writeFile(temp, write.document, { flag: 'wx' });
      staged.push({ temp, target: write.target });
    }
    for (const { temp, target } of staged) await fs.rename(temp, target);
  } catch (error) {
    await Promise.all(staged.map(({ temp }) => fs.rm(temp, { force: true })));
    throw error;
  }
  const confirmed = new Set([...(await readRegistry(root)), ...ack]);
  for (const id of plan.returned) confirmed.delete(id);
  const missingSourceIds = [...confirmed].filter((id) => plan.missing.includes(id)).sort();
  if (ackMissing.length || plan.returned.length) {
    const registryPath = path.join(root, registryRelative);
    await fs.mkdir(path.dirname(registryPath), { recursive: true });
    await fs.writeFile(registryPath, `${JSON.stringify({ version: 1, missingSourceIds }, null, 2)}\n`);
  }
  return { applied: writes.map(({ target }) => path.relative(root, target)), missing: plan.missing, confirmedMissing: missingSourceIds, returned: plan.returned };
}

async function main() {
  const options = args(process.argv.slice(2));
  const root = options.root;
  const sourceRoot = options.sourceRoot || path.resolve(root, '../ideas/technical-studies');
  if (options.command === 'plan') {
    const plan = await buildPlan(root, sourceRoot);
    if (plan.items.some((item) => item.status === 'collision')) throw new Error('Destination collision detected; no changes made');
    process.stdout.write(`${JSON.stringify(plan, null, 2)}\n`);
  } else {
    const translations = JSON.parse(await fs.readFile(options.translations, 'utf8'));
    process.stdout.write(`${JSON.stringify(await applyPlan(root, sourceRoot, translations, options.ackMissing), null, 2)}\n`);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) main().catch((error) => { console.error(error.message); process.exitCode = 1; });

export { applyPlan, buildPlan, fingerprint, makeDocument, scanSources };
