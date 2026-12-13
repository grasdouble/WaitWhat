---
name: import-ideas-studies
description: Manually translate and synchronize studies from the Ideas repository into WaitWhy. Invoke only when explicitly requested.
---

# Manually import Ideas technical studies

Run this skill only after an explicit user request. This is the only workflow authorized to write study snapshots or acknowledge removals. Never commit, push, deploy, or run Git write commands. Builds and other site tooling must not perform an import.

## Scope and rules

- Translate the complete source into clear English, preserving technical meaning, headings (except the duplicate top-level h1), Markdown code, tables, links, and Mermaid syntax. Keep intra-study links and update fragment targets to match translated heading slugs. Links to other imported studies must use the canonical `/studies/{sourceId}/` route. For out-of-scope Ideas project notes, retain the project name as plain text and identify it as an Ideas note unless an actual public target is known and verified; do not retain dead relative paths. Avoid describing Ideas as “this repository.” Translate human-readable diagram labels where appropriate, but never identifiers, syntax, or proper nouns. Do not invent claims or omit caveats. Preserve source `created` and `updated` values.
- Every source study has a reviewed French counterpart at `src/content/studies-fr/{sourceId}.md`, paired by the source folder basename and carrying the same current `sourceFingerprint` as its English counterpart. French title, description, dates, themes, primary theme, identity, and fingerprint come from the source metadata; French Markdown body comes only from reviewed input. Do not blindly copy raw source links: review and correct links and fragments in the French body too.
- Site frontmatter title is rendered as the page's sole h1. Both English and French `content` values are Markdown bodies only: omit frontmatter and the duplicate first-level heading, retaining subsequent authored headings. Preserve code fences and table structure exactly apart from prose/labels that require translation.
- In both reviewed bodies, preserve standalone YouTube videos as a descriptive Markdown link on its own paragraph, e.g. `[Video title](https://www.youtube.com/watch?v=VIDEO_ID&t=90s)`. Translate the label, not the URL, and retain any playback timestamp. If the source uses a standalone YouTube iframe, use its video URL as the link target instead of copying the HTML. WaitWhy recognizes YouTube watch, short (`youtu.be`), Shorts, live, and embed URLs. Keep inline citations, list items, and playlist or channel links as ordinary links; do not promote them to standalone videos.
- Do not overwrite an existing English body when source is unchanged. Backfilling or updating French alone must leave English bytes untouched. For changed sources, use the diff against the prior French source when available and preserve existing English wording outside source deltas where practicable. Parent-only moves preserve both bodies and update metadata only when the fingerprints prove that the source content did not change.
- Missing source folders are reports, not deletion instructions. Do not remove destination pages. Acknowledgment is allowed only after the user confirms a specific currently-missing ID; the versioned registry stores confirmed IDs only while absent. If an ID returns, synchronize it and let the helper clear its registry entry. Never infer publish state from the registry; do not update a French snapshot for a missing source.
- Fingerprints cover source-relative primary-theme/study path, source bytes, and referenced existing local assets. A source change while translating invalidates both translations; regenerate and review them rather than applying stale content. New/changed sources cannot be applied without reviewed English and French input, and missing/stale French snapshots cannot be silently skipped.

## Workflow

1. Inspect the complete source inventory and classify it without writing:

   ```sh
   node scripts/import-ideas-studies.mjs plan --root .
   ```

   The default is `plan`. Review English statuses (`new`, `changed`, `changed-and-moved`, `moved`, `unchanged`, `collision`) and source reports (`missing`, `confirmedMissing`, `unacknowledgedMissing`, `returned`). Also review `missingFrench`, `staleFrench`, and `movedFrench`, plus each item's `frenchStatus`: `missing` and `stale` need reviewed French input; `current` needs none; a fingerprint-proven parent-only `moved` snapshot is updated automatically while preserving its body. Resolve all source-ID/destination collisions before any apply. A moved-only English item needs no translation input unless its French counterpart is missing or stale.

2. Read every source README corresponding to `new`, `changed`, or `changed-and-moved`, translate it into English, and prepare French Markdown for every item listed in `missingFrench` or `staleFrench` (including unchanged English studies being backfilled). The importing agent reviews both versions and their links; the explicit import request authorizes applying them without a separate user review or approval of the French text. Do not ask the helper or another tool to auto-translate. Build a reviewed JSON file outside the repository or remove it after use:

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
     "french": [
       {
         "sourceId": "example",
         "sourceFingerprint": "<same exact current SHA256 from the plan>",
         "content": "French Markdown body, without frontmatter or duplicate first-level title"
       }
     ],
     "metadataUpdates": []
   }
   ```

   Include one English entry for each `new`, `changed`, or `changed-and-moved` item; do not include unchanged or moved-only English items. Include one French entry only for each `missingFrench` or `staleFrench` item. Preserve the original French prose, making only the changes needed for the site, such as fixing links or formatting a standalone YouTube video. Exclude frontmatter and the duplicate source h1; French frontmatter is generated from source metadata. For a French-only backfill, use `"translations": []` and one `"french"` entry per missing or stale study; do not rewrite English. Supply no French entry for `current` or `movedFrench` items. Translate English `title`, `description`, and every `secondary_themes` string, preserving list length and order; an empty source list becomes `[]`. Keep exact source wording in code, URLs, identifiers, and proper nouns.

   Choose 2–3 distinct, relevant English hashtags for each new English translation, including the `#` prefix and only ASCII letters and digits. Do not promise increased reach. Existing studies may omit hashtags. Only when the user explicitly requests a targeted update, add an entry to `metadataUpdates` with `sourceId`, its unchanged `sourceFingerprint`, and `hashtags`; the helper adds them without changing the existing body or other metadata. Never include a study that already has hashtags in `metadataUpdates`.

3. Apply only the reviewed translation inputs. This is the only command that writes study snapshots or the missing registry:

   ```sh
   node scripts/import-ideas-studies.mjs apply --root . --translations /path/to/reviewed-translations.json
   ```

   For an explicitly user-confirmed missing ID, add `--ack-missing id` (comma-separated IDs are accepted). Before writing, the helper recomputes source fingerprints and rejects stale revisions, identity/destination collisions, incomplete or extra English/French entries, invalid theme counts, and acknowledgments for IDs that are not currently missing. It writes no portion of an incomplete batch. French metadata is generated from the source, not accepted from the input. Review resulting study diffs; do not use Git write commands.

4. Deterministic tooling tests:

   ```sh
   node --test scripts/import-ideas-studies.test.mjs
   ```
