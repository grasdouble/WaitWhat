---
sourceId: bmad-method
title: BMad Method v7
description: Evaluate BMad Method v7.2.1, its migration from v6.12.4, and how it compares with Superpowers.
created: 2026-12-10T22:32:32Z
updated: 2026-12-10T22:32:32Z
primaryTheme: ai-development-workflows
secondaryThemes:
  - Agent Skills
  - Spec-Driven Development
  - Requirements Traceability
hashtags:
  - "#AgentSkills"
  - "#AIWorkflows"
  - "#RequirementsTraceability"
sourceFingerprint: 9ad55eac187569e78e8fc5e1d589d8de62e44ef15a4ed6063a36fc9b8a542803
---

**Question.** When agents hand work off across product, architecture, and development, does BMad v7 make decisions and evidence easy enough to find to justify its extra artifacts? For a team already on v6, does the expected benefit justify migrating tickets, customizations, and automations?

**Recommendation.** Consider v7.2.1 for a feature that spans several sessions and whose requirements are easy to lose. Start with `core-tools`, `method`, Git storage, and interactive builds. For an active v6 project already benefiting from its workflows, migrate only after checking continuity on a copy of a real epic. A small, well-scoped fix alone does not justify the ticket tree.

**Scope.** v7.2.1 is the latest release listed by GitHub at the time of consultation; the comparison uses v6.12.4 as its baseline [1, 2, 11]. This study is based on release notes and official documentation, without installation or productivity measurement.

## What BMad v7 provides

BMad is an AI-assisted development method, distributed as **Agent Skills** to load into a development tool. It does not provide a model or standalone runtime by itself. `core-tools` includes, among other things, the `bmad` entry point, which handles setup and help; `method` provides agents and delivery workflows. Documents and tickets carry context from one session to the next. Optional modules such as **Toolsmith** for creating and evaluating skills or **Test Architect (TEA)** for test strategy are not required to try the method [3, 6].

- **Bounded change.** `bmad-build` accepts a direct request without a ticket. After planning, it chooses an `oneshot` or `full` path based on complexity, unless that choice is prescribed. For a trivial tweak, the documentation recommends skipping it [3, 9].
- **Feature with multiple stories.** Product, UX, and architecture specialists rely on the shared `bmad-facilitate` engine for their documents. Sofia (`bmad-agent-po`) turns scope into tickets; Amelia (`bmad-agent-dev`) coordinates the build and verification. Start at the level that is useful: an epic can stand alone, without a program or initiative [3, 7, 8].
- **Multi-repository project.** The store can be shared from a workspace. Planning starts from that workspace; the build starts from the repository that owns the story, because that is where `bmad-build` runs Git. For an external tracker, Markdown remains the skills' working medium and plans remain local; guide synchronization is not triggered by webhook. This adds a boundary to check before delegating [4, 7, 8].

```mermaid
flowchart TD
    Intent["PRD, UX, and architecture via bmad-facilitate"] --> Ticket["Sofia: epic and stories in tickets/"]
    Ticket --> Plan["bmad-build: story plan"]
    Plan --> Build["Amelia: code, tests, and integrated review"]
    Build --> Built["built: result ready for acceptance"]
    Built --> Accept{"Human acceptance"}
    Accept -->|Correction needed| Plan
    Accept -->|Accepted| Done["done via Sofia"]
    Done --> Learn["End of epic: retrospective"]
```

Documented path for a planned story, synthesized from the delivery guides and ticket tree [3, 8, 9].

`built` means the build has completed its checks and is awaiting acceptance; it can already unblock dependent stories. It is therefore **not** an approval gate for all downstream work. The documented workflow also creates a local commit: keep the trial on an isolated branch and check the host tool's permissions and approval rules before running it [8, 9].

## What v7 changes compared with v6

v6.12 already offered specialized agents, workflows sized to the change, and persistent documents. v7 does not create this method: it changes its distribution, the format of the artifacts that drive the work, and how to find a requirement again after the build [1, 3].

