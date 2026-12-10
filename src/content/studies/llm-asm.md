---
sourceId: llm-asm
title: llm.asm
description: "Evaluation of llm.asm as a local inference tool: UEFI boot, chat API, performance on an RTX 3090, and operational limitations."
created: 2026-12-09T23:13:00Z
updated: 2026-12-09T23:13:00Z
primaryTheme: ai-tooling
secondaryThemes:
  - GPU inference
  - UEFI
  - Assembly
hashtags:
  - "#LLM"
  - "#GPU"
  - "#LocalAI"
sourceFingerprint: 8ad437bd7548cab3e7538e77f4e060e2d500f3c47a6732d06b5bc9df9447dc40
---

## Question and decision

What is gained by running an LLM on a GPU directly from UEFI rather than serving the same model under Linux, and at what cost in portability, reproducibility, and operations?

**Recommendation: test on a dedicated RTX 3090 if booting outside Linux is itself a goal. To expose a general-purpose inference API, keep a conventional Linux stack as the reference.** The project publishes interesting hardware results on a specific configuration, but they do not isolate a gain attributable solely to removing Linux or CUDA.

Documentary study at upstream commit `6d3799356f1eea22c7e28828761a3c5d2a20ea40`. The figures below come from the project; no boot or GPU benchmark was reproduced for this study.

## Two execution modes

| Mode | Runtime dependencies | Suitable use |
| --- | --- | --- |
| UEFI x86-64 | UEFI firmware, VBIOS, and signed NVIDIA GSP-RM firmware. No Linux kernel, `nvidia.ko`, or CUDA runtime. | Dedicated inference machine with a local console; chat API on an isolated network if the Ethernet controller is supported. |
| Static ELF under Linux x86-64 | Linux kernel and NVIDIA driver via `/dev/nvidia*` and its `ioctl` calls. No dynamic `libc` or `libcuda.so`. | Evaluate the assembly engine without rebooting the machine or replacing the Linux network stack. |

“Without an NVIDIA driver” means here that UEFI mode replaces the Linux driver: the project implements GPU control, but still depends on the manufacturer's signed firmware. Image construction is documented separately, on a Linux host, using NASM and media creation tools. [1], [2], [3], [4]

## From boot to chat

```mermaid
flowchart TD
    Media["UEFI image and GGUF files"] --> Loader["x86-64 loader: memory and PCIe discovery"]
    Loader --> Gpu["GA10x: GSP-RM firmware, GPU memory, and channels"]
    Gpu --> Engine["Qwen engine: SM86 SASS kernels"]
    Engine --> Interface["Engine interface: encoding, prefill, and decoding"]
    Interface --> Local["Local console chat"]
    Interface --> Network["HTTP and SSE chat API"]
```

Initialization path and engine entry points documented for GA10x boot. [1], [3], [4], [5]

The project calls “self-evolving” the model's ability to generate code for applications, store that code in RAM, and reload a Tiny C application compiled to bytecode or modify a web page. This demonstration is neither model retraining nor a persistent kernel update. [1], [3]

## Performance: what the figures show

Measurements published by the project on a single 24 GiB RTX 3090. `pp512` measures processing of a 512-token prompt; `tg64` denotes generation of 64 tokens. [1], [2], [7]

| Mode and model | Quantization | Prefill | Published decoding |
| --- | --- | ---: | ---: |
| UEFI · Qwen4-35B-A3B | `UD-IQ4_XS`, 11 GiB PLE file, MTP | 3,093 tok/s (`pp512`) | 145–150 tok/s at short context; 134.8 tok/s at 12.2k tokens |
| UEFI · Qwen3.5-35B-A3B | `Q4_K_M` | Not published | 194–226 tok/s |
| Static Linux · Qwen3.5-35B-A3B | `Q4_K_M` | 5,609.5 tok/s (`pp512`) | 224.55 tok/s (`tg64`) |

