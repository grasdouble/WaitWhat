---
sourceId: context-window
title: "Context window: definition, limits and size to use"
description: Define an LLM's context window, check whether Anthropic recommends not using the full 1M, and choose a compaction policy for coding agents.
created: 2026-12-27T02:57:05Z
updated: 2026-12-27T03:07:03Z
primaryTheme: context-engineering
secondaryThemes:
  - Coding agents
  - AI models
hashtags:
  - "#AI"
  - "#ContextEngineering"
  - "#ClaudeCode"
sourceFingerprint: 7025902cf20dc34835cd7a8b2297a1105f19ec07f1f8b8821e07f54354222d72
---

**Question.** What is an LLM's context window, and should you use the full 1M tokens advertised by recent models?

**Decision to inform.** Which context size and which compaction policy should you adopt for coding agents?

**Claim checked.** "Anthropic recommends using a reduced context window rather than the full 1M."

## Verdict: partially confirmed

**It is true for Claude Code, since December 2026.** The models keep their 1M window, but Claude Code now summarizes the conversation well before filling it. The [official documentation](https://code.claude.com/docs/en/model-config#compaction-near-400k-on-a-1m-model) describes this setting, named `auto`, and recommends it:

> By default, your session uses `auto`, an auto-compact window that Anthropic tunes per model for the best cost and performance. On current models with a native 1M context window, `auto` is 400K […]. Your later requests are smaller when compaction runs sooner, so long sessions use fewer tokens.
>
> `auto` is the recommended setting, so you can keep working as you are.

**It is not a general recommendation.** None of the official sources consulted advises choosing a model with a smaller window, or sets 400K as a ceiling for the API or claude.ai. The advice common to all surfaces concerns the content: keep only the useful tokens.

**The reason given is primarily cost.** The message displayed by Claude Code says "to lower the cost of long sessions". Anthropic acknowledges the drop in quality in long contexts elsewhere, but no published measurement that we found shows a quality threshold at 400K.

**Recommendation.** Keep `auto` in Claude Code, start a fresh session for each task, and reserve the 1M for work that needs to see everything simultaneously. The exceptions are listed in [Which policy to adopt](#which-policy-to-adopt).

## What is the context window?

The context window is all the text the model can consult to produce a response, **including the response itself**. Anthropic compares it to a "working memory", distinct from the training corpus ([API documentation](https://platform.claude.com/docs/en/build-with-claude/context-windows)). It is measured in tokens, which are fragments of text. With the tokenizer introduced with Opus 4.7, 1M tokens represents about 555,000 words, versus 750,000 for earlier models ([models](https://platform.claude.com/docs/en/models/overview)).

```mermaid
flowchart LR
    subgraph IN["Input resent with every request"]
        S["System prompt and instructions"]
        T["Tool definitions"]
        H["History and tool results"]
        K["Earlier thinking, depending on the model"]
    end
    subgraph OUT["Output of the request"]
        R["Thinking and response"]
    end
    IN --> W["Context window: input + output"]
    OUT --> W
    R -->|"joins the history"| H
    M["External memory: files, notes"] -.->|"only if reread"| H
    P["Prompt caching"] -.->|"reduces the price, not the space"| IN
```

*What occupies a Claude model's window, according to the [API documentation](https://platform.claude.com/docs/en/build-with-claude/context-windows).*

| Not to be confused with | Difference |
|---|---|
| **Max output** | Cap on the response, included in the window. Opus 5.6: 1M of context, 128K maximum output on the synchronous API ([models](https://platform.claude.com/docs/en/models/overview)). |
| **Training knowledge** | Present in the model, without occupying the window. Its cutoff date has no connection with the window's size. |
| **Memory** | Files kept outside the window and reread when needed ([memory tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/memory-tool)). |
| **Prompt caching** | Cached content costs less but still occupies the window: the cache "changes what you pay for those tokens, not whether they count" ([API documentation](https://platform.claude.com/docs/en/build-with-claude/context-windows)). |
| **Auto-compact window** | Claude Code setting that determines when the summary happens. The model keeps its 1M window. |

If the input alone exceeds the window, the Claude API returns a 400 error. If the limit is reached during generation, Claude 4.5 and later models stop with `model_context_window_exceeded` ([API documentation](https://platform.claude.com/docs/en/build-with-claude/context-windows#context-window-overflow-behavior)).

## What Anthropic said, and when

| Date | Source and scope | Quote | Nature |
|---|---|---|---|
| Sept. 29, 2025 | [Engineering blog](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents), Applied AI team; agents in general | "find the smallest set of high-signal tokens that maximize the likelihood of your desired outcome" | Official principle, with no size |
| March 13, 2026 | [1M announcement](https://claude.com/blog/1m-context-ga); Opus 4.6 and Sonnet 4.6, API and Claude Code | "The engineering work, lossy summarization, and context clearing that long-context work previously required are no longer needed." | Product announcement, **favorable to the 1M** |
| April 15, 2026 | [Session guide](https://claude.com/resources/articles/using-claude-code-session-management-and-1m-context), Thariq Shihipar; Claude Code | "using context has a slight impact on performance, which is often called context rot" | Official guide, with no threshold |
| April 16, 2026 | [X post](https://x.com/trq212/status/2044653085415604473) by Thariq Shihipar, then a member of the Claude Code team | "You can also set your autocompact threshold yourself and effectively lower your context window if you'd prefer. For example, 400k context is a good compromise" | **Individual suggestion** |
| Aug. 14, 2026 | [Optimization guide](https://claude.com/resources/articles/maximizing-the-value-of-your-claude-code-sessions), Lydia Hallie; Claude Code | "if you're on a 1M model and would rather have the auto-compact safety net where it used to be, /autocompact 200k puts it back" | Option offered |
| Dec. 1, 2026 | [Changelog](https://github.com/anthropics/claude-code/blob/main/CHANGELOG.md), Claude Code 2.1.334 | "Changed auto-compact's per-model auto setting to near 400K on most current 1M models, `-p` and SDK runs too (rolling out […])" | **Default setting**, rolled out gradually |
| Dec. 2, 2026 | [X post](https://x.com/lydiahallie/status/2127937350835806672) by Lydia Hallie, Claude Code team | "This should help with your usage if you run longer sessions. You can still keep the full 1M window" | Announcement of the default |
| Consulted on Dec. 27, 2026 | [Claude Code documentation](https://code.claude.com/docs/en/model-config#compaction-near-400k-on-a-1m-model), undated page | "`auto` is the recommended setting" | **Official recommendation** |

Three developments matter:

- **The message has changed.** The March announcement presented compaction as no longer necessary. In September, Claude Code [still went](https://github.com/anthropics/claude-code/blob/main/CHANGELOG.md) up to the 1M limit (version 2.1.260). The default moved to 400K in December.
- **The models released since then have not reversed this choice.** Opus 5.6 and Sonnet 5.6 (version 2.1.354, December 21) are still covered. Anthropic [does specify, however,](https://code.claude.com/docs/en/model-config#compaction-near-400k-on-a-1m-model) that it "continues to evaluate `auto` for future models and can set a different window".
- **Aggressive management is no longer advised either.** The [best practices](https://code.claude.com/docs/en/best-practices#what-you-can-stop-doing) list "The context window is your main constraint, manage it aggressively" among the old advice. They retain `/clear` between two tasks, "because a focused context gets you better answers and costs less".

**The "300-400k" figure.** [Third-party accounts](https://howborisusesclaudecode.com/) place the onset of context rot at around 300,000 to 400,000 tokens and attribute this to Thariq Shihipar's X article. That article was readable only through a search engine excerpt. The excerpt adds "highly dependent on the task- not a fast rule"; the version published by Anthropic does not contain the figure. It should therefore not be treated as an official threshold.

### Exact scope by product

| Surface | Documented behavior |
|---|---|
| **Claude Code** | Auto-compact at 400K on Fable, Sonnet 5+, Haiku 5.5 and Opus 4.7+, triggered at around 367K. With `/autocompact 1M`, at around 967K. [Exceptions](https://code.claude.com/docs/en/model-config#sessions-that-run-past-400k-on-auto): versions earlier than 2.1.334, some scheduled tasks, resuming a session already past 400K, or more than about 180K of instructions and tools. |
| **Claude API** | 1M on current models, with no compaction imposed. [Threshold compaction](https://platform.claude.com/docs/en/build-with-claude/compaction-threshold), which must be enabled and is in beta, starts at 150K by default. This is a technical default, not advice on size. |
| **claude.ai, paid plans** | [1M, 500K or 200K](https://support.claude.com/en/articles/8606394-how-large-is-the-context-window-on-paid-claude-plans) depending on the model and product. These are limits, not recommendations. |

## Context rot: what the evidence shows

**Established: a large window is not used uniformly.**

- [Lost in the Middle](https://arxiv.org/abs/2307.03172) (2023) observes better results when the information is at the beginning or end of the context, and a marked drop in the middle.
- [NoLiMa](https://arxiv.org/abs/2502.05167) (2025) removes literal matches between question and answer. At 32K, 11 of the 13 models tested fall below 50% of their short-context score.
- [Chroma](https://www.trychroma.com/research/context-rot) (July 2025) tests 18 models. Their reliability drops as the input gets longer, especially with information that is similar but misleading. However, position has no notable effect in its information retrieval test: the "lost middle" is not a universal law.

**Established: results vary by model.** In the [Opus 4.6 system card](https://assets.claude.com/6a5fa276ac68b9aeb0c8b6af5fa36326e0e166dd.pdf) (table 2.18.A), Opus 4.6 scores 91.9 on the 256K variant of MRCR v2 with 8 needles, versus 10.8 for Sonnet 4.5. On the 1M variant, Opus 4.6 scores 78.3. The two variants use different problems: this gap alone does not measure the effect of length. Anthropic also specifies that the 1M result is not reproducible through the public API, because some problems exceed its limit; the score on those that fit is within one point.

**Not established: a breaking point at 400K for current models.** The studies above cover older models and often synthetic tasks. Anthropic describes "a performance gradient rather than a hard cliff" ([engineering blog](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents)).

**Another risk: reaching the end without knowing it.** In the [Opus 5.6 system card](https://www.anthropic.com/document/claude-opus-5-6-sonnet-5-6-system-card) (section 8.10), ProgramBench gives a single 1M window. Opus 5.6 exhausts it before submitting its work in 52% of tasks and scores 78.6%. When the program displays the remaining tokens, it reaches 95.4%. This result shows the value of knowing one's budget; it does not measure context rot.

### Compacting also has a cost

Compaction replaces the history with a summary and can lose details.

- [Benchmarks Are Surprisingly Compaction-Friendly](https://arxiv.org/abs/2610.31778) (preprint, 2026) varies the threshold from 160K to 380K in OpenCode. The scores of Opus 4.6 and GPT-5.4 do not change measurably. On ProgramBench, however, the first summary loses about a third of the anti-cheating rules. In real sessions, method instructions and prohibitions disappear about six times more than specifications.
- The study **does not test** a threshold close to 1M: it does not prove that 400K is better than 1M.
- [Beyond Token Savings](https://arxiv.org/abs/2609.32961) (preprint, 2026) finds that policies using about three times fewer tokens can be 20 to 80% slower than the agent without compression. This result concerns Qwen, an open-weight model, on Terminal-Bench 1.0.

**Field report, not reproduced.** An engineer at Fin reports [A/B tests on more than 700 Claude Code users](https://x.com/brian_scanlan/status/2128059784196997587): going from 320K to 500K costs 10% more and halves the number of compactions, "400k seemed to be a sweet spot". The protocol is not published. Conversely, a customer quoted in the [1M announcement](https://claude.com/blog/1m-context-ga) says they consume fewer tokens after going from 200K to 500K. A threshold that is too low is therefore not always economical.

## Cost, cache, limits and latency

An agent resends the entire conversation with every request. You therefore pay for the size of the context on every tool call, even when it contains nothing new.

The [API prices](https://platform.claude.com/docs/en/about-claude/pricing) for Opus 5.6 are, per million tokens, $4 for input, $5 for 5-minute cache writes, $8 for one-hour cache writes, $0.20 for cache reads and $20 for output. The unit price does not change up to 1M. The following calculation is derived from these prices:

| Context resent | Active cache, per request | Expired cache, rewritten for 5 minutes | Expired cache, rewritten for one hour |
|---:|---:|---:|---:|
| 200K | $0.04 | $1.00 | $1.60 |
| 367K | $0.07 | $1.84 | $2.94 |
| 967K | $0.19 | $4.84 | $7.74 |

*Calculation specific to this study, excluding new tokens and output. Sonnet 5.6 costs half as much.*

- **Haiku 5.5 is the exception.** Beyond 100K input tokens, cache included, [the entire request is billed at five times the price](https://platform.claude.com/docs/en/about-claude/pricing#long-context-pricing). The 400K `auto` threshold is far above this tier.
- **The cache expires.** In Claude Code, it lasts [one hour with a subscription and five minutes with an API key](https://code.claude.com/docs/en/prompt-caching#which-ttl-each-request-gets) by default. It is better to compact before a long break than after it.
- **Compacting breaks the conversation cache**, whereas `/rewind` returns to a prefix that is already cached ([documentation](https://code.claude.com/docs/en/prompt-caching#compacting-the-conversation)).
- **Rate limits.** On the API, cache reads [do not count](https://platform.claude.com/docs/en/api/rate-limits#cache-aware-itpm) toward input tokens per minute by default. With a subscription, they [still eat into the quota](https://claude.com/resources/articles/maximizing-the-value-of-your-claude-code-sessions).
- **Latency.** Google states that a longer request [generally has a higher time to first token](https://ai.google.dev/gemini-api/docs/long-context). No official measurement by context size was found for Claude.

## What do OpenAI and Google say?

| | Documented position | Incentive to stay below the maximum |
|---|---|---|
| **OpenAI** | By default, Codex uses [272K for GPT-6.3 Astra and 500K for GPT-6.2 Sol](https://developers.openai.com/codex/models), configurable up to 872K. | Beyond 272K of input, [the entire request](https://developers.openai.com/api/docs/pricing) moves to the long-context rate: input × 2, output × 1.5. |
| **Google** | The documentation encourages providing [all relevant information upfront](https://ai.google.dev/gemini-api/docs/long-context), while saying: "if you don't need tokens to be passed to the model, it is best to avoid passing them". It reports lower accuracy when several items must be retrieved. | Gemini CLI [compresses by default at 50%](https://github.com/google-gemini/gemini-cli/blob/main/docs/reference/configuration.md) of the context. Gemini 3.1 Pro Preview costs [more beyond 200K](https://ai.google.dev/gemini-api/docs/pricing). |

All three providers sell a large window, but their coding agents use only part of it by default. These settings are a matter of product and price; they do not prove a common quality limit.

## Does compaction avoid the middle of a task?

**No, no guarantee of this kind is documented.** `auto` chooses a size, not a good moment. The [documentation](https://code.claude.com/docs/en/prompt-caching#compacting-the-conversation) even advises compacting yourself "at a natural break in your work, such as between tasks, instead of waiting for auto-compaction to trigger mid-task".

### How the threshold is chosen

- **The value is set by Anthropic**, "per model for the best cost and performance" ([documentation](https://code.claude.com/docs/en/model-config#compaction-near-400k-on-a-1m-model)). Neither the method nor the results were found. The figure is therefore not presented as arbitrary, but its justification cannot be verified.
- **Today, it is the same number everywhere**: 400K for all current models with a native 1M window, including Haiku 5.5, even though its pricing changes at 100K.
- **It adjusts to size, not to the task.** Beyond about 180K tokens of instructions and tools, the window is [raised for the conversation](https://code.claude.com/docs/en/model-config#sessions-that-run-past-400k-on-auto), because a smaller window "can refill right after each compaction".

### When it triggers

| Finding | Level of evidence |
|---|---|
| The criterion described is how full the window is: compaction happens when the conversation [approaches the configured window](https://code.claude.com/docs/en/how-claude-code-works#when-context-fills-up). The [public mod types](https://github.com/anthropics/claude-code/blob/main/mods/types/claude-code.d.ts) also define `auto` by size: "the engine at its threshold or on a prompt too long". | Documented |
| It can occur **during a turn**, and therefore between two steps of the same piece of work. The [errors page](https://code.claude.com/docs/en/errors) mentions the case where "Claude Code compacted the conversation mid-turn"; so does the [changelog](https://github.com/anthropics/claude-code/blob/main/CHANGELOG.md). | Documented |
| Of 224 compactions recorded by one user, 84.8% occur after at least 11 Claude messages since the last human input ([issue #77509](https://github.com/anthropics/claude-code/issues/77509), August 2026). | User report: a single machine, heavy use of subagents, before the move to 400K |
| The request to wait for the end of the turn ([issue #90323](https://github.com/anthropics/claude-code/issues/90323)) was closed as "not planned" by a bot, for inactivity. | Observed; does not amount to a refusal by Anthropic |
| The local 2.1.352 binary contains names such as `tengu_turn_end_compaction_point` and `tengu_auto_compact_after_turn`. | Weak indication: the code is not readable, and their role and activation are unknown |

Because of the last indication, it cannot be claimed that no end-of-turn logic exists or is being trialed. Moreover, the end of a turn is not the end of a task. The exact moment of the check in the Claude Code loop is not documented. **Hypothesis:** it takes place between two requests to the model, once the tool results have been received.

The API is more explicit. [Threshold compaction](https://platform.claude.com/docs/en/build-with-claude/compaction-threshold#server-tools) accepts only a token-based trigger; with server tools, it is checked "at the start of each sampling iteration". [On-demand compaction](https://platform.claude.com/docs/en/build-with-claude/compaction-on-demand#when-to-compact) lets the application choose, after a completed turn. `pause_after_compaction` makes it possible to reinsert the latest messages, but does not delay the trigger. As for the count of remaining tokens, automatic [context awareness](https://platform.claude.com/docs/en/build-with-claude/context-windows#context-awareness) applies only to Sonnet 4.5 and Haiku 4.5. [Task budgets](https://platform.claude.com/docs/en/build-with-claude/task-budgets), in beta, help the model pace its work; they do not schedule compaction.

### What reduces the damage

- **Summary prepared in the background.** [`precomputeCompactionEnabled`](https://code.claude.com/docs/en/settings-reference#precomputecompactionenabled) reduces the wait. The documentation promises neither a better summary nor a better moment. Enabled by default on Pro, Max, Ultra and Team, in some sessions.
- **Idle compaction.** [`idleCompaction`](https://code.claude.com/docs/en/settings-reference#idlecompaction) acts after about one hour of inactivity, from 200K tokens and with the one-hour cache. It targets cost; a break can fall in the middle of a task.
- **Reloading.** The root `CLAUDE.md`, auto memory and the plan written in plan mode are [reread from disk](https://code.claude.com/docs/en/context-window#what-survives-compaction). For modified files, Claude receives only five paths at most.

The risk remains: according to the [session guide](https://claude.com/resources/articles/using-claude-code-session-management-and-1m-context), "bad compacts can happen when the model can’t predict the direction your work is going". It adds that, because of context rot, the model is then "at its least intelligent point".

### Keeping control of the timing

1. **Compact at each milestone**, with tests passing and before a new long step: `/compact keep the plan, the decisions and the remaining tests`. This is the simplest method; `/context` shows the remaining space. To keep the latest exchanges intact, choose a message in `/rewind`, then ["Summarize up to here"](https://code.claude.com/docs/en/checkpointing#rewind-and-summarize).
2. **Maintain a plan file** with the current step, decisions and prohibitions. An unexpected compaction then becomes recoverable.
3. **Guide the automatic summary** with a "Compact instructions" section in `CLAUDE.md`, or with a `PreCompact` hook: its stdout [becomes a summary instruction](https://code.claude.com/docs/en/hooks#precompact-output). A `SessionStart` hook with the `compact` matcher can [reinject the state](https://code.claude.com/docs/en/hooks-guide#re-inject-context-after-compaction) afterwards.
4. **Block only for a short critical phase.** A `PreCompact` hook with `"matcher": "auto"` that exits with code 2 [causes the preventive compaction to be skipped](https://code.claude.com/docs/en/hooks#precompact), and the conversation continues. Without this matcher, it also blocks `/compact`. `auto` also covers idle compaction. No rescheduling at the end of the task is documented. If the API has already rejected the request for exceeding the limit, blocking causes that request to fail.
5. **Raise the window for an indivisible task** with `/autocompact 1M`, then return to `auto`. Disabling auto-compact means having to monitor the limit yourself.
6. **Automate at the end of a turn with a mod** (untested idea). `$.session.compact({ instructions })` compacts "between turns" and fails if a turn is in progress ([mod types](https://github.com/anthropics/claude-code/blob/main/mods/types/claude-code.d.ts)). A `turn.complete` hook can call it after excluding subagents (`e.agentId`) and comparing `context.tokens` with a threshold, for example 300K. Do not reuse the 85% example from the types as is: `percent` relates to the model's window, i.e. 850K out of 1M, well after the trigger at around 367K. The end of a turn remains distinct from the end of a task, and one user reports that a stuck compaction [cannot be interrupted by the mod](https://github.com/anthropics/claude-code/issues/120661).

## Which policy to adopt

```mermaid
flowchart TD
    A["New request"] --> B{"Same task?"}
    B -->|No| C["/clear: fresh session"]
    B -->|Yes| D{"Lots of output, where only the conclusion matters?"}
    D -->|Yes| E["Subagent"]
    D -->|No| F{"Wrong track?"}
    F -->|Yes| G["/rewind"]
    F -->|No| H{"End of a step or long break?"}
    H -->|Yes| I["/compact with an instruction"]
    H -->|No| J["Continue; auto-compact at around 367K"]
```

*Proposed policy for Claude Code, based on the [session guide](https://claude.com/resources/articles/using-claude-code-session-management-and-1m-context) and the `auto` setting.*

| Situation | Advised setting |
|---|---|
| **Everyday development**, 1M model | `auto` (400K), with no override |
| **Need to connect scattered elements**: cross-cutting audit, large diff, long migration whose history remains useful | `/autocompact 1M` for this task, then `/autocompact auto` |
| **Tight budget or short tasks** | Try `/autocompact 200k`; watch for file rereads and things forgotten |
| **High-volume Haiku 5.5** | `/autocompact 100k`, to aim for the base rate; check actual usage |
| **Gateway limited to 200K** | `CLAUDE_CODE_AUTO_COMPACT_WINDOW=200000` |
| **Custom agent on the API** | Choose an explicit threshold. Anthropic advises [on-demand compaction](https://platform.claude.com/docs/en/build-with-claude/compaction) when it is available. |

The 100K and 200K values are this study's starting points, not Anthropic recommendations. `CLAUDE_CODE_DISABLE_1M_CONTEXT=1` imposes a 200K window: reserve it for a strict constraint.

Two precautions apply whatever the threshold:

- **Put the rules outside the conversation.** The root `CLAUDE.md` is [reread after compaction](https://code.claude.com/docs/en/context-window#what-survives-compaction). A critical prohibition should become a hook or a permission rule.
- **Write useful state to files**: plan, decisions, remaining tests. On the API, the memory tool plays this role. [Context editing](https://platform.claude.com/docs/en/build-with-claude/context-editing) removes old tool results, at the cost of partially invalidating the cache.

## The smallest useful experiment

1. **Check that the question arises.** Record the maximum context size over a week of sessions. If almost none exceeds 367K, 400K and 1M behave the same way: keep `auto`.
2. **Otherwise, compare on three long real tasks.** Start from the same commit and run each task three times at 400K and three times at 1M, with the same model and the same effort. At the start, give a verifiable prohibition in the conversation.
3. **Measure** the tests passed, compliance with the prohibition, total cost, duration and number of compactions.

**What would change the recommendation:** move to 1M if 400K repeatedly causes tasks to fail or the prohibition to be forgotten, for an acceptable extra cost. Try 200K if quality stays the same and the total cost falls. Eighteen runs detect only large differences.

## Uncertainties

- **The threshold's own effect.** No public comparison that we found pits 400K against 1M on Opus 5.6 or Sonnet 5.6, with quality and cost measured.
- **Anthropic's internal data.** The phrase "best cost and performance" is not accompanied by any published result in the pages consulted.
- **Stability.** `auto` can change with a model or a version. The changelog for version 2.1.334 announced a gradual rollout: the default may not have reached all accounts. Running `/autocompact` without a value displays the active setting.
- **Timing of compaction.** No end-of-task detection is documented, but its absence is not proven: Claude Code's code is not readable and some settings come from the server.
- **No trial carried out here.** The behaviors described come from the documentation, not from direct observation. Only text strings from the 2.1.352 binary were inspected, without launching a session.

## Sources

Consulted on December 27, 2026. Latest Claude Code version in the changelog: 2.1.358. Reference Claude models: Opus 5.6, Sonnet 5.6, Haiku 5.5 and Fable 5.2. The X posts were verified through X's official embed service, except for the X article noted in the text.

- Anthropic, API: [context windows](https://platform.claude.com/docs/en/build-with-claude/context-windows), [models](https://platform.claude.com/docs/en/models/overview), [pricing](https://platform.claude.com/docs/en/about-claude/pricing), [rate limits](https://platform.claude.com/docs/en/api/rate-limits), [compaction](https://platform.claude.com/docs/en/build-with-claude/compaction), [threshold compaction](https://platform.claude.com/docs/en/build-with-claude/compaction-threshold), [on-demand compaction](https://platform.claude.com/docs/en/build-with-claude/compaction-on-demand), [context editing](https://platform.claude.com/docs/en/build-with-claude/context-editing), [task budgets](https://platform.claude.com/docs/en/build-with-claude/task-budgets) and [memory tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/memory-tool).
- Anthropic, Claude Code: [model configuration](https://code.claude.com/docs/en/model-config), [context window](https://code.claude.com/docs/en/context-window), [prompt caching](https://code.claude.com/docs/en/prompt-caching), [best practices](https://code.claude.com/docs/en/best-practices), [how it works](https://code.claude.com/docs/en/how-claude-code-works), [settings reference](https://code.claude.com/docs/en/settings-reference), [hooks](https://code.claude.com/docs/en/hooks), [hooks guide](https://code.claude.com/docs/en/hooks-guide), [errors](https://code.claude.com/docs/en/errors), [checkpointing](https://code.claude.com/docs/en/checkpointing), [mod types](https://github.com/anthropics/claude-code/blob/main/mods/types/claude-code.d.ts) and [changelog](https://github.com/anthropics/claude-code/blob/main/CHANGELOG.md), dated using the [npm releases](https://registry.npmjs.org/@anthropic-ai/claude-code).
- Anthropic, claude.ai: [context window on paid plans](https://support.claude.com/en/articles/8606394-how-large-is-the-context-window-on-paid-claude-plans).
- Anthropic, articles: [context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents), [1M availability](https://claude.com/blog/1m-context-ga), [sessions and 1M](https://claude.com/resources/articles/using-claude-code-session-management-and-1m-context) and [session optimization](https://claude.com/resources/articles/maximizing-the-value-of-your-claude-code-sessions).
- Anthropic, system cards: [Opus 4.6](https://assets.claude.com/6a5fa276ac68b9aeb0c8b6af5fa36326e0e166dd.pdf) and [Opus 5.6 and Sonnet 5.6](https://www.anthropic.com/document/claude-opus-5-6-sonnet-5-6-system-card).
- User reports on GitHub: [issue #77509](https://github.com/anthropics/claude-code/issues/77509), [issue #90323](https://github.com/anthropics/claude-code/issues/90323) and [issue #120661](https://github.com/anthropics/claude-code/issues/120661).
- Identified posts: [Thariq Shihipar](https://x.com/trq212/status/2044653085415604473), [Lydia Hallie](https://x.com/lydiahallie/status/2127937350835806672) and [Brian Scanlan](https://x.com/brian_scanlan/status/2128059784196997587).
- OpenAI: [Codex models](https://developers.openai.com/codex/models) and [API pricing](https://developers.openai.com/api/docs/pricing).
- Google: [long context](https://ai.google.dev/gemini-api/docs/long-context), [Gemini pricing](https://ai.google.dev/gemini-api/docs/pricing) and [Gemini CLI configuration](https://github.com/google-gemini/gemini-cli/blob/main/docs/reference/configuration.md).
- Research: [Lost in the Middle](https://arxiv.org/abs/2307.03172), [NoLiMa](https://arxiv.org/abs/2502.05167), [Context Rot, Chroma](https://www.trychroma.com/research/context-rot), [Benchmarks Are Surprisingly Compaction-Friendly](https://arxiv.org/abs/2610.31778) and [Beyond Token Savings](https://arxiv.org/abs/2609.32961).
- Third-party account, cited for the "300-400k" figure: [How Boris Uses Claude Code](https://howborisusesclaudecode.com/).
