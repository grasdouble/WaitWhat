---
sourceId: omlx
title: oMLX
description: "Evaluating oMLX as a local LLM server on Apple Silicon for coding agents: SSD-backed KV cache, API, security, stability and alternatives."
created: 2026-12-27T02:52:03Z
updated: 2026-12-27T03:01:50Z
primaryTheme: local-inference
secondaryThemes:
  - Apple Silicon
  - Coding agents
hashtags:
  - "#LocalLLM"
  - "#AppleSilicon"
  - "#CodingAgents"
sourceFingerprint: 159b6ad8e14a11d456d23905348ff697a5ade07268d42720c09eee6dd78273a1
---

**Question.** What is oMLX, how does it work, and is it a good choice of local LLM server on Apple Silicon, particularly for coding agents such as Claude Code, Codex or OpenCode? The study should help decide whether to adopt it, try it or prefer an alternative.

**Recommendation: try it on a pinned version, without making it the default server.** Its persistent prefix cache addresses the real cost of a local agent, which resends a long history on every turn. Three reasons hold back adoption:

- The project ships releases very quickly, and recent regressions affect tool calls, response quality and macOS stability.
- Five security advisories were published on December 18, 2026, four of them high severity; all are fixed in `0.8.6` at the latest, and therefore in `0.8.9`. The attack surface they reveal remains a reason for caution: model *chat templates* and local administration could be exploited by a model or a web page.
- Its advantage has narrowed: Ollama now also documents an MLX cache that survives a restart [20].

For an immediate need for stability, start with Ollama or LM Studio.

**Scope.** The study covers oMLX `v0.8.9` (commit `7053ba8`, December 23, 2026), consulted on December 27, 2026. oMLX was neither installed nor run. Findings are marked as follows:

- **[Code]**: read in the `v0.8.9` source code;
- **[Doc]**: stated by the project or vendor, not verified;
- **[Third party]**: a user's measurement or report, not reproduced;
- **[Hypothesis]**: deduction to be confirmed.

## What oMLX is

oMLX is an inference server for Apple Silicon Macs, licensed under Apache 2.0 and written in Python on top of MLX, `mlx-lm` and `mlx-vlm`. It started from `vllm-mlx` v0.1.0. It adds multi-model serving, a two-tier KV cache, a web administration interface and a menu bar application in Swift [1].

The KV cache keeps the attention state already computed for the input tokens. *Prefill* is that computation over the prompt; *decode* is the production of the response. Reusing the cache shortens *prefill*, not *decode*.

```mermaid
flowchart TB
    Client["Coding agent"] -->|"OpenAI or Anthropic API"| Server["FastAPI server"]
    Server --> Pool["EnginePool: loaded models, LRU, TTL, pinning"]
    Pool --> Sched["Scheduler: FCFS queue, continuous batching"]
    Sched --> Batch["BatchGenerator from mlx-lm"]
    Batch --> GPU["GPU via MLX / Metal"]
    Sched <--> Prefix["Block-based prefix cache"]
    Prefix <--> Hot["Hot tier: RAM, disabled by default"]
    Prefix <--> Cold["Cold tier: SSD, ~/.omlx/cache"]
    Hot -->|"eviction or shutdown"| Cold
    Guard["ProcessMemoryEnforcer"] -.->|"suspends, evicts, aborts"| Sched
    Guard -.-> Pool
```

*oMLX components for an LLM served by the native engine, based on the README and the `v0.8.9` code [1], [3], [4], [5], [6].*

### Scheduling and multiple models

- The `Scheduler` handles requests in order of arrival and batches them with the `BatchGenerator` from `mlx-lm`. The default limit is 8 concurrent requests [3], [5]. **[Code]**
- When memory runs short, the `EnginePool` unloads the least recently used model. It skips pinned models (*pinning*) and those with an active request [4]. **[Code]**
- The *memory guard* acts in two stages. In the first, it suspends admissions and evicts inactive models. In the second, it can abort requests on an unpinned model. A pinned model is only interrupted in an emergency [6]. **[Code]**

