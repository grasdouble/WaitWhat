import assert from 'node:assert/strict';
import { execFile as execFileCallback } from 'node:child_process';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { applyPlan, buildPlan } from './import-ideas-studies.mjs';

const source = (title = 'Étude', body = '# Source title\n\nOriginal text.\n') => `---\ntitle: "${title}"\ndescription: "Description française"\ncreated: 2026-01-02\nupdated: 2026-02-03\nsecondary_themes: [One, Two]\n---\n\n${body}`;
const execFile = promisify(execFileCallback);
const helperPath = fileURLToPath(new URL('./import-ideas-studies.mjs', import.meta.url));

async function fixture(t) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'ideas-import-'));
  const sourceRoot = path.join(root, 'ideas');
  const projectRoot = path.join(root, 'site');
  await mkdir(projectRoot, { recursive: true });
  t.after(() => rm(root, { recursive: true, force: true }));
  const addSource = async (theme, id, text = source()) => {
    const dir = path.join(sourceRoot, theme, id);
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, 'README.md'), text);
  };
  const translate = async (id, fingerprint, content = '## English heading\n\nEnglish body.') => applyPlan(projectRoot, sourceRoot, { translations: [{ sourceId: id, sourceFingerprint: fingerprint, title: 'English study', description: 'An English study.', secondaryThemes: ['Theme one', 'Theme two'], hashtags: ['#AI', '#DeveloperTools'], content }] }, []);
  return { root: projectRoot, sourceRoot, addSource, translate };
}
test('new source is imported through the CLI with English metadata and body', async (t) => {
  const f = await fixture(t);
  await f.addSource('theme-a', 'study-a');
  const plan = await buildPlan(f.root, f.sourceRoot);
  assert.equal(plan.items[0].status, 'new');
  const translationFile = path.join(path.dirname(f.root), 'translations.json');
  await writeFile(translationFile, JSON.stringify({ translations: [{
    sourceId: 'study-a',
    sourceFingerprint: plan.items[0].sourceFingerprint,
    title: 'English study',
    description: 'An English study.',
    secondaryThemes: ['Theme one', 'Theme two'],
    hashtags: ['#AI', '#DeveloperTools'],
    content: '## English heading\n\nEnglish body.',
  }] }));
  await execFile(process.execPath, [helperPath, 'apply', '--root', f.root, '--source-root', f.sourceRoot, '--translations', translationFile]);
  const imported = await readFile(path.join(f.root, 'src/content/studies/study-a.md'), 'utf8');
  assert.match(imported, /title: English study/);
  assert.match(imported, /description: An English study\./);
  assert.match(imported, /secondaryThemes:[\s\S]*Theme one[\s\S]*Theme two/);
  assert.match(imported, /hashtags:[\s\S]*#AI[\s\S]*#DeveloperTools/);
  assert.match(imported, /created: 2026-01-02/);
  assert.match(imported, /## English heading/);
  assert.doesNotMatch(imported, /Étude|Description française|# Source title/);
});

test('changed source is classified and unchanged source is byte-for-byte untouched', async (t) => {
  const f = await fixture(t);
  await f.addSource('theme-a', 'study-a');
  let plan = await buildPlan(f.root, f.sourceRoot);
  await f.translate('study-a', plan.items[0].sourceFingerprint, '## English\n\nEdited wording.');
  const target = path.join(f.root, 'src/content/studies/study-a.md');
  const before = await readFile(target);
  plan = await buildPlan(f.root, f.sourceRoot);
  assert.equal(plan.items[0].status, 'unchanged');
  assert.deepEqual(await readFile(target), before);
  await f.addSource('theme-a', 'study-a', source('Study', '# Source title\n\nChanged source text.\n'));
  plan = await buildPlan(f.root, f.sourceRoot);
  assert.equal(plan.items[0].status, 'changed');
});

test('parent-only move updates theme metadata and preserves the English body', async (t) => {
  const f = await fixture(t);
  await f.addSource('theme-a', 'study-a');
  let plan = await buildPlan(f.root, f.sourceRoot);
  await f.translate('study-a', plan.items[0].sourceFingerprint, '\n## English\n\nHand-edited body.\n');
  const target = path.join(f.root, 'src/content/studies/study-a.md');
  const before = await readFile(target, 'utf8');
  await rm(path.join(f.sourceRoot, 'theme-a'), { recursive: true });
  await f.addSource('theme-b', 'study-a');
  plan = await buildPlan(f.root, f.sourceRoot);
  assert.equal(plan.items[0].status, 'moved');
  await applyPlan(f.root, f.sourceRoot, { translations: [] }, []);
  const after = await readFile(target, 'utf8');
  assert.equal(after.slice(after.indexOf('---', 4) + 3), before.slice(before.indexOf('---', 4) + 3));
  assert.match(after, /hashtags:[\s\S]*#AI[\s\S]*#DeveloperTools/);
  assert.match(after, /primaryTheme: theme-b/);
});

test('missing IDs require acknowledgment, persist only while absent, then clear when returned', async (t) => {
  const f = await fixture(t);
  await f.addSource('theme-a', 'study-a');
  let plan = await buildPlan(f.root, f.sourceRoot);
  await f.translate('study-a', plan.items[0].sourceFingerprint);
  await rm(path.join(f.sourceRoot, 'theme-a'), { recursive: true });
  plan = await buildPlan(f.root, f.sourceRoot);
  assert.deepEqual(plan.unacknowledgedMissing, ['study-a']);
  await assert.rejects(() => applyPlan(f.root, f.sourceRoot, { translations: [] }, ['unknown']), /not currently missing/);
  await applyPlan(f.root, f.sourceRoot, { translations: [] }, ['study-a']);
  plan = await buildPlan(f.root, f.sourceRoot);
  assert.deepEqual(plan.confirmedMissing, ['study-a']);
  await f.addSource('theme-b', 'study-a', source('Returned study'));
  plan = await buildPlan(f.root, f.sourceRoot);
  assert.deepEqual(plan.returned, ['study-a']);
  await f.translate('study-a', plan.items[0].sourceFingerprint, '## Returned\n\nCurrent translation.');
  plan = await buildPlan(f.root, f.sourceRoot);
  assert.deepEqual(plan.returned, []);
  assert.deepEqual(plan.confirmedMissing, []);
});

test('duplicate source IDs are rejected before writes', async (t) => {
  const f = await fixture(t);
  await f.addSource('theme-a', 'same-id');
  await f.addSource('theme-b', 'same-id');
  await assert.rejects(() => buildPlan(f.root, f.sourceRoot), /Source ID collision: same-id/);
  await assert.rejects(() => applyPlan(f.root, f.sourceRoot, { translations: [] }, []), /Source ID collision: same-id/);
});
test('a valid empty source is distinct from a missing source directory', async (t) => {
  const f = await fixture(t);
  await mkdir(f.sourceRoot, { recursive: true });
  assert.deepEqual((await buildPlan(f.root, f.sourceRoot)).items, []);
  await assert.rejects(() => buildPlan(f.root, path.join(f.root, 'missing-ideas')), /source directory does not exist/);
});

test('source slugs and secondary-theme translation counts are validated, including empty lists', async (t) => {
  const f = await fixture(t);
  await f.addSource('theme-a', 'study-a', source().replace('secondary_themes: [One, Two]', 'secondary_themes: []'));
  let plan = await buildPlan(f.root, f.sourceRoot);
  const incomplete = { translations: [{ sourceId: 'study-a', sourceFingerprint: plan.items[0].sourceFingerprint, title: 'Study', description: 'Study', secondaryThemes: ['Extra'], hashtags: ['#AI', '#Tools'], content: '## Study' }] };
  await assert.rejects(() => applyPlan(f.root, f.sourceRoot, incomplete, []), /English title, description, and 0 secondaryThemes/);
  const noThemes = { translations: [{ sourceId: 'study-a', sourceFingerprint: plan.items[0].sourceFingerprint, title: 'Study', description: 'Study', secondaryThemes: [], hashtags: ['#AI', '#Tools'], content: '## Study' }] };
  await applyPlan(f.root, f.sourceRoot, noThemes, []);
  const imported = await readFile(path.join(f.root, 'src/content/studies/study-a.md'), 'utf8');
  assert.match(imported, /secondaryThemes: \[\]/);
  await f.addSource('Bad Theme', 'another-study');
  await assert.rejects(() => buildPlan(f.root, f.sourceRoot), /Invalid primaryTheme slug/);
});

test('metadata-only import preserves existing text and rejects invalid or stale updates', async (t) => {
  const f = await fixture(t);
  await f.addSource('theme-a', 'study-a');
  const plan = await buildPlan(f.root, f.sourceRoot);
  await f.translate('study-a', plan.items[0].sourceFingerprint);
  const target = path.join(f.root, 'src/content/studies/study-a.md');
  const tagged = await readFile(target, 'utf8');
  const old = tagged.replace(/hashtags:\n(?:  - .*\n)+/, '');
  assert.notEqual(old, tagged);
  await writeFile(target, old);
  const update = { sourceId: 'study-a', sourceFingerprint: plan.items[0].sourceFingerprint, hashtags: ['#CodingAgents', '#AI'] };
  await assert.rejects(() => applyPlan(f.root, f.sourceRoot, { translations: [], metadataUpdates: [{ ...update, sourceFingerprint: 'stale' }] }, []), /current fingerprint/);
  await assert.rejects(() => applyPlan(f.root, f.sourceRoot, { translations: [], metadataUpdates: [{ ...update, hashtags: ['#AI', '#ai'] }] }, []), /distinct hashtags/);
  assert.equal(await readFile(target, 'utf8'), old);
  await applyPlan(f.root, f.sourceRoot, { translations: [], metadataUpdates: [update] }, []);
  const updated = await readFile(target, 'utf8');
  assert.match(updated, /hashtags:[\s\S]*#CodingAgents[\s\S]*#AI/);
  assert.equal(updated.replace(/hashtags:\n(?:  - .*\n)+/, ''), old);
  await assert.rejects(() => applyPlan(f.root, f.sourceRoot, { translations: [], metadataUpdates: [update] }, []), /already has hashtags/);
});

test('new translations require two or three distinct valid hashtags', async (t) => {
  const f = await fixture(t);
  await f.addSource('theme-a', 'study-a');
  const plan = await buildPlan(f.root, f.sourceRoot);
  const entry = { sourceId: 'study-a', sourceFingerprint: plan.items[0].sourceFingerprint, title: 'Study', description: 'Study', secondaryThemes: ['One', 'Two'], content: '## Study' };
  for (const hashtags of [undefined, ['#AI'], ['AI', '#Tools'], ['#AI', '#ai'], ['#One', '#Two', '#Three', '#Four']]) {
    await assert.rejects(() => applyPlan(f.root, f.sourceRoot, { translations: [{ ...entry, hashtags }] }, []), /distinct hashtags/);
  }
});
