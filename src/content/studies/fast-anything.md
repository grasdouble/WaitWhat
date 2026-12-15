---
sourceId: fast-anything
title: Fast Anything
description: Profile a command and verify optimizations with Fast Anything v3, in the original language or through a targeted port.
created: 2026-12-14T22:10:45Z
updated: 2026-12-14T22:16:27Z
primaryTheme: developer-tooling
secondaryThemes:
  - Profiling
  - Benchmarks
  - Coding agents
hashtags:
  - "#PerformanceEngineering"
  - "#Benchmarking"
  - "#DeveloperTools"
sourceFingerprint: be08dc035a2333b1e21477d86d7695c4f87f4d820ed8aa55bb54e5df0585fb0d
---

Fast Anything is a command-line tool for speeding up an existing program. Give it a representative command, such as `fast-anything scan -- node dist/report.js` to analyze report generation. Profiling shows where the program spends its time. Benchmarking answers a different question: after the change, does the **entire report** come out faster, with the same observable result and within the memory budget? Fast Anything combines these steps and produces a patch to review. Installing it alone does not speed up the program. [2][5]

The change can come from a built-in rewrite, the developer, or a coding agent. For example, the TypeScript invoicing demo replaces repeated lookups of authorized accounts with an index and reuses a currency formatter instead of recreating it. The program stays in TypeScript: the point is to do less work, not necessarily to switch languages. The agent is optional, and the change is applied only after an explicit decision. [2][4][5]

## Question and decision

Does Fast Anything offer enough value over a separately maintained profiler and benchmark to justify using it to choose and validate an optimization? The case studied is a measurable, reproducible CPU workload that runs as a command (reporting, batch processing, or data transformation), not a production service.

**Initial recommendation:** Try the CLI on a Node.js or Python command and start with an optimization in the original language. Keep a port only if the additional end-to-end gain justifies its compilation, distribution, and maintenance. The analysis below covers the `v3.0.0` documentation; no local trial was run.

## What v3 does

Trials run on working copies. `--native` keeps the original language, `--port` ranks possible porting targets, and `--auto` considers both. v3 is a rewrite: it is no longer limited to porting to Rust, and it delivers patches with `apply` and `undo` instead of v1's `enable` / `disable` pair. The npm package requires Node.js 24.14 or later and Git; prebuilt workers include macOS arm64 and Linux arm64 with glibc. The MCP server shares sessions with the CLI. [1][2]

```mermaid
flowchart TD
  Workload["Reproducible command and data"] --> Scan["scan: baseline measurement and profiling"]
  Scan --> Plan["plan: choose a strategy"]
  Plan --> Trial["go or prepare: modify a copy"]
  Trial --> Verify["verify: check the result and measure the cost"]
  Verify -->|Trial qualifies| Review["diff: human review"]
  Verify -->|Trial rejected or inconclusive| Report["Read the report without applying"]
  Review -->|Patch accepted| Apply["apply: modify the project"]
```

Documented trial workflow: `go` can chain modification and verification, but applying the patch remains an explicit step. [2]

## When should you use Fast Anything?

The right question is not “Is this a web application or a script?” but “Can I replay the work I care about with a command that terminates, representative inputs, and a verifiable result?” A generated file, stable output, or an explicit state check can serve as a reference. [2][3][5]

| Situation | Verdict | Example or alternative |
| --- | --- | --- |
| Report, CSV import, deduplication, or file conversion | **Suitable** if the batch is reproducible and the result is verifiable. | Replay the same batch of invoices and compare the generated file, total duration, and peak memory. [2][4] |
| Expensive library function called by a web application | **Suitable if the slow path can be isolated.** | Write a script that calls the serializer with representative data. The result tells you about this code path, not the latency of the entire site. [2][5] |
| Command in a language without a compatible profiler | **Usable with `--whole`.** | Compare two versions of a workload that generates a stable file. Without a suitable collector, the tool does not automatically locate the slow function. [2][3] |
| HTTP server, long-running worker, or watcher launched directly | **Unsuitable as-is**: the command must terminate. | For an end-to-end scenario, use a bounded test that starts the service, runs reproducible requests, then stops it. For throughput, p95 latency, or saturation under concurrency, prefer a dedicated load test. [2][5] |
| Workload that depends on a changing API, a production database, or unverified external effects | **Unsuitable as-is.** | Replay fixed responses or use a disposable database and check its final state. If the effect to preserve cannot be verified, the benchmark is not sufficient to validate the patch. [2][3] |
| Command is too short, or the gain is lost in startup, build, or machine noise | **Measurement not very useful as-is.** | Measure a larger representative batch or exclude compilation from timing if it is not part of the actual cost. If the signal remains too weak, do not conclude that there is a gain. [2][3][5] |

