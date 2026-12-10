import assert from 'node:assert/strict';
import test from 'node:test';
import { formatPost, issueStore, publishStudies } from './publish-linkedin.mjs';

const site = 'https://waitwhat.grasdouble.fr';
const study = (sourceId, title = sourceId, description = '', hashtags = []) => ({ sourceId, title, description, hashtags });

function fixture(initial = { published: [], pending: null }) {
  let state = structuredClone(initial);
  const posts = [];
  const steps = [];
  return {
    posts, steps,
    get state() { return state; },
    getState: async () => structuredClone(state),
    setState: async (next) => { state = structuredClone(next); steps.push(structuredClone(next)); },
    post: async (text) => { posts.push(text); },
  };
}

const publish = (f, studies, post = f.post) => publishStudies({ studies, site, getState: f.getState, setState: f.setState, post });

test('new studies are grouped into one post and existing studies are not announced', async () => {
  const f = fixture({ published: ['old'], pending: null });
  assert.deepEqual(await publish(f, [study('old', 'Updated title'), study('one', 'First study', 'First description.'), study('two', 'Second study', 'Second description.')]), ['one', 'two']);
  assert.deepEqual(f.posts, ['There’s something new on Wait What? Here’s what I’ve been exploring:\n\nFirst study\nFirst description.\nhttps://waitwhat.grasdouble.fr/studies/one/\n\nSecond study\nSecond description.\nhttps://waitwhat.grasdouble.fr/studies/two/']);
  assert.deepEqual(f.steps[0].pending.ids, ['one', 'two']);
  assert.deepEqual(f.state, { published: ['old', 'one', 'two'], pending: null });
  assert.deepEqual(await publish(f, [study('old'), study('one'), study('two')]), []);
  assert.equal(f.posts.length, 1);
});

test('a single new study is announced on its own', async () => {
  const f = fixture();
  await publish(f, [study('one', 'First study', 'A useful comparison.')]);
  assert.equal(f.posts[0], 'There’s something new on Wait What? Here’s what I’ve been exploring:\n\nFirst study\nA useful comparison.\nhttps://waitwhat.grasdouble.fr/studies/one/');
});

test('grouped posts include each hashtag once, ignoring case', async () => {
  const f = fixture();
  await publish(f, [study('one', 'First', '', ['#AI', '#CodingAgents']), study('two', 'Second', '', ['#ai', '#DeveloperTools'])]);
  assert.equal(f.posts.length, 1);
  assert.ok(f.posts[0].endsWith('\n\n#AI #CodingAgents #DeveloperTools'));
});

test('hashtag length is included when deciding whether to split a group', async () => {
  const f = fixture();
  const first = study('one', 'First', '', ['#AI', '#CodingAgents']);
  const second = study('two', 'Second', '', ['#AI', '#DeveloperTools']);
  const untaggedLength = formatPost([{ ...first, hashtags: [] }, { ...second, hashtags: [] }], site).length;
  first.description = 'x'.repeat(3000 - untaggedLength - 1);
  await publish(f, [first, second]);
  assert.equal(f.posts.length, 2);
  assert.ok(f.posts.every((post) => post.length <= 3000));
  assert.ok(f.posts[0].endsWith('\n\n#AI #CodingAgents'));
  assert.ok(f.posts[1].endsWith('\n\n#AI #DeveloperTools'));
});

test('oversized batches are split without losing or repeating studies', async () => {
  const f = fixture();
  const studies = Array.from({ length: 5 }, (_, i) => study(`study-${i}`, `${i} ${'a'.repeat(1000)}`));
  assert.deepEqual(await publish(f, studies), studies.map((item) => item.sourceId));
  assert.equal(f.posts.length, 3);
  assert.ok(f.posts.every((post) => post.length <= 3000));
  for (const item of studies) assert.equal(f.posts.filter((post) => post.includes(`/studies/${item.sourceId}/`)).length, 1);
});

test('an individually oversized study fails before recording or posting anything', async () => {
  const f = fixture();
  await assert.rejects(publish(f, [study('one', 'a'.repeat(3000))]), /cannot fit/);
  assert.deepEqual(f.steps, []);
  assert.deepEqual(f.posts, []);
});

test('an uncertain publication blocks retries until the state is resolved', async () => {
  const f = fixture();
  await assert.rejects(publish(f, [study('one'), study('two')], async () => { throw new Error('connection lost'); }), /connection lost/);
  assert.deepEqual(f.state.pending.ids, ['one', 'two']);
  await assert.rejects(publish(f, [study('one'), study('two')]), /uncertain outcome/);
  assert.deepEqual(f.posts, []);
  f.state.published.push(...f.state.pending.ids);
  f.state.pending = null;
  assert.deepEqual(await publish(f, [study('one'), study('two')]), []);
});

test('a failure in a later batch retains earlier confirmations and the pending batch', async () => {
  const f = fixture();
  let calls = 0;
  const studies = Array.from({ length: 3 }, (_, i) => study(`study-${i}`, `${i} ${'a'.repeat(1400)}`));
  await assert.rejects(publish(f, studies, async () => { if (++calls === 2) throw new Error('connection lost'); }), /connection lost/);
  assert.deepEqual(f.state.published, ['study-0', 'study-1']);
  assert.deepEqual(f.state.pending.ids, ['study-2']);
});

test('a missing state issue stops publication without creating a replacement', async (t) => {
  const requests = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    requests.push({ url, method: options.method ?? 'GET' });
    return Response.json([]);
  });
  await assert.rejects(issueStore('owner/repo', 'token'), /state issue is missing/);
  assert.equal(requests.length, 1);
  assert.equal(requests[0].method, 'GET');
});

test('an existing state issue is used and updated', async (t) => {
  const initial = '<!-- linkedin-publication-state -->\n```json\n{"published":["existing"],"pending":null}\n```';
  const requests = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    requests.push({ url, method: options.method ?? 'GET', body: options.body });
    if (options.method === 'PATCH') return Response.json({ number: 2, body: JSON.parse(options.body).body });
    return Response.json([{ number: 2, body: initial }]);
  });
  const store = await issueStore('owner/repo', 'token');
  assert.deepEqual(await store.getState(), { published: ['existing'], pending: null });
  await store.setState({ published: ['existing', 'new'], pending: null });
  assert.deepEqual(await store.getState(), { published: ['existing', 'new'], pending: null });
  assert.equal(requests[1].method, 'PATCH');
  assert.match(requests[1].url, /\/issues\/2$/);
});
