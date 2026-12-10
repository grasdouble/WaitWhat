---
sourceId: infinitary
title: Infinitary
description: "Evaluation of Infinitary as a workspace for AI agents: delegation through cards, change control, usage feedback, and comparison with Orca."
created: 2026-12-04T12:23:41Z
updated: 2026-12-04T12:23:41Z
primaryTheme: ai-harness
secondaryThemes:
  - AI orchestration
  - Human validation
  - Agent security
hashtags:
  - "#AIAgents"
  - "#CodingAgents"
  - "#DeveloperTools"
sourceFingerprint: a08c71ba885ce1ce45256b58e2c698f6e619ec174e77b4d6cf49f1d72ba2e6ec
---

**Decision to inform:** Does Infinitary reduce coordination and review time enough to replace several manually tracked agent sessions without weakening control over code, access, and spending?

**View: worth trying on a non-sensitive repository, with manual merging.** The product offers more than a tabbed interface: a coordinating agent, a persistent task graph, grouped decisions, and a folder for each change. Its most important limitations are the absence of general system-level agent containment, the difference between review recommendations and actually enforced rules, and limited independent experience. Do not make it the sole review interface or a mandatory delivery gate.

## Scope and project status

This is the AI workspace from **Kun Chen / Infinitary Labs**, based on the same delegation model as Firstmate, not a generic workflow execution engine. The app and its iOS/iPadOS companion are free; Infinitary Labs-specific code is MIT-licensed, with third-party components under their respective licenses. Users bring their own subscriptions or keys. The public repository was created on November 19, 2026; the launch announcement dates to November 30. Popularity snapshot: **689 stars, 102 forks**; these are neither installations nor active users. [Repository][repo] · [Announcement][launch] · [Repository API][repo-api]

The reference reviewed is **`v0.8.14`**, published on December 3 at 23:57 UTC, commit `a5437dc2664319bcc7b05ac66cd4b0d6d212c868`. According to the release, its number was promoted from the `alpha.114` channel to stable without code changes; the same page retains a general alpha warning, with no promise of stability between versions. `v0.8.15-alpha.118` had already been published on December 4. **“Stable” here means the channel**, not evidence of operational maturity. Technical documentation and specific code from this version were inspected; the application, upstream tests, and tickets were not run or reproduced. [Stable release][release] · [Preview][alpha]

| Surface | Offering and constraint |
|---|---|
| macOS | Apple silicon and Intel, macOS 12+. Universal DMG/ZIP; Homebrew is available, with updates managed by Homebrew rather than the app. |
| Linux | Official x86-64 distribution: deb, rpm, AppImage, and Arch/Nix recipes. No Linux ARM64 binary on the download page reviewed. |
| Windows | Experimental Windows 11 x64. Installer is not recognized by Microsoft; Smart App Control may block it. Do not disable this control to try the tool. |
| iPhone / iPad | iOS/iPadOS 18+. Can send requests, track and stop tasks, or respond to cards; the phone does not run the fleet. A built-in demo lets users view the interface without a computer. |

Sources: [downloads][downloads], [US App Store listing][app-store], [upstream README][repo].

## Architecture: who does what?

```mermaid
sequenceDiagram
    participant U as User
    participant F as First mate
    participant H as Local host and SQLite
    participant C as Crewmate and Git worktree
    participant P as Model provider
    U->>F: Request and success criteria
    F->>H: Declare a task and its dependencies
    H-->>F: Return an ID without waiting for the result
    H->>C: Open the session when the task is eligible
    C->>P: Send the context needed for the work
    P-->>C: Respond to the model turn
    C->>H: Submit result, evidence, or decision
    H-->>F: Deliver the result through a persistent queue
    H-->>U: Display the card
    opt Merge with manual approval
        U->>H: Approve the merge
        H->>H: Recheck delivery conditions
    end
```

*Simplified documented flow for a Git change; the first mate and other decision roles also call their own models.* [Architecture][architecture] · [Task graph][graph] · [Merge conditions][rigor]

