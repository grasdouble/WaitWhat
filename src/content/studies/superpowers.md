---
sourceId: superpowers
title: Superpowers
description: Evaluate Superpowers for framing, TDD, and subagent review, compared with an agent without a plugin and BMad Method.
created: 2026-12-10T22:32:32Z
updated: 2026-12-10T22:32:32Z
primaryTheme: ai-development-workflows
secondaryThemes:
  - Agent Skills
  - Subagent Orchestration
  - TDD
hashtags:
  - "#AgentSkills"
  - "#SubagentOrchestration"
  - "#TDD"
sourceFingerprint: 17a8072359c025bb5a51d61eeb99de4684529edf6ff2d0590e4d5f850ae4c78a
---

## Decision question

For a software change spanning multiple files, does the Superpowers workflow reduce deviations from requirements and rework enough to justify the extra framing exchanges, plan, and reviews? The decision is whether to keep the native agent, use Superpowers in `executing-plans` mode, or reserve `subagent-driven-development` for plans that warrant per-task review.

**Initial recommendation:** test `executing-plans` on a change involving real design choices and testable acceptance criteria. Keep the native agent for mechanical changes; try `subagent-driven-development` if cross-task errors are costly and the harness supports independent review. This recommendation is based on studying the **v7.0.2** sources, not on local measurements. No plugin was installed or run for this study.

## What Superpowers adds to the harness

Superpowers provides composable Agent Skills and harness-specific integrations; it replaces neither the model nor the environment that runs its tools. The [v7.0.2 README][readme] documents Claude Code, Codex, Cursor, GitHub Copilot CLI, and OpenCode, including installation for each harness. A successful installation does not prove that they all have the same delegation tools or session events.

**Observed in code:** the [`SessionStart` hook][hook] reads `using-superpowers/SKILL.md` and returns its contents in the JSON field expected by the harness. The [`using-superpowers` skill][bootstrap] then asks the model to load relevant skills before acting, gives priority to user instructions, and excludes this bootstrap for a subagent already assigned a specific task. The hook injects instructions; it does not block a write that occurs before approval. Harness permissions and Git protections remain the controls to use for writes, commits, and remote operations. This matters in particular because [`writing-plans`][plans] includes commit steps.

## Workflow and checkpoints

For a non-trivial change, [`brainstorming`][brainstorming] separates choosing an approach from approving the design before implementation, with documented exceptions for an accepted spike or an explicit request to skip the questions. [`writing-plans`][plans] turns the design into testable tasks, makes shared constraints explicit, and submits the plan for human review before execution.

```mermaid
flowchart TD
    Intent["brainstorming"] --> Design{"Design approved?"}
    Design -->|No| Intent
    Design -->|Yes| Plan["writing-plans"]
    Plan --> Handoff{"Plan validated and mode selected"}
    Handoff -->|Inline| Inline["executing-plans"]
    Handoff -->|Subagents| SDD["subagent-driven-development"]
    SDD --> TaskReview["Per-task review"]
    TaskReview --> FinalReview["Branch review"]
    Inline --> FinalReview
    FinalReview --> Finish["finishing-a-development-branch"]
```

*Nominal workflow documented for a non-trivial change; the hook does not enforce approvals or reviews as gates.*

| Option | Trade-off | Situation to test |
| --- | --- | --- |
| Native agent, no plugin | The team keeps its rules and tools without adding Superpowers framing. Quality depends on the native workflow and repository instructions. | Mechanical fix or already well-established team workflow. |
| [`executing-plans`][inline] | One implementation context, TDD per task, then a branch review in a fresh context if the harness supports delegation. Otherwise, a separate self-review is planned and flagged as less independent. | A change with a useful plan, but no need for independent review on every task. |
| [`subagent-driven-development`][sdd] | A new implementation agent per task, compliance and quality review per task, then branch review. The extra contexts and reviews increase the work to measure. | Several distinct tasks where catching a deviation early avoids substantial rework. |

`subagent-driven-development` does not mean parallel execution: the [skill][sdd] prohibits launching multiple implementation subagents simultaneously. Both modes document an isolated worktree and a per-plan progress log for resuming after context compaction ([inline mode][inline], [subagent mode][sdd]). This log is separate from Git history: it is local and Git-ignored, so it is not a durable audit record.

## Evidence level and limitations

- **Maintainers' published result, not reproduced here:** the [v7.0.2 release notes][release] report 23 filler questions versus 41 in v7.0.1, and 0 starts before approval versus 4, across 33 conversations evaluated blind. This informs framing between two plugin versions, not code quality, total cost, or improvement over an agent without a plugin.
- **Triggering variability:** the [release notes][release] document bootstrap fixes specific to several harnesses. Verify on the selected harness that the right skill loads, especially in a new session and, if the scenario requires it, after compaction.
- **Hypothesis to test:** the plan and reviews may reduce omissions on a multi-file change. They may also increase active time and human interventions without observable improvement, especially if acceptance criteria are already complete.

## Comparison with BMad Method

