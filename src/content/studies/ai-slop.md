---
sourceId: ai-slop
title: AI Slop
description: Understand how AI Slop arises and spreads, analyze the Slop Manifesto, and evaluate checks suited to the web, media, and software contributions.
created: 2026-12-15T14:16:57Z
updated: 2026-12-15T14:34:40Z
primaryTheme: ai-content-quality
secondaryThemes:
  - Content Provenance
  - Moderation
  - Code Review
hashtags:
  - "#AISlop"
  - "#ContentProvenance"
  - "#CodeReview"
sourceFingerprint: 278df65257495d51d07aa2e21e2080fe6baa9a515a5fa7e108946c6d8dcd04f3
---

**Question.** How can we limit the spread of low-quality generated content without excluding useful AI-assisted contributions or shifting the entire cost of verification onto readers, moderators, or maintainers?

**Recommendation.** Judge the result against observable criteria proportionate to its intended use. Automate checks with verifiable outcomes, reserve human review for ambiguous or high-impact cases, and treat provenance as separate information. Do not reject content solely on the basis of an AI detection score.

## Three distinct questions

Merriam-Webster defines *slop* as low-quality digital content produced by AI, usually in quantity [1]. Volume amplifies the problem but is not a sufficient criterion. To make a decision about a piece of content, separate three questions:

- **Quality:** Does the result meet the need, and can the important points be verified? A fictional image explicitly presented as such can be effective; the same image presented as evidence of an event requires corroboration.
- **Provenance:** What do we know about how it was created, what changes it underwent, and who attests to that? A faithful, reviewed AI-assisted translation is not the same as an article full of fabricated references.
- **Distribution:** Is this an isolated case or repeated behavior that overwhelms a channel? Humans can produce spam, and factual errors can be unintentional. Poor quality alone establishes neither intent to deceive nor AI use.

## How slop is produced and spreads

### Observable failures

These examples show reasons to request corrections, not clues to origin. Human-written text can have the same faults; AI-assisted output can have none of them.

| Failure | Example | Cost shifted to the recipient |
| --- | --- | --- |
| Unsupported claim | A comparison cites a real report that does not contain the stated figure. | Find the evidence or correct a decision already made on the basis of that figure. |
| Little added value | Pages for multiple cities repeat the same text without local information. | Search through several results for information that is not there. |
| Apparent decision | A meeting summary presents an option that was debated as a decision that was made. | Reread the discussion and determine who decided what. |
| Technically plausible but unnecessary or fragile work | A pull request introduces an abstraction and tests for its structure to handle a single business case. | Separate the useful change from the refactoring, recover the contract, and check that a regression would be caught. |
| Misleading context | A synthetic image is presented as a photograph of a real event. | Find the original context and corroborate the event. |

A long piece of writing is not necessarily slop: explaining a difficult decision in detail can reduce back-and-forth. Conversely, a short, categorical, unverifiable sentence can cost an hour. A generation error is a defect; the risk increases when it is distributed as a verified result or copied into a reference document. Fraud or a disinformation campaign involves additional criteria, notably deception, and should not be reduced to a mere editorial defect.

### The economics of production and review

**Cost shifting.** If generation reduces writing time without reducing verification time, throughput can rise without a collective gain. For a team, track author preparation time, reviewer time, back-and-forth, and post-delivery corrections separately. An hour saved on writing and two added to review is not a gain, even if the document arrives sooner. A large change, by contrast, can be justified if the benefit is clear and the evidence makes review less costly.

**Amplification.** When a channel rewards output volume or engagement, it can reward visibility without measuring usefulness. The manifesto adds a hypothesis about accumulation: a bad summary kept in a knowledge base can give the next agent incorrect context, and that agent's answer can in turn be copied [10, points 7–9]. This reuse loop does not require retraining the model. To break it, correct the reference entry and material derived from it, not just the latest answer.

### What two field studies show

