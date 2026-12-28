---
sourceId: tanstack-source
title: TanStack Source
description: "Evaluation of TanStack Source in private beta: agentic forge, CI security, GitHub integration, costs, and maturity."
created: 2026-12-22T08:33:05Z
updated: 2026-12-22T08:33:05Z
primaryTheme: developer-tooling
secondaryThemes:
  - Git
  - AI coding agents
  - CI/CD security
hashtags:
  - "#TanStack"
  - "#AIAgents"
  - "#CICD"
sourceFingerprint: 74fa7b82037d2b852fc4b2f2f9e12946de71a2b8fe3f42a07028fd59742a012e
---

**Technical question.** Is TanStack Source mature and secure enough to try as an agent-oriented team forge, and should it be used on its own or alongside GitHub?

**Decision to inform.** Determine whether a limited pilot is worthwhile, which controls must come before importing a repository, and what evidence is missing before making it the reference forge.

**Initial recommendation: an isolated pilot if beta access is granted; do not migrate a production forge on the strength of the advertised guarantees alone.** The documentation describes an interesting architecture for permissions and secret separation, but the public pages consulted are the vendor's own. No service code, independent audit, or test result from this study makes it possible to verify that these properties actually hold in production. The private beta, reversibility, support, and service guarantees must be clarified before any sensitive repository is involved.

Documentation status as of December 22, 2026. The private beta was announced on December 17, 2026; access is through a waitlist and approval in groups [1]. This study is based on the public pages, not on a Source account or an actual run.

## Scope and advertised architecture

TanStack Source presents itself as a complete Git forge, not merely as an agent automation product. It offers Git repositories over HTTPS, issues and pull requests, review, CI, `src` (CLI), REST, MCP, built-in agents, bidirectional synchronization with GitHub, and private content management [1], [2]. `src` is presented as having commands similar to those of `gh`; however, the agent can act with the user's identity if the ordinary setup is used. For a narrower scope, the documentation describes limited tokens and agent sessions specific to a repository [1], [3].

```mermaid
flowchart LR
  Human[Person] -->|review, approve, merge| Forge[TanStack Source forge]
  Agent[Agent] -->|src, REST or MCP| Forge
  Forge -->|event and trust level| Plan[TypeScript workflow from the base branch]
  Plan -->|allowed permissions and egress| Job[CI job in a fresh VM]
  Job -->|request with placeholder| Broker[Forge: secret control and substitution]
  Broker -->|real value to the allowed host| Host[Allowed external service]
  Job -->|cache according to trust level| Cache[Cache isolated by branch / PR / protected]
  Forge <-->|sync of supported items| GitHub[GitHub]
```

*Flow described by Source's public pages; documentation-based diagram, not tested [1], [4], [5].*

## Checking the key promises

| Claim | Assessment | What the sources establish — and what they do not |
| --- | --- | --- |
| "Source is in private beta" | **Confirmed** | The official post dated December 17 describes a waitlist and admissions in small groups. Actual availability therefore remains controlled by the vendor [1]. |
| "No secret is present in the CI container" | **Documented by the vendor; not independently verified** | The documentation says that the job sees a placeholder and that the forge substitutes the value during a request to an allowed host. It also sets out `untrusted`, `trusted`, and `protected` levels, permissions bounded by level, and separate cache scopes [4]. This reduces exfiltration paths, but does not prove that no bypass exists in the service, the broker, the audit, or the configuration. `egress` permissions and secret destinations still have to be configured and tested. |
| "Forks cannot contaminate trusted caches" | **Documented; to be validated in a pilot** | According to the documentation, an `untrusted` run writes to its PR cache and cannot write to the one read by a `trusted` or `protected` run. The dependency cache is also described as having separate disks for untrusted and protected runs [4]. The policy separation is precise on paper; its implementation and edge cases must be tested. |
| "Strangers cannot reach agents unfiltered" | **Partially supported** | The post and the documentation describe moderation of new issues and PRs: spam rejected, prompt injection and ambiguous text held for review [1], [2]. A model-based filter can produce false positives and false negatives; the sources consulted provide no measured error rate, no evaluation set, and no guarantee that all indirect inputs are covered. Keep human approval and do not treat filtering as a sufficient security boundary. |
| "CI is almost twice as fast" | **Not independently confirmed** | TanStack publishes a duration and price comparison for a few runners, along with cache features [1]. The page consulted does not provide a reproducible benchmark covering varied projects, workloads, and configurations. Do not extrapolate the figure to a team's CI; measure your own workflows and include the costs of cache, runners, and migrations. |
| "GitHub can stay in place during the trial" | **Documented; coverage to be verified** | Source describes bidirectional synchronization of repositories, issues, PRs, and comments, and a gradual migration [1], [6]. This does not by itself establish general feature parity, a lossless return, or conflict-free resolution of all events. Verify precisely which objects and workflows serve as the source of truth. |
| "Pricing is predictable" | **Partially verifiable** | As of December 22, 2026, the pricing page lists Team at USD 29 per seat per month, 4,000 CI minutes, and USD 8 of AI credits per seat; additional minutes, storage, AI, and third-party runners can add costs [7]. The page is not enough to estimate a real bill without measuring consumption, agent concurrency, and storage needs. |

The security need is not theoretical: the TanStack postmortem attributes the publication of 84 malicious npm versions in May 2026 to a chain that included checking out fork code from `pull_request_target`, poisoning a shared cache, and extracting an OIDC token from a runner [8]. This is an incident reported by the vendor itself, not independent proof that Source now prevents every equivalent chain. GitHub also documents the risks of `pull_request_target` with untrusted code, the importance of minimal permissions, and the limits of self-hosted runners [9]. Observed configurations and results should be compared, rather than setting a commercial promise against a general description of GitHub.