- **The first mate coordinates.** Its persistent session responds, clarifies, redirects an agent, or delegates. `seatSessionSpec` disables native tools (`builtins: "none"`): its capabilities come from the app's typed tools, not a general shell or direct file-reading tool. Its model is configured separately; worker routing does not automatically change the coordinator's model. In this version, a request during a turn redirects that turn; there is no equivalent cancellation command to the one for a crewmate. [Architecture][architecture] · [Coordinator code][seat-code]
- **Crewmates execute.** Git work starts in a branch-linked working copy. `WorkspaceService` calls `git worktree add` when a fresh copy is needed; a pool can recycle a ready copy after checks. A worktree prevents two agents from editing the same working files, but Git shares objects and the final reference, and effects outside Git remain possible: ports, local databases, caches, or system commands. Personal-space tasks can work in place, without a worktree. [Worktree creation][workspace-code] · [Pool][pool-code] · [Personal panels][panels]
- **The host retains state.** Electron/TypeScript, React/Zustand UI, typed and validated IPC, and SQLite in WAL mode for application records. The graph represents parents and blocking links, among other things; `when-ready` requires an open task with no active blocker or unfinished dependency, then orders by priority and age. Durable events wake the coordinator without reinjecting the entire history on every turn. Session transcripts remain separate from this registry. [Architecture][architecture] · [Graph][graph] · [Export and retention][retention]
- **Cards separate decisions from activity.** The activity stream carries ordinary updates; a card presents a question, result, or action, potentially with screenshots, recordings, and test results. In the UI, HTML rendered for a card runs in a sandboxed frame separate from the host's action buttons; this says nothing about an agent process's permissions. [Architecture][architecture] · [Evidence contract][evidence]

**Example:** ask to fix a display bug, update an independent guide, and prepare a validation note. The first two tasks can proceed in parallel. If the note must describe the corrected behavior, it depends on the fix and should not start from an assumption. If two tasks touch the same interface and start from an old base, the worktree protects the starting edit, not the compatibility of both changes: plan for integration and revalidation.

### Providers, routing, and cost

