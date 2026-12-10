---
sourceId: adversarial-code-review
title: Adversarial Code Review
description: Evaluate review of a diff against a Spec by an independent Critic Agent, alongside tests and human review.
created: 2026-12-10T22:32:32Z
updated: 2026-12-10T22:32:32Z
primaryTheme: testing-and-verification
secondaryThemes:
  - Code review
  - AI agents
  - Spec compliance
hashtags:
  - "#CodeReview"
  - "#AIAgents"
  - "#SoftwareTesting"
sourceFingerprint: 11e7ac23cd6f43185171534c5cdc1636ca5d0179a82f9856e042e329b1fa7941
---

**Question.** Does a separate review session detect contract violations that tests and the Builder Agent's self-review miss, at an acceptable triage cost? The decision is whether to add this check to the usual review, and for which changes.

**Initial recommendation.** Try one non-blocking Critic Agent on pull requests with an explicit Spec and where a deviation would have a tangible impact. Keep the tests and the human decision. Add parallel Critics only if the first trial reveals useful defects and identifies an insufficiently covered review angle.

## The published pattern

The **Builder Agent** implements the request. In a fresh session, the **Critic Agent** compares the Spec and diff without the Builder Agent's reasoning history. It looks for deviations, not a competing implementation. AS DLC describes a `PASS` verdict or findings that specify the violated contract, impact, fix and necessary tests. The **Moderator** belongs to the parallel variant: it deduplicates and prioritizes findings from read-only Critics before returning a single list [1].

```mermaid
flowchart TD
    Builder["Builder Agent"] --> Quality{"Quality Gate"}
    Quality -->|Fail| Builder
    Quality -->|Pass| Critic["Critic Agent · fresh session"]
    Context["Spec + revision diff"] --> Critic
    Critic -->|Confirmed deviations to fix| Builder
    Critic -->|PASS| Human["Acceptance Gate · human review"]
```

Single-Critic Agent variant, based on the AS DLC workflow and three levels of control [1, 2].

The **Quality Gate** checks properties already encoded in tools (compilation, lint, tests). The **Review Gate** is probabilistic: it looks in particular for semantic or architectural deviations those checks do not exercise. The **Acceptance Gate** remains human; a `PASS` means no deviation was reported in the context examined, not that compliance has been proven [1, 2].

## When this check adds value

- **Explicit contract, subtle defect.** An example documented by AS DLC: a time filter that passed tests loaded records before filtering them in memory, although the Spec required database filtering for large datasets. This is a reported case without a comparison group; it illustrates the kind of defect sought, not a measured improvement [1]. If a targeted test can subsequently verify the invariant, retain it as a deterministic check.
- **Ambiguous Spec or Spec changed in the PR.** Distinguish a violation from a specification question. Reference the Spec version applicable to the diff; if the PR changes the contract, have a person approve that change before using it as the review reference. The **Blueprint** describes implementation constraints, the **Contract** verification criteria [3].
- **Incomplete or shared context.** A fresh session removes shared history, not the blind spots of the same model or errors in a shared Spec. An isolated diff can hide a caller or cross-module invariant. Give the Critic Agent read access to relevant files from the same revision and have it flag what it cannot determine. For a cross-cutting change, scope the review by contract rather than silently truncating the diff.
- **Cost of noise.** Multiple Critics may report the same problem or make contradictory requests. The Moderator handles duplicates but does not create evidence. A remark citing neither a requirement nor verifiable code is a question, not grounds for rejection. Compare triage time with useful defects before increasing the number of sessions.

**Separate empirical evidence.** In the *CR-Bench-v2* preprint, the best evaluated systems detect about one third of reference defects on review tasks derived from SWE-Bench, with repository access [4]. The benchmark does not compare the AS DLC pattern with Builder Agent self-review against the same Spec. This result is a reminder that automated review can miss defects; it predicts neither this pattern's recall nor the benefit of multiple Critics.

## Proposed pilot: measure the benefit of a separate session

1. **Freeze 12 diffs and their Specs.** Select representative cases with green Quality Gates: eight changes with a known deviation and four with no known deviation. Have a person establish the reference before the trial; keep the answer key out of the agents' context. Examples include filtering performed at the wrong level, an inclusive boundary treated as exclusive, or an unspecified result order.
2. **Compare two reviews of the same diff.** Self-review in the Builder Agent's session, then an independent review in a session without the Builder's transcript. Use the same model, review instructions, budget and artifacts; record the model, Spec and prompt versions. The treatment being tested is context separation, not model choice.
3. **Adjudicate without knowing the origin of findings.** Require a contract reference, a location in the diff or code from the same revision, and an observable consequence. Count known defects found, newly confirmed defects, invalid findings and human triage time. A newly confirmed defect does not become a false positive because it was missing from the reference. Separate Spec questions and preferences from defects.
4. **Set the threshold before the trial.** Example local rule: continue in advisory mode if the Critic finds at least two important defects missed by self-review, with at most one invalid finding per confirmed defect and a median triage time under five minutes per diff. Otherwise, first improve the Spec, reading scope or tests, according to the cause of the errors. This small sample helps decide whether to run a larger trial; it does not justify blocking merges.

No pilot execution or cost measurement was performed for this study.

## Sources

1. [AS DLC — Adversarial Code Review](https://asdlc.io/patterns/adversarial-code-review/), updated October 5, 2026; roles, workflow and reported case.
2. [AS DLC — Context Gates](https://asdlc.io/patterns/context-gates/), updated July 15, 2026; distinction between Quality Gate, Review Gate and Acceptance Gate.
3. [AS DLC — Specs](https://asdlc.io/patterns/the-spec/), updated October 5, 2026; Blueprint and Contract.
4. [Pereira et al. — CR-Bench-v2: Evaluating the Real-World Utility of AI Code Review Agents](https://arxiv.org/abs/2611.02566), preprint dated November 2, 2026; benchmark and detection rate.

Sources accessed December 10, 2026.

