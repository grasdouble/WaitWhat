import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import astroConfig from '../astro.config.mjs';
import { validHashtags } from './study-hashtags.mjs';

const marker = '<!-- linkedin-publication-state -->';
const maxPostLength = 3000;
const maxStudiesPerRun = 3;
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const introduction = 'There’s something new on Wait What? 👀';
const automationNotice = '🤖 This announcement was posted automatically.';

function studyLine({ sourceId, title, description }, site) {
  return [`🔎 ${title}`, description, `Read the study → ${new URL(`/studies/${sourceId}/`, site).href}`].filter(Boolean).join('\n\n');
}

export function formatPost(studies, site) {
  const hashtags = new Map();
  for (const study of studies) {
    for (const tag of study.hashtags ?? []) if (!hashtags.has(tag.toLowerCase())) hashtags.set(tag.toLowerCase(), tag);
  }
  const text = `${introduction}\n\n${studies.map((study) => studyLine(study, site)).join('\n\n')}`;
  return `${text}${hashtags.size ? `\n\n${[...hashtags.values()].join(' ')}` : ''}\n\n${automationNotice}`;
}

function groupStudies(studies, site) {
  const groups = [];
  let group = [];
  let linesLength = 0;
  let tagsLength = 0;
  const tags = new Map();
  for (const study of studies) {
    const length = studyLine(study, site).length;
    while (true) {
      const additions = [];
      for (const tag of study.hashtags ?? []) {
        const key = tag.toLowerCase();
        if (!tags.has(key) && !additions.some((entry) => entry.toLowerCase() === key)) additions.push(tag);
      }
      let candidateTagsLength = tagsLength;
      let count = tags.size;
      for (const tag of additions) candidateTagsLength += tag.length + (count++ ? 1 : 0);
      const candidateLinesLength = linesLength + (group.length ? 2 : 0) + length;
      const total = introduction.length + 2 + candidateLinesLength + 2 + automationNotice.length + (count ? 2 + candidateTagsLength : 0);
      if (total <= maxPostLength) {
        for (const tag of additions) tags.set(tag.toLowerCase(), tag);
        tagsLength = candidateTagsLength;
        linesLength = candidateLinesLength;
        group.push(study);
        break;
      }
      if (!group.length) throw new Error('A study cannot fit in a LinkedIn post.');
      groups.push(group);
      group = [];
      linesLength = 0;
      tagsLength = 0;
      tags.clear();
    }
  }
  if (group.length) groups.push(group);
  return groups;
}

export async function publishStudies({ studies, site, getState, setState, prepare, post, notify }) {
  const state = await getState();
  if (state.pending) {
    throw new Error('A previous LinkedIn publication has an uncertain outcome. Resolve the state issue before retrying.');
  }
  const published = new Set(state.published);
  const upcoming = [];
  for (const study of studies) {
    if (published.has(study.sourceId)) continue;
    upcoming.push(study);
    if (upcoming.length === maxStudiesPerRun) break;
  }
  if (!upcoming.length) return [];
  const groups = groupStudies(upcoming, site);
  const announced = [];
  let current = state;
  for (const group of groups) {
    const text = formatPost(group, site);
    const ids = group.map(({ sourceId }) => sourceId);
    const image = await prepare();
    await setState({ published: current.published, pending: { ids, text } });
    const postId = await post(text, image);
    current = { published: [...current.published, ...ids], pending: null };
    await setState(current);
    announced.push(...ids);
    if (notify) {
      try {
        await notify(group, postId);
      } catch {
        console.warn('LinkedIn post was published, but the ntfy notification failed.');
      }
    }
  }
  return announced;
}

export async function readStudies(dir = path.join(root, 'src/content/studies')) {
  const files = (await readdir(dir)).filter((file) => file.endsWith('.md')).sort();
  return Promise.all(files.map(async (file) => {
    const source = await readFile(path.join(dir, file), 'utf8');
    const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(source);
    if (!frontmatter) throw new Error(`Missing frontmatter in ${file}`);
    const { sourceId, title, description, hashtags } = parse(frontmatter[1]);
    if (sourceId !== file.slice(0, -3) || typeof title !== 'string' || !title.trim() || typeof description !== 'string'
      || (hashtags !== undefined && !validHashtags(hashtags))) {
      throw new Error(`Invalid study identity, title, description, or hashtags in ${file}`);
    }
    return { sourceId, title: title.trim().replace(/\s+/g, ' '), description: description.trim().replace(/\s+/g, ' '), hashtags: hashtags ?? [] };
  }));
}

function stateBody(state) {
  return `${marker}\nThis issue tracks LinkedIn announcements. Do not delete it. If a publication is uncertain, check LinkedIn before editing: add published IDs to \`published\` if the post exists, then set \`pending\` to null. If the post does not exist, only set \`pending\` to null. Rerun the LinkedIn announcement workflow afterward.\n\n\`\`\`json\n${JSON.stringify(state, null, 2)}\n\`\`\`\n`;
}

function parseState(body) {
  const match = /```json\n([\s\S]*?)\n```/.exec(body);
  if (!match) throw new Error('Invalid LinkedIn publication state issue.');
  const state = JSON.parse(match[1]);
  if (!Array.isArray(state.published) || !state.published.every((id) => typeof id === 'string') || !('pending' in state)) {
    throw new Error('Invalid LinkedIn publication state issue.');
  }
  return state;
}