- **Model execution.** Pi is bundled for several offerings, including Codex, xAI/Grok, Kimi Code, Copilot, OpenRouter, and OpenCode Go; Bedrock and custom APIs are also available. Claude uses a Claude Code installation; Antigravity relies on its own installed client according to the tag's documentation. These integrations are not interchangeable: connections, capabilities, loaded instructions, and transcripts differ. For example, Pi and Claude resume formats are not interoperable. A development option for a local orchestrator is documented; do not conflate the local desktop app, a custom endpoint, and an offline-capable product. [Architecture][architecture] · [Antigravity][antigravity] · [Local development orchestrator][local-model]
- **Worker selection order.** Explicitly named model, then eligible pinned choices, reviewer preference, then ranking by tier and available quota. Known capabilities, such as image reading, count in the normal path. Unknown quota is not treated as zero; explicit selection can bypass some checks, for example for images. The explanation and candidates are recorded in the task card. This logic does not guarantee transparent resumption of an already-open task when an account runs out, as illustrated by [#448][issue-448]. [Routing][routing] · [Routing engine][route-code]
- **Fast decisions.** Some structured questions, such as task classification, go through a separate decision model. Automatic mode may use a configured small model; TypeSafe's Jev is an explicit-key option, distinct from the model that implements the task. This is neither an independent arbiter of truth nor evidence that routing reduces the bill. [Decision models][decision]
- **Budget.** The registry shows *estimated* dollars. The documented default cap is **USD 50 per task family**, adjustable at the app, project, or task level; descendants and review count toward it. It excludes the first mate's own turns and responses that cannot be priced. Evaluation occurs after responses are recorded, and interruption waits for a safe point: this is neither a provider billing block nor a guarantee of staying below the threshold. Quotas, caches, terms of use, and prices remain those of connected accounts. [Registry and cost cap][usage]

### Delivery, evidence, and authority

A task can deliver a **response**, a **change**, or an **operation**. A research result need not produce a PR. A change can land in a local repository or go through its forge's workflow. The tag distinguishes GitHub (including Enterprise), GitLab, Bitbucket Cloud/Data Center, plain Git, and an unhosted repository; capabilities are not identical. Check the exact combination: authentication, target branch, CI triggered by `push` or `pull_request`, branch protection, CODEOWNERS, and any merge queue. [Delivery contract][rigor] · [Forge adapters][forge]

| Level | Instructions given to the agent |
|---|---|
| **Quick** | Checks green; less prescriptive evidence report. |
| **Default** | Procedure before PR, evidence-focused validation, test quality requirements; repository rules may override. |
| **Careful** | In addition, independent review of committed code followed by real-world validation read by a reviewer, before publication according to the documented procedure. |

**A care level is not branch protection.** The documentation says the level alone does not install a review or evidence gate. Separate gates apply to checks, the approved version, or merge availability; some can be overridden by the user, while host-enforced rules remain distinct. An “independent” review is another agent session, not necessarily another model or a human review. Infinitary's repository attestation workflow is an example of a separate CI check, not a rule automatically installed for users. Keep a link to the PR or inspect the Git diff, and verify that the evidence concerns the delivered SHA. [Levels and gates][rigor] · [Merge implementation][merge-code] · [Infinitary CI][ci]

### Automation, multiple machines, and data

- **Durable scheduling, not guaranteed continuous execution.** The scheduler records an occurrence and its queueing in a SQLite transaction; the rule/revision/scheduled-time tuple prevents the same occurrence from being queued twice. After downtime, a late rule fires once and indicates missed occurrences. This is not a guarantee of exactly-once execution of an external effect. Runbooks, periodic or event-driven rules, and custom panels make the workspace adaptable, but increase the surface to configure and verify. [Automation][automation] · [Scheduler transaction][scheduler-code] · [Runbooks][runbooks] · [Panels][panels]
- **Personal distribution.** A primary computer holds state; other paired devices can control the session or run tasks according to their role and configuration. Devices recognize each other using keys over TLS 1.3, on a reachable network; placement can account for platform, available models, and resources. The product documents backups and recovery, but test wake-from-sleep, connection loss, and machine changes with your own topology. Relayed mobile notifications do not replace a network path to the host for responding. [Pairing and recovery][devices] · [Placement][routing] · [App Store][app-store]
- **Partial portability.** Git preserves published changes independently of Infinitary. The documented JSONL export retains projects, tasks, events, links, and requests, but not transcripts, the knowledge base, or worktree contents. Transcripts are retained without size pruning in this version: monitor disk space, backups, and access to the folder. Do not conflate registry export, full backup, and exporting conversations to another orchestrator. [Export and retention][retention]

## Security and privacy

| Boundary | Described guarantee and limitation |
|---|---|
| Git worktree | Isolates working copies, **not a system sandbox**. A crewmate's development tools include a shell that can leave the worktree; the first mate's limits and Electron card isolation do not extend to the shell. [Architecture][architecture] · [Worker code][crew-code] · [Report #382][issue-382] |
| Secrets | Vault and confirmations through available native mechanisms. The policy distinguishes protected secrets from other connections stored in files accessible to the local account. An authorized program receives the value and must be trusted; the vault does not claim to contain a malicious process running under the same account. [Threat model][secrets] · [Privacy][privacy] |
| Model and integration traffic | The registry is local, but prompts, context, files, and retrieved content are sent to the chosen model provider when needed for the work. Forges, MCP tools, and integrated services receive their own requests. The provider's retention and training terms apply. [Privacy][privacy] |
| Infinitary Labs traffic | Diagnostics are enabled by default after responding to the initial notice and can be disabled; the installation ID persists while they are enabled. Update checks still report the first checks of the day and month, without an installation ID. For optional iOS notifications, content is sealed according to the policy, but delivery metadata is exposed to the relay and Apple according to their roles. [Privacy][privacy] |

**Recommended initial setup:** dedicated system account or VM without access to the primary workstation's secrets; test repository; minimal Git rights and no branch-protection exemptions; manual merging; no Gmail, plugins, or already-connected browser to start. Keep external CI and human review for sensitive changes. These measures depend on the deployment environment; they are not properties provided by a worktree.

## Public feedback: what users like and what gets in the way

### Positive

| Source | Reported appreciation | Limitation |
|---|---|---|
| [Ken Fukuyama, original post on X][ken] | Firstmate user: the GUI resolves TUI limitations for him, and he likes the iOS companion. | One day of trying it, not a productivity measurement. His post is also republished by the vendor: one observation. |
| [Gavin Silver, official site][site] | A control point for dozens of projects, multiple endpoints and subscriptions, with usage tracking. | Selected testimonial, no history or verified bill. |
| [Roj Carranza, official site][site] | Uses across three computers: planning, implementation, tests, and review; perceived quality better than with previous tools. | No controlled comparison or observation duration. |
| [John Zaccone, official site][site] | Fewer tasks lost from view; can submit requests without personally keeping track of every session. | Claimed coordination benefit, not a success rate. |

### Negative

Selected public tickets **open when consulted**, not reproduced. A report on `0.8.13` does not prove that it reproduces on `0.8.14`; an alpha report likewise does not establish a stable-channel defect. [Public tickets][issues]

| Feedback | Reported observation | Implication for a trial |
|---|---|---|
| [#467 · Changing card][issue-467] (`0.8.14` stable) | During a refresh, the Discard button took the place where the user expected Merge; the task closed with no option to undo. The commit remained accessible. | Verify decisions on a refreshed card and retain the SHA or PR link. |
| [#449 · Checks triggered by push][issue-449] (`0.8.14` stable) | Four green GitHub checks were not visible in the app on two PRs; merging was done manually on GitHub. | Test the repository's exact CI and keep the forge as the source of truth. |
| [#435 · CODEOWNERS][issue-435] (`0.8.13` stable) | Card offered Merge while GitHub was still waiting for a required review. GitHub blocked the merge. | Distinguish “ready according to the card” from “merge allowed by the forge.” |
| [#448 · Codex quota][issue-448] (`0.8.13` stable) | Five tasks kept retrying on an exhausted plan despite a second plan being available. Restarting as new tasks lost the original conversations. | Test exhaustion and measure recovery cost, not just initial routing quality. |
| [#428 · Linux memory][issue-428] (`0.8.13` stable) | One user counted 21 main-process crashes with a V8 heap error in a session with several tasks and reviews. | Monitor memory and check recovery; no estimate of overall frequency. |
| [#414 · Supervision cost][issue-414] (`0.8.13` stable) | On a Claude workflow: medians of USD 0.15 and USD 1.18 per wake-up depending on delay, attributed by the author to cache expiration; 299 status turns accounted for about 14% of cost during their window. | Measure cost per accepted result, including wake-ups; do not generalize the roughly 8x factor. |
| [#411 · Scope drift][issue-411] (`0.8.13` stable) | A project estimated at 500–1,500 net lines reached 7,153 handwritten lines of code and tests, with no feature PR after 30 h 36 min elapsed. The user had maintained several guarantees that made the task more complex. | Set scope bounds, stop if the patch grows, and have a person review the plan. |
| [#406 · Diff review][issue-406] (`0.8.13` stable) | The change summary does not replace a diff viewer; according to the report, detailed review requires leaving the app, with no PR to open in the local case. | Plan to use `git diff` or the forge view; “fewer diffs to read” does not mean “no diff required.” |
| [#464 · Card too long][issue-464] (`0.8.15-alpha.118`) | Review passed, but the merge card was rejected for excessive length on a local project. | Test submitting a result with extensive evidence before depending on the interface alone. |
| [#386 · Moving the primary machine][issue-386] | After moving to a Linux VM, the Mac appeared empty; other machines could not reach the VM's new private address. The ticket does not prove permanent data loss. | Test address resolution, reachability, and recovery in a disposable workspace. |

**Sample quality:** public search found launch reactions, one corroborated original testimonial, and concrete incident follow-up. The official subreddit showed only a welcome post, and the US listing reviewed did not show a usable body of reviews. No independent like-for-like benchmark, external audit, or multi-month follow-up was found. The site selects the testimonials it publishes; tickets mechanically overrepresent problems. Both sources indicate *what to test*, not the probability of a good or bad outcome. [Official Reddit][reddit] · [App Store listing][app-store] · [Publication policy][privacy]

## Comparison with Orca

**Infinitary organizes work around a coordinator and its cards; Orca organizes it first around workspaces where you can take control.** Both can delegate, parallelize, and surface decisions. This comparison covers **Infinitary `v0.8.14`** and **Orca `v1.4.290`**, based on documentation and release notes, without a side-by-side trial. Orca documentation is continuously updated and may get ahead of a release or describe an option that is still experimental. [Infinitary release][release] · [Orca release][orca-release] · [Orca overview][orca-overview]

| Criterion | Infinitary | Orca |
|---|---|---|
| **Starting point** | Describe an outcome to the first mate, which can clarify the request, break down the work, and assign it to crewmates. [Architecture][architecture] | Open a workspace and choose an agent to work with. You can also start from a named **Bot** that receives a request, delegates it to a Git worker, and surfaces trade-offs in **Needs you**. [Worktrees][orca-worktrees] · [Bots][orca-bots] |
| **Structured orchestration** | The first mate and host track the persistent graph; work configured as `when-ready` becomes eligible when its dependencies and blockers are cleared. [Graph][graph] | A `Run` provides durable space and an inbox; the coordinator starts attempts and chooses their placement. Tasks, dependencies, supervised workers, messages, and explicit decisions are documented through the CLI. The guide notes an experimental surface and a temporarily unavailable panel: verify what can be enabled on the chosen runtime. [Orca orchestration][orca-orchestration] |
| **Control and review** | Cards summarize evidence and risks; *Careful* requests another agent review and real-world evidence. Manual merging by default. Report [#406][issue-406] illustrates why access to an external diff should be retained. [Delivery][rigor] | Terminal or chat depending on the agent, workspace access, and an integrated diff against the chosen base. Review by file, select lines to index, and resolve conflicts visually. Bot decisions and coordinator gates are not, by themselves, branch protections. [Diff viewer][orca-diff] · [Bot security][orca-bot-security] |
| **Agents and usage** | Bundled Pi and dedicated clients for some offerings; crewmate routing by tier, capabilities, and quota, with an estimated cost cap per task family. [Routing][routing] · [Cost][usage] | Launches agent CLIs, with varying integrations and chat modes; model and effort can be selected at dispatch when supported. Displays quotas, balances, and estimates for some models. Automatic account switching is still listed as “Coming soon” in `v1.4.290`; these measures are not a demonstrated equivalent of Infinitary's per-family cap. [Agents][orca-agents] · [Usage tracking][orca-usage] · [Orca release][orca-release] |
| **Remote and mobile execution** | Primary computer and paired machines; iPhone/iPad to track work and respond to cards. [Devices][devices] · [App Store][app-store] | Distinguishes an SSH worktree controlled from the workstation from a self-hosted Orca server that owns the sessions. Disposable environments per workspace are documented as experimental. iOS/Android companion in beta: terminal/chat, responses, and source control depending on host. [Execution modes][orca-remote] · [Mobile][orca-mobile] |
| **Permissions and data** | A worktree is not a sandbox; vault, app approval, and shell permissions are separate boundaries. Model providers receive the necessary context. [Architecture][architecture] · [Privacy][privacy] | A worktree is no more of a sandbox. Approval modes depend on the agent, and documentation notes permissive launches by default. With bots, some connectors, including Slack, GitHub, and Linear, go through Orca Cloud: do not apply local-mode assumptions to them without checking the connector. [Agents and permissions][orca-agents] · [Bot security][orca-bot-security] |

**Rule of thumb:** try **Infinitary** if the main cost is breaking down, restarting, and tracking a batch of tasks through arbitration. Prefer **Orca** if the main cost is resuming a session, inspecting a diff, fixing a branch, or precisely choosing where and with which agent work starts. If the need is “one request, then results to validate,” compare **the first mate with an Orca Bot capable of delegating**, not with manually launching three terminals: otherwise the test confounds automation level with ergonomics.

For the pilot below, keep a forge with no exemptions and the same acceptance criteria in both tools. Track separately the time spent **dispatching and responding to requests** and the time spent **inspecting or resuming work on the result**. Note the agent's authorization mode and the model actually served; if automatic routing changes models, compare that transition separately rather than attributing the difference to the interface.

## Alternatives and adoption pilot

| Option | Prefer it if… | Trade-off |
|---|---|---|
| **Firstmate** | You like the same delegation approach but want to keep a terminal agent and sessions visible in your chosen backend. | More local setup (CLI, backend, rules repository); it is not the same product and does not guarantee data compatibility. [Firstmate repository][firstmate] |
| **Single agent with Git and CI** | The task is small, coupled, or needs a lot of back-and-forth with the person; the diff and session are the best review artifacts. | The person remains responsible for dispatching and tracking the few parallel tasks. |
| **Programmable workflow engine** | The goal is product integration with an explicit graph, reproducible contracts, and coded recovery policy. | Additional engineering; not a ready-to-use Git task delegation interface. See the [LangGraph CLI study](/studies/langgraph-cli/) for that different question. |

**Proposed pilot — not run.** Compare stable Infinitary with Orca or the usual workflow on the same test repository, with the same provider and tasks of comparable difficulty: (1) a fix with a test that fails before the fix, (2) a visible change with real-world evidence, (3) two small independent changes leading to a dependent step. Run two passes on equivalent disposable branches, reversing tool order to limit the learning effect. On those branches, induce a red CI, a conflict, sleep/resume, and a controlled interruption or model outage. Test multiple devices separately, without initially adding them to the critical path.

Measure **active human time** (scoping, responses, diff review, corrections), **total time to accepted result**, **usage** (including coordination and review), interventions, and recovery time. Validate each result with the same tests and human diff review. Proposed decision threshold: about **20% less human time** on this batch without quality degradation or exceeding the budget set before the trial, no unauthorized merge, and demonstrated recovery from Git if the interface or a session fails. If the gain depends mainly on ignoring the diff, removing a gate, or restarting tasks, keep the tool for exploration and low-risk work.

## Sources

Sources consulted on December 4, 2026. Infinitary's internal documentation and code are pinned to `v0.8.14`, unless otherwise noted; Orca guides are not versioned at these links.

[site]: https://getinfinitary.com/
[repo]: https://github.com/infinitary-labs/infinitary-apps
[repo-api]: https://api.github.com/repos/infinitary-labs/infinitary-apps
[launch]: https://x.com/kunchenguid/status/2127474701236941278
[release]: https://github.com/infinitary-labs/infinitary-apps/releases/tag/v0.8.14
[alpha]: https://github.com/infinitary-labs/infinitary-apps/releases/tag/v0.8.15-alpha.118
[downloads]: https://getinfinitary.com/downloads/
[app-store]: https://apps.apple.com/us/app/infinitary/id6838484382
[privacy]: https://getinfinitary.com/privacy/
[architecture]: https://github.com/infinitary-labs/infinitary-apps/blob/v0.8.14/docs/architecture.md
[graph]: https://github.com/infinitary-labs/infinitary-apps/blob/v0.8.14/docs/task-graph.md
[seat-code]: https://github.com/infinitary-labs/infinitary-apps/blob/v0.8.14/src/core/orchestrator/seat.ts#L324-L339
[crew-code]: https://github.com/infinitary-labs/infinitary-apps/blob/v0.8.14/src/core/orchestrator/crewSession.ts#L323-L348
[workspace-code]: https://github.com/infinitary-labs/infinitary-apps/blob/v0.8.14/src/core/workspace/workspaceService.ts#L683-L708
[pool-code]: https://github.com/infinitary-labs/infinitary-apps/blob/v0.8.14/src/core/workspace/worktreePool.ts
[evidence]: https://github.com/infinitary-labs/infinitary-apps/blob/v0.8.14/docs/card-evidence.md
[antigravity]: https://github.com/infinitary-labs/infinitary-apps/blob/v0.8.14/docs/antigravity-client.md
[local-model]: https://github.com/infinitary-labs/infinitary-apps/blob/v0.8.14/docs/local-orchestrator.md
[routing]: https://github.com/infinitary-labs/infinitary-apps/blob/v0.8.14/docs/routing.md
[route-code]: https://github.com/infinitary-labs/infinitary-apps/blob/v0.8.14/src/core/routing/routingEngine.ts#L327
[decision]: https://github.com/infinitary-labs/infinitary-apps/blob/v0.8.14/docs/decision-models.md
[usage]: https://github.com/infinitary-labs/infinitary-apps/blob/v0.8.14/docs/usage.md#the-cost-limit
[rigor]: https://github.com/infinitary-labs/infinitary-apps/blob/v0.8.14/docs/delivery-rigor.md
[forge]: https://github.com/infinitary-labs/infinitary-apps/blob/v0.8.14/docs/forge.md
[merge-code]: https://github.com/infinitary-labs/infinitary-apps/blob/v0.8.14/src/core/orchestrator/changeMerge.ts#L440-L464
[ci]: https://github.com/infinitary-labs/infinitary-apps/blob/v0.8.14/docs/public-ci.md#the-careful-review-check
[automation]: https://github.com/infinitary-labs/infinitary-apps/blob/v0.8.14/docs/automation.md
[scheduler-code]: https://github.com/infinitary-labs/infinitary-apps/blob/v0.8.14/src/core/orchestrator/scheduler.ts#L1045
[runbooks]: https://github.com/infinitary-labs/infinitary-apps/blob/v0.8.14/docs/runbooks.md
[panels]: https://github.com/infinitary-labs/infinitary-apps/blob/v0.8.14/docs/personal-panels.md
[devices]: https://github.com/infinitary-labs/infinitary-apps/blob/v0.8.14/docs/devices.md
[retention]: https://github.com/infinitary-labs/infinitary-apps/blob/v0.8.14/docs/task-retention.md
[secrets]: https://github.com/infinitary-labs/infinitary-apps/blob/v0.8.14/docs/secrets.md
[ken]: https://x.com/kenfdev/status/2127759097835729018
[reddit]: https://www.reddit.com/r/infinitary/
[issues]: https://github.com/infinitary-labs/infinitary-apps/issues
[issue-382]: https://github.com/infinitary-labs/infinitary-apps/issues/382
[issue-386]: https://github.com/infinitary-labs/infinitary-apps/issues/386
[issue-406]: https://github.com/infinitary-labs/infinitary-apps/issues/406
[issue-411]: https://github.com/infinitary-labs/infinitary-apps/issues/411
[issue-414]: https://github.com/infinitary-labs/infinitary-apps/issues/414
[issue-428]: https://github.com/infinitary-labs/infinitary-apps/issues/428
[issue-435]: https://github.com/infinitary-labs/infinitary-apps/issues/435
[issue-448]: https://github.com/infinitary-labs/infinitary-apps/issues/448
[issue-449]: https://github.com/infinitary-labs/infinitary-apps/issues/449
[issue-464]: https://github.com/infinitary-labs/infinitary-apps/issues/464
[issue-467]: https://github.com/infinitary-labs/infinitary-apps/issues/467
[firstmate]: https://github.com/kunchenguid/firstmate
[orca-release]: https://github.com/stablyai/orca/releases/tag/v1.4.290
[orca-overview]: https://orca.dev/docs
[orca-worktrees]: https://orca.dev/docs/model/worktrees
[orca-bots]: https://orca.dev/docs/bots
[orca-orchestration]: https://orca.dev/docs/cli/orchestration
[orca-diff]: https://orca.dev/docs/review/diff-viewer
[orca-agents]: https://orca.dev/docs/agents/supported
[orca-usage]: https://orca.dev/docs/agents/usage-tracking
[orca-remote]: https://orca.dev/docs/ways-to-run
[orca-mobile]: https://orca.dev/docs/mobile
[orca-bot-security]: https://orca.dev/docs/bots/security

- **Product and distribution:** [official site][site], [repository and license][repo], [GitHub metadata][repo-api], [Kun Chen's announcement][launch], [stable release][release], [alpha preview][alpha], [installers][downloads], [iPhone/iPad companion app][app-store].
- **Architecture and code:** [upstream architecture][architecture], [SQLite graph][graph], [coordinator][seat-code], [worker][crew-code], [worktree creation][workspace-code], [worktree pool][pool-code], [card evidence][evidence].
- **Models and spending:** [documented routing][routing], [engine][route-code], [decision models][decision], [Antigravity][antigravity], [local development orchestrator][local-model], [cost cap][usage].
- **Delivery and operations:** [care levels and gates][rigor], [forges][forge], [merge conditions in code][merge-code], [CI attestation][ci], [automation][automation], [scheduler transaction][scheduler-code], [devices][devices], [panels][panels], [runbooks][runbooks], [export and retention][retention].
- **Privacy:** [official policy][privacy], [vault threat model][secrets].
- **Feedback and comparison:** [Ken Fukuyama testimonial][ken], [official Reddit][reddit], [public tickets][issues], [#382 shell][issue-382], [#386 migration][issue-386], [#406 diff][issue-406], [#411 scope][issue-411], [#414 cost][issue-414], [#428 memory][issue-428], [#435 CODEOWNERS][issue-435], [#448 quota][issue-448], [#449 CI][issue-449], [#464 long card][issue-464], [#467 moved action][issue-467], [Firstmate][firstmate].
- **Orca comparison:** [release `v1.4.290`][orca-release], [workspace overview][orca-overview], [worktrees][orca-worktrees], [bots][orca-bots], [orchestration and workers][orca-orchestration], [diff viewer][orca-diff], [agents and permissions][orca-agents], [usage tracking][orca-usage], [execution modes][orca-remote], [mobile companion][orca-mobile], [bot security and data][orca-bot-security].

