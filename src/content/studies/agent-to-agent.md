---
sourceId: agent-to-agent
title: "Agent2Agent (A2A): Delegating tasks between agents"
description: Understand the Agent2Agent protocol, the lifecycle of a remote task, and when to choose it over MCP, a business API, or a local orchestrator.
created: 2026-12-14T15:19:52Z
updated: 2026-12-14T15:19:52Z
primaryTheme: ai-orchestration
secondaryThemes:
  - Agent interoperability
  - Protocols
hashtags:
  - "#A2A"
  - "#AIAgents"
  - "#Interoperability"
sourceFingerprint: 65af7ed730adf11657315a8bca794ebae62bce85551398fef86451b0062cf1ed
---

**Question:** When is it better to delegate an outcome to a remote agent than to give it access to tools or write an integration specific to its API?

**Conclusion:** A2A is worth trying when several independently deployed and maintained agents need to delegate tasks that the caller must be able to track. It standardizes the delegation contract, not how agents reason or how the overall workflow decides what to do. A single workflow controlled by one team, or a single well-defined business operation, usually does not justify an A2A layer.

This desk study is based on the [specification at tag v1.0.1][spec], which uses version `1.0` on the wire. The operation names below are from version 1.0; the 0.3 examples use `message/send` instead of `SendMessage` in JSON-RPC, among other differences. A2A is an open standard maintained by the [Agentic AI Foundation][aaif]. No interoperability tests were run for this study.

## What problem does A2A solve?

Without a common contract, the client must learn each agent's API: where to reach it, what work to assign it, how to track a run that takes several minutes, how to provide missing information, and where to retrieve the result. A model call does not answer these questions. A2A standardizes these exchanges at the boundary between two systems; the server keeps its prompts, memory, tools, and execution logic private. This separation can let the same client work with multiple agents, without guaranteeing that their results are interchangeable.

| Integration problem | What A2A provides | What still needs to be decided |
| --- | --- | --- |
| Identify an agent's capabilities and learn how to call it | An `Agent Card` describing capabilities, `Skills`, network interfaces, and authentication requirements | Where to find the card, whether the agent can be trusted, and whether its capabilities meet business needs |
| Track work that outlasts a single call | A `Task` with an identifier, states, and mechanisms for reading or receiving updates | Timeouts, retention, persistence across restarts, retry limits, deduplication, and cost |
| Request clarification, then resume the same task | An `input-required` state and a reply attached to the task | Who should answer, how to verify their authority, and what to do if they do not respond |
| Retrieve a usable result | `Artifacts` that can contain text, files, or structured data | Business schema, provenance, quality checks, access rights, and how long results remain available |

## How does it work?

**Discover.** The client is an application or agent; the A2A server exposes a remote agent. The client obtains its [card][discovery] from configuration, from a trusted catalog, or from `/.well-known/agent-card.json` on a known domain. The card describes capabilities such as tracking and supported content types. A2A does not standardize a global registry API, and an advertised `Skill` is neither proof of quality nor authorization. Both parties need a compatible version and binding: the [specification][spec] defines JSON-RPC 2.0, gRPC, and HTTP+JSON/REST, among others. Check which binding the server actually exposes; the existence of an SDK is not enough.

**Delegate.** The client sends a `Message` composed of `Parts` (for example, text, a file reference, or structured data). The server can reply directly with a `Message` or create a `Task`. The server-assigned `taskId` identifies a specific run; the `contextId` groups exchanges and potentially several tasks on that server. It is neither an authorization identifier nor memory shared among agents. A task can deliver one or more `Artifacts`, themselves composed of `Parts`.

```mermaid
sequenceDiagram
    participant C as Client agent
    participant S as Document analysis agent
    C->>S: Read the Agent Card on the known domain
    S-->>C: Document analysis Skill and A2A interface
    C->>S: SendMessage with the case file to analyze
    S-->>C: Task with taskId and contextId
    C->>S: GetTask with taskId
    S-->>C: Task input-required with a request for clarification
    C->>S: SendMessage with taskId, contextId, and clarification
    S-->>C: Updated Task
    C->>S: GetTask with taskId
    S-->>C: Task completed with a summary Artifact
```

*Illustrative scenario, not executed: a support agent delegates a summary and answers a request for clarification without creating a new task.*

