# Wait What?

A searchable index of technical studies. Browse the newest studies, search their full text, and follow section links while reading.

## Run locally

Requires Node.js 24.22.0 and pnpm 12.26.0 (both are pinned in `.tool-versions`).
`pnpm-workspace.yaml` pins Prettier 3.10.1, the optional peer of Astro's checker, to keep frozen installs within pnpm's minimum-release-age policy.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Build the static site and its Pagefind search index, then serve the generated output locally:

```sh
pnpm build
pnpm preview
```

`pnpm check` runs Astro's project checks. Search is built with the site; the source homepage and study pages remain browseable without JavaScript.

## Import studies

The Ideas source is a sibling checkout. From this repository, preview the import plan with:

```sh
node scripts/import-ideas-studies.mjs plan --root .
```

Follow [the import skill](.agents/skills/import-ideas-studies/SKILL.md) for reviewing translations and applying the plan. Review the resulting content diff before publication.

## Publish with GitHub Pages

The workflow builds and checks the site on pushes to `main`, then deploys it to GitHub Pages. On first setup, configure the repository's Pages **Build and deployment** source to **GitHub Actions**. Set `waitwhat.grasdouble.fr` as the custom domain in the repository's Pages settings, create a DNS `CNAME` record for `waitwhat` pointing to `grasdouble.github.io`, and enable HTTPS after DNS has propagated. The workflow does not change repository Pages settings or DNS records; configure those separately in GitHub and with the DNS provider.
