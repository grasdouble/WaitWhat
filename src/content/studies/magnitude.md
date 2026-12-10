---
sourceId: magnitude
title: Magnitude
description: An evaluation of local MoE model inference with expert streaming between GPU, RAM and SSD, compared with Ollama and llama.cpp.
created: 2026-12-10T15:35:02Z
updated: 2026-12-10T22:38:09Z
primaryTheme: ai-tooling
secondaryThemes:
  - Local inference
  - MoE
  - Memory management
hashtags:
  - "#LocalAI"
  - "#MoE"
  - "#Inference"
sourceFingerprint: 1ecd9cf5a1597072d411e518e5905aebaedf1c1d643796523e9f236c404d610b
---

**Question.** On a machine with limited memory, does Magnitude's expert streaming make it possible to run a more useful model than a resident model without making a coding agent too slow? This study aims to help decide whether to test Magnitude or keep Ollama or `llama.cpp`.

**Initial recommendation: test Magnitude if the target MoE model does not fit in memory and its GGUF family is supported.** If a resident model already meets the need, do not switch engines on the strength of published throughput figures. This first pass is based on documentation: the engine has not been installed or measured. The reference version is `@magnitudedev/cli@0.3.24` [2]; the measurements cited below use `0.3.20` [6].

## What the engine changes

Magnitude is a local inference engine licensed under Apache 2.0, available as a desktop application, CLI or container. In a *Mixture of Experts* (MoE) model, the router activates only some experts for each token. According to the project, on a GPU with dedicated memory, Magnitude keeps shared layers and the most frequently used experts in VRAM, places other experts in RAM and reads the rest from SSD. It prefetches experts it expects to use. This mechanism reduces the amount of weights that must be kept in memory; it does not eliminate transfer costs or the cost of the KV cache, which retains the context's attention state [1], [3].

```mermaid
flowchart LR
    Disk["SSD: non-resident experts"] -->|read| Host["RAM: expert cache"]
    Host -->|transfer| GPU["VRAM: shared layers and cached experts"]
    GPU --> Compute["GPU: computation of selected experts"]
```

*Weight path described by the project for a GPU with dedicated memory; on Apple Silicon, the CPU and GPU share memory [1], [3].*

*Speculative decoding* is a separate optimization: a *drafter* proposes tokens that the main model verifies. Figures with a *drafter* therefore measure the engine in that configuration, not the effect of streaming alone [4], [6].

## Compatibility and use with an agent

- **Hardware.** Metal on Apple Silicon; CPU on Intel Macs; on Windows and Linux, supported CPU, NVIDIA CUDA (Ampere or newer) or Vulkan 1.1+ GPU, without ROCm. The Docker container on macOS cannot access the Apple GPU. A model runs on a single GPU: do not add together the VRAM of multiple cards to estimate capacity [3].
- **Models.** Import a local GGUF file or download from Hugging Face, provided the family is supported. The presence of a GGUF file is not enough. Weight licenses are separate from the engine's license. If the full context does not fit, the engine says it will reduce it to a power of two, with a 32K floor; check the context actually served, not just the model's maximum [3], [4].
- **API.** The local service listens on `127.0.0.1:10100` by default. It documents OpenAI Chat Completions and Responses under `/inference/v1`, and Anthropic Messages under `/inference/anthropic/v1`. The agent retains the history and executes tools; HTTP compatibility does not guarantee that the model chains tool calls correctly [5], [10].
- **Oh My Pi.** The integration writes to `~/.omp/agent/models.yml`; `--set-model` also changes the default model in `~/.omp/agent/config.yml`. For a trial, keep the existing default and explicitly select the Magnitude model in a test profile [9].

## What the published measurements show

Excerpt from the publisher's measurements on a Mac mini M2 Pro (32 GB unified memory, internal SSD), version `0.3.20`, context configured to 64K and *speculative decoding* enabled [6]. *Prefill* processes input tokens; *decode* produces output tokens.