## Plausible strengths and risks to resolve

| Area | Potential benefit | Concrete limitation or risk |
| --- | --- | --- |
| Agentic flow | CLI, REST, and MCP access; dedicated tokens; streamed waiting for changes; built-in agent sessions and workflows [1], [3]. | The setup can connect an agent as the user and inherit their access. A dedicated per-repository token with minimal permissions is preferable. The behavior of installed agents, the data they send to model providers, and effective revocation remain to be tested. |
| CI security | Trust levels defined by events, base workflows used for PR permissions, secrets substituted by the forge, and caches separated by level [4]. | The guarantees rest on a closed platform and its brokering services. No independent evidence was consulted; verify job isolation, network filtering, transformed secrets, logs, and abuse scenarios before entrusting it with credentials. |
| Ecosystem and migration | Standard Git over HTTPS, conversion of GitHub Actions workflows, GitHub sync, and the option of starting with a single repository [1], [6]. | The TypeScript conversion and the sync may change semantics or omit integrations. Inventory actions, environments, rules, hooks, LFS, artifacts, webhooks, and external checks. Plan a testable return to GitHub. |
| Review and accountability | Agents can summarize, audit, and help fix, but the documentation reserves approval and merging for people [1]. | An agent's results remain suggestions; do not turn them into blocking checks without measuring false negatives, false positives, and effects on human review. |
| Maturity and dependency | The public catalog and documentation are already extensive, and the product is used by TanStack for its own repositories according to the announcement [1], [2]. | Recent private beta: access and product changes are under the vendor's control. The pages consulted do not make it possible to establish contractual availability, support, restoration, full export, retention, data residency, or an SLA. Request these before any critical use. |
| Cost | Plans bundling CI, AI credits, cache, and agentic tools [7]. | The included AI credits do not replace the total cost of models; agent jobs consume compute. Custom machines, runners, storage, and overages change the cost. Compare against observed usage, not the vendor's comparison tables. |

## Minimal trial that could change the recommendation

**Precondition:** obtain beta access and confirm that the confidentiality terms are suitable. Do not import secrets, client code, or a production repository for the first trial.

1. Create a disposable organization and repository with a test workflow that has no real credentials. Install `src`; compare the rights of an agent connected as the user, a reduced-scope token, and a `src agent start` session. Verify revocation, cross-repo access, and that the agent cannot approve or merge.
2. Test the three CI levels on a demo repository: a PR from a fork, a PR from an authorized member, then a protected branch. Attempt to access secrets, the write token, caches, and unauthorized hosts. Use only disposable canary values and controlled endpoints; examine the audits and logs after each trial. Confirm that an untrusted run can neither receive a real secret nor write to a cache consumed by a protected run.
3. Convert a single representative GitHub Actions workflow and compare its triggers, permissions, artifacts, caches, third-party actions, concurrency, and end-to-end time with the original workflow. Evaluate the results over several runs, not a single pass.
4. Enable the sync with a test GitHub repository. Verify the direction of each supported event, conflicts, author identity, checks, releases, and recovery after an interruption. Trigger a return to GitHub and verify that no necessary history or artifact is missing.
5. Calculate the cost of a representative month from CI minutes, agent jobs, storage, credits, and external runners. Ask the provider for written answers on data, retention, export, incident recovery, support, and SLA.

**Criteria for continuing:** agent rights that are genuinely limited and revocable; separation of secrets and caches demonstrated by the canary tests; workflows migrated without any regression in controls; synchronization and return understood; costs, retention, and support compatible with the risk. If the beta does not make it possible to verify a security or reversibility property, keep GitHub as the source of truth and limit the trial to non-sensitive repositories.

## Conclusion

TanStack Source explicitly targets teams that entrust part of their development to agents, and offers a forge broad enough to cover repositories, review, CI, and automations. The trust levels, substituted secrets, and separate caches are the most distinctive technical elements in the documentation. They are also the most critical points not to regard as proven by the provider's documentation alone.

The reasonable decision today is **a low-risk pilot, not a general migration**. The private beta and the absence of direct validation rule out any conclusion of production maturity or security. Practical validation of controls, portability, and cost could justify an extension; limited access, an incomplete export, or insufficient security evidence should keep GitHub as the primary forge.

## Sources

Sources consulted on December 22, 2026.

1. [TanStack — TanStack Source Is in Private Beta](https://tanstack.com/blog/tanstack-source-private-beta)
2. [TanStack Source — Documentation and how the forge works](https://source.tanstack.com/docs)
3. [TanStack Source — Set up your coding agent](https://source.tanstack.com/docs/agent-setup) and [Let your agent ask for a token](https://source.tanstack.com/docs/tokens-agent-request)
4. [TanStack Source — Trust levels and secrets](https://source.tanstack.com/docs/ci/trust-and-secrets)
5. [TanStack Source — Run Source jobs on your machines](https://source.tanstack.com/docs/ci/runner-contract)
6. [TanStack Source — Sync with GitHub](https://source.tanstack.com/docs/github-sync) and [Switch from GitHub](https://source.tanstack.com/docs/switch-from-github)
7. [TanStack Source — Plans & pricing](https://source.tanstack.com/pricing)
8. [TanStack — Postmortem: TanStack npm supply-chain compromise](https://tanstack.com/blog/npm-supply-chain-compromise-postmortem)
9. [GitHub — Secure use reference](https://docs.github.com/en/actions/reference/security/secure-use)