- **Office work.** BetterUp Labs and Stanford Social Media Lab use *workslop* for generated deliverables that look finished but shift work onto colleagues. In their September 2025 online survey of 1,150 full-time office workers in the United States, 40% of respondents said they had received it in the preceding month. The reported average time was about two hours per incident [11]. These are self-reports and estimates, not observed durations or a causal estimate of AI's effect on productivity.
- **Social media.** DiResta and Goldstein studied 125 Facebook pages that had each posted at least 50 generated images. Some unlabeled images were recommended to people who did not follow those pages. The authors distinguish spam, scams, and other creators rather than attributing the same intent to the whole sample [12]. This targeted sample measures neither the prevalence of AI Slop on Facebook nor the causal effect of generation on engagement.

## No AI Slop: A Manifesto

Written by speakers and participants at the AIE Code Summit 2026, the manifesto follows the form of the *Agile Manifesto*: contrasting values followed by 22 points that mix observations, hypotheses, and commitments [10]. Where Merriam-Webster describes low-quality content produced by AI [1], the manifesto emphasizes **effort shifting**: the author puts in less effort than they ask of the recipient to understand the result [10, points 2–5]. This criterion helps identify avoidable costs, but it is not a classification threshold: a concise expert opinion can legitimately take longer to study than it took to write.

### The five values in practice

The wording on the left comes from the manifesto [10]; the decisions on the right are applications proposed by this study.

| Value | Concrete decision |
| --- | --- |
| **Outcomes** over output | For documentation, check that a reader can complete the intended task. For a fix, establish what behavior changed. Do not use page or pull request counts as a measure of outcomes. |
| **Understanding** over speed | Before submitting a change, be able to explain the contract and the diff's effect on callers. Faster delivery is not useful if the reviewer has to reconstruct both. |
| **Our own thinking** over a model's first draft | Formulate your own diagnosis or question before adopting the model's answer. Check decisive points against sources, decisions already made, or observed behavior. |
| **Better work** over easier work | Use AI to explore options or clarify a document, then remove what does not help the recipient. The ease of producing output does not remove the need to choose what is worth keeping. |
| **Improving the system** over patching the output | If multiple changes fail the same verifiable rule, make it explicit in a test or shared check. If it calls for judgment, clarify the review criterion rather than inventing an automated style check. |

### Reading the 22 points

- **1–5 — Asymmetry and responsibility.** Agents can submit work much faster than a human can review it. The authors do not hold the tool responsible for what is delivered: the person passing along the result must assess its quality and make it understandable. The claim that review cost “stays constant” in point 5 is figurative: good tools can make a review cheaper, while a poor diff can make it take longer.
- **6–9 — Accumulation and incentives.** The text links repeated workarounds, a bias toward adding code, pressure to produce, and reuse of poor content to deterioration of the working system. These are proposed mechanisms, not an effect measured by the manifesto. They invite a search for why the same problem keeps returning: an incorrect source, an implicit rule, or a poorly chosen volume target.
- **10–13 — Protect attention and clarify intent.** The signatories want to improve the work rather than produce it with less effort. They advocate for tools that make it easier both to express the need and to understand the result. Before generating anything, explore the code, documentation, and existing solutions to decide what actually needs to change.
- **14–16 — Take responsibility, disclose, and review.** The signatories take responsibility for the intent and consequences of what they deliver, identify material drafted by an agent, and check what matters before sending it. On the receiving side, the text recommends giving considerate feedback and asking the author to revise the work. The request becomes actionable when it names the defect: “Which source supports this figure?” rather than “This looks like AI.”
- **17–18 — Choose what to review.** It is still useful to review something: the plan, design, code, or result, depending on what is at stake. Agent reviews, linters, and checkers supplement that judgment without replacing it. For an ambiguous business rule, the contract is often the right target for review; a static check cannot decide what the product should do.
- **19–22 — Measure the effect and adjust the rules.** The manifesto prioritizes actual use over lines of code, tokens, or the number of agents involved. It does not condemn all unreviewed output: a private, disposable draft does not have the same consequences as reference documentation. It advocates checks for recurring errors and does not present its resolutions as a policy that applies everywhere.

### From manifesto to workable policy

