export function validHashtags(hashtags) {
  return Array.isArray(hashtags)
    && hashtags.length >= 2 && hashtags.length <= 3
    && hashtags.every((tag) => typeof tag === 'string' && /^#[A-Za-z][A-Za-z0-9]{0,39}$/.test(tag))
    && new Set(hashtags.map((tag) => tag.toLowerCase())).size === hashtags.length;
}