| Model and quantization | Weights on disk | Prefill (tok/s) | Decode (tok/s) |
| --- | ---: | ---: | ---: |
| Inkling 2 Mini NVFP4 | 19 GB | 289 | 32 |
| Qwen 3.8 Flash Next Q2_0 | 66 GB | 222 | 24 |
| DeepSeek V4.1 Flash IQ2_XXS | 249 GB | 57 | 4 |

These figures show that a model whose weights exceed the machine's memory can produce tokens in the published configuration. They demonstrate neither better quality than a smaller model nor an advantage over another engine. Models, quantizations and *drafters* differ between rows. The context configured to 64K does not reveal the precise length of the measured prompts; the published methodology gives neither initial latency nor its distribution under concurrent requests [6]. The `0.3.24` notes also report changes to Metal, CUDA and Vulkan: pin the version when comparing [2].

## When to compare with Ollama or llama.cpp

| Engine | What the comparison should establish |
| --- | --- |
| Magnitude | Whether automatic placement and SSD streaming make an MoE model that does not fit in memory usable. Measure pauses and memory pressure as well as throughput [1], [3]. |
| Ollama | Whether a model already loaded on the GPU or split between CPU and GPU is sufficient for the task. `ollama ps` can verify the distribution; align context size rather than comparing defaults [7]. |
| `llama.cpp` | Whether explicit tuning produces a better result with the same GGUF. The documentation describes CPU placement of MoE weights, a GPU expert cache, `mmap` and DirectIO. This is not equivalent evidence of predictive prefetching, but it would be wrong to describe it as an engine limited to models fully resident in VRAM [8]. |

## A decisive trial

1. On the target machine, identify two files: a GGUF that fits in memory and an MoE that exceeds the available memory budget. Pin engine versions, weight SHA-256 hashes, the context actually served, prompts and output limit. Compare the same GGUF where accepted; record an unsupported format or load failure as a result, not as zero throughput.
2. Test cold and then with the model loaded: a short prompt, a representative long session and two sessions in parallel. Record time to first token, throughput per session, generation pauses, memory or VRAM pressure and SSD reads. First compare default settings, then run a pass without a *drafter* where possible to distinguish its contribution from the rest of the configuration.
3. In an isolated agent profile, on a test repository, request a small fix that requires reading a file, modifying code and running a test. Compare task success and total time, not just tokens per second. Keep the API on loopback for the trial; native network access uses HTTP and requires a key [10].

Choose Magnitude if the larger MoE improves task success compared with the reference resident model, with acceptable latency and memory pressure on the target machine. If the model can only be loaded but SSD reads make the agent too slow, keep the resident model.

## Sources

[1]: https://github.com/magnitudedev/magnitude
[2]: https://github.com/magnitudedev/magnitude/releases/tag/@magnitudedev/cli@0.3.24
[3]: https://docs.magnitude.dev/hardware.md
[4]: https://docs.magnitude.dev/models.md
[5]: https://docs.magnitude.dev/api/endpoints.md
[6]: https://magnitude.dev/benchmarks
[7]: https://docs.ollama.com/faq
[8]: https://github.com/ggml-org/llama.cpp/tree/master/tools/server
[9]: https://docs.magnitude.dev/integrations/oh-my-pi.md
[10]: https://docs.magnitude.dev/api/network-access.md

Sources accessed December 10, 2026.

1. [Magnitude repository: license, distributions and expert streaming][1]
2. [Magnitude CLI 0.3.24 release notes][2]
3. [Magnitude Hardware: backends, memory and context size][3]
4. [Magnitude Models: GGUF families, import and drafters][4]
5. [Magnitude Endpoints: OpenAI and Anthropic routes][5]
6. [Magnitude benchmarks: published throughput and methodology][6]
7. [Ollama FAQ: context and CPU/GPU distribution][7]
8. [llama-server documentation: weight placement and MoE options][8]
9. [Magnitude guide for Oh My Pi][9]
10. [Magnitude Network access: local listening and network exposure][10]

