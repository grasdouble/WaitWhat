import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { formatPost, issueStore, linkedinPublisher, notifyLinkedinPost, publishStudies, readStudies } from './publish-linkedin.mjs';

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
    prepare: async () => 'urn:li:digitalmediaAsset:test',
    post: async (text) => { posts.push(text); return `urn:li:ugcPost:${posts.length}`; },
  };
}

const publish = (f, studies, post = f.post, prepare = f.prepare, notify) => publishStudies({ studies, site, getState: f.getState, setState: f.setState, prepare, post, notify });

test('only studies from the specified deployed revision are announced', async (t) => {
  const root = await mkdtemp(path.join(tmpdir(), 'linkedin-studies-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const deployed = path.join(root, 'deployed');
  const current = path.join(root, 'current');
  await Promise.all([mkdir(deployed), mkdir(current)]);
  await writeFile(path.join(deployed, 'published.md'), '---\nsourceId: published\ntitle: Published study\ndescription: Already deployed.\n---\n');
  await writeFile(path.join(current, 'draft.md'), '---\nsourceId: draft\ntitle: Draft study\ndescription: Not deployed.\n---\n');
  const f = fixture();
  assert.deepEqual(await publish(f, await readStudies(deployed)), ['published']);
  assert.match(f.posts[0], /Published study/);
  assert.doesNotMatch(f.posts[0], /Draft study/);
});

test('new studies are grouped into one post and existing studies are not announced', async () => {
  const f = fixture({ published: ['old'], pending: null });
  assert.deepEqual(await publish(f, [study('old', 'Updated title'), study('one', 'First study', 'First description.'), study('two', 'Second study', 'Second description.')]), ['one', 'two']);
  assert.deepEqual(f.posts, ['There’s something new on Wait What? 👀\n\n🔎 First study\n\nFirst description.\n\nRead the study → https://waitwhat.grasdouble.fr/studies/one/\n\n🔎 Second study\n\nSecond description.\n\nRead the study → https://waitwhat.grasdouble.fr/studies/two/\n\n🤖 This announcement was posted automatically.']);
  assert.deepEqual(f.steps[0].pending.ids, ['one', 'two']);
  assert.deepEqual(f.state, { published: ['old', 'one', 'two'], pending: null });
  assert.deepEqual(await publish(f, [study('old'), study('one'), study('two')]), []);
  assert.equal(f.posts.length, 1);
});

test('each run announces at most three new studies and leaves the rest for the next run', async () => {
  const f = fixture({ published: ['old'], pending: null });
  const studies = ['one', 'old', 'two', 'three', 'four', 'five'].map((id) => study(id));
  assert.deepEqual(await publish(f, studies), ['one', 'two', 'three']);
  assert.deepEqual(f.posts, [formatPost([studies[0], studies[2], studies[3]], site)]);
  assert.deepEqual(f.state, { published: ['old', 'one', 'two', 'three'], pending: null });

  assert.deepEqual(await publish(f, studies), ['four', 'five']);
  assert.equal(f.posts[1], formatPost(studies.slice(4), site));
  assert.deepEqual(f.state, { published: ['old', 'one', 'two', 'three', 'four', 'five'], pending: null });
  assert.deepEqual(await publish(f, studies), []);
  assert.equal(f.posts.length, 2);
});

test('a single new study is announced on its own', async () => {
  const f = fixture();
  await publish(f, [study('one', 'First study', 'A useful comparison.')]);
  assert.equal(f.posts[0], 'There’s something new on Wait What? 👀\n\n🔎 First study\n\nA useful comparison.\n\nRead the study → https://waitwhat.grasdouble.fr/studies/one/\n\n🤖 This announcement was posted automatically.');
});

test('grouped posts include each hashtag once, ignoring case', async () => {
  const f = fixture();
  await publish(f, [study('one', 'First', '', ['#AI', '#CodingAgents']), study('two', 'Second', '', ['#ai', '#DeveloperTools'])]);
  assert.equal(f.posts.length, 1);
  assert.ok(f.posts[0].endsWith('\n\n#AI #CodingAgents #DeveloperTools\n\n🤖 This announcement was posted automatically.'));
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
  assert.ok(f.posts[0].endsWith('\n\n#AI #CodingAgents\n\n🤖 This announcement was posted automatically.'));
  assert.ok(f.posts[1].endsWith('\n\n#AI #DeveloperTools\n\n🤖 This announcement was posted automatically.'));
});

test('oversized batches are split without losing or repeating studies', async () => {
  const f = fixture();
  const studies = Array.from({ length: 5 }, (_, i) => study(`study-${i}`, `${i} ${'a'.repeat(1000)}`));
  assert.deepEqual(await publish(f, studies), ['study-0', 'study-1', 'study-2']);
  assert.equal(f.posts.length, 2);
  assert.deepEqual(await publish(f, studies), ['study-3', 'study-4']);
  assert.equal(f.posts.length, 3);
  assert.ok(f.posts.every((post) => post.length <= 3000));
  for (const item of studies) assert.equal(f.posts.filter((post) => post.includes(`/studies/${item.sourceId}/`)).length, 1);
});

test('the automation notice counts toward the post length limit', async () => {
  const first = study('one');
  const second = study('two');
  first.title += 'x'.repeat(3001 - formatPost([first, second], site).length);
  const f = fixture();
  await publish(f, [first, second]);
  assert.equal(f.posts.length, 2);
  assert.ok(f.posts.every((post) => post.length <= 3000 && post.endsWith('🤖 This announcement was posted automatically.')));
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
  const studies = Array.from({ length: 3 }, (_, i) => study(`study-${i}`, `${i} ${'a'.repeat(1300)}`));
  await assert.rejects(publish(f, studies, async () => { if (++calls === 2) throw new Error('connection lost'); }), /connection lost/);
  assert.deepEqual(f.state.published, ['study-0', 'study-1']);
  assert.deepEqual(f.state.pending.ids, ['study-2']);
});

test('a confirmed grouped post sends one notification with its studies', async (t) => {
  const requests = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    requests.push({ url, ...options });
    return new Response(null, { status: 200 });
  });
  const f = fixture();
  const studies = [study('one', 'First study'), study('two', 'Second study')];
  await publish(f, studies, f.post, f.prepare, async (group, postId) => {
    assert.deepEqual(f.state, { published: ['one', 'two'], pending: null });
    await notifyLinkedinPost('test-topic', group, postId);
  });
  assert.equal(requests.length, 1);
  assert.equal(requests[0].url, 'https://ntfy.sh/test-topic');
  assert.equal(requests[0].method, 'POST');
  assert.match(requests[0].body, /First study/);
  assert.match(requests[0].body, /Second study/);
  assert.equal(requests[0].headers.Click, 'https://www.linkedin.com/feed/update/urn:li:ugcPost:1/');
  assert.match(requests[0].body, /https:\/\/www\.linkedin\.com\/feed\/update\/urn:li:ugcPost:1\//);
});

test('notification failure does not block later posts or lose confirmed state', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 500 }));
  const warnings = [];
  t.mock.method(console, 'warn', (message) => warnings.push(message));
  const f = fixture();
  const studies = Array.from({ length: 3 }, (_, i) => study(`study-${i}`, `${i} ${'a'.repeat(1300)}`));
  assert.deepEqual(await publish(f, studies, f.post, f.prepare, (group, postId) => notifyLinkedinPost('test-topic', group, postId)), studies.map(({ sourceId }) => sourceId));
  assert.equal(f.posts.length, 2);
  assert.deepEqual(f.state, { published: studies.map(({ sourceId }) => sourceId), pending: null });
  assert.equal(warnings.length, 2);
});