For a **pull request**, ask for a short contract, what the author verified, and what remains uncertain. Then tailor the review: check a label change against the displayed result; check a business rule change against expected cases defined independently of the diff [9]. If an agent drafted a substantial part of the change, disclosure with context helps focus questions but replaces neither evidence nor the author's responsibility.

**Stricter example: Ghostty.** Its policy requires external contributors to disclose any AI use, giving the tool and scope of assistance, to be able to explain their code without AI, and to review and edit generated text before submitting it in issues or discussions. It prohibits generated media and exempts maintainers from these rules [13]. These requirements are a local governance choice; they do not all follow from the manifesto. The policy records what Ghostty requires, not how the rules affect its review time.

**Limitation.** The manifesto takes a professional stance. It establishes neither a risk threshold nor a way to check disclosures, and it does not demonstrate that a team saves time by applying its resolutions. Turn its values into explicit local rules, then measure their effects on authors and recipients.

## Checks by channel

| Channel | First check | When to look further and what the check cannot establish |
| --- | --- | --- |
| Articles and web pages | Verify important claims against their sources; group near-duplicates to assess what they actually add. | A working link does not prove that it supports the claim. Similarity helps with triage: a translation or update can legitimately reuse content. |
| Images and videos | Verify the caption, source, and Content Credentials if available; seek independent confirmation if the media serves as evidence. | A valid signature does not prove that the scene is real or that the caption is accurate. Missing metadata does not establish that the media was generated either [5]. |
| Pull requests | Require a goal, a diff limited to the need, and relevant CI results; review changes against the contract. | Passing CI is not enough if the assertions repeat the implementation's mistake. For an important flow, check an observable outcome derived from the contract, not from the generated code [9]. |

**A documented rule, not a measure of effectiveness.** Google Search defines *scaled content abuse* as producing many pages primarily to manipulate rankings rather than help users, regardless of how the pages are created [2]. This illustrates a rule based on publishing behavior, not a general ban on generated content.

**Field experience: curl.** In January 2026, Daniel Stenberg reported that the proportion of confirmed security reports, previously above 15%, had fallen below 5% starting in 2025. curl ended its bug bounty but kept a reporting channel [6]. In October, Stenberg reported that bogus reports had virtually disappeared since spring, while the project now had to handle a high volume of useful but often verbose reports [7]. The project's policy asks for brief, clear explanations [8]. This is a local case, not a measure of the share of generated reports or proof that ending the bounty alone explains the change. It shows why quality and triage time should be measured separately.

## What the tools can establish

**Text detectors.** OpenAI withdrew its classifier in July 2023 for lack of reliability. On its English-language evaluation set, it identified 26% of generated texts and incorrectly classified 9% of human-written texts as generated [3]. Liang et al. found that the detectors they studied misclassified human-written texts by non-native English writers [4]. These are dated results specific to the tools and datasets evaluated, not expected rates for a current detector or for French. Even correct attribution does not say whether the content is useful or accurate.

**Content Credentials.** C2PA 2.3 can validate the signature and integrity of a manifest cryptographically bound to the file, after which trust in the signer can be assessed. Assertions can describe edits or AI use; they certify neither their own completeness nor the truth of what the media shows. Adoption is optional, and some transformations can break the provenance chain [5, sections 6–7]. Record “unknown provenance” when no usable evidence is available, not “AI-generated.”

## Proposed triage

```mermaid
flowchart TD
    Intake["Submitted content"] --> Checks["Verifiable checks by channel"]
    Checks --> Decision{"Conclusive checks and low risk?"}
    Decision -->|Yes| Accept["Publish or accept"]
    Decision -->|No| Review["Human review of evidence and impact"]
    Review -->|Criteria met| Accept
    Review -->|Fixable issue| Revision["Request a correction and explain why"]
    Revision --> Intake
    Review -->|Unresolved issue| Hold["Withhold publication and document why"]
```

*Proposed, untested flow: the level of review depends on risk and available evidence, not on automatic attribution to AI.*

