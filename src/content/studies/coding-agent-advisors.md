---
sourceId: coding-agent-advisors
title: Advisor in Claude Code and Oh My Pi
description: Compare Claude Code Advisor, Oh My Pi’s native Advisor and the rpiv-advisor-omp extension to decide when to call on a second model.
created: 2026-12-10T23:13:00Z
updated: 2026-12-10T23:13:00Z
primaryTheme: ai-harness
secondaryThemes:
  - Second-model review
  - AI orchestration
hashtags:
  - "#AI"
  - "#CodingAgents"
  - "#ClaudeCode"
sourceFingerprint: 48fbf579c80fe3ec7d8d4b1ced69f719d87615cc9bc5da3d95fd3197a7c9b226
---

**Question.** How can you get a second opinion during a development task without changing the primary model? Should the executor decide when to consult, or should a reviewer intervene at defined stages?

**Verdict.** Claude Code provides native on-demand consultation. Oh My Pi's (OMP) native Advisor reviews according to the session's cadence. To get executor-triggered consultation in OMP, **`rpiv-advisor-omp` is the closest third-party extension among the options examined**. However, it has a command collision with OMP, and its compatibility has not been verified at runtime. Without an extension, a `reviewer` subagent is the simplest choice for an on-demand opinion.

## Comparison