- **Capacity ≠ throughput at the full context window.** For Qwen4, upstream reports 22,398 MiB used out of 24,576 MiB with an FP16 KV cache sized for 65,536 tokens. The long-context throughput published in the table corresponds to 12.2k tokens, not near the limit. [1]
- **The comparison with `llama.cpp` CUDA is on Linux.** The reported 46.3% decoding advantage for Qwen3.5 concerns the static Linux binary. Kernels, execution paths, and settings may differ; this result does not attribute the gain to UEFI boot. [1], [2]
- **The evidence does not all cover the same scope.** Historical QEMU/OVMF transcripts validate boot and loading checks; they do not replace tests of firmware and kernel execution on a physical GPU. [3], [4]

## Portability and operations

- **Hardware.** RTX 3090: measured UEFI configuration. Supported GA10x card identifiers do not guarantee either physical boot on every card or enough VRAM for the same model. The guide notes Linux paths tested separately on L40S and RTX 5090; this does not validate their UEFI paths. Changing generation or manufacturer requires adapting GPU boot and verifying or porting the compute kernels. [2], [6]
- **API.** UEFI mode documents `/health`, `/v1/models`, and `/v1/chat/completions` with JSON or SSE. This surface is sufficient for a chat trial, not to assume compatibility with the entire OpenAI API or guarantees for concurrent access. Networking also depends on the Ethernet controller; for RTL8168H, cold-start link establishment remains to be validated on the target machine. [2], [3]
- **Isolation.** Protected routes require a boot token, but HTTP is unencrypted. Remote tools require explicit local authorization and should remain disabled for an initial trial. The system runs in ring 0, and discovery of IOMMU tables does not establish DMA isolation. Use a dedicated machine without sensitive data and an isolated network segment if the API is needed. [3], [4]

## Trial that could change the recommendation

1. On the same RTX 3090, use the same `Qwen3.5-35B-A3B Q4_K_M` file, identified by SHA-256, in three modes: llm.asm UEFI, llm.asm static Linux, and `llama.cpp` CUDA. Fix the revisions, KV cache size and type, inputs, and output length. Document non-equivalent settings and compare outputs on a few prompts with deterministic sampling before comparing throughput.
2. Measure prefill and decoding separately, with repetitions at short context and then near the maximum common capacity. Record median, dispersion, and peak VRAM. For API use, measure time to first token and streaming throughput separately using the same client; `llama-bench` includes neither tokenization nor sampling. [7]
3. Verify that repeated cold boots and a new chat session work on the target machine. Choose UEFI only if the need to run outside Linux is real or if a reproducible benefit on the target workload justifies the operational cost. If the two llm.asm modes perform equally but outperform `llama.cpp`, the specialized engine is then a stronger candidate than UEFI boot to explain the gap, without that alone identifying the optimization responsible.

## Sources

Accessed December 9, 2026. llm.asm links are pinned to the revision studied.

[1]: https://github.com/alesha-pro/llm.asm/blob/6d3799356f1eea22c7e28828761a3c5d2a20ea40/README.md
[2]: https://github.com/alesha-pro/llm.asm/blob/6d3799356f1eea22c7e28828761a3c5d2a20ea40/00-engine/README.md
[3]: https://github.com/alesha-pro/llm.asm/blob/6d3799356f1eea22c7e28828761a3c5d2a20ea40/00-engine/baremetal/README.md
[4]: https://github.com/alesha-pro/llm.asm/blob/6d3799356f1eea22c7e28828761a3c5d2a20ea40/00-engine/baremetal/ARCHITECTURE.md
[5]: https://github.com/alesha-pro/llm.asm/blob/6d3799356f1eea22c7e28828761a3c5d2a20ea40/00-engine/baremetal/hal/llm_ops.inc
[6]: https://github.com/alesha-pro/llm.asm/blob/6d3799356f1eea22c7e28828761a3c5d2a20ea40/00-engine/PORTING_GPU.md
[7]: https://github.com/ggml-org/llama.cpp/tree/master/tools/llama-bench

1. [llm.asm: uses, measurements, and demonstrations][1]
2. [GPU engine: execution modes, hardware, and API][2]
3. [UEFI mode: networking, media preparation, and historical evidence][3]
4. [UEFI architecture and verification scope][4]
5. [`llm_ops.inc` inference interface code][5]
6. [GPU porting guide][6]
7. [`llama-bench` documentation][7]

