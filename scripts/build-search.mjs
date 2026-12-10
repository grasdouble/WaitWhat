import * as pagefind from 'pagefind';

try {
  for (const language of ['en', 'fr']) {
    const otherLanguage = language === 'en' ? 'fr' : 'en';
    const created = await pagefind.createIndex({
      forceLanguage: language,
      excludeSelectors: [`[data-lang="${otherLanguage}"]`],
    });
    if (created.errors?.length || !created.index) throw new Error(`Could not create ${language} search index: ${created.errors?.join(', ')}`);
    const index = created.index;
    try {
      const added = await index.addDirectory({ path: 'dist', glob: 'studies/**/*.html' });
      if (added.errors?.length) throw new Error(`Could not index ${language} studies: ${added.errors.join(', ')}`);
      const written = await index.writeFiles({ outputPath: `dist/pagefind/${language}` });
      if (written.errors?.length) throw new Error(`Could not write ${language} search index: ${written.errors.join(', ')}`);
    } finally {
      await index.deleteIndex();
    }
  }
} finally {
  await pagefind.close();
}