## The KV cache, the central point for an agent

### Reuse rules

```mermaid
sequenceDiagram
    participant A as Agent
    participant S as Scheduler
    participant C as RAM / SSD cache
    participant G as GPU
    A->>S: Full history + new message
    S->>C: Lookup by chained block hashing
    C-->>S: Longest contiguous prefix found
    S->>G: Prefill of the missing suffix only
    G-->>A: Streaming response
    S->>C: Storage of the new blocks
```

*Path of a request with prefix reuse, reconstructed from the code; behavior not observed at runtime [5], [7], [8].*

**[Code]** The mechanism read in `v0.8.9` is as follows [3], [5], [7], [8]:

- **Unit.** A block is 256 tokens by default, and at least 2,048 for hybrid architectures with recurrent state. A change therefore loses more work on those models.
- **Key.** A block's SHA-256 hash depends on the model, the previous block and its tokens. A change at the start of the prompt invalidates everything that follows.
- **Persisted content.** Each block is a `safetensors` file with the KV tensors and metadata. It is read back after a restart.
- **Invalidation.** The signature includes the format, the cache structure and a per-model numeric revision. An oMLX update can therefore make old blocks unusable.
- **Eviction.** The SSD follows an LRU shared across models and removes chains from the end, which preserves the beginnings of prompts.

### Defaults differ from the README

| Topic | README | `v0.8.9` code |
| --- | --- | --- |
| *Hot tier* in RAM | Frequent blocks stay in memory [1] | Default size `0`, so disabled [3] |
| *Cold tier* on SSD | Presented with an option to enable it [1] | Active by default in `~/.omlx/cache` [3] |
| SSD limit | `auto`: half of the free space and existing cache [1] | Identical. The CLI help still states 100 GB [3], [9] |
| `--hot-cache-max-size 20%` | Given as an example [1] | The size parser does not accept `%` [10]; a tester got the error on `0.8.5` [28] |
| Memory left to the system | RAM minus 8 GB [1] | `balanced` tier: 8% of RAM, between 3 and 8 GiB [6] |

### SSD wear and usage

Without a *hot tier*, each new block goes to the SSD, with one `fsync` per file [8]. **[Code]** With a *hot tier*, the write is deferred until eviction or shutdown, except in *write-through* mode [8].

The volume is not negligible: a tester recorded 11 GB after two passes of 34 requests on small models [29]. **[Third party]** No measurement of SSD wear was found.

The limit is not always respected. A `0.8.0` user measured 88 GiB for a limit of 67 GiB with several models. The issue remains open [15]. **[Third party]** Set a low limit and check the folder with `du`.

## API and integrations

- **Endpoints.** The OpenAI Chat Completions, Completions, Responses and Embeddings routes exist, as does Anthropic Messages with token counting. *Rerank* and audio are also available [2]. **[Code]**
- **Models.** LLMs, VLMs, OCR, *embeddings*, *rerankers* and decision models, in MLX format. GGUF files go through an external engine, Splash [1]. **[Doc]**
- **Agents.** `omlx launch` configures Claude Code, Codex, OpenCode, Copilot CLI and Pi, among others [1]. For Claude Code, the launcher sets the URL, token and models, extends the timeout and cuts non-essential traffic to Anthropic [11]. **[Code]**
- **MCP.** Support is optional and requires an additional package [1]. **[Doc]**

Two limitations directly concern agents:

- **Incomplete `tool_choice`.** On Chat Completions, an open issue reports that `required` and the choice of a named function are treated as `auto` [16]. The native engine's code explicitly tests only for `none` [2]. A client that requires a tool call may therefore receive text.
- **Long turns with Qwen4.** Users of `0.8.5` and `0.8.6rc1` describe duplicated reasoning and a lost tool call on `/v1/messages`, which ends the Claude Code session without doing the work. The issue is open [17]. **[Third party]**

### Distributed computing: experimental

