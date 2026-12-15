---
sourceId: llm-comparison
title: LLM provider comparison
description: Compare the OpenAI, Anthropic, Google, and Mistral APIs by use case, quality, cost, and latency, and examine Mistral self-hosting options.
created: 2026-12-06T21:00:34Z
updated: 2026-12-14T15:08:17Z
primaryTheme: ai-models
secondaryThemes:
  - Coding assistants
  - Model evaluation
hashtags:
  - "#LLM"
  - "#GenerativeAI"
  - "#AI"
sourceFingerprint: 4b6db53487337c65bcf669496dbb70eea80c9ee5fd2b83cd64be4e5b6f47df0e
---

**Question:** Which API should you choose among **OpenAI, Anthropic, Google, and Mistral** for software development, reasoning, or document analysis? This December 14, 2026 snapshot compares their hosted offerings and examines when self-hosting Mistral is worth trying. Data on **Qwen (Alibaba), Kimi (Moonshot AI), and DeepSeek** is included [in the appendix](#appendix-qwen-kimi-and-deepseek).

## Which provider should you try first?

- **OpenAI — start with Sol; save Astra for hard or multimedia cases.** [GPT-6.2 Sol][sol] remains the starting point for text and images. [GPT-6.3 Astra][astra], released December 11, adds direct audio in the Responses API and video analysis via `video_read`. At maximum effort, it scores two AA points higher than [Astra 6.2][astra-62-aa] and finishes faster in AA's estimate, but costs about 53% more per task at the same per-token rates. [AA][openai-aa] also reports more hallucinations on AA-Omniscience: rerun factual extraction tasks before migrating.
- **Anthropic — start with Opus, especially with Claude Code.** [The lineup][claude-models] is unchanged in this snapshot. Fable still has the highest AA score in this selection but costs 4.3 times as much per task as Astra 6.3 at the same per-token rates. Sonnet costs nearly as much as Opus at maximum effort despite having half the per-token rate: compare their usual effort settings as well. For triage or extraction, try Haiku at low effort and check the [pricing tier above 100,000 input tokens][anthropic-pricing].
- **Google — compare Neon and Hydrogen for media and documents.** [Gemini 4 Neon][neon] supports audio, video, and documents, among other inputs; compare it with Astra 6.3 on the same media rather than on the overall index. [Gemini 4 Hydrogen][hydrogen] accepts the same input types and costs about half as much per AA task at `Xhigh`, with a lower score. For short responses, [Gemini 3.5 Flash-Lite][flash-aa] remains a comparison point: AA reports 4.02 seconds to the first response token, which says nothing about media quality.
- **Mistral — treat API selection and hosting as separate decisions.** [Large 4][mistral-large] is still the first Mistral model to try in a coding agent, but it does not beat Sol on the overall index or AA cost per task. [Small 4][mistral-small-aa] is a low-cost candidate for triage or extraction with validation: its cost per task on the index is about one twenty-fifth of Sol's, with a much lower score. For local execution on a smaller machine, start with Ministral 3 14B, not Large 4.

**Getting started:** Compare GPT-6.2 Sol, Claude Opus 5.5, Gemini 4 Neon, and Mistral Large 4 on the same set of text or image tasks. Rerun hard cases with GPT-6.3 Astra or Claude Fable 5.2; for high-volume triage, add Mistral Small 4. If audio or video is essential, compare Neon, Hydrogen, and Astra 6.3 on a separate set. For transcription alone, try a specialized API: Google launched [Gemini Transcribe 1 and Gemini Transcribe Live 1][google-changelog] on December 10.

## Comparing hosted APIs

**AA** stands for Artificial Analysis, the independent organization that publishes the [Intelligence Index v5.0.2][index]. An “AA task” is an exercise from this benchmark suite, not a standard chat request.

- **AA Index** — combines nine evaluations, weighted equally across [professional work, coding, science, and general knowledge][aa-method]. Higher is better on this largely text-based, English-language suite; a score of 65 does not mean 65% of tasks were completed successfully. The overall score does not rank quality in French, audio, or video.
- **USD / AA task** — the weighted average cost of a benchmark task, based on input, cache reads and writes, and output (reasoning and response). It is neither the price of an arbitrary request nor the cost per successful task. The **Input** and **Output** columns show standard uncached API rates per million tokens.
- **Min / AA task** — average duration estimated from generated tokens and end-to-end throughput, weighted across the same suite. It is neither time to the first response token nor a measure of production latency.

| API provider | Model | Configuration | Context (tokens) | AA Index | USD / AA task | Min / AA task | Input (USD / M tokens) | Output (USD / M tokens) |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [Anthropic][anthropic-pricing] | [Claude Fable 5.2][fable-aa] | Max, Default Fallback | 1 M | 65 | 26.54 | 42.1 | 8 | 40 |
| [OpenAI][astra] | [GPT-6.3 Astra][astra-aa] | Max | 1,050,000 | 64 | 6.13 | 12.2 | 8 | 40 |
| [Google][google-pricing] | [Gemini 4 Neon][neon-aa] | Xhigh | 1,048,576 | 62 | 6.44 | 20.8 | 3 | 15 |
| [Google][google-pricing] | [Gemini 4 Carbon][carbon-aa] | High | 1,048,576 | 60 | 7.76 | 25.7 | 4 | 20 |
| [Anthropic][anthropic-pricing] | [Claude Opus 5.5][opus-aa] | Max, Default Fallback | 1 M | 59 | 10.04 | 25.2 | 4 | 20 |
| [OpenAI][sol] | [GPT-6.2 Sol][sol-aa] | Max | 1,050,000 | 57 | 1.01 | 10.3 | 2 | 10 |
| [Anthropic][anthropic-pricing] | [Claude Sonnet 5.5][sonnet-aa] | Max, Default Fallback | 1 M | 55 | 10.02 | 31.1 | 2 | 10 |
| [Google][hydrogen] | [Gemini 4 Hydrogen][hydrogen-aa] | Xhigh | 1,048,576 | 54 | 3.16 | 13.2 | 1.50 | 7.50 |
| [Anthropic][anthropic-pricing] | [Claude Haiku 5.5][haiku-aa] | Max | 1 M | 37 | 1.87 | 14.8 | 0.10 | 0.50 |
| [Mistral][mistral-large] | [Mistral Large 4][mistral-large-aa] | High | 1 M | 26 | 2.06 | 15.1 | 0.70 | 2.10 |
| [Mistral][mistral-small] | [Mistral Small 4][mistral-small-aa] | Reasoning | 256 k | 4 | 0.0399 | 1.6 | 0.15 | 0.60 |
| [Mistral][ministral] | [Ministral 3 14B][ministral-aa] | Instruct | 256 k | — | — | — | 0.20 | 0.20 |

The **Context** column reports the total window advertised by the API provider, not the input or output token cap. [Astra 6.3][astra] accepts at most 922,000 input tokens; [Hydrogen][hydrogen] caps synchronous output at 65,536 tokens by default despite a shared context window of 1,048,576 tokens.

The table lists first-tier rates. For [Astra 6.3][astra], above 272,000 input tokens, input and cache rates double and output rises to USD 60 per million tokens for the entire request. For [Haiku 5.5][anthropic-pricing], above 100,000 input tokens, uncached rates rise to USD 0.50 and USD 2.50 per million tokens. Google also announced a [Gemini 4 cache billing change][google-changelog] for January 12, 2027: recalculate costs for workloads that reuse a long prefix.

**Limits of the comparison:** `Max`, `Xhigh`, and `High` are not standardized across providers; `Default Fallback` is part of the measured configuration. Test lower effort settings too: [Anthropic's coding evaluations][fable-launch] show that the quality/cost trade-off varies with the setting. A dash means the value was not reported, not that it is zero. Before choosing a provider, also check rate limits, processing region, retention, and tool fees; neither context size nor per-token pricing predicts quality or cost on a real workload.

## Software development and coding agents

The model alone does not determine the result: the agent environment controls which files are read, which tools are available, execution permissions, the budget, and retries. First compare **models in the same agent**, then **the agent–model combinations you can actually use** if native integration matters. Do not treat a score measured in Codex, Claude Code, or any other environment as a measure of the model alone.

Two public measurements show why the overall ranking is not decisive:

- [Vals AI, Terminal-Bench 4.0][terminal]: **Fable 5.2 and Opus 5.5 at 65.15%**, **Sonnet 5.5 at 64.14%**, all using `mini-swe-agent`. These are averages over three runs on 66 tasks across several disciplines, including 18 software tasks. A gap of about one percentage point does not by itself justify paying more, and this is not Terminal-Bench 4.1, which is included in the AA Index.
- [Artificial Analysis, December 11 GPT-6.3 analysis][openai-aa]: in Codex at maximum effort, Astra goes from 53 to 55 on the Coding Agent Index. Antigravity CLI with Gemini 4 Neon (59) and Claude Code with Fable 5.2 (58) remain ahead on this index. These scores compare different combinations; they do not contradict the overall index ranking.

**Astra 6.3 `Persistent` mode:** This [Responses API beta][persistent] replaces the effort setting with a deadline of up to 24 hours. [AA][openai-aa] reports 63 points on the overall index versus 64 at `Max`; in Codex, it improves the FrontierCode-AA 2.0 result by three points. AA used the evaluation deadlines in its trials and did not measure a 24-hour run. Test it only on a second pass, on genuinely long coding tasks and with a separate budget.

**For Mistral**, start with [Large 4][mistral-large] in a new agentic coding trial: it is the recommended successor in the [Medium 3.5][mistral-medium] documentation. The APIs for [Devstral 2][devstral] and [Medium 3.5][mistral-medium] have been deprecated since May 22 and October 31, 2026, respectively; the [Medium weights][medium-license] use a modified MIT license with a revenue threshold, not the standard MIT license. [Codestral 25.08][codestral], which specializes in code completion and fill-in-the-middle, has also been deprecated since November 30. Do not compare its completion results with an agent's results on repository repair.

## Published weights and self-hosting

The measurements in the API table come from hosted inference, **not** from a local workstation. A weights license permits certain uses but does not, on its own, make training reproducible. Active parameters affect compute per token; memory must also accommodate resident weights, the context cache, buffers, and concurrent requests.

**Mistral options:** [Ministral 3 14B Instruct][ministral-weights] is the first Mistral candidate to test on a smaller machine; its weights are licensed under Apache-2.0. [Small 4][mistral-small-weights] is also under Apache-2.0, but infrastructure must still be sized for its 119 billion total parameters, even though about 6.5 billion are active. [Large 4][mistral-large-weights] reaches about 1.1 trillion total and 52 billion active parameters, according to AA. Its [Mistral Ecosystem Open-Weight license][large-license] notably requires a separate license for model service operators under the conditions defined in the license; internal use and access through official products are exempt.

**Trade-off:** If self-hosting is a requirement, start with Ministral 3 14B and measure its quality with the quantization and inference engine intended for production. Divide the full monthly cost (GPUs, idle capacity, updates, and operations) by the number of accepted tasks. Also check log retention, permitted processing regions, and what connected tools can transmit; the location of the weights alone does not protect the data.

## Trial before adoption

1. **Build a shared set of 12 tasks**: four fixes or refactorings with tests, four summarization or extraction tasks with reference answers, and four hard domain-specific cases. If French matters, use it in this set. Add a separate audio or video set only for offerings that support the required modality. Keep unpublished or approved internal cases to reduce the effect of contamination.
2. **Compare one model per provider** on the shared set. Pin the model ID, endpoint, effort level, tools, agent, and versions; use the same time budget, access permissions, and instructions. Rerun at least once the cases whose outcome affects the choice, keeping cold-cache and warm-cache runs distinct. For self-hosted offerings, also record the hardware, inference engine, quantization, and context length actually tested.
3. **Measure what matters**: whether tasks are accepted against criteria defined before the trial, full cost (including failures and retries) per accepted task, end-to-end duration, and time spent on human corrections. With 12 tasks, publish individual durations or the median; save p95 for a larger production sample. For code, require passing tests and a review in which the reviewer does not know which model was used.
4. **Decide**: keep the least expensive candidate that meets the predefined quality threshold and stays within the latency budget. For hard cases, choose a more expensive model only if it raises the acceptance rate or saves enough review time to justify the price difference. A higher public score is no substitute for this criterion.

No inference calls were made for this study. Public measurements are a snapshot: with each update, record the date, benchmark version, configuration, and pricing again rather than just replacing the scores.

## Appendix: Qwen, Kimi, and DeepSeek

These offerings are comparison points outside the main scope. The data uses the same units and methodology as the four-provider table.

| API provider | Model | Configuration | Context (tokens) | AA Index | USD / AA task | Min / AA task | Input (USD / M tokens) | Output (USD / M tokens) |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [Moonshot AI][kimi-pricing] | [Kimi K3.1 Pro][kimi-aa] | Max | 1,048,576 | 47 | 3.68 | 42.0 | 2 | 10 |
| [Moonshot AI][kimi-pricing] | Kimi K3.1 Pro Highspeed | API variant | 1,048,576 | — | — | — | 4 | 20 |
| [Alibaba Cloud][qwen-max-api] | [Qwen4 Max][qwen-max-aa] | — | 1,000,000 | 43 | 3.27 | 18.3 | 1.50 | 4.50 |
| [QwenCloud][qwen-35b-api] | [Qwen4-35B-A3B][qwen-aa] | Xhigh | 1,000,000 | 25 | 0.55 | 28.3 | 0.06 | 0.36 |
| [DeepSeek][deepseek-api] | [DeepSeek V4 Pro 0813][deepseek-pro-aa] | Max | 1 M | 23 | 1.77 | 17.6 | 1.32 | 3.96 |
| [DeepSeek][deepseek-api] | [DeepSeek V4.1 Flash 1214][deepseek-updates] | — | 1 M | — | — | — | 0.30 | 1.20 |
| [Moonshot AI][kimi-pricing] | [Kimi K3][kimi-k3-aa] | Low | 1,048,576 | 17 | 2.37 | 15.1 | 3 | 15 |

Rates shown: peak-hour rates for DeepSeek, Singapore rates for Alibaba Cloud, and international rates for QwenCloud.

- **Alibaba — choose the 35B for volume, Max if quality falls short.** [Qwen4 Max][qwen-max-api] and [Qwen4-35B-A3B][qwen-35b-api] accept text, images, and video. In the AA snapshot, the 35B is cheaper per task but slower at `Xhigh`. Test in the deployment region: Max pricing varies by region. For audio input, Alibaba Cloud also [added Qwen3.8 Omni Flash to its global catalog][alibaba-releases] on December 7.
- **Moonshot AI — start with `kimi-k3.1-pro`.** Its [per-token rates][kimi-pricing] are lower than those of `kimi-k3`; the table does not compare the two at the same effort. Try `kimi-k3.1-pro-highspeed` if latency matters: this variant doubles uncached input, output, and cache write rates, but not cache reads. Measure the extra cost on the same set. [K2 models are still scheduled for retirement][kimi-context] by the end of December 2026 and are no longer available to new accounts.
- **DeepSeek — rerun the Flash test set even though the ID has not changed.** On December 14, `deepseek-flash` [moved from 1017 to 1214][deepseek-updates] at [the same price][deepseek-api]. Flash accepts images, unlike Pro. The 32 points and USD 0.60 per task that [AA measured on 1017][deepseek-aa] do not carry over to 1214; no comparable AA measurement was found. [DeepSeek reports][deepseek] 61.1% versus 39.2% for 1017 on Terminal-Bench 4.1; the 1214 result was obtained in Claude Code. This vendor result replaces neither the AA Index nor a trial in the target agent. API rates are halved during off-peak hours.

**Published weights:**

- **Qwen4-35B-A3B**: [Apache-2.0][qwen], 35 billion language model parameters, of which 3 billion are active, excluding n-gram embeddings and MTP parameters. It is larger than Ministral 3 14B; the available index data does not establish which is better.
- **Kimi K3.1 Pro**: [2.8 trillion parameters, of which 104 billion are active][kimi]. Its [custom license][kimi-license] requires a separate agreement for some inference service operators and a display requirement in certain large-scale products.
- **DeepSeek V4.1 Flash 1214**: [MIT-licensed weights][deepseek]. Size the deployment using the files for this version, the cache, and the target concurrency; do not carry over the 1017 figures.

## Sources

Initial snapshot on December 6, 2026; catalogs and AA measurements updated December 14, 2026.

- Artificial Analysis: [Intelligence Index v5.0.2][index], [methodology and weighting][aa-method], [GPT-6.3 Astra release analysis][openai-aa].
- Artificial Analysis profiles: [Fable][fable-aa], [Astra 6.3][astra-aa], [Astra 6.2][astra-62-aa], [Neon][neon-aa], [Carbon][carbon-aa], [Hydrogen][hydrogen-aa], [Opus][opus-aa], [Sol][sol-aa], [Sonnet][sonnet-aa], [Haiku][haiku-aa], [Flash-Lite][flash-aa], [Kimi K3.1 Pro][kimi-aa], [Kimi K3][kimi-k3-aa], [DeepSeek Flash 1017][deepseek-aa], [DeepSeek Pro][deepseek-pro-aa], [Qwen4 Max][qwen-max-aa], and [Qwen4-35B-A3B][qwen-aa].
- Provider pricing and model documentation: [Claude lineup][claude-models], [Anthropic pricing][anthropic-pricing], and [Fable announcement][fable-launch]; OpenAI [Astra 6.3][astra], [Sol 6.2][sol], and [Persistent reasoning][persistent]; Google [Neon][neon], [Carbon][carbon-api], [Hydrogen][hydrogen], [Gemini API pricing][google-pricing], and [Gemini API release notes][google-changelog].
- Asian APIs: [DeepSeek models and pricing][deepseek-api], [Flash 1214 update][deepseek-updates], [Alibaba Cloud Model Studio releases][alibaba-releases], [Qwen4 Max on Alibaba Cloud Model Studio][qwen-max-api], and [Qwen4-35B-A3B on QwenCloud][qwen-35b-api].
- Moonshot AI: [standard and Highspeed API pricing][kimi-pricing], [K2 model context and retirement][kimi-context].
- Vals AI: [Terminal-Bench 4.0 and methodology][terminal].
- Provider artifacts: [Kimi K3.1 Pro][kimi] and [its license][kimi-license], [DeepSeek V4.1 Flash 1214][deepseek], [Qwen4-35B-A3B][qwen].
- Mistral: official model documentation for [Large 4][mistral-large], [Small 4][mistral-small], [Ministral 3 14B][ministral], [Medium 3.5][mistral-medium], [Devstral 2][devstral], and [Codestral 25.08][codestral]; AA measurements for [Large 4][mistral-large-aa], [Small 4][mistral-small-aa], and [Ministral 3 14B][ministral-aa].
- Mistral artifacts: [Large 4][mistral-large-weights] and [its license][large-license], [Small 4 weights][mistral-small-weights] and [Ministral 3 14B Instruct][ministral-weights], [Medium 3.5 license][medium-license].

[index]: https://artificialanalysis.ai/evaluations/artificial-analysis-intelligence-index
[aa-method]: https://artificialanalysis.ai/methodology/intelligence-benchmarking
[sonnet-aa]: https://artificialanalysis.ai/models/claude-sonnet-5-5
[openai-aa]: https://artificialanalysis.ai/articles/gpt-6-3-astra-new-number-two-intelligence
[fable-aa]: https://artificialanalysis.ai/models/claude-fable-5-2
[astra-aa]: https://artificialanalysis.ai/models/gpt-6-3-astra
[astra-62-aa]: https://artificialanalysis.ai/models/gpt-6-2-astra
[neon-aa]: https://artificialanalysis.ai/models/gemini-4-neon
[carbon-aa]: https://artificialanalysis.ai/models/gemini-4-carbon
[hydrogen-aa]: https://artificialanalysis.ai/models/gemini-4-hydrogen
[opus-aa]: https://artificialanalysis.ai/models/claude-opus-5-5
[sol-aa]: https://artificialanalysis.ai/models/gpt-6-2-sol
[haiku-aa]: https://artificialanalysis.ai/models/claude-haiku-5-5
[flash-aa]: https://artificialanalysis.ai/models/gemini-3-5-flash-lite
[kimi-aa]: https://artificialanalysis.ai/models/kimi-k3-1-pro
[deepseek-aa]: https://artificialanalysis.ai/models/deepseek-v4-1-flash-1017
[qwen-aa]: https://artificialanalysis.ai/models/qwen4-35b-a3b
[anthropic-pricing]: https://platform.claude.com/docs/en/about-claude/pricing
[fable-launch]: https://www.anthropic.com/claude-fable-and-mythos-5-2
[astra]: https://developers.openai.com/api/docs/models/gpt-6.3-astra
[persistent]: https://developers.openai.com/api/docs/guides/persistent-reasoning
[sol]: https://developers.openai.com/api/docs/models/gpt-6.2-sol
[neon]: https://aistudio.google.com/docs/models/gemini-4-neon
[hydrogen]: https://aistudio.google.com/docs/models/gemini-4-hydrogen
[google-changelog]: https://aistudio.google.com/docs/changelog
[google-pricing]: https://aistudio.google.com/docs/pricing
[terminal]: https://www.vals.ai/benchmarks/terminal-bench-4
[kimi]: https://huggingface.co/moonshotai/Kimi-K3.1-Pro
[kimi-license]: https://huggingface.co/moonshotai/Kimi-K3.1-Pro/blob/main/LICENSE
[deepseek]: https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1214
[qwen]: https://huggingface.co/Qwen/Qwen4-35B-A3B
[mistral-large]: https://docs.mistral.ai/models/mistral-large-4-0
[mistral-small]: https://docs.mistral.ai/models/mistral-small-4-0-26-03
[ministral]: https://docs.mistral.ai/models/ministral-3-14b-25-12
[mistral-medium]: https://docs.mistral.ai/models/mistral-medium-3-5-26-04
[devstral]: https://docs.mistral.ai/models/devstral-2-25-12
[codestral]: https://docs.mistral.ai/models/codestral-25-08
[mistral-large-aa]: https://artificialanalysis.ai/models/mistral-large-4
[mistral-small-aa]: https://artificialanalysis.ai/models/mistral-small-4
[ministral-aa]: https://artificialanalysis.ai/models/ministral-3-14b
[mistral-large-weights]: https://huggingface.co/mistralai/Mistral-Large-4-1T-A52B
[large-license]: https://huggingface.co/mistralai/Mistral-Large-4-1T-A52B/blob/main/LICENSE
[mistral-small-weights]: https://huggingface.co/mistralai/Mistral-Small-4-119B-2603
[ministral-weights]: https://huggingface.co/mistralai/Ministral-3-14B-Instruct-2512
[medium-license]: https://huggingface.co/mistralai/Mistral-Medium-3.5-128B/blob/main/LICENSE
[deepseek-api]: https://api-docs.deepseek.com/quick_start/pricing/
[deepseek-updates]: https://api-docs.deepseek.com/updates/
[alibaba-releases]: https://www.alibabacloud.com/help/en/model-studio/newly-released-models
[deepseek-pro-aa]: https://artificialanalysis.ai/models/deepseek-v4-pro
[qwen-max-aa]: https://artificialanalysis.ai/models/qwen4-max
[qwen-max-api]: https://www.alibabacloud.com/help/en/model-studio/qwen4-max
[qwen-35b-api]: https://docs.qwencloud.com/models/qwen4-35b-a3b
[kimi-pricing]: https://www.kimi.ai/resources/kimi-k3-1-pro-pricing
[kimi-k3-aa]: https://artificialanalysis.ai/models/kimi-k3
[claude-models]: https://platform.claude.com/docs/en/models/overview
[carbon-api]: https://aistudio.google.com/docs/models/gemini-4-carbon
[kimi-context]: https://platform.moonshot.ai/docs/pricing

