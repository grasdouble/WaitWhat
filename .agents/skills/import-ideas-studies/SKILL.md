---
name: import-ideas-studies
description: Manually translate and synchronize studies from the Ideas repository into WaitWhy. Invoke only when explicitly requested.
---

# Manually import Ideas technical studies

Run this skill only after an explicit user request. This is the only workflow authorized to write study snapshots or acknowledge removals. Never commit, push, deploy, or run Git write commands. Builds and other site tooling must not perform an import.

## Scope and rules

- Translate the complete source into clear English while preserving technical meaning, headings (except the duplicate top-level h1), Markdown code, tables, links, and Mermaid syntax. Keep intra-study links and update fragment targets to match translated heading slugs. Links to other imported studies must use the canonical `/studies/{sourceId}/` route. For out-of-scope Ideas project notes, retain the project name as plain text and identify it as an Ideas note unless an actual public target is known and verified; do not retain dead relative paths. Avoid describing Ideas as “this repository.” Translate human-readable diagram labels where appropriate, but never identifiers, syntax, or proper nouns. Do not invent claims or omit caveats. Preserve source `created` and `updated` values.
- Identity and destination filename come from the source folder basename: `src/content/studies/{sourceId}.md`. Moving a source folder to another primary-theme directory updates `primaryTheme`, not identity or public URL.
- Site frontmatter title is rendered as the page's sole h1. Omit the source body's duplicate first-level heading; retain all subsequent authored headings. Preserve code fences and table structure exactly apart from prose/labels that require translation.
- Do not overwrite an existing English body when source is unchanged. For changed sources, use the diff against the prior French source when available and preserve the existing English wording outside source deltas where practicable. Parent-only moves must preserve the entire English body unchanged.
- Missing source folders are reports, not deletion instructions. Do not remove destination pages. Acknowledgment is allowed only after the user confirms a specific currently-missing ID; the versioned registry stores confirmed IDs only while absent. If an ID returns, synchronize it and let the helper clear its registry entry. Never infer publish state from the registry.
- Fingerprints cover source-relative primary-theme/study path, source bytes, and referenced existing local assets. A source change while translating invalidates the translation; regenerate and review it rather than applying stale content.

## Workflow

1. Inspect the complete source inventory and classify it without writing:

   ```sh
   node scripts/import-ideas-studies.mjs plan --root .
   ```

   The default is `plan`. Review `new`, `changed`, `changed-and-moved`, `moved`, `unchanged`, `missing`, `confirmedMissing`, `unacknowledgedMissing`, and `returned`. Resolve all source-ID/destination collisions before any apply. A moved-only item needs no translation input; the helper updates its metadata while retaining the body.

2. Read every source README corresponding to `new`, `changed`, or `changed-and-moved`. Translate each into English, following the rules above. Do not ask the helper or another tool to auto-translate. Build a reviewed JSON file outside the repository or remove it after use:

   ```json
   {
     "translations": [
       {
         "sourceId": "example",
         "sourceFingerprint": "<exact lowercase SHA256 from current plan>",
         "title": "English page title",
         "description": "English page description",
         "secondaryThemes": ["English theme"],
         "hashtags": ["#AI", "#DeveloperTools"],
         "content": "English Markdown body, without frontmatter or duplicate first-level title"
       }
     ],
     "metadataUpdates": []
   }
   ```

   Include one entry for each item requiring translation; do not include unchanged or moved-only items. Translate `title`, `description`, and every `secondary_themes` string into English, preserving the list's length and order; an empty source list becomes `[]`. Keep exact source wording in code, URLs, identifiers, and proper nouns. Review the diff for every translated page.

   Choose 2–3 distinct, relevant English hashtags for each translated study, including the `#` prefix and only ASCII letters and digits. Do not promise increased reach. Existing studies may omit hashtags. Only when the user explicitly requests a targeted update, add an entry to `metadataUpdates` with `sourceId`, its unchanged `sourceFingerprint`, and `hashtags`; the helper adds them without changing the existing body or other metadata. Never include a study that already has hashtags in `metadataUpdates`.

3. Apply only the reviewed translation inputs. This is the only command that writes snapshots or the missing registry:

   ```sh
   node scripts/import-ideas-studies.mjs apply --root . --translations /path/to/reviewed-translations.json
   ```

   For an explicitly user-confirmed missing ID, add `--ack-missing id` (comma-separated IDs are accepted). The helper recomputes source fingerprints and rejects stale revisions, collisions, incomplete/extra translation entries, invalid theme counts, and acknowledgments for IDs that are not currently missing before writing. Review resulting study diffs; do not use Git write commands.

4. Deterministic tooling tests:

   ```sh
   node --test scripts/import-ideas-studies.test.mjs
   ```