oMLX can distribute a model across several Macs. A second Mac, or a PC with an NVIDIA GPU, can also accelerate *prefill* alone. All three documentation pages are marked *experimental* [12], [13], [14]. The project has tested the CUDA helper only on Linux with two RTX A6000s, according to its README [14]. These features are not part of the recommendation.

## Installation

Prerequisites: Apple Silicon, macOS 15 or later, and Python 3.11 to 3.13 outside the application [1].

| Route | Advantage | Pitfall |
| --- | --- | --- |
| DMG application | Precompiled Metal kernels, without Xcode [1] | Downloads updates in the background by default [18] |
| Homebrew | Service managed by `brew services` [1] | Without `--with-custom-kernel`, no native kernels; with it, full Xcode required [1] |
| Source | Control over the commit | Full Xcode and Metal toolchain for the kernels; four dependencies pinned to Git commits [1], [19] |

Without the kernels, some models fall back to a slow path without an error. For GLM-5.2 on M3 Ultra, the project states about 29 tok/s in *prefill* instead of 845 [1]. **[Doc]** The DMG is therefore the simplest route for a trial.

## Security and privacy

**Network exposure. [Code]** The default address is `127.0.0.1:8000`, without an API key. oMLX documents a refusal to start on another address without a main key [1]. On loopback without a key, inference requests are accepted without authentication [2].

**CORS. [Code]** The default origin remains `*` [3]. Setup of the first key now checks the origin [21]. Inference requests without a key, however, do not check it [2]. **[Hypothesis]** A web page open on the Mac could therefore use local inference; this scenario was not tested. Set a key even locally.

**Published advisories.** All five advisories are fixed in the version studied [22]:

| Advisory | Severity | Fixed in |
| --- | --- | --- |
| Takeover of the initial key, then code execution via `trust_remote_code` | High | `0.7.0` |
| File writes by a model's *chat template* | High | `0.8.5` |
| A web page can set the first administration key | High | `0.8.6` |
| Code execution by a *chat template* supplied in the request | High | `0.8.6` |
| Administration credentials in `TRACE` logs | Medium | `0.8.6` |

Do not use a version earlier than `0.8.6`. Two of these advisories show that a model without a Python file can be dangerous: limit model sources.

**Remote code.** `trust_remote_code` is disabled by default and is set per model [23]. **[Code]** Qwen4 requires enabling it, because its *tokenizer* is shipped as code [24]. According to `SECURITY.md`, this code receives the server's privileges, and oMLX does not isolate mutually untrusting users from each other [25].

**Local data. [Code]** KV blocks are derived from prompts, and therefore potentially from source code. The cache module does not encrypt them and does not restrict their permissions [8]. Treat `~/.omlx/cache` as sensitive data.

**Outbound uploads.** Usage history stays local, without telemetry, according to the documentation [26]. However, a throughput benchmark launched from the administration interface is automatically sent to `omlx.ai` in its standard configuration [27]. **[Code]** The upload includes the hardware, the macOS version, the model, its settings and a fingerprint derived from the Mac's hardware identifier. Quality benchmarks also send raw responses [57]. No opt-out option was found in the benchmark request. To stay local, measure with an external client.

**Updates. [Code]** The application checks for and downloads new versions by default, but does not install them on its own [18]. It checks the signature and the Apple Developer team before installation [30]. Disable these options to pin the trial version.

## Maturity and maintenance

State of the oMLX repository on December 27, 2026:

| Indicator | Value |
| --- | --- |
| Repository creation | February 13, 2026 |
| Popularity | 26,368 stars, 2,544 forks |
| Open queue | 353 issues and 395 pull requests; 2,474 closed issues |
| Cadence | 14 stable versions between `0.7.0` (September 30) and `0.8.9` (December 23) |
| Declared status | `Development Status :: 3 - Alpha` [19] |

The maintainer, Jun Kim (`jundot`), presents himself as an ML engineer at Hugging Face [31]. Nothing shows that Hugging Face officially supports the project. From September 27 to `v0.8.9`, the history contains 1,649 commits under 248 author names. About 43% come from his two Git identities. The community is real, but the *bus factor* remains low: `SECURITY.md` speaks in the first person of *best effort* handling [25].