On a high-volume public channel, use near-duplicates and submission spikes to prioritize review. Rate limits can preserve triage capacity, but they can also delay legitimate contributions; keep a way to request reconsideration. At intake, ask for verifiable evidence appropriate to the format, not a generic assurance that “everything was checked.”

## Minimal experiment before adoption

On a single channel, replay **30 recent submissions** under both the current rules and the proposed triage, without changing the actual decisions. Draw a random sample from the submission stream and add a few difficult cases (useful AI-assisted content, poor human-written text, missing provenance, and a legitimate near-duplicate). Report the added cases separately to avoid distorting the rates for the submission stream. Have two independent reviewers establish a reference without an attribution score, documenting disagreements.

Compare the **total human triage time** for the two workflows, then count separately the acceptable content wrongly withheld and the blocking defects missed. Use different reviewers for the same submission and alternate who applies each method to limit memory and experience effects. Before the trial, set a threshold for a worthwhile gain on that channel, for example a 20% time saving. Do not automate acceptance if the workflow lets a serious defect through in this sample. A trial this size can rule out a clearly bad rule, not demonstrate that a rare defect is under control. If grouping duplicates produced most of the savings, keep that check without adding an AI detector.

To test a manifesto-inspired measure that changes how work is prepared, supplement the replay with a trial **on new submissions**: compare the current process with a form that asks for the goal and relevant evidence, without changing other rules at the same time. Assign comparable submissions to the two processes. Also measure authors' preparation time, clarification requests, and abandoned submissions: less review time is not a collective gain if it costs more preparation time or prevents useful contributions from being completed.

## Sources

External sources accessed on December 15, 2026.

1. Merriam-Webster, [2025 Word of the Year: Slop](https://www.merriam-webster.com/wordplay/word-of-the-year-2025) — definition of the term.
2. Google Search Central, [Spam policies for Google web search — Scaled content abuse](https://developers.google.com/search/docs/essentials/spam-policies#scaled-content-abuse) — rule applicable to Google Search.
3. OpenAI, [New AI classifier for indicating AI-written text](https://openai.com/index/new-ai-classifier-for-indicating-ai-written-text/) — English-language evaluation and withdrawal note (2023).
4. Liang et al., [GPT detectors are biased against non-native English writers](https://arxiv.org/abs/2304.02819) — experimental study (2023).
5. C2PA, [C2PA and Content Credentials Explainer, version 2.3](https://spec.c2pa.org/specifications/specifications/2.3/explainer/Explainer.html) — operation, trust model, and limitations.
6. Daniel Stenberg, [The end of the curl bug-bounty](https://daniel.haxx.se/blog/2026/01/26/the-end-of-the-curl-bug-bounty/) — reported confirmation rates and the January 2026 decision.
7. Daniel Stenberg, [“ignore the slop”](https://daniel.haxx.se/blog/2026/10/22/ignore-the-slop/) — changes in reporting volume and quality in October 2026.
8. curl, [Vulnerability Disclosure Policy](https://curl.se/dev/vuln-disclosure.html) — reporting rules and concision requirements.
9. Related study, [Testing AI-Generated Code](/studies/testing-ai-generated-code/#the-oracle-must-come-from-the-contract) — test oracle independence.
10. AIE Code Summit 2026 speakers and participants, [No AI Slop: A Manifesto](https://slopmanifesto.com/) — definition based on the cost of understanding, and commitments to responsibility and review.
11. BetterUp Labs and Stanford Social Media Lab, [Workslop: The Hidden Cost of AI-Generated Busywork](https://www.betterup.com/workslop) — self-reported findings from the September 2025 survey.
12. Renée DiResta and Josh A. Goldstein, [How spammers and scammers leverage AI-generated images on Facebook for audience growth](https://misinforeview.hks.harvard.edu/article/how-spammers-and-scammers-leverage-ai-generated-images-on-facebook-for-audience-growth/) — observational study (2024).
13. Ghostty, [AI Usage Policy](https://github.com/ghostty-org/ghostty/blob/main/AI_POLICY.md) — contribution policy on the `main` branch on the access date.

