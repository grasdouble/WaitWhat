import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';

const isoDateString = z.string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => {
    const parsed = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
  }, 'Expected a valid ISO date');

const studyDate = z.union([
  isoDateString,
  z.iso.datetime({ offset: true }).transform((value) => new Date(value).toISOString()),
  z.date().transform((value) => value.toISOString()),
]);

const studySchema = z.object({
    sourceId: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    title: z.string().min(1),
    description: z.string(),
    created: studyDate,
    updated: studyDate,
    primaryTheme: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    secondaryThemes: z.array(z.string()),
    hashtags: z.array(z.string().regex(/^#[A-Za-z][A-Za-z0-9]{0,39}$/)).min(2).max(3)
      .refine((tags) => new Set(tags.map((tag) => tag.toLowerCase())).size === tags.length).optional(),
    sourceFingerprint: z.string().regex(/^[a-f0-9]{64}$/),
});

const studies = defineCollection({
  loader: glob({ base: './src/content/studies', pattern: '*.md' }),
  schema: studySchema,
});
const studiesFr = defineCollection({
  loader: glob({ base: './src/content/studies-fr', pattern: '*.md' }),
  schema: studySchema,
});

export const collections = { studies, studiesFr };