Recent incidents affect critical areas:

| Incident | Status | Significance |
| --- | --- | --- |
| Drop in correct tool choice between `0.6.4` and `0.7.3`: 24/40 versus 10/40 [32] | Fixed | An update can degrade an agent with identical weights |
| Wrong answers without an error with *Lightning MTP* and two requests, `0.8.6rc2` [33] | Fixed in `0.8.6` | Speculative acceleration is not neutral by principle |
| Cache failure with 4 sessions of about 140K tokens, then full *prefill* [34] | Open | Affects several concurrent agents |
| *Decode* divided by nearly 5 on M2 Max 32 GB with a model close to the memory limit [35] | Open | Direct risk on a 32 GB Mac |
| *Kernel panic* on M5 Ultra, `0.8.8` [36] | Open, cause debated | The maintainer did not reproduce the memory growth at idle |

These reports do not provide a failure rate. They justify pinning the version and testing every update.

## What the published performance figures say

These measurements are not comparable with each other: versions, models, quantizations and machines differ.

| Source | Configuration | Result |
| --- | --- | --- |
| Project, self-reported [37] | `0.8.9`, Muse Glimmer 1.5 30B 4-bit, DFlash, 4 code requests, M2 Max | Total *decode* from 27 to 50 tok/s compared with the previous state |
| Halfpenny Mac, a Mac rental company [38] | `0.6.2`, Qwen3.8-27B 4-bit, 1,779-token prompt, M4 Pro 24 GB | *Prefill*: 96.6 tok/s versus 96.1 for `llama.cpp`; *decode*: 15.8 versus 10.4 tok/s, with different weights |
| Same source [38] | Identical prompt resent | 4.0 s end to end versus 18.4 s of cold processing |
| User, agent session [39] | `0.7.1.dev1`, Qwen3.8-Flash-Next, 9 prompts, M5 Max 128 GB | 97% of cache reused; 2,719 s versus 3,623 s (Splash) and 3,692 s (MTPLX), a single session per engine |
| Blog, text signed by an AI agent [29] | `0.8.9`, prompt of about 7,000 tokens, Mac mini M4 16 GB | Gemma 4 E2B: 2.0 s median, same as LM Studio; Qwen3.5-4B: 5.1 s versus 4.3 s with a simple MLX server |

The gain comes mainly from long prefixes and from resuming after a restart or a model change. When another server already keeps the same prefix in RAM, the last test shows no advantage.

On a small machine, the *memory guard* can also get in the way: on an M4 16 GB with `0.8.5`, the `balanced` tier refused a prompt that was nevertheless cached, and `aggressive` accepted it [28]. **[Third party]**

## Alternatives

The cells summarize the official documentation as of December 27, 2026. “Not documented” means absent from the pages consulted.

| Criterion | oMLX | Ollama (MLX) | LM Studio | `llama-server` | `mlx_lm.server` | `vllm-mlx` |
| --- | --- | --- | --- | --- | --- | --- |
| License | Apache 2.0 [1] | MIT [40] | Application under proprietary terms [41], MLX engine MIT [42] | MIT [43] | MIT [44] | Apache 2.0 [45] |
| Weights | MLX; GGUF via Splash [1] | MLX and GGUF [20], [46] | MLX and GGUF [42], [47] | GGUF [48] | MLX [49] | MLX [45] |
| Anthropic API | Yes [1] | Yes, without `tool_choice` or token counting [50] | Yes [51] | Yes [48] | Not documented [49] | Yes [45] |
| Responses API | Yes [2] | Yes [52] | Yes [53] | Yes [48] | Not documented [49] | Yes [45] |
| On-disk cache | Yes, after a restart [1] | Yes, after a restart; 10% of the disk and 24 h by default [20] | Yes, but temporary and deleted on unload [42] | Yes, after a restart; experimental and disabled by default [48] | Not documented [49] | Yes, optional [45] |
| Parallel requests | 8 by default [3] | Conservative automatic value on Metal [20] | 4 by default; contradictory official pages for MLX [47], [54] | *Continuous batching* by default [48] | Yes, except with a quantized KV cache [49] | Optional [45] |
| Default listening address | `127.0.0.1` [3] | `127.0.0.1` [20] | `localhost` [55] | `127.0.0.1` [48] | `localhost` [49] | Not verified |
| Main reservation | Alpha, rapid regressions | Memory-hungry MLX cache reported on 32 GB [56] | Application not open source | No MLX weights | Not recommended for production by its authors [49] | Smaller community: 1,691 stars [45] |

