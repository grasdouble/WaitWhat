---
sourceId: design-md
title: DESIGN.md
description: Understand the DESIGN.md format, its status as a standard, its integration with coding agents, and maintenance of a versioned file; compare reusable catalogs.
created: 2026-12-05T04:32:06Z
updated: 2026-12-05T04:33:02Z
primaryTheme: ai-tooling
secondaryThemes:
  - Design systems
  - Interface generation
hashtags:
  - "#DesignSystems"
  - "#AI"
  - "#DeveloperTools"
sourceFingerprint: 97821c94d0aea1b7fe60f223cf98c3573df79ce96719f9721a1234b94f2c91a3
---

**Question:** how can design-system rules be communicated to people, coding agents, and generation tools without creating a second source of truth? Adoption is worthwhile if the document reduces inconsistencies between screens and review time. A file that repeats components without explaining when to use them mostly adds maintenance cost.

## What is it?

`DESIGN.md` is a text file that combines **design tokens in YAML** and **usage rules in Markdown prose**. A token names and assigns a value to a reusable decision: `colors.primary` might be `#1D4ED8`. The prose might explain that this color is reserved for the primary action and must not be used to signal an error. In the document, [token values are authoritative and the prose explains how to use them][spec].

It is neither a component library, an exhaustive Figma export, nor a stylesheet loaded by the browser. An accessible button still requires a correct implementation of its states and tested keyboard behavior. `AGENTS.md` is complementary: it can tell the agent *when* to read `DESIGN.md` and *which checks to run*; `DESIGN.md` describes *how the interface should look and behave*.

## Where `DESIGN.md` came from

In March 2026, Google Labs [introduced `DESIGN.md` in Stitch][stitch-product], its AI interface prototyping tool. Stitch generates web or mobile screen mockups from a description or reference images. The file addresses a specific need: importing and exporting a project's visual rules so they do not have to be redefined for the next project.

In April 2026, Google Labs [published the specification draft][stitch] so other tools could read and produce the same format. Stitch therefore originated the format, but is not required to write or use the file.

## Is it a standard?

- **An open specification, yes.** The [specification consulted][spec] is in **`alpha`** status, and the repository and its tooling are published under [Apache-2.0][google-license]. The schema may change: a document valid for one version is not guaranteed to be valid for every later version.
- **A formal or universal standard, no.** It is a format published by Google Labs, with documented uses beyond Stitch, such as the [official Ant Design document][ant]. This is neither a W3C/ISO standard nor a guarantee of automatic discovery, parser conformance, or identical rendering across agents.
- **DTCG is separate.** The [Design Tokens Format Module 2025.10][dtcg] describes a JSON token-exchange format that informs the `DESIGN.md` schema. Its 2025.10 version declares itself stable, but the document says it is not a W3C standard. Exporting YAML to DTCG does not transmit prose rules or executable components.

## What the specification defines

The [Google Labs schema][spec] allows YAML in the front matter between two `---` lines, or in `yaml` blocks embedded in Markdown. Both modes can coexist, but **a top-level key can be defined only once**: do not define `colors` in the front matter and again under `## Colors`. For a first file, putting all YAML in the front matter makes it easier to read and diff.

| Element | Role and pitfall to avoid |
| --- | --- |
| `version`, `name`, `description`, `omitted` | Metadata; `version: alpha` identifies the format, not a revision of the product's design. `omitted` can explain intentional omissions instead of inventing tokens. |
| `colors`, `typography`, `rounded`, `spacing`, `motion` | Named values: CSS colors, scales, and durations. Quote `"#1D4ED8"` in YAML; a dimension can be written as `16px`, a duration as `150ms`. |
| `components` | Component properties and variants, with YAML references such as `"{colors.primary}"`. This describes values, not an implementation. |
| Level-two Markdown sections | Canonical order: `Overview` → `Colors` → `Typography` → `Layout` → `Elevation & Depth` → `Shapes` → `Motion & Micro-interaction` → `Voice & Content Strategy` → `Components` → `Do's and Don'ts`. Irrelevant sections can be omitted; keep canonical titles in English even if the prose is in French. |
| External references | The specification consulted defines inline-code references, for example `@components/button.html#button-primary`. Paths are resolved relative to the `DESIGN.md` directory and cannot leave that directory. Resolution support depends on the consumer; do not assume the published CLI already implements every rule on `main`. |

The `light` and `dark` groups in `colors`, or `sm` and `lg` in `typography`, organize tokens; they do not activate dark mode or media queries. The project must define themes and their breakpoints in code or specify them in prose. Duplicate section titles, duplicate top-level YAML keys, or token paths that collide after flattening create ambiguities rejected by the specification.

## How tools use it

[Stitch][stitch] documents importing and exporting design rules between projects. For a general-purpose coding agent, the reliable approach is to **explicitly ask it to read the file**: “Read `DESIGN.md`, inspect the existing tokens and components, then implement this screen without adding unjustified variants.” When the host loads project instructions, that instruction can be included there; [Codex documents discovering `AGENTS.md`][codex], which does not prove automatic discovery of `DESIGN.md`.

