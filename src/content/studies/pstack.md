---
sourceId: pstack
title: pstack
description: A study of pstack and the multi-environment pstack-claude port, including OMP integration and verification workflows.
created: 2026-11-09T11:04:05Z
updated: 2026-12-04T00:15:15Z
primaryTheme: developer-tooling
secondaryThemes:
  - Development agents
  - Software verification
hashtags:
  - "#CodingAgents"
  - "#DeveloperTools"
  - "#AI"
sourceFingerprint: ce49979bb1eccafb7edc640f6a50182e2aacc5b4419c4eae623cd3d4070d951c
---

An independent study of **pstack**, the software-engineering plugin created by poteto and published in the [cursor/plugins repository](https://github.com/cursor/plugins/tree/main/pstack), and its [michael-denyer/pstack-claude](https://github.com/michael-denyer/pstack-claude) port.

## Identification

The name `pstack` refers to multiple projects. The original project is by Lauren Tan, also known as poteto, in `cursor/plugins`. `pstack-claude`, maintained by Michael Denyer, is a port with multi-environment adaptations and declared policy differences; it is not simply another name for the original repository.

## Initial description

According to the plugin README, pstack provides a main entry point, `/poteto-mode`, which selects playbooks and skills according to the task. The set covers investigation, debugging, features, refactoring, tests, verification, reviews, and multi-step work orchestration, among other things. The repository announces integrations for Cursor and Claude Code; it also notes that some Cursor-specific features are ignored in the Claude Code adapter.

The project aims to guide agents through rigorous, verifiable engineering processes, rather than only automating task distribution among agents. This is an important distinction from Noodle, whose focus is agent and backlog orchestration.

## Platform compatibility

| Platform | Project and documented status | Observed limitations |
|---|---|---|
| Cursor | The primary platform for the original pstack. | The port does not carry over every native Cursor feature. |
| Claude Code | Adapter for the original project; a dedicated plugin in `pstack-claude` translates instructions before installation and adds automatic routing. | The port requires Claude Code 2.1.292 or later; excluded Cursor features are not restored. |
| OMP | `pstack-claude` documents marketplace installation, routing before turns by the main agent, and translation of tools and roles. | On OMP 18.16.0, the author reports synthetic-provider tests for local installation, skill access, and routing configuration. Workflow adherence by a real model was not tested. |
| Codex, Pi, Copilot, Muse, OpenCode 2, and others | The port provides several integrations and mapping tables; the level of verification varies by environment. | Skill discovery, delegation, and actual model behavior are distinct guarantees; consult the port's matrix. |

**Conclusion updated on November 13, 2026:** the initial caveat about OMP concerned the original project. The port now offers a documented integration, but this does not prove full functional equivalence. No local plugin trial was conducted for this study.

Compatibility sources consulted:

- [pstack Claude Code adapter](https://github.com/cursor/plugins/blob/main/pstack/docs/harness/claude-code.md)
- OMP internal documentation, `skills.md` — discovery rules for `SKILL.md` files and skill directories consulted in this environment.
- [Port environment matrix and verification](https://github.com/michael-denyer/pstack-claude/blob/main/docs/reference.md#runtime-support)
- [OMP tool mapping](https://github.com/michael-denyer/pstack-claude/blob/main/plugins/pstack/skills/poteto-mode/references/omp-tools.md)

## Study areas

- Quality, readability, and consistency of skills and playbooks.
- Effective compatibility with Cursor and Claude Code, required versions, and functional differences.
- Usefulness of multi-agent and multi-model workflows, dependencies, and costs.
- Requested permissions, possible autonomous operations, repository integration, and merge safeguards.
- Maintenance, change frequency, license, and update procedure.
- Fit with the intended working practices, without presuming adoption.

## Initial position

pstack looks interesting as a set of working procedures for development agents. Its practical value will depend on their quality on real tasks and compatibility with the environment in use. The README contains the author's claims about its methods and results; those claims are not, on their own, independent validation. No installation or execution was performed for this note.

## Sources consulted

- [pstack plugin in the official Cursor repository](https://github.com/cursor/plugins/tree/main/pstack)
- [Plugin README](https://github.com/cursor/plugins/blob/main/pstack/README.md)
- [PR adding the plugin, by poteto](https://github.com/cursor/plugins/pull/73)

The initial documentary review was conducted on November 9, 2026, and supplemented on November 13, 2026, by examining the port. The findings below are based on the README, reference, pilot instructions, OMP mapping, declared divergences, and package metadata; they are neither a security audit nor execution validation.

## Study notes

### pstack-claude port, November 13, 2026

**Positioning verified in the files consulted.** The port is a set of skills, playbooks, agents, scripts, and integrations with the host software. It is neither a new model nor a standalone project-management service. The `package.json` consulted declares version `0.9.138`; the reference lists 67 skill directories, including 43 public skills and 24 `principle-*` references. These figures describe the branch consulted, not necessarily a published release.

**How it works.** `poteto-mode` selects a playbook for the request, then triggers investigation, design, delegation, review, and verification. Automatic routing targets, among other things, multi-file changes, architectural decisions, bugs with unknown causes, and performance issues. Small tasks can be handled directly. Most rules are instructions for the model to follow, not execution-time constraints guaranteed by the plugin.

| Skill | Documented use |
|---|---|
| `how`, `why`, `teach` | Understand a subsystem, its rationale, and how it works. |
| `architect` | Compare designs before changes that cross a function boundary. |
| `arena`, `swarm` | Compare multiple attempts or distribute parallel work. |
| `interrogate`, `thermos` | Obtain adversarial reviews or audits of correctness and maintainability. |
| `create-verification-skill` | Create a project-specific verification procedure. |
| `create-formal-verification-skill` | Check a high-risk property with an appropriate tool, then keep a reusable skill. This does not prove the entire software system. |
| `babysit`, `fix-ci` | Track a PR and handle failures or comments according to the chosen workflow. |

**Differences from upstream.** The port translates Cursor primitives before installation, adds environment-specific integrations, and declares its differences in `tools/forks.json`. Some review, agent isolation, and delivery rules have been changed. The `autopilot-full` and `autopilot-stack` playbooks stop at a ready-to-merge state and leave the merge click to the operator; a separate `shipping` playbook handles authorized delivery. It is therefore not a strictly identical reproduction of upstream.

**OMP installation documented, not executed here.**

```sh
omp plugin marketplace add michael-denyer/pstack-claude
omp plugin install --scope user pstack@pstack-claude
```

Restart OMP after installation, disabling, or uninstallation. The README warns that, on OMP 18.16.0, the plugin cache is shared across scopes: an update or removal may affect other installations. OMP skill names do not automatically receive the Claude Code `pstack:` prefix; use the names actually exposed by OMP.

The OMP mapping uses native tools and agents, not the Pi extension. Models must be selected from those available in OMP; do not copy Claude aliases into it. The global `~/.omp/pstack-models.md` file supports, among other settings, `session hook: off` to disable routing, with effect across profiles; restart the session to clear instructions already injected.

**Limitations and risks.**

- The rules sometimes require multiple skill readings, explorations, and independent reviews. Additional token use and latency are plausible, but no cost or quality gain was measured here.
- Multi-model panels depend on the models and delegation capabilities actually exposed by the environment. If no independent reviewer is available, the pilot calls for blocking the review milestone, not replacing it with self-review.
- The pilot allows reversible work and some external actions without another request; it pauses for the cited irreversible writes, including deployments and data deletion. These instructions do not replace the host software's permissions.
- The README declares that pstack has no server or telemetry. However, the content read, including session histories, is still sent to the model provider; PR tools use GitHub CLI authentication.
- Some skill authoring or editing depends on `plugin-dev`. The OMP mapping says to report its absence if unavailable. PR tracking uses `gh` and Bun scripts, among other tools.
- The package declares an MIT license and refers to notices for imported components. This observation does not replace a detailed legal review.

**Assessment.** Interesting for making investigations, reviews, and verification more repeatable, especially on complex tasks. Potentially too procedural for trivial changes. For OMP, prefer a bounded trial on a low-stakes repository, with controlled models and permissions, before any broader adoption. Useful criteria include patch quality, evidence actually produced, cost, latency, and adherence to project rules. This is a recommendation, not a benchmark result.


## Sources

- [pstack plugin in the official Cursor repository](https://github.com/cursor/plugins/tree/main/pstack)
- [Plugin README](https://github.com/cursor/plugins/blob/main/pstack/README.md)
- [PR adding the plugin, by poteto](https://github.com/cursor/plugins/pull/73)
- [pstack Claude Code adapter](https://github.com/cursor/plugins/blob/main/pstack/docs/harness/claude-code.md)
- [pstack-claude port repository](https://github.com/michael-denyer/pstack-claude)
- [Port environment matrix and verification](https://github.com/michael-denyer/pstack-claude/blob/main/docs/reference.md#runtime-support)
- [OMP tool mapping](https://github.com/michael-denyer/pstack-claude/blob/main/plugins/pstack/skills/poteto-mode/references/omp-tools.md)
- OMP internal documentation, `skills.md` — skill discovery rules.
- [Port README, installation, and data handling](https://github.com/michael-denyer/pstack-claude/blob/main/README.md)
- [Reference, skills, and dependencies](https://github.com/michael-denyer/pstack-claude/blob/main/docs/reference.md)
- [poteto-mode pilot: triggers, autonomy, and reviews](https://github.com/michael-denyer/pstack-claude/blob/main/plugins/pstack/skills/poteto-mode/SKILL.md)
- [Declared policy divergences](https://github.com/michael-denyer/pstack-claude/blob/main/tools/forks.json)
- [Package metadata](https://github.com/michael-denyer/pstack-claude/blob/main/package.json)