async function request(url, token, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: { Authorization: `Bearer ${token}`, ...options.headers },
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw new Error(`Request to ${new URL(url).host} failed with HTTP ${response.status}`);
  return response;
}

export async function notifyLinkedinPost(topic, studies, postId) {
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(topic)) throw new Error('Invalid ntfy topic.');
  const postUrl = /^urn:li:(?:share|ugcPost):\d+$/.test(postId ?? '') ? `https://www.linkedin.com/feed/update/${postId}/` : null;
  if (!postUrl) console.warn('LinkedIn did not return a usable post identifier; the notification will not include a link.');
  const headers = { 'Title': 'Wait What? on LinkedIn', 'Content-Type': 'text/plain; charset=utf-8' };
  if (postUrl) headers.Click = postUrl;
  const response = await fetch(`https://ntfy.sh/${topic}`, {
    method: 'POST',
    headers,
    body: `New studies announced on LinkedIn:\n${studies.map(({ title }) => `- ${title}`).join('\n')}\n\n${postUrl ?? 'Post link unavailable.'}`,
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw new Error(`ntfy notification failed with HTTP ${response.status}`);
}

export function linkedinPublisher(token, person) {
  let imageBytes;
  return {
    prepare: async () => {
      imageBytes ??= await readFile(path.join(root, 'public/new-studies-share.png'));
      const response = await request('https://api.linkedin.com/v2/assets?action=registerUpload', token, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Restli-Protocol-Version': '2.0.0' },
        body: JSON.stringify({ registerUploadRequest: {
          owner: person,
          recipes: ['urn:li:digitalmediaRecipe:feedshare-image'],
          serviceRelationships: [{ identifier: 'urn:li:userGeneratedContent', relationshipType: 'OWNER' }],
          supportedUploadMechanism: ['SYNCHRONOUS_UPLOAD'],
        } }),
      });
      const { value } = await response.json();
      const mechanism = value?.uploadMechanism?.['com.linkedin.digitalmedia.uploading.MediaUploadHttpRequest'];
      const uploadUrl = new URL(mechanism?.uploadUrl);
      if (uploadUrl.protocol !== 'https:' || !uploadUrl.hostname.endsWith('.linkedin.com') || uploadUrl.username || uploadUrl.password || uploadUrl.port || typeof value?.asset !== 'string') {
        throw new Error('Invalid LinkedIn image upload response.');
      }
      const headers = { 'Content-Type': 'image/png' };
      if (mechanism.headers?.['media-type-family']) headers['media-type-family'] = mechanism.headers['media-type-family'];
      await request(uploadUrl.href, token, { method: 'PUT', headers, body: imageBytes, redirect: 'error' });
      return value.asset;
    },
    post: async (text, image) => {
      const response = await request('https://api.linkedin.com/v2/ugcPosts', token, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Restli-Protocol-Version': '2.0.0' },
        body: JSON.stringify({
          author: person, lifecycleState: 'PUBLISHED',
          specificContent: { 'com.linkedin.ugc.ShareContent': {
            shareCommentary: { text }, shareMediaCategory: 'IMAGE',
            media: [{ status: 'READY', media: image, description: { text: 'New on Wait What? Explore the latest technical studies.' } }],
          } },
          visibility: { 'com.linkedin.ugc.MemberNetworkVisibility': 'PUBLIC' },
        }),
      });
      return response.headers.get('x-restli-id');
    },
  };
}

export async function issueStore(repository, token) {
  const base = `https://api.github.com/repos/${repository}/issues`;
  const headers = { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
  const matches = [];
  for (let page = 1; ; page++) {
    const response = await request(`${base}?state=all&per_page=100&page=${page}`, token, { headers });
    const issues = await response.json();
    matches.push(...issues.filter((issue) => !issue.pull_request && issue.body?.includes(marker)));
    if (issues.length < 100) break;
  }
  if (matches.length > 1) throw new Error('Multiple LinkedIn publication state issues found.');
  let issue = matches[0];
  if (!issue) throw new Error('LinkedIn publication state issue is missing; restore it before retrying.');
  return {
    getState: async () => parseState(issue.body),
    setState: async (state) => {
      const response = await request(`${base}/${issue.number}`, token, {
        method: 'PATCH', headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ body: stateBody(state) }),
      });
      issue = await response.json();
    },
  };
}

async function main() {
  const { LINKEDIN_ACCESS_TOKEN: token, LINKEDIN_PERSON_URN: person, GITHUB_TOKEN: githubToken, GITHUB_REPOSITORY: repository, NTFY_TOPIC: topic } = process.env;
  if (!token && !person) {
    console.log('LinkedIn publication is not configured; skipping.');
    return;
  }
  if (!token || !person || !githubToken || !repository) throw new Error('LinkedIn and GitHub credentials are incomplete.');
  if (!topic) console.warn('ntfy notification is not configured; announcements will not generate notifications.');
  const studies = await readStudies(process.env.STUDIES_DIR);
  const store = await issueStore(repository, githubToken);
  const ids = await publishStudies({
    studies, site: astroConfig.site, ...store,
    notify: topic ? (group, postId) => notifyLinkedinPost(topic, group, postId) : undefined,
    ...linkedinPublisher(token, person),
  });
  console.log(ids.length ? `Announced studies: ${ids.join(', ')}` : 'No new studies to announce.');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => { console.error(error.message); process.exitCode = 1; });
}
