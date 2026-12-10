---
sourceId: entire
title: Entire
description: "An evaluation of Entire CLI and the Entire forge: agent session traceability, review with Trails, and Git storage trade-offs."
created: 2026-12-10T15:35:02Z
updated: 2026-12-10T15:35:02Z
primaryTheme: developer-tooling
secondaryThemes:
  - Git
  - Agent traceability
  - Code review
hashtags:
  - "#Git"
  - "#CodingAgents"
  - "#CodeReview"
sourceFingerprint: e3b0cd3d16b37ed9e11298425df1aeb0f7efc695c9d8ca00fc637cae80df8ef0
---

**Question.** Can the intent and decisions behind an agent-produced commit be recovered without migrating code hosts or unnecessarily expanding access to conversations? If capture is useful, do Trails or a GitHub mirror add enough value to justify a dependency on the hosted service?

**Initial recommendation: test Entire CLI locally, without pushing sessions, before trying the forge.** The Go CLI is MIT-licensed and capture works in an existing Git repository without an Entire account. The mirror, Trails and hosted search are separate decisions, not prerequisites for capture [1], [2], [6], [7], [9]. This first pass is based on documentation: neither installation nor account creation was performed. The latest stable version identified is `v0.13.6` [3]; the storage and privacy guides state that they were verified with `0.10.2` [4], [5].

## From commit to session

`entire enable` installs Git hooks and hooks for the selected agents. When a commit includes agent work, Entire links the commit to a **checkpoint** with an `Entire-Checkpoint` trailer. The checkpoint retains prompts, the transcript and metadata such as paths of touched files. It is not part of the code branch: the default backend for new activations since `0.10.0` stores one ref per checkpoint under `refs/entire/checkpoints/`. Older activations may still use the `entire/checkpoints/v1` branch; changing backends does not migrate old checkpoints [2], [4], [5].

```mermaid
flowchart LR
    Session["Agent session"] --> Hooks["Entire and Git hooks"]
    Hooks --> Commit["Code commit with Entire-Checkpoint trailer"]
    Hooks --> Filter["Transcript and metadata redaction"]
    Filter --> Ref["Checkpoint in a dedicated Git ref"]
    Commit -.->|identifier| Ref
    Ref -->|if session push is enabled| Remote["Git repository configured for checkpoints"]
```

*Documented checkpoint path with the ref backend; the destination repository can be separate from the code repository [2], [4], [5].*

Trace quality depends on the agent. Claude Code and Codex document full transcripts, import and resumption, but Codex captures only subagents that change files. Cursor documents import but not resumption. Pi is listed; the matrix does not confirm Oh My Pi. An agent absent from the matrix can be integrated through the Agent Integration Protocol, but its capabilities still need verification [8]. A transcript explains what was said and executed, not whether the decision was correct; durable decisions should remain in their authoritative record.

## Choosing the adoption scope

| Mode | What it provides | Dependency or limitation |
| --- | --- | --- |
| CLI only | Recover the session behind a commit and test resumption with a supported agent. | Local hooks to maintain; with pushing disabled, checkpoints are not shared between machines [2], [4], [8]. |
| GitHub mirror | Clone or fetch code from an Entire cluster; keep GitHub as the source of truth. | Entire GitHub App required; pushes to GitHub branches remain subject to GitHub permissions and rules. No native Git LFS on the mirror [2], [6]. |
| Entire forge and Trails | Link intent, multiple branches and repositories, sessions, review agent findings, CI and human approvals. | Each change is reviewed and merged separately. On a mirror, a linked GitHub PR is still needed for CI and merging; an Entire approval does not replace GitHub approval [7]. |
| Agentic Search and Continuous Memory | Agentic Search queries Entire indexes for code, commits and sessions; `entire-brain` brings together decisions, docs and sessions, and `entire-graph` maps code. | Hosted search does not read the local working tree. Brain is installed separately and can work without hosted synchronization; memory extraction may transmit content to the model provider [9], [10]. |

In Trails, **Gates** can require human approvals, CI checks and resolution of findings. Keep deterministic tests and human approval as merge conditions: an eval score is not proof. Review agents run in cloud sandboxes and partner CI integrations are announced as *public preview*; check what data is transmitted and which checks actually block merging [1], [7].