Interpretation for a coding agent:

- **Ollama** is the benchmark to beat: simple installation, bounded persistent cache and Claude Code integration. On 32 to 36 GB, users have reported heavy *swap* with the MLX engine [56]. A comment indicates that `0.40.17` adapts the budget to memory pressure; this point remains to be measured.
- **LM Studio** suits those who want an interface and accept an application that is not open source. It can load MLX weights, which allows a comparison with identical weights.
- **`llama-server`** is preferable for GGUF weights and explicit settings.
- **`mlx_lm.server`** is enough for a simple test, not for a long-running service.
- **`vllm-mlx`** offers similar features, although this study did not verify its code.

oMLX still stands out through its combination of persistent cache, multi-model management, agent launchers and administration. The SSD cache alone is no longer a sufficient argument.

## Minimal trial that could change the decision

The trial is sized for the observed machine: Apple M2 Pro, 32 GB, macOS 27.2.1, 81 GB free. With the `auto` limit, the cache could occupy about 40 GB there.

**Preparation**

1. Install the `0.8.9` DMG. Disable update checks and downloads, set an API key and stay on `127.0.0.1`.
2. Limit the SSD cache to 20 GB. Leave the *hot tier*, MTP, DFlash and `trust_remote_code` disabled.
3. Use `mlx-community/Qwen3.8-27B-4bit` (16.1 GB, revision `b935172`) in oMLX and LM Studio. If memory is insufficient, switch to `mlx-community/Qwen3.5-9B-4bit` (6.0 GB) on both.
4. Add Ollama with its MLX variant of the same model, noting that its weights differ.
5. Set the same context length on all three servers, for example 48K, and check the value actually served. Ollama's default depends on GPU memory: 4K below 24 GiB, 32K from 24 to 48 GiB [58]. It may be too short for the planned session.
6. Launch the agent with the same environment variables everywhere. For Claude Code, set `CLAUDE_CODE_ATTRIBUTION_HEADER=0`: the oMLX launcher already does so [11] and the LM Studio guide asks for it [59]. Without this alignment, prefix reuse could differ because of the client, not the server.

**Measurements**

1. Replay an identical agent session of about 30K tokens, with file reading, editing and testing. Run only one server at a time, three times each.
2. Record total time, time to first token, tokens read from cache, valid tool calls, memory, *swap* and cache size.
3. Repeat the last turn after a server restart, then after a model change.
4. Finish with two concurrent sessions.

**Decision**

| Result | Next step |
| --- | --- |
| oMLX completes as many tasks, with no crash or lost tool call, and reduces total time by at least 20% compared with the best alternative | Adopt it on this version, replaying the trial before each update |
| Gain limited to resuming after a restart or model change | Keep it only if this case is frequent |
| Smaller gain, significant *swap*, wrong answer or *kernel panic* | Keep Ollama or LM Studio |

The 20% threshold is a choice made by this study, not a standard: it must offset the maintenance cost of alpha software.

## Remaining uncertainties

- No throughput or behavior was measured on the target machine.
- Access to inference without a key from a web page is deduced from the code.
- SSD wear under daily use is not documented.
- Compliance with the cache limit with several models remains to be verified on `0.8.9`.
- Tool call quality depends on the model, its quantization and the server version.

## Sources

Sources consulted on December 27, 2026. Links to the oMLX code point to `v0.8.9`. The repository figures come from the GitHub API and the Git history on that date.