| Area | v6.12.4 | v7.2.1 and practical consequence |
| --- | --- | --- |
| Installation and help | Historical npm installer; `bmad-help` for orientation. The v6 README specifies Node.js 20.12+. | Since v7.0, modules use the Agent Skills format, with a rebuilt installer or native plugins. `bmad` replaces `bmad-help` and handles `setup`, `status`, and help. Plan for Node.js 22+ for the npm path and `uv` for setup scripts [1, 3, 6]. |
| Planning and tracking | `epics.md`, `sprint-status.yaml`, or `stories.yaml`, depending on the workflow and installation. | Since v7.0, Sofia replaces several planning commands; hierarchical Markdown tickets, a `tickets.toml` index, and per-ticket plans. The program → initiative → epic → story chain is not required in full. Rewire integrations that read v6 files [3, 7, 8]. |
| Product, UX, and architecture documents | Dedicated workflows such as `bmad-prd`, `bmad-ux`, and `bmad-architecture`. | Since v7.0, specialist agents go through `bmad-facilitate` and templates. The old dedicated entry points have been removed; adapt scripts and customizations that invoke them [3]. |
| Configuration and extensions | v6 runtime YAML configurations, old names, and skill overrides. | v7.0 switches to TOML layers, `bmod.toml` records, and Jinja2; unknown override keys cause rendering to fail. **v7.1 removes `~/.bmad/`**, introduces explicit workspace/worktree inheritance and shared `rules.toml` rules. Do not reuse as-is the global configuration described in the v7.0 notes [3, 4]. |
| Build and review | Build and review already exist; historical overrides can define `review_layers` and `oneshot_review_layers`. | v7.0 replaces these with configurable review depths. `bmad-build` does a `quick` review by default; standalone `bmad-code-review` is `thorough` by default and offers a `no-code` mode to submit fixes without patching code. The v6 compatibility aliases have been removed [1, 3, 9, 10]. |
| Requirements traceability | Specs and criteria can guide the build, but without the ID chain and audit delivered in v7.2. | **v7.2** propagates `CAP`, `REQ`, `INV`, `OKR` IDs from planning to plans, review, and retrospective. Technical templates adopt **EARS** phrasing and clarity rules inspired by **ASD-STE100**; older v7.0/v7.1 IDs and Given/When/Then remain supported [5, 8]. |
| Historical modules | BMad Builder, Creative Intelligence Suite, and web bundles for Gemini Gems or ChatGPT Custom GPTs. | v7.0 replaces the first two with Toolsmith and Creative, adds Founder, and removes the web bundles. Check which modules are actually used before deciding to migrate: the installation documentation still lists Game Dev Studio on v6.12 [1, 3, 6]. |

**The most useful change in v7.2.** `tickets.py trace` deterministically checks structural coverage of declared requirements, invariants, OKRs, and `context:` paths, as well as plan alignment. For example, you can spot an epic requirement that no story covers before starting to code. `spec_lint.py` is an advisory check on phrasing. Neither proves that the feature actually meets the requirements: a link to a requirement is not a test that exercises it [5, 8].

**Why target v7.2.1 rather than v7.0.** v7.2.1 fixes, among other things, cases where v6 specs could lose data during consolidation, updates `_bmad/` without replacing the whole directory while sessions are active, and fixes knowledge-source resolution. It also selects the sole top-level container when no active initiative is defined. These are documented fixes, not a guarantee for a customized v6 repository [11].

## Migrate without losing the thread

1. **Inventory and back up.** Start from a copy or test branch with an independent backup of `_bmad/` and the artifacts, including those outside Git. Record IDs, dependencies, acceptance criteria, tracker links, overrides, and CI tasks that read the old formats. To stay on the v6.12 line, the project documents `npx bmad-method@6 install`; the baseline release also mentions pinning TEA on v6 [2, 3, 6].
2. **Install v7 on the chosen channel, then inspect `/bmad setup`.** Check module versions with `/bmad status`. The guide describes detecting v6 remnants and asking for approval before cleanup or migration. Run `bmad migrate method` to inspect the artifact-move plan if needed. Do not migrate and reconfigure the tracker in the same pass: you need to be able to attribute each discrepancy to the right change [6, 7].
3. **Validate resumption before switching over.** Compare an epic with its stories and their dependencies before and after; reopen UX/architecture sources; have `tickets.py next` resolve the next ticket; audit links with `tickets.py trace`; and resume a story in a new session. Test customizations and integrations that used the old names separately. Preserve state and business criteria; do not expect every path or internal status to remain identical [3, 4, 7, 8, 11].

## Comparison with Superpowers

**BMad Method v7.2.1 organizes delivery of a set of stories; Superpowers v7.0.2 structures execution of a change.** Both can start from a request, produce a plan, and review code. The choice depends on what must survive the session: an implementation plan, or a delivery state shared across multiple changes and people [7–10, 12–14]. See also the [Superpowers study](/studies/superpowers/).

| Criterion | BMad Method v7.2.1 | Superpowers v7.0.2 |
| --- | --- | --- |
| Unit of work | Story or direct request for the build; epic, initiative, or program to coordinate multiple deliveries [7–9]. | A change split into testable tasks in a Markdown plan linked to its spec [12]. |
| Resumption and traceability | Durable tickets, dependencies, plans, and statuses; `tickets.py trace` audits requirement links through to plans [5, 8]. | The spec and plan are reusable; the local, Git-ignored execution log helps with resumption. The skills examined provide neither a shared ticket tree nor an equivalent ID audit [12–14]. |
| Tests and review | Tests and integrated `quick` review by default in the build; `bmad-code-review` enables a separate review, `thorough` by default [9, 10]. | The plan prescribes TDD for each task. `executing-plans` provides for a final branch review; `subagent-driven-development` adds a new implementer and compliance and quality review for each task, without parallelizing implementation [12–14]. |
| Cost to watch | Time spent maintaining the ticket tree and its links, especially if a tracker is already the system of record [7, 8]. | Time spent detailing the plan and, in subagent mode, reloading context and reviewing each task [12–14]. |