## Privacy: govern transcripts separately from code

- **The default can publish sessions.** Checkpoints are pushed to the code repository by default and readable by people with access to that repository, including everyone if it is public. For an initial trial, disable pushing; for controlled sharing, choose a dedicated private repository and verify the destination with `entire status` and outgoing content with `entire checkpoint list --outgoing` [2], [4], [5].
- **Redaction is not a guarantee.** Despite the marketing page's promise, the documentation describes pattern- and entropy-based detection that does not cover everything: file paths remain in clear text, and inline or externalized images are not scanned in the documented version. Local *shadow branches* may contain raw working-tree snapshots; do not push them manually [5], [11].
- **Deleting a checkpoint is not enough to erase a session.** Multiple checkpoints may contain the full transcript. Before opening access to a team, check who can access refs, retention, deletion of copies and indexes, and behavior when mirror access is revoked. The existence of a regional cluster does not by itself establish where all indexes and evals are processed [5], [6], [7].

## What the figures support

Entire reports 418 pushes/s versus 4.7 for GitHub, approximately 89× in its ForgeMark comparison. The benchmark measures concurrent Git operations, not review, CI or merge times. Its README explicitly distinguishes native Entire mode from the write mirror that forwards to GitHub: do not apply the reported factor to a mirror [12], [13].

For Agentic Search, the publisher reports 81 correct answers out of 90 versus 70 out of 90 using Git history and the GitHub CLI: nine internal questions repeated ten times. This measures history search, not proof of a general reduction in agent costs or of the quality of their changes [9].

## A decisive trial

1. In a disposable repository without real data, use the stable version and a supported agent. Without enabling pushing, produce a change with an identifiable decision and a fictitious marker to redact. Open the checkpoint from the commit, verify redaction and ensure no checkpoint ref appears on the remote after a code push.
2. Repeat the flow with two worktrees and existing Git hooks. Include a manual commit in a worktree without a session, then a squash representative of the usual workflow. Verify that no session from the neighboring worktree is attributed to the manual commit and that the decision remains findable from the merged commit. Measure time added to commits. These cases matter: `v0.13.6` fixes, among other things, attribution to a neighboring inactive worktree [3].
3. Compare with a PR using existing acceptance criteria, written decisions and CI. If the CLI helps but review remains scattered, try a private mirror with a Trail, a required approval and a deliberately failing check. Verify that merging remains blocked and that the GitHub workflow works after Entire is removed. Measure clones and fetches only if their cost motivates the mirror.

Adopt the CLI if the trace makes useful decisions discoverable without publishing unexpected data, breaking hooks or losing the link at merge time. Try Trails only if reviewing related changes across multiple repositories remains a problem; do not migrate for a push benchmark alone.

## Sources

[1]: https://docs.entire.com/
[2]: https://github.com/entireio/cli
[3]: https://github.com/entireio/cli/releases/tag/v0.13.6
[4]: https://docs.entire.com/guides/checkpoints/checkpoint-storage.md
[5]: https://docs.entire.com/security.md
[6]: https://docs.entire.com/guides/repositories/mirrors.md
[7]: https://docs.entire.com/guides/trails/overview.md
[8]: https://docs.entire.com/agents/overview.md
[9]: https://docs.entire.com/guides/search/overview.md
[10]: https://docs.entire.com/guides/brain/overview.md
[11]: https://entire.com/features/sessions
[12]: https://entire.com/features/code-hosting
[13]: https://github.com/entireio/forgemark

Sources accessed December 10, 2026.

1. [Entire documentation: forge scope and CI integrations][1]
2. [Entire CLI repository: installation, license and commands][2]
3. [Entire CLI v0.13.6 release notes][3]
4. [Session Storage: Git backends and destinations][4]
5. [Security & Privacy: redaction, publication and deletion][5]
6. [Mirrors: access, synchronization and Git LFS][6]
7. [Trails: review, Gates and the link to GitHub PRs][7]
8. [Agent Integrations: capture and resumption matrix][8]
9. [Agentic Search: indexes, scope and benchmark][9]
10. [entire-brain: installation, local memory and extraction][10]
11. [Sessions product page: traceability and privacy claims][11]
12. [Code Hosting product page: reported throughput][12]
13. [ForgeMark: methodology and native/mirror distinction][13]