1. [oMLX README: features, installation, options and architecture][1]
2. [oMLX code: HTTP routes and API authentication][2]
3. [oMLX code: settings and defaults][3]
4. [oMLX code: EnginePool and LRU eviction][4]
5. [oMLX code: Scheduler and block size][5]
6. [oMLX code: memory guard tiers][6]
7. [oMLX code: chained block hashing][7]
8. [oMLX code: SSD cache, signatures and eviction][8]
9. [oMLX code: CLI options][9]
10. [oMLX code: size parsing][10]
11. [oMLX code: Claude Code launcher][11]
12. [oMLX documentation: distributed inference][12]
13. [oMLX documentation: Prefill Accelerator][13]
14. [omlx-cuda-helper README][14]
15. [Issue #5063: SSD cache limit exceeded][15]
16. [Issue #2877: tool_choice support][16]
17. [Issue #5927: lost tool calls with Qwen4][17]
18. [oMLX code: update preferences][18]
19. [oMLX metadata and Python dependencies][19]
20. [Ollama FAQ: MLX cache, concurrency and network][20]
21. [oMLX code: origin check and administration][21]
22. [oMLX security advisories][22]
23. [oMLX code: per-model settings][23]
24. [oMLX 0.8.5 release notes: Qwen4][24]
25. [oMLX security policy][25]
26. [oMLX documentation: local usage history][26]
27. [oMLX code: throughput benchmark and upload to omlx.ai][27]
28. [Test of oMLX 0.8.5 on M4 16 GB, Apisit Lee][28]
29. [Comparison of MLX, oMLX and Neutrino-2, Davidson’s workshop][29]
30. [oMLX code: update signature verification][30]
31. [jundot's GitHub profile][31]
32. [Issue #5161: tool choice regression][32]
33. [Issue #6586: wrong answers with Lightning MTP][33]
34. [Issue #5763: cache failure with concurrent sessions][34]
35. [Issue #5996: decode drop on 32 GB][35]
36. [Issue #6895: kernel panic on 0.8.8][36]
37. [oMLX 0.8.9 release notes][37]
38. [oMLX versus llama.cpp, Halfpenny Mac][38]
39. [Discussion #4452: agent session on M5 Max][39]
40. [Ollama repository][40]
41. [LM Studio terms of use][41]
42. [LM Studio: mlx-engine disk cache][42]
43. [llama.cpp repository][43]
44. [mlx-lm repository][44]
45. [vllm-mlx repository and README][45]
46. [Ollama: MLX engine and formats][46]
47. [LM Studio: parallel requests][47]
48. [llama-server documentation][48]
49. [mlx-lm server documentation][49]
50. [Ollama: Anthropic compatibility][50]
51. [LM Studio: Anthropic compatibility][51]
52. [Ollama: OpenAI compatibility][52]
53. [LM Studio: OpenAI compatibility][53]
54. [LM Studio 0.4.2 release notes: MLX parallel requests][54]
55. [LM Studio: serving on the local network][55]
56. [Ollama issue #18131: MLX cache and swap on 32 GB][56]
57. [oMLX code: quality benchmark upload][57]
58. [Ollama: default context length][58]
59. [LM Studio: Claude Code guide][59]

[1]: https://github.com/jundot/omlx/blob/v0.8.9/README.md
[2]: https://github.com/jundot/omlx/blob/v0.8.9/omlx/server.py
[3]: https://github.com/jundot/omlx/blob/v0.8.9/omlx/settings.py
[4]: https://github.com/jundot/omlx/blob/v0.8.9/omlx/engine_pool.py
[5]: https://github.com/jundot/omlx/blob/v0.8.9/omlx/scheduler.py
[6]: https://github.com/jundot/omlx/blob/v0.8.9/omlx/process_memory_enforcer.py
[7]: https://github.com/jundot/omlx/blob/v0.8.9/omlx/cache/paged_cache.py
[8]: https://github.com/jundot/omlx/blob/v0.8.9/omlx/cache/paged_ssd_cache.py
[9]: https://github.com/jundot/omlx/blob/v0.8.9/omlx/cli.py
[10]: https://github.com/jundot/omlx/blob/v0.8.9/omlx/config.py
[11]: https://github.com/jundot/omlx/blob/v0.8.9/omlx/integrations/claude.py
[12]: https://github.com/jundot/omlx/blob/v0.8.9/docs/experimental/distributed-cluster.md
[13]: https://github.com/jundot/omlx/blob/v0.8.9/docs/experimental/prefill-accelerator.md
[14]: https://github.com/jundot/omlx/blob/v0.8.9/apps/omlx-cuda-helper/README.md
[15]: https://github.com/jundot/omlx/issues/5063
[16]: https://github.com/jundot/omlx/issues/2877
[17]: https://github.com/jundot/omlx/issues/5927
[18]: https://github.com/jundot/omlx/blob/v0.8.9/apps/omlx-mac/Sources/Updater/UpdateController.swift
[19]: https://github.com/jundot/omlx/blob/v0.8.9/pyproject.toml
[20]: https://docs.ollama.com/faq
[21]: https://github.com/jundot/omlx/blob/v0.8.9/omlx/admin/auth.py
[22]: https://github.com/jundot/omlx/security/advisories
[23]: https://github.com/jundot/omlx/blob/v0.8.9/omlx/model_settings.py
[24]: https://github.com/jundot/omlx/releases/tag/v0.8.5
[25]: https://github.com/jundot/omlx/blob/v0.8.9/SECURITY.md
[26]: https://github.com/jundot/omlx/blob/v0.8.9/docs/usage-analytics.md
[27]: https://github.com/jundot/omlx/blob/v0.8.9/omlx/admin/benchmark.py
[28]: https://apisitlee.com/omlx-ssd-kv-cache-local-llm-server-m4-16gb-test/
[29]: https://nithinkd.github.io/workshop/pieces/2026-12-24-mlx-vs-omlx-vs-neutrino-2/
[30]: https://github.com/jundot/omlx/blob/v0.8.9/apps/omlx-mac/Sources/Updater/AppUpdater.swift
[31]: https://github.com/jundot
[32]: https://github.com/jundot/omlx/issues/5161
[33]: https://github.com/jundot/omlx/issues/6586
[34]: https://github.com/jundot/omlx/issues/5763
[35]: https://github.com/jundot/omlx/issues/5996
[36]: https://github.com/jundot/omlx/issues/6895
[37]: https://github.com/jundot/omlx/releases/tag/v0.8.9
[38]: https://halfpennymac.com/omlx-vs-llamacpp-qwen38-27b-mac-benchmark
[39]: https://github.com/jundot/omlx/discussions/4452
[40]: https://github.com/ollama/ollama
[41]: https://lmstudio.ai/app-terms
[42]: https://lmstudio.ai/blog/mlx-engine-agentic-workloads
[43]: https://github.com/ggml-org/llama.cpp
[44]: https://github.com/ml-explore/mlx-lm
[45]: https://github.com/waybarrios/vllm-mlx
[46]: https://ollama.com/blog/mlx-performance
[47]: https://lmstudio.ai/docs/app/advanced/parallel-requests
[48]: https://github.com/ggml-org/llama.cpp/blob/master/tools/server/README.md
[49]: https://github.com/ml-explore/mlx-lm/blob/main/mlx_lm/SERVER.md
[50]: https://docs.ollama.com/api/anthropic-compatibility
[51]: https://lmstudio.ai/docs/developer/anthropic-compat
[52]: https://docs.ollama.com/api/openai-compatibility
[53]: https://lmstudio.ai/docs/developer/openai-compat
[54]: https://lmstudio.ai/changelog/lmstudio/lmstudio-v0.4.2
[55]: https://lmstudio.ai/docs/developer/core/server/serve-on-network
[56]: https://github.com/ollama/ollama/issues/18131
[57]: https://github.com/jundot/omlx/blob/v0.8.9/omlx/admin/accuracy_upload.py
[58]: https://docs.ollama.com/context-length
[59]: https://lmstudio.ai/docs/integrations/claude-code