## What verification covers

| Documented mode | What it enables | Key limitation |
| --- | --- | --- |
| `replay` | For Python and JavaScript/TypeScript on Node.js with compatible probes: replays recorded calls and generated cases, comparing results and observed writes. | Agreement covers observed calls, inputs, and effects, not all possible behavior. |
| `profile` | Locates functions using a language profiler or custom collector, then verifies the whole command. | Identifying a hotspot does not enable replay; the verdict depends on the command's tests and observable results. |
| `workload` | `--whole` compares a command without function-level profiling, using stable output, declared files, or state checks. | A successful exit code alone is not enough; arbitrary external effects are not monitored. |

The effective level depends on the runtime and project: check `scan.level` and `scan.notes` rather than inferring coverage from the language list. Built-in generation recognizes specific patterns; most ports and optimizations outside those patterns need a human or an agent. [2][3]

The protocol alternates between the original, the candidate, and a second series of original runs to estimate noise. The lower bound of the 95% interval must exceed both the noise threshold and the configured minimum gain; peak memory is checked separately. If the median looks promising but the measurement lacks precision, the CLI can extend the trial from 7 to 21 measurements per series with the default settings. An `inconclusive` result does not allow the patch to be applied. [1][2]

**A working copy is not a sandbox.** The command, build scripts, tests, and editor run with the user's permissions. Sessions may retain sensitive arguments, output, and paths. Use disposable data, without real credentials or access to production services; using a configured agent can also send context to its provider. [2]

## Published results and scope

These measurements are from the upstream team, on Windows x64 with an Intel Core i5-10500, Node.js 26.14.0, and a `3.0.0-alpha.2` build. Durations include startup and producing the result, but not compilation, profiling, or tests. They were not reproduced for this study. [4]

| Measured workload | Before | After | Speedup and 95% interval |
| --- | ---: | ---: | ---: |
| Zod, large numeric enum schemas | 676.5 ms | 396.1 ms | 1.71× (1.68–1.74) |
| Vue, class and style normalization, manual patch | 363.4 ms | 322.0 ms | 1.13× (1.11–1.15) |
| TypeScript demo invoice report | 1,299 ms | 277 ms | 4.69× (3.73–6.00) |

Zod illustrates the benefit of an algorithmic change without porting: a `Set` avoids repeated lookups. Vue illustrates why the verdict matters: an automatically generated variant remained `inconclusive` despite passing 57 upstream tests, while a manual patch cleared the threshold. The demo report has 35.5% control noise; its ratio does not predict speedup on a different workload. These results neither compare languages nor measure the time saved by using the tool. [4]

## Trial to decide whether to adopt

1. Choose a small representative command, such as a TypeScript report that turns synthetic data into a stable file. Pin the Node.js version and declare the output and relevant tests. Separate compilation from execution if deployment does not include compilation in the measured path.
2. Check whether `scan` and `context` identify the same hotspot as a Node.js CPU profile. Submit a `--native` change and a deliberately incorrect variant that alters the output; the latter should be rejected. Record setup effort and the level of evidence actually obtained.
3. Compare the valid patch against the original using Fast Anything and then the independent benchmark, on the same batch and on a second representative batch. For this trial, require at least 5% time savings, a gain larger than the noise, and no more than 10% additional peak memory. Keep the tool only if its workflow reduces verification effort or provides useful evidence the existing benchmark does not.

If the project already has a profiler and benchmark that meet these needs, keep them unless the trial shows an additional benefit.

## Sources

Upstream sources accessed December 14, 2026:

1. [v3.0.0 release notes — rewrite, distribution, and command changes](https://github.com/EL4CTEO/fast-anything/releases/tag/v3.0.0)
2. [v3.0.0 CLI guide — configuration, verification, verdicts, and working-copy limitations](https://github.com/EL4CTEO/fast-anything/blob/v3.0.0/docs/cli.md)
3. [v3.0.0 language matrix — `replay`, `profile`, and `workload` levels](https://github.com/EL4CTEO/fast-anything/blob/v3.0.0/docs/languages.md)
4. [Upstream benchmarks — protocol, raw measurements, and inconclusive trials](https://github.com/EL4CTEO/fast-anything/blob/v3.0.0/docs/benchmarks.md)
5. [v3.0.0 TypeScript guide — representative commands and invoicing example](https://github.com/EL4CTEO/fast-anything/blob/v3.0.0/docs/typescript.md)