| | [Claude Code Advisor](https://code.claude.com/docs/en/advisor) | [OMP's native Advisor](https://omp.sh/docs/advisor) | [`rpiv-advisor-omp`](https://github.com/sunnymind369/rpiv-advisor-omp) |
|---|---|---|---|
| **Trigger** | The executor calls the Advisor if needed. An instruction can encourage it to do so, without guaranteeing a call. | A review at every step by default, at a configurable interval or at the end (`agent-end`). | The executor calls `advisor()` without arguments; trigger instructions are not blocking rules. |
| **Advisor access** | Full conversation transcript, including tool calls and results; no direct access to the repository. | Its own context, fed by new transcript entries. Repository reading and search by default; configurable permissions. | Active branch as resolved after compaction, plus an inventory of session tools; no tools provided to the Advisor. |
| **Response** | The executor waits for advice, then continues. | `nit`, `concern` and `blocker` notes. A note can redirect, interrupt or resume the executor, depending on severity and mode. | Textual advice returned as a tool result; the executor remains in control. |
| **Models** | Compatible Claude model pairs; experimental service running on Anthropic's side. | The `advisor` role or per-reviewer models, including from another provider. `WATCHDOG.md` defines priorities; `WATCHDOG.yml` defines reviewers and their settings. | A separate model chosen from the model registry; extension-specific configuration. |
| **Cost and latency** | A consultation costs tokens at the Advisor model's rate, as it rereads the context without caching between calls. | Independent requests, potentially several per review if the Advisor investigates. `/advisor status` reports consumption; `syncBacklog` controls waiting. | A separate call only when invoked. Cost depends on the context transmitted and the provider; no savings were measured here. |

## The on-demand equivalent in Oh My Pi

The [`rpiv-advisor-omp` port's code](https://github.com/sunnymind369/rpiv-advisor-omp/blob/main/advisor/execute.ts) reconstructs context from the current branch, removes the ongoing `advisor()` call, then calls the model through `completeSimple` with `tools: []`. The code rejects concurrent consultation for the same session or a repeat after a success without relevant new context. The [inspected manifest version](https://github.com/sunnymind369/rpiv-advisor-omp/blob/main/package.json) is `1.17.1-omp.3`. This is a code reading, not validation against an OMP version.

```mermaid
sequenceDiagram
    participant E as OMP executor
    participant X as rpiv-advisor-omp extension
    participant M as Advisor model
    E->>X: Calls advisor()
    X->>X: Reconstructs the active branch without the ongoing call
    X->>M: Sends context and inventory without executable tools
    M-->>X: Returns textual advice
    X-->>E: Returns the tool result
```

*Flow inferred from the extension's code; no actual call was made for this study.*

**Compatibility issue.** The extension [declares `/advisor`](https://github.com/sunnymind369/rpiv-advisor-omp/blob/main/advisor/command.ts) to choose its model, but OMP already has this command and its [documentation says a same-named extension command is ignored](https://omp.sh/docs/extension-authoring#add-a-command). Do not follow the port README's `/advisor` procedure as written. For an isolated trial, examine a specific revision of the extension, set its [persistent configuration](https://github.com/sunnymind369/rpiv-advisor-omp/blob/main/advisor/config.ts) (`~/.config/rpiv-advisor/advisor.json`, `modelKey` in `fournisseur:id` format), then verify the tool loads using `omp --no-extensions -e /chemin/vers/rpiv-advisor-omp/index.ts`, according to [OMP's loading options](https://omp.sh/docs/extension-authoring#where-omp-loads-extensions-from). This workaround has not been tested. `tools: []` prevents the **Advisor model** from acting; the **extension** remains third-party code executed by OMP and sends context to the selected provider. Do not assume the direct call has the same secret-masking guarantees as the [native Advisor](https://github.com/can1357/oh-my-pi/blob/main/docs/advisor-watchdog.md#what-the-advisor-sees).

**Without an extension.** Ask the executor to delegate a targeted question to the `reviewer` subagent. OMP lets you define a specialist with a different model and a reduced tool list, for example `read`, `grep` and `glob` ([subagent documentation](https://omp.sh/docs/subagent-authoring)). This is delegation with an explicit objective, not a call that automatically passes the branch to the Advisor. [OMP issue #6274](https://github.com/can1357/oh-my-pi/issues/6274) still tracks the proposal for a native on-demand tool. Issue [#16224](https://github.com/can1357/oh-my-pi/issues/16224) was closed as a duplicate, not as a delivered feature.

## Choice and minimal trial

- **Rare decisions during mostly mechanical work:** Claude Code if the model combination is suitable; the `reviewer` subagent if staying on OMP and a targeted question is enough. Try the port only if automatic context transfer is genuinely useful.
- **An error to correct before it spreads:** OMP review throughout the steps, with a single Advisor and precise priorities in `WATCHDOG.md`.
- **Final review rather than monitoring:** `advisor.reviewMode: agent-end` and `advisor.syncBacklog: strict`. OMP waits for the scheduled review at the end, increasing final latency without reproducing an on-demand consultation during the task.

To compare the subagent and the extension, choose a small refactoring task in a repository without sensitive data. In an isolated OMP session with the native Advisor disabled, verify that a simple task does not call the second model, then explicitly request an opinion after gathering evidence. Record whether `advisor()` is available, whether a single call succeeds, whether the result identifies a verifiable point, and whether the additional time and tokens are worthwhile compared with targeted delegation. If the port does not load cleanly or adds nothing, keep `reviewer`.

## Sources

Accessed December 10, 2026.

- Anthropic: [Claude Code Advisor documentation](https://code.claude.com/docs/en/advisor).
- Oh My Pi: [Advisor](https://omp.sh/docs/advisor), [detailed native Advisor behavior](https://github.com/can1357/oh-my-pi/blob/main/docs/advisor-watchdog.md), [extension authoring](https://omp.sh/docs/extension-authoring) and [subagent configuration](https://omp.sh/docs/subagent-authoring).
- Oh My Pi: [native on-demand consultation proposal (#6274)](https://github.com/can1357/oh-my-pi/issues/6274) and [request for an Advisor without tools (#16224)](https://github.com/can1357/oh-my-pi/issues/16224).
- Community port: [`rpiv-advisor-omp` repository](https://github.com/sunnymind369/rpiv-advisor-omp), [manifest](https://github.com/sunnymind369/rpiv-advisor-omp/blob/main/package.json), [execution](https://github.com/sunnymind369/rpiv-advisor-omp/blob/main/advisor/execute.ts), [command](https://github.com/sunnymind369/rpiv-advisor-omp/blob/main/advisor/command.ts) and [configuration](https://github.com/sunnymind369/rpiv-advisor-omp/blob/main/advisor/config.ts).