**Rule of choice.** If the tracker and acceptance criteria are already in place, start with Superpowers in `executing-plans` to improve the handoff from design to code without adding parallel tracking. If the problem is finding a requirement and its dependencies across multiple stories or teams, try BMad with an epic and Git storage. Test the workflows separately before combining them: maintaining two plans for the same story risks creating two competing sources of truth.

**Proposed comparison, not run.** Replay the pilot below with Superpowers in `executing-plans` as the comparison point. Fix the starting repository, model, host tool, permissions, and acceptance tests. Also measure how long a new person needs to find the requirement, its evidence, and the next story's status using only the retained artifacts. If BMad does not make resumption easier, its extra tracking is not justified for this scenario.

## When to adopt it

The strongest use case is work across multiple sessions where a business or UX constraint needs to remain recognizable from the PRD through to the test. Conversely, artifacts that are rarely reviewed, a tracker that is already central, and a team that mostly ships small fixes can make the ticket tree an expensive parallel system to maintain. The skills also run scripts with the host tool's permissions: limit the pilot's access, check loaded customizations, and do not assume that identical installation gives the same review capabilities in two tools. Multi-lens review depends in particular on support for subagents and their parallel execution [6, 7, 10].

**Proposed pilot.** Take an epic with two stories, one dependency, and one observable invariant. In a new session, resume a story from the ticket and referenced documents without copying the planning conversation. Measure the human clarifications needed, artifact maintenance time, and resumption time, then compare with a similarly sized change handled using the current process. Check that the invariant can be traced through to the test, that the dependent story becomes eligible at the expected point, and that the build does not mark the story `done` in place of its owner. For a migration, add a before/after comparison on the same epic. Continue only if resumption is simpler and no useful criterion or dependency has been lost. This pilot was not run.

## Sources

1. [BMad Method — README at tag v6.12.4](https://github.com/bmad-code-org/BMAD-METHOD/blob/v6.12.4/README.md): v6 scope, prerequisites, and distribution.
2. [BMad Method — v6.12.4 release](https://github.com/bmad-code-org/BMAD-METHOD/releases/tag/v6.12.4): TEA pinning.
3. [BMad Method — v7.0.0 release](https://github.com/bmad-code-org/BMAD-METHOD/releases/tag/v7.0.0): Agent Skills redesign, breaking changes, and migration.
4. [BMad Method — v7.1.0 release](https://github.com/bmad-code-org/BMAD-METHOD/releases/tag/v7.1.0): local configuration, worktrees, and workspaces.
5. [BMad Method — v7.2.0 release](https://github.com/bmad-code-org/BMAD-METHOD/releases/tag/v7.2.0): EARS, linting, and traceability audit.
6. [BMad Method — How to Install BMad](https://docs.bmad-method.org/start/install-bmad/): prerequisites, modules, permissions, updates, and backup.
7. [BMad Method — Set Up the Ticket Tree](https://docs.bmad-method.org/plan/set-up-the-ticket-tree/): store, migration, and tracker limitations.
8. [BMad Method — The Ticket Tree](https://docs.bmad-method.org/reference/ticket-tree/): structure, dependencies, statuses, and commands.
9. [BMad Method — Build and Verify](https://docs.bmad-method.org/build/build-and-verify/): build path, local commit, and acceptance.
10. [BMad Method — Review a Change](https://docs.bmad-method.org/build/review-a-change/): depths, `no-code` mode, and host tool capabilities.
11. [BMad Method — v7.2.1 release](https://github.com/bmad-code-org/BMAD-METHOD/releases/tag/v7.2.1): setup and migration fixes.
12. [Superpowers v7.0.2 — `writing-plans`](https://github.com/obra/superpowers/blob/v7.0.2/skills/writing-plans/SKILL.md): Markdown plan, source spec, and TDD steps.
13. [Superpowers v7.0.2 — `executing-plans`](https://github.com/obra/superpowers/blob/v7.0.2/skills/executing-plans/SKILL.md): inline execution, log, and final review.
14. [Superpowers v7.0.2 — `subagent-driven-development`](https://github.com/obra/superpowers/blob/v7.0.2/skills/subagent-driven-development/SKILL.md): sequential delegation and per-task review.

Sources consulted on December 10, 2026.