```mermaid
flowchart LR
    Document["DESIGN.md"] -->|prose and tokens| Agent["Coding agent"]
    Document -->|structured tokens| CLI["Google Labs CLI"]
    CLI --> Report["Lint report"]
    CLI --> Export["Token export"]
    System["Existing components and theme"] --> Agent
    Agent --> UI["Interface to verify"]
```

*Two complementary uses: the agent interprets the document to produce code; the CLI checks or converts the data without rendering the interface.*

The same file can therefore be readable to an agent but incomplete for an exporter. Conversely, a well-formed file does not force the agent to follow its rules. To test an integration, first ask the agent to identify the primary action, the component to reuse, and one prohibition in the document; then verify that the diff and resulting screen follow those decisions.

## Building a useful file

1. **Set the scope.** Describe the product, its priority screens, and the decisions that must remain consistent. For an existing product, inventory the shipped theme and components; do not turn a screenshot into a specification for every interface in the product.
2. **Name the decisions.** Start with color roles, text levels, spacing, and recurring components. Prefer a stable role such as `primary` over a name such as `blue-600` when describing usage. Distinguish action, state, and surface; specify the states relevant to the screen (focus, error, disabled, loading, empty).
3. **Write verifiable rules.** Say “one primary action per form,” “use the existing error component,” or “show the label and error in text.” Add mobile cases, dark mode, and reduced motion if they are supported. The prose should explain trade-offs, not copy the YAML.
4. **Connect the document to the code.** Keep references to components that are actually maintained. If an exception is needed, define its scope rather than silently introducing a new global value.

### Example to copy into `DESIGN.md`

```markdown
---
version: alpha
name: Workshop Console
colors:
  primary: "#1D4ED8"
  on-primary: "#FFFFFF"
typography:
  body-md:
    fontFamily: system-ui
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
rounded:
  sm: 6px
spacing:
  md: 16px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.body-md}"
    rounded: "{rounded.sm}"
    padding: "{spacing.md}"
---

## Overview

A calm admin console for editing and reviewing records.

## Colors

Reserve the primary color for the single action that completes the current task.

## Typography

Use the body style for form fields, labels, and button text.

## Layout

Use the spacing scale to separate form groups. Stack fields on narrow screens.

## Shapes

Use the shared radius on controls. Do not mix pill and rectangular buttons.

## Components

Use the primary button for Save changes. Keep focus visible and explain errors in text.

## Do's and Don'ts

- Do use explicit action labels.
- Don't rely on color alone to communicate an error.
```

The [Google Labs CLI][cli] provides `lint`, `diff`, `export`, and `spec`. The commands below pin a version; `0.4.0` is the [npm version examined][npm]. The `designmd` alias avoids ambiguity with a binary named `design.md`.

Refer to the specification for the version in use when checking a file: for example, in the consulted revision of `main`, `motion` is documented as an `omitted` value, but linter `0.4.0` still reports that omission as unknown.

```sh
npx --yes --package=@google/design.md@0.4.0 designmd lint DESIGN.md
npx --yes --package=@google/design.md@0.4.0 designmd spec --rules
npx --yes --package=@google/design.md@0.4.0 designmd diff DESIGN.before.md DESIGN.md
npx --yes --package=@google/design.md@0.4.0 designmd export --format dtcg DESIGN.md > tokens.json
```

`diff` compares two files, including a copy of the reference version (`DESIGN.before.md` here). `export` can also produce a Tailwind v3 `theme.extend` (`json-tailwind`) or a Tailwind v4 `@theme` block (`css-tailwind`). Export can succeed despite lint findings: do not use it as a compliance test.

## Maintaining the file without divergence

| Situation | Source of truth and update rule |
| --- | --- |
| The project already has a maintained theme or tokens | Keep reference values in the design system. Have components reference them and, if an internal export exists, generate the YAML portion from the same source. Do not modify two palettes separately. |
| The project is starting with `DESIGN.md` | If YAML becomes the reference, derive theme files from it. Version exports only if they are consumed; in that case, verify they are synchronized. Keep prose editable and components under test. |
| A token, state, or component changes | Update the value and rule in the same PR. Review the token diff, the change in meaning, and the affected screens. For a rename, migrate references before removing the old name. |

Pin the CLI in CI and review its `spec --rules` when upgrading. Treat lint errors as blocking; decide explicitly which warnings should block too, since a zero exit code does not mean there are no warnings. Test rendering at supported sizes and themes, as well as focus, keyboard interaction, and errors. Checking contrast for token pairs alone is not enough to declare an interface compliant with [WCAG 2.2][wcag].

**Adoption experiment:** build a list and its edit form once without a document and once with one, keeping the model, prompt, and initial code identical. Count out-of-theme values and redundant components, and measure correction time. Keep the file if at least one of these indicators improves without regressions in keyboard navigation, contrast, or mobile behavior; repeat the comparison if the result is ambiguous.

## DESIGN.md catalogs and collections

