---
sourceId: archify
title: Archify
description: Evaluate Archify for mapping a repository, explaining its architecture, and preparing a code review.
created: 2026-12-13T01:30:32Z
updated: 2026-12-13T01:30:32Z
primaryTheme: developer-tooling
secondaryThemes:
  - Architecture visualization
  - AI agent skills
hashtags:
  - "#SoftwareArchitecture"
  - "#CodeReview"
  - "#DeveloperTools"
sourceFingerprint: 8fdb99cd84ae2c0aeef9ca8c7e63b982a519b0661ca48b8e64a2d833f8b6506d
---

**Decision to make:** Can Archify help readers understand a repository and review an architecture change faster than reading the code alongside a Markdown diagram, without introducing misleading relationships?

**Initial recommendation:** Try Archify for an onboarding map or review report covering a clearly defined scope. Keep code, configuration, and traces as the evidence for actual behavior; do not make the generated HTML the authoritative architecture model. This study is based on upstream documentation and the package manifest; Archify was not installed or run locally. The version reviewed is [v3.3.5][release], released December 6, 2026; the manifest declares Apache-2.0 and Node.js ≥ 18. [Manifest][manifest]

## Two ways to read a repository

The Skill guides a coding agent through creating ten diagram types, including Architecture, Sequence, ERD, and Dataflow. To map code, the agent chooses the level of detail and writes a JSON intermediate representation (IR). Diagram references point to a specific Git revision; `finalize` checks the declared references, then runs validation, generation, artifact verification, and a browser check. Passing these checks does not prove that the cited excerpts support every arrow or that the diagram is easy to read. [Skill][skill] · [Repository-backed authoring][authoring]

**Code Analysis** is a separate path. It can generate a report without an agent-authored diagram: an adapter extracts a static graph, then rules flag issues such as cycles, coupling, complexity, and violations of configured layers. The Atlas report provides access to findings and their code excerpts. Choose one adapter per run: JS/TS, Python, Java, Go, Rust, C, or C++. Requirements vary; C/C++ need `compile_commands.json` and libclang, among other prerequisites. [Code Analysis][analysis]

```mermaid
flowchart LR
    Repo["Git repository"] -->|Code at the cited revision| Agent["Agent: reads code and selects relationships"]
    Prompt["Question or visualization need"] --> Agent
    Agent --> IR["JSON IR with source references"]
    IR --> Finalize["finalize: validation and checks"]
    Finalize --> Diagram["Interactive HTML diagram"]
    Repo -->|Working tree or pinned commits| Adapter["Code Analysis: adapter and rules"]
    Adapter --> Atlas["Atlas HTML report and excerpts"]
```

*Documented paths in v3.3.5: a diagram explains selected relationships; a report presents static findings for the analyzed scope.* [Skill][skill] · [Code Analysis][analysis]

## Uses and limits

| Need | Documented capabilities | Limits for the decision |
| --- | --- | --- |
| Onboarding to a flow | A standalone HTML diagram with navigation, focus, and path exploration; components can point to code at a specific revision. [README][readme] · [Repository-backed authoring][authoring] | A verified Git link makes review possible but does not validate the agent's interpretation. Trace the main path in the code before sharing. |
| Reviewing a dependency | `code-analysis drift` compares static JS/TS dependencies between two local commits using the same IR and mapping. [Code Analysis][analysis] | The comparison excludes conditional and deferred references, among others; an unresolved import or an unmapped module is not evidence that a dependency is absent. An import is not a runtime call. |
| Reviewing a pull request | Code Analysis compares the merge base with the pinned head without modifying the checkout or running scripts from the target repository. Sources and coverage limits remain available for inspection. [Code Analysis][analysis] | Impact analysis is bounded and static: a finding at the head was not necessarily introduced by the PR. The report replaces neither tests nor review. |

**Confidentiality.** An HTML report can embed code excerpts, including uncommitted code if it analyzes the *working tree*. Treat it as a copy of the source, not a presentation image. The Markdown export for a two-commit review omits source text but retains paths and coordinates. “Viewable offline” describes the artifact, not the whole workflow: the delivery process can query the update manifest on `archify.si`, and the agent's access depends on its configuration. [Code Analysis][analysis] · [Release v3.3.5][release] · [Update awareness][updates]

## When should you prefer it to Mermaid or LikeC4?

- **Mermaid** if a short diagram that can be reviewed in the same diff is enough. Archify can reuse the topology of a Mermaid draft but rewrites it into an IR for its own renderers. [Skill][skill]
- **[LikeC4](/studies/likec4/)** if the team wants to maintain several consistent views of one versioned model. Archify is better suited to a different question: “What does this repository show at this revision, and where can I verify it?”
- **Archify** if the reader needs to explore paths, trace them back to source, or compare static findings between two revisions. Keep the IR, commits, and HTML together so the map remains reviewable.

## Recommended trial

On a small public or synthetic TS repository, choose a flow that crosses two modules and two commits that introduce a known static dependency. Without a global installation or automatic publishing, produce a map with Git references, then a `drift` report for the two commits. Compare the result with a short Mermaid diagram covering the same flow.

Ask a reader unfamiliar with the repository to identify the entry point and find the changed dependency in the code. Record preparation time, reading time, corrected arrows, and areas not covered. Keep Archify for reviews if the important relationships are accurate and verifiable, the report finds the expected dependency, and the time saved reading makes up for generation and review. Otherwise, keep Mermaid for the diagram and the diff for review. This trial has not yet been run.

## Sources

Sources accessed December 13, 2026.

- [Release v3.3.5][release] — version, date, and published changes.
- [CLI manifest at v3.3.5][manifest] — license and Node.js requirements.
- [Official README][readme] — use cases and Viewer features.
- [Skill definition at v3.3.5][skill] — IR, modes, and delivery checks.
- [Repository-backed authoring at v3.3.5][authoring] — Git revision, evidence, and validation limits.
- [Code Analysis guide at v3.3.5][analysis] — adapters, coverage, reports, and Git comparisons.
- [Update awareness at v3.3.5][updates] — notification behavior and how to disable checks.

[release]: https://github.com/tt-a1i/archify/releases/tag/v3.3.5
[manifest]: https://github.com/tt-a1i/archify/blob/v3.3.5/archify/package.json
[readme]: https://github.com/tt-a1i/archify/blob/main/README_EN.md
[skill]: https://github.com/tt-a1i/archify/blob/v3.3.5/archify/SKILL.md
[authoring]: https://github.com/tt-a1i/archify/blob/v3.3.5/archify/references/repository-authoring.md
[analysis]: https://github.com/tt-a1i/archify/blob/v3.3.5/archify/modules/code-analysis/docs/USAGE.md
[updates]: https://github.com/tt-a1i/archify/blob/v3.3.5/archify/references/update-awareness.md