**Track.** Choose a tracking mode based on the need: `GetTask` to poll for status; `SendStreamingMessage` or `SubscribeToTask` if the server advertises `streaming` and the client wants live progress; or a webhook if the server advertises `pushNotifications` and the client has a receiving endpoint. The [asynchronous operations guide][async] details these modes. A dropped stream does not cancel the work: read the status again with `GetTask`, then resubscribe if the task is still active and you need updates. `CancelTask` requests cancellation but does not guarantee it or roll back effects that have already occurred. `input-required` and `auth-required` are not terminal states; after `completed`, `failed`, `canceled`, or `rejected`, a correction request must start a new interaction, possibly under the same `contextId` ([task lifecycle][lifecycle]).

## When should you use it?

| Situation | First choice | Why |
| --- | --- | --- |
| A support assistant delegates case analysis to an agent from another team and needs to track progress and retrieve the result | **A2A** | The deployments are independent, and the client delegates an outcome without prescribing the steps of the analysis |
| A host must expose a search engine, a document store, or reusable business actions to its agent | **MCP** | The interface exposes tools, resources, or prompts; the host retains coordination ([MCP architecture][mcp]) |
| A service needs to read a status or calculate a price using a stable schema | **Business API / RPC** | A typed contract is enough; there is no need to add an `Agent Card` and a task lifecycle if the client does not need them |
| Several AI roles run in the same product, and one team controls ordering, retries, and validation | **Local orchestrator or workflow engine** | The main problem is coordinating steps and recovery, not negotiating an interface with an independent agent |

The two protocols can coexist: the assistant delegates the summary via **A2A**; the document analysis agent uses **MCP** to access its own store. The distinction is about responsibility, not whether there is a network stream or an interaction: MCP can also ask the client for clarification. See the [official comparison][comparison]. An existing asynchronous API may already cover the entire need; A2A becomes useful when the **same contract** must serve multiple independent integrations.

## What still needs to be designed?

- **Trust and permissions.** Start with agents allowed by configuration or by a catalog, authenticate each request according to the chosen profile, and authorize each action and data access on the server. Requirements advertised in the card do not supply credentials. An `auth-required` request never justifies putting a secret in message text. Use TLS and minimize the data you send; treat messages and artifacts as external inputs, not privileged instructions. See the [enterprise guide][security].
- **Reliability and control.** The orchestrator retains responsibility for agent selection, dependencies, budgets, quality thresholds, and human approvals. Define how to match a submission to its result if the initial response is lost; do not blindly retry actions with side effects. Log task and trace identifiers without copying sensitive documents. If webhooks are necessary, restrict destinations and authenticate notifications.
- **Business interoperability.** Agree on the `Artifacts` schema, domain codes, acceptance criteria, and size or latency limits. Two agents can accept the same `Message` and interpret the instructions differently. Test the business contract as well as the protocol, and verify optional capabilities in the SDK versions actually deployed ([official SDKs][sdk]).

## Trial before adoption

Choose one document analysis task with no side effects and use fictional data. Connect the same client to two A2A servers maintained or implemented separately; define a common summary schema and start with a configured card and `GetTask`, without webhooks or dynamic discovery. Compare against the simplest asynchronous HTTP API that meets the same need.

Check four cases: an expected summary; a clarification that resumes the same `taskId`; a client interruption *after* receiving the `taskId`, followed by reading the status again without resubmitting; and another account being denied access to the task. Measure how much integration code must change to switch servers, the end-to-end duration, and the share of deliverables that meet the schema and expected content. **Adopt if the second server connects without new tracking logic and both servers meet the business and operational criteria.** Otherwise, keep the simplest interface or fix the business contract first.

## Sources

Sources accessed December 14, 2026.

- [A2A specification at tag v1.0.1][spec]: objects, operations, bindings, and versioning.
- [Agent Discovery][discovery], [Life of a Task][lifecycle], and [Streaming & Asynchronous Operations][async].
- [A2A and MCP][comparison] and [MCP architecture, revision 2026-07-28][mcp].
- [Enterprise Features][security], [official SDKs][sdk], and [announcement of joining the Agentic AI Foundation][aaif].

[spec]: https://github.com/a2aproject/A2A/blob/v1.0.1/docs/specification.md
[discovery]: https://a2a-protocol.org/latest/topics/agent-discovery/
[lifecycle]: https://a2a-protocol.org/latest/topics/life-of-a-task/
[async]: https://a2a-protocol.org/latest/topics/streaming-and-async/
[comparison]: https://a2a-protocol.org/latest/topics/a2a-and-mcp/
[mcp]: https://modelcontextprotocol.io/specification/2026-07-28/architecture/index
[security]: https://a2a-protocol.org/latest/topics/enterprise-ready/
[sdk]: https://a2a-protocol.org/latest/sdk/
[aaif]: https://a2a-protocol.org/latest/blog/2026/08/27/a-new-chapter-for-a2a-joining-the-agentic-ai-foundation/