**Superpowers v7.0.2 structures the execution of a change; BMad Method v7.2.1 adds shared delivery tracking.** The former starts from a spec and implementation plan; the latter can start from a direct request or a story linked to an epic [Superpowers plan][plans] · [BMad build][bmad-build]. The [comparison in the BMad study](/studies/bmad-method/#comparison-with-superpowers) details the other perspective.

| Need | Superpowers v7.0.2 | BMad Method v7.2.1 |
| --- | --- | --- |
| Better execute a change already tracked in an issue tracker | Approved design, Markdown plan, and TDD per task. `executing-plans` is enough for a first trial when an end-of-branch review is acceptable [framing][brainstorming] · [inline execution][inline]. | `bmad-build` can handle a request without a ticket; the ticket tree is useful if the team also wants to track stories and their dependencies [build][bmad-build] · [ticket tree][bmad-tickets]. |
| Catch a deviation before the next task | `subagent-driven-development` adds a new implementer and compliance and quality reviews for each task, without parallelizing implementation [subagent mode][sdd]. | The build performs a `quick` review by default; `bmad-code-review` enables a separate review, `thorough` by default. This is not the same cadence as reviewing every task in the plan [build][bmad-build] · [review][bmad-review]. |
| Resume work across people or sessions | The spec and plan can be handed off; the local log helps resume execution, but does not publish delivery status for the team [plan][plans] · [log][inline]. | Tickets, dependencies, statuses, and plans track multiple stories. `tickets.py trace` audits links from requirements through to plans, but does not prove the behavior is correct [ticket tree][bmad-tickets] · [v7.2 notes][bmad-release]. |

**Rule of choice.** Keep Superpowers if the weak point is moving from a known need to a tested, reviewed diff. Try BMad if the weak point is coordination: finding what justifies a story, what blocks it, and what evidence still needs to be produced. Avoid maintaining two plans for the same story until the benefit has been measured.

**Comparative trial, not run.** In addition to the pilot below, take two dependent stories and have someone resume the second in a fresh session, without the first session's transcript. With the same starting repository, model, harness, permissions, and acceptance tests, compare the time needed to maintain artifacts and the time needed to find the requirement, its evidence, and the dependency status. If the Superpowers spec and plan are enough to resume this work, BMad's additional tracking is not justified for this scenario.

## Minimal trial before adoption

In a disposable repository, take a two-task change: add a configuration option with a backward-compatible default, then expose it via a CLI with explicit validation of invalid values. Prepare acceptance tests independent of the code written by the agent: previous behavior when no option is provided, an explicit valid value, and rejection of an invalid value. Keep the same starting commit, model, harness, permissions, and prompt in two fresh sessions: native agent, then Superpowers in `executing-plans`. Do not share a plan or patch between sessions, and do not publish any result to a remote repository.

Record the acceptance tests that pass on the first attempt, fixes requested after review, human interventions, time to an acceptable branch, and tokens if available. Separately note whether the correct skill loaded, whether implementation writes were avoided before approval, and any unauthorized commit attempt. Exclude a tested mode if it fails to meet these constraints. If it reduces neither acceptance deviations nor rework, keep the native agent. If the final review finds a problem that could have been stopped at the first task, replay the scenario with `subagent-driven-development` to measure the cost of an intermediate review. One scenario helps decide whether the trial merits expansion; it does not support a general conclusion about improvement.

## Sources

Upstream sources consulted on December 10, 2026; Superpowers code and documentation at tag `v7.0.2`, BMad references for the v7 series.

- [README: installation per harness and basic workflow][readme]
- [The `SessionStart` hook code: bootstrap injection][hook]
- [The `using-superpowers` skill: skill selection and priority][bootstrap]
- [The `brainstorming` skill: design and approval][brainstorming]
- [The `writing-plans` skill: plan contract and validation before execution][plans]
- [The `executing-plans` skill: inline execution and final review][inline]
- [The `subagent-driven-development` skill: log, delegation, and reviews][sdd]
- [v7.0.2 release notes: brainstorming evaluations and integration fixes][release]
- [BMad Method — Build and Verify: direct build or story-based build and integrated review][bmad-build]
- [BMad Method — Review a Change: separate review and review depths][bmad-review]
- [BMad Method — The Ticket Tree: dependencies, statuses, and traceability][bmad-tickets]
- [BMad Method — release v7.2.0: deterministic link audit][bmad-release]

[readme]: https://github.com/obra/superpowers/blob/v7.0.2/README.md
[hook]: https://github.com/obra/superpowers/blob/v7.0.2/hooks/session-start
[bootstrap]: https://github.com/obra/superpowers/blob/v7.0.2/skills/using-superpowers/SKILL.md
[brainstorming]: https://github.com/obra/superpowers/blob/v7.0.2/skills/brainstorming/SKILL.md
[plans]: https://github.com/obra/superpowers/blob/v7.0.2/skills/writing-plans/SKILL.md
[inline]: https://github.com/obra/superpowers/blob/v7.0.2/skills/executing-plans/SKILL.md
[sdd]: https://github.com/obra/superpowers/blob/v7.0.2/skills/subagent-driven-development/SKILL.md
[release]: https://github.com/obra/superpowers/releases/tag/v7.0.2
[bmad-build]: https://docs.bmad-method.org/build/build-and-verify/
[bmad-review]: https://docs.bmad-method.org/build/review-a-change/
[bmad-tickets]: https://docs.bmad-method.org/reference/ticket-tree/
[bmad-release]: https://github.com/bmad-code-org/BMAD-METHOD/releases/tag/v7.2.0