A catalog is a starting point, not proof of compliance or a license for the brands, fonts, illustrations, or screenshots it mentions. Before republishing a document, check its provenance, the license for the specific file, and the licenses for any assets. “Official,” “free,” and “freely redistributable” are not synonymous.

| Catalog | What it contains | Reuse |
| --- | --- | --- |
| [Design.md Library][library] | 14 original documents at the time consulted, including [Meridian Dashboard][meridian] and examples for a shop or editorial page; previews are included in the documents inspected. | **First choice for an open catalog**: [MIT][library-license], including contributions under the [guide][library-contrib], which requires originality and confirmation of rights. It is not a catalog of brand identities. |
| [Google Labs examples][examples] | Three generic examples from the reference repository. [Paws & Paths][paws] includes DTCG tokens and a Tailwind v3 configuration. | Repository under [Apache-2.0][google-license]. Useful for learning the format and adapting an example, but not for browsing a large catalog. |
| [Official DESIGN.md][official] | An index of documents published by the teams themselves, such as [Ant Design][ant]. | A good starting point for finding the official source; the index's license does not automatically cover the documents it references. |
| [Free Design.md Catalog][free] | 77 brand-style documents and a CLI at the time consulted. | [MIT at the root][free-license]; the [generator and editable catalog remain private][free-contrib]. Check provenance case by case. |
| [Awesome DESIGN.md][awesome] | A catalog of third-party analyses of well-known sites, combining documents in the repository and getdesign.md links. A [historical revision][archive] preserves some older previews locally. | The repository displays MIT, but some documents, such as [GitHub][github], link to a [getdesign.md license][getdesign-license] that prohibits redistribution, among other things. Do not conflate the repository license with the license for a document. |

## Sources

Sources consulted on December 5, 2026.

- Google Labs: [Stitch announcement][stitch-product], [publication of the `DESIGN.md` specification][stitch], [specification at commit `db977b3`][spec], [Apache-2.0 license][google-license], [CLI documentation at the published revision][cli], and [npm metadata for version 0.4.0][npm].
- Design Tokens Community Group: [Design Tokens Format Module 2025.10][dtcg]. OpenAI: [Codex discovery of `AGENTS.md`][codex]. W3C: [WCAG 2.2][wcag].
- Design.md Library: [catalog][library], [MIT license][library-license], [contribution guide][library-contrib], [Meridian Dashboard][meridian].
- Google Labs: [example collection][examples] and [Paws & Paths][paws]. VoltAgent: [official documents index][official]. Ant Group: [Ant Design document][ant].
- Free Design.md: [catalog][free], [MIT license][free-license], and [contribution process][free-contrib].
- VoltAgent: [Awesome DESIGN.md][awesome], [historical catalog revision][archive], [GitHub document][github]. Getdesign.md: [document license][getdesign-license].

[stitch-product]: https://blog.google/innovation-and-ai/models-and-research/google-labs/stitch-ai-ui-design/
[stitch]: https://blog.google/innovation-and-ai/models-and-research/google-labs/stitch-design-md/
[spec]: https://github.com/google-labs-code/design.md/blob/db977b3c1d1f309269f43d5d17ae828d54bd6ae3/docs/spec.md
[google-license]: https://github.com/google-labs-code/design.md/blob/main/LICENSE
[cli]: https://github.com/google-labs-code/design.md/blob/9bf8eae67128b6cc55ad9bf86665767deb4c11cd/README.md#cli-reference
[npm]: https://registry.npmjs.org/@google%2fdesign.md/0.4.0
[dtcg]: https://www.designtokens.org/TR/2025.10/format/
[codex]: https://developers.openai.com/codex/guides/agents-md
[wcag]: https://www.w3.org/TR/WCAG22/
[library]: https://github.com/albemala/design-md-library/tree/main/design-md
[library-license]: https://github.com/albemala/design-md-library/blob/main/LICENSE
[library-contrib]: https://github.com/albemala/design-md-library/blob/main/CONTRIBUTING.md
[meridian]: https://github.com/albemala/design-md-library/tree/main/design-md/saas-dashboard
[examples]: https://github.com/google-labs-code/design.md/tree/main/examples
[paws]: https://github.com/google-labs-code/design.md/tree/main/examples/paws-and-paths
[official]: https://github.com/VoltAgent/official-design-md
[ant]: https://ant.design/design.md
[free]: https://github.com/zuchka/free-design-md-catalog
[free-license]: https://github.com/zuchka/free-design-md-catalog/blob/main/LICENSE
[free-contrib]: https://github.com/zuchka/free-design-md-catalog/blob/main/CONTRIBUTING.md
[awesome]: https://github.com/VoltAgent/awesome-design-md/blob/dd50aa80080529ed23ef8e5a908e3fbd298ce625/README.md
[archive]: https://github.com/VoltAgent/awesome-design-md/tree/ef729b271802ce7ed50f9e0928137b18942cde80/design-md
[github]: https://github.com/VoltAgent/awesome-design-md/blob/dd50aa80080529ed23ef8e5a908e3fbd298ce625/design-md/github/DESIGN.md
[getdesign-license]: https://getdesign.md/license