test('no notification is sent when there are no new studies or publication fails', async () => {
  let notifications = 0;
  const notify = async () => { notifications++; };
  const published = fixture({ published: ['one'], pending: null });
  await publish(published, [study('one')], published.post, published.prepare, notify);
  const failed = fixture();
  await assert.rejects(publish(failed, [study('two')], async () => { throw new Error('connection lost'); }, failed.prepare, notify), /connection lost/);
  assert.equal(notifications, 0);
});

test('each split post has its own LinkedIn link in the notification', async (t) => {
  const requests = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    requests.push({ url, ...options });
    return new Response(null, { status: 200 });
  });
  const f = fixture();
  const studies = Array.from({ length: 3 }, (_, i) => study(`study-${i}`, `${i} ${'a'.repeat(1300)}`));
  await publish(f, studies, f.post, f.prepare, (group, postId) => notifyLinkedinPost('test-topic', group, postId));
  assert.deepEqual(requests.map(({ headers }) => headers.Click), [
    'https://www.linkedin.com/feed/update/urn:li:ugcPost:1/',
    'https://www.linkedin.com/feed/update/urn:li:ugcPost:2/',
  ]);
  for (const request of requests) assert.ok(request.body.endsWith(request.headers.Click));
});

test('a successful post without an identifier stays published and sends an explicit linkless notification', async (t) => {
  const requests = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    requests.push({ url, ...options });
    return new Response(null, { status: url.includes('ugcPosts') ? 201 : 200 });
  });
  const warnings = [];
  t.mock.method(console, 'warn', (message) => warnings.push(message));
  const f = fixture();
  const publisher = linkedinPublisher('token', 'urn:li:person:123');
  await publish(f, [study('one')], publisher.post, f.prepare, (group, postId) => notifyLinkedinPost('test-topic', group, postId));
  assert.deepEqual(f.state, { published: ['one'], pending: null });
  assert.equal(requests[1].headers.Click, undefined);
  assert.match(requests[1].body, /Post link unavailable\./);
  assert.match(warnings[0], /did not return a usable post identifier/);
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

for (const studies of [[study('one')], [study('one'), study('two')]]) {
  test(`LinkedIn uploads and attaches the image for ${studies.length} study or studies`, async (t) => {
    const requests = [];
    t.mock.method(globalThis, 'fetch', async (url, options) => {
      requests.push({ url, ...options });
      if (url.includes('registerUpload')) return Response.json({ value: {
        asset: 'urn:li:digitalmediaAsset:uploaded',
        uploadMechanism: { 'com.linkedin.digitalmedia.uploading.MediaUploadHttpRequest': {
          uploadUrl: 'https://www.linkedin.com/dms-uploads/test', headers: { 'media-type-family': 'STILLIMAGE' },
        } },
      } });
      if (url.includes('ugcPosts')) return new Response(null, { status: 201, headers: { 'X-RestLi-Id': 'urn:li:share:123456' } });
      return new Response(null, { status: 201 });
    });
    const f = fixture();
    const publisher = linkedinPublisher('token', 'urn:li:person:123');
    await publish(f, studies, publisher.post, publisher.prepare, (group, postId) => notifyLinkedinPost('test-topic', group, postId));
    assert.equal(requests.length, 4);
    const registration = JSON.parse(requests[0].body).registerUploadRequest;
    assert.equal(registration.owner, 'urn:li:person:123');
    assert.deepEqual(registration.supportedUploadMechanism, ['SYNCHRONOUS_UPLOAD']);
    assert.equal(requests[1].method, 'PUT');
    assert.equal(requests[1].headers['Content-Type'], 'image/png');
    assert.equal(requests[1].headers['media-type-family'], 'STILLIMAGE');
    assert.deepEqual([...requests[1].body.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
    const post = JSON.parse(requests[2].body);
    const content = post.specificContent['com.linkedin.ugc.ShareContent'];
    assert.equal(content.shareMediaCategory, 'IMAGE');
    assert.equal(content.media[0].media, 'urn:li:digitalmediaAsset:uploaded');
    assert.equal(requests[3].headers.Click, 'https://www.linkedin.com/feed/update/urn:li:share:123456/');
    assert.ok(requests[3].body.endsWith(requests[3].headers.Click));
    for (const item of studies) assert.match(content.shareCommentary.text, new RegExp(`/studies/${item.sourceId}/`));
    assert.deepEqual(f.state.published, studies.map((item) => item.sourceId));
  });
}

test('an image upload failure does not mark a post as pending', async (t) => {
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async () => {
    if (++calls === 1) return Response.json({ value: {
      asset: 'urn:li:digitalmediaAsset:uploaded',
      uploadMechanism: { 'com.linkedin.digitalmedia.uploading.MediaUploadHttpRequest': { uploadUrl: 'https://api.linkedin.com/mediaUpload/test' } },
    } });
    return new Response(null, { status: 500 });
  });
  const f = fixture();
  const publisher = linkedinPublisher('token', 'urn:li:person:123');
  await assert.rejects(publish(f, [study('one')], publisher.post, publisher.prepare), /HTTP 500/);
  assert.deepEqual(f.state, { published: [], pending: null });
  assert.deepEqual(f.steps, []);
  assert.equal(calls, 2);
});

test('no image is uploaded when there are no new studies', async () => {
  const f = fixture({ published: ['one'], pending: null });
  await publish(f, [study('one')], f.post, async () => { throw new Error('unexpected upload'); });
  assert.deepEqual(f.posts, []);
  assert.deepEqual(f.steps, []);
});

test('an untrusted upload URL never receives LinkedIn credentials', async (t) => {
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async () => {
    calls++;
    return Response.json({ value: {
      asset: 'urn:li:digitalmediaAsset:uploaded',
      uploadMechanism: { 'com.linkedin.digitalmedia.uploading.MediaUploadHttpRequest': { uploadUrl: 'https://example.com/upload' } },
    } });
  });
  const f = fixture();
  const publisher = linkedinPublisher('token', 'urn:li:person:123');
  await assert.rejects(publish(f, [study('one')], publisher.post, publisher.prepare), /Invalid LinkedIn image upload response/);
  assert.equal(calls, 1);
  assert.deepEqual(f.steps, []);
});
