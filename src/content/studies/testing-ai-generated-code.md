---
sourceId: testing-ai-generated-code
title: Testing AI-Generated Code
description: Combining TDD, risk-based testing, mutation testing, and the test pyramid to verify AI-generated code.
created: 2026-12-10T15:35:02Z
updated: 2026-12-10T15:35:02Z
primaryTheme: testing-and-verification
secondaryThemes:
  - AI-generated code
  - TDD
  - Mutation testing
hashtags:
  - "#AIGeneratedCode"
  - "#SoftwareTesting"
  - "#TDD"
sourceFingerprint: 8da65b5778ca425dc05b0ba27975ba316bd72b5f95a23e922a569cd9fc5dd12a
---

**Question.** When AI can produce both the implementation and the tests, how can we verify that the tests enforce the contract rather than reproduce the same mistake? This study evaluates a strategy for validating delivered code, not the probabilistic behavior of a feature that itself calls a model.

**Initial recommendation.** Start from a contract and its risks, observe a relevant test fail before the fix, then verify that the assertions detect plausible defects. Choose the narrowest level capable of reproducing each risk. Increase scope when the risk depends on a real boundary, not just because the lower level is green. This is a proposed synthesis, not a protocol whose combined effectiveness has been measured.

## Four practices, four decisions

| Practice | Decision it informs | What it does not demonstrate |
| --- | --- | --- |
| Test-Driven Development (TDD) [1] | What observable behavior should fail before the change? Follow *Red → Green → Refactor*. | A red test may impose a bad rule or fail because of the test setup. Read the cause of the failure. |
| Risk-based testing [2] | Which scenarios should be prioritized, given the likelihood and impact of a defect? | A risk category is not proof of coverage; uncertainty about the contract still needs to be resolved. |
| Mutation testing [3] | Do the tests detect a fault injected into the code, for example `>` changed to `>=`? | A good score proves neither that the oracle is correct nor that there are no defects outside the generated mutations. |
| Test pyramid [2], [4] | Which level actually observes the failure: unit, integration, contract, or end-to-end journey? | It is neither a mandatory execution order nor a quota. A deployment risk does not become unit-testable by adding mocks. |

Here, “Mutating tests” is interpreted as *mutation testing*: the tool temporarily changes **production code**, then reruns the tests. Varying inputs tests other cases; that is complementary, but it is not the same mechanism. A surviving mutant may reveal a weak assertion, a missing case, or a change that is equivalent for all valid inputs. Examine the observable behavior before adding a test or excluding the mutant. Also read the details of the states: Stryker counts timeouts as detected, which does not mean an assertion failed [3].

## The oracle must come from the contract

The **oracle** is what lets us determine which response or effect is expected. Take it from a validated requirement, independently calculated business examples, an API contract, or an invariant. Do not derive the expected value from the function under test, or accept a snapshot just because it matches the agent’s first output. A second agent can propose counterexamples; it does not make the oracle independent if both agents rely on the same unverified assumption. The ISTQB reference distinguishes test independence from traceability to the test basis [2].

In practice, have the acceptance criteria produced or reviewed **before** implementation; if the code already exists, rerun the test on the previous revision or on an intentionally faulty version. Expect a behavior-related failure, not a missing import. Once the implementation is green, any change to an acceptance assertion must be justified by the contract, not by the new code’s output. The cause matters as much as the color: an assertion can kill a mutant for a reason unrelated to the risk.

**Empirical evidence.** EvalPlus expanded HumanEval with more cases and found incorrect generated solutions that passed the original suite. This result concerns a function-synthesis benchmark, not changes made in a production repository; it illustrates the risk of an insufficient suite, without measuring the benefit of the four practices combined [5].

## Scale up a risk, not a scenario

```mermaid
flowchart TD
    Risk["Product risk and expected behavior"] --> Level["Choose the level that reproduces the failure"]
    Level --> Proof["Verify that the test fails for the right reason"]
    Proof --> Residual{"Which risk remains unproven?"}
    Residual -->|Missing case or assertion| Same["Strengthen the test at the same level"]
    Residual -->|Real boundary not exercised| Wider["Test the boundary at a broader level"]
    Residual -->|Cannot be reduced by a test| Decision["Mitigate another way or record acceptance"]
    Residual -->|No significant risk identified| Stop["Stop without duplicating cases"]
    Same --> Proof
    Wider --> Proof
```

*Proposed decision loop based on ISTQB risk control and the test pyramid [2], [4].*

### Example: prioritizing reservation tests

**Proposed example: seat reservations with a capacity limit and command replay.** The contract allows a reservation that exactly fills capacity, rejects exceeding it, and creates only one reservation if the same command is replayed.

**Starting assumption:** a release introduces requests that may be replayed after a timeout and affects the capacity calculation. Rank defects according to their business impact and likelihood in this change, without inventing probabilities [2, § 5.2].

| Priority and risk | Impact and likelihood | Selected test |
| --- | --- | --- |
| 1 — A replayed command creates two reservations. | High: seats may be double-booked. Plausible: the release introduces replay, and two requests may overlap. | API integration + real database for deduplication; client test to verify that it reuses the idempotency key after a timeout. |
| 2 — The capacity rule rejects the last seat or allows an over-capacity reservation. | High in case of overselling; more limited for an erroneous rejection. Plausible: the calculation changes. | Unit: with 10 seats and 8 taken, accept a request for 2 and reject a request for 3. The StrykerJS example below verifies that the boundary test detects the `>` → `>=` mutant. |
| 3 — Confirmation text has incorrect punctuation. | Low: the result remains understandable and the wording has not changed. | No new automated test for this release; accept this risk rather than delaying tests for the first two. |

**Priority scenario, proposed and not executed.** Start with an event with 10 seats, 4 of which are taken. Send two requests for the same 2-seat booking with the same idempotency key over two connections. In the test harness, synchronize the attempts before the write to exercise concurrency without relying on a `sleep`. If the API contract says that a replay returns the initial result, verify that both responses yield the same reservation ID, not that the second one fails. Also verify in the database that only one reservation was created for this command and that 4 seats remain available, not 2. Since both requests would fit within capacity, a rejection for insufficient seats cannot mask the deduplication defect.

**Residual risk and release decision.** The integration test does not tell us whether the client retains its key. In the client test, simulate a lost response after sending and verify that the replay uses the same key. If this behavior is observable only in the browser, write one targeted end-to-end journey. In this example, do not release replay until deduplication and key reuse have been verified; the punctuation risk does not block release.

A test reduces the risk of **not detecting** a regression under the conditions exercised. The database constraint reduces the risk of double booking in production. If the risk is instead about configuration, load, or poorly specified user behavior, a deployment test, a load measurement, or an exploratory session may be more useful than another E2E test [2].

### Example: a test pyramid for the last seat

**Proposed suite, not executed.** Two clients see the last available seat. The first reserves it; the second then submits its request from a page that still shows one seat. In this example, the API reports a sold-out event with `409` and the code `SOLD_OUT`. Each level covers a failure that the lower level cannot demonstrate [2, § 5.1.6], [4].

| Level | Case to automate | What the test establishes |
| --- | --- | --- |
| **Base — unit tests** | Test `canReserve` just below capacity, exactly at the limit, and above it, without a server or database. | The arithmetic rule accepts equality and rejects exceeding capacity. |
| **Middle — API integration + real database** | With one seat remaining, launch two concurrent requests from **distinct clients**, with different idempotency keys. Verify one acceptance, a `409 SOLD_OUT`, and one persisted reservation. | The capacity check remains correct when writes overlap. This is distinct from replaying the same command: here, the two requests must not be deduplicated. |
| **Top — one end-to-end journey** | Open the page with one seat remaining, reserve it via the test API for another client, then submit from the page that has remained open. Verify that the interface displays the “Sold Out” state and no confirmation. | The browser, API, and interface correctly handle a stale display. The scenario does not depend on a race between two browsers. |

Do not replay every boundary in the browser: they are already checked without a server. If the risk is limited to translating `SOLD_OUT` into the “Sold Out” state and a component test can observe that, this narrower test is enough. The end-to-end journey is justified here if we also want to verify submission from a stale page against the real server.

## Executable example: a reservation with StrykerJS

The contract allows reaching capacity, but not exceeding it. In an empty directory, with Node.js 22.12+ on the 22 branch or a newer LTS release, install StrykerJS and its Vitest runner [6]:

```bash
npm init -y
npm install --save-dev vitest @stryker-mutator/core @stryker-mutator/vitest-runner
```

`reservation.mjs` — the arguments are assumed to be valid; the example tests only the capacity rule:

```js
export function canReserve(capacity, reserved, requested) {
  return !(reserved + requested > capacity);
}
```

`reservation.test.mjs` — two cases, on either side of the limit, but none exactly at it:

```js
import { expect, test } from 'vitest';
import { canReserve } from './reservation.mjs';

test('accepts a reservation below capacity', () => {
  expect(canReserve(10, 8, 1)).toBe(true);
});

test('rejects a reservation above capacity', () => {
  expect(canReserve(10, 8, 3)).toBe(false);
});
```

`stryker.config.json` — only the production file is mutated:

```json
{
  "mutate": ["reservation.mjs"],
  "testRunner": "vitest",
  "reporters": ["clear-text", "html"]
}
```

```bash
npx vitest run
npx stryker run
```

In the Stryker report, look for `reserved + requested >= capacity`, a documented boundary mutation [7]. The original tests pass on both the intact code and this mutant: `9` is still accepted and `11` is still rejected. This mutant is therefore **Survived**, even though the line was executed. Add this test to `reservation.test.mjs`:

```js
test('accepts a reservation that exactly fills capacity', () => {
  expect(canReserve(10, 8, 2)).toBe(true);
});
```

Rerun both commands. Vitest should remain green on the intact code. With the mutant active, `10 >= 10` becomes true, so `canReserve` returns `false` even though the contract requires `true`: Stryker marks this mutant **Killed** [3]. Follow this specific mutant in the report rather than just the overall score: Stryker may generate other mutations in the same function.

## Executable example: fixing the boundary with TDD

In a separate working directory, reuse the two initial tests from the StrykerJS example and install Vitest. This time, the starting version has the following defect: `canReserve` also rejects a reservation that exactly reaches capacity.

```js
export function canReserve(capacity, reserved, requested) {
  return !(reserved + requested >= capacity);
}
```

1. **Red — add the test before the fix.** Run `npx vitest run` with the two initial tests: they pass despite the defect. Then add the `accepts a reservation that exactly fills capacity` test from the previous example, where `canReserve(10, 8, 2)` must return `true` according to the contract. Rerun `npx vitest run`: only this new test should fail, with `false` received instead of `true`. An import or configuration failure does not validate this step.
2. **Green — fix the rule, not the assertion.** In `reservation.mjs`, replace `>=` with `>`. Rerun `npx vitest run`: all three tests should pass. This accepts equality without weakening rejection of over-capacity reservations.
3. **Refactor — clarify the rule without changing it.** For valid seat counts, express the acceptance condition directly, then rerun the same, unchanged tests:

   ```js
   export function canReserve(capacity, reserved, requested) {
     const total = reserved + requested;
     return total <= capacity;
   }
   ```

With a coding agent, ask it to show the **Red** failure before changing `reservation.mjs`. TDD uses the test to guide the fix [1]; mutation testing then starts from a green suite to check whether it detects an injected fault [3]. Here, the same boundary case serves both approaches, but at different times.

## Combined example: replaying a reservation for the last seat

**Proposed scenario, not executed.** An event has 10 seats, 9 of which are taken. The server records the reservation of the last seat, but the response is lost. The client resends the request with the same idempotency key. The contract, validated before asking the agent for the fix, requires two outcomes: replay returns the already-created reservation, while a **new** command receives `409 SOLD_OUT`.

1. **Risk-based testing — choose what blocks release.** Prioritize the risk of a reservation being confirmed in the database but presented as a failure to the client: if the API checks capacity before looking up the key, it replies “Sold Out” to the replay. Also verify that a new command cannot exceed capacity. Neither of these risks is covered by a test that only checks that the first request succeeds [2].
2. **Test pyramid — put each assertion at the right level.** Keep the `canReserve` boundaries in unit tests. For the ordering between deduplication and the capacity check, use the API and a real database: reserve the last seat with key `K`, replay `K` and verify the **same ID**, then send a request with a different key and expect `409 SOLD_OUT`. Verify that only one new reservation exists in the database. This test needs neither a browser nor a real network loss: it replays the request after the first write [2], [4].
3. **TDD — make the integration test fail before the fix.** On a version that checks capacity before looking up the key, the replay assertion fails: `409` instead of the result containing the initial ID. Ask the agent to fix the operation order so it recognizes the replay, without removing the capacity check for new commands. Rerun the tests before and after the refactor, without changing the assertions [1].
4. **Mutation testing — test what the suite asserts.** Once the suite is green, target `canReserve` with StrykerJS: the `<=` → `<` mutant on the acceptance condition after refactoring should be killed by the case that exactly fills the event. For the ordering defect, do not assume Stryker generates a permutation of these operations: the test’s **Red** shows that this specific test detects the defect, not the mutation score [3], [7].

**Decision on the remaining risk.** The integration test proves that the server handles a replay **if the key remains the same**. Add a client test with a transport that simulates a lost response: the second request must reuse `K` and the client must display the confirmation returned by the server. Add an end-to-end journey only if the replay mechanism depends on the browser and is not observed in this test. Release when this evidence is green, not when an overall score reaches a threshold.

## A trial that settles the question

1. Choose a real change and, before generating the code, define two or three risks and their oracles with the person who knows the contract. Keep the agent’s first proposed suite as a point of comparison, without using it as the oracle.
2. For each risk, retain a test that fails on the previous behavior or on an injected fault and passes on the fix. Run mutation testing in a targeted way on the most critical module. Have another person prepare a few plausible faults and keep them out of the test-writing phase, so the evaluation does not cover only mutations that have already been seen.
3. Compare the relevant faults detected, the reasons for the failures, and the review and execution costs. Record what the suite does not verify. If mutation testing only reveals noise, reserve it for business rules where a weak assertion has a real cost. Do not set an overall score based on this first trial.

Adoption criterion: keep the steps that surface at least one relevant failure missed by the starting suite, at a cost compatible with the review cycle. A test added without an identifiable risk or observable behavior to defend does not improve this result.

## Sources

[1]: https://martinfowler.com/bliki/TestDrivenDevelopment.html
[2]: https://istqb.org/wp-content/uploads/2024/11/ISTQB_CTFL_Syllabus_v4.0.1.pdf
[3]: https://stryker-mutator.io/docs/mutation-testing-elements/mutant-states-and-metrics/
[4]: https://martinfowler.com/articles/practical-test-pyramid.html
[5]: https://proceedings.neurips.cc/paper_files/paper/2023/hash/43e9d647ccd3e4b7b5baab53f0368686-Abstract-Conference.html
[6]: https://stryker-mutator.io/docs/stryker-js/vitest-runner/
[7]: https://stryker-mutator.io/docs/mutation-testing-elements/supported-mutators/#equality-operator

Sources consulted on December 10, 2026.

1. [Martin Fowler, Test Driven Development: the Red–Green–Refactor cycle][1]
2. [ISTQB CTFL v4.0.1: traceability, test independence, the test pyramid, and risks, §§ 1.4.4, 1.5.3, 5.1.6, and 5.2][2]
3. [Stryker Mutator: mutant states and score calculation][3]
4. [Ham Vocke, The Practical Test Pyramid: suite granularity][4]
5. [Liu et al., EvalPlus, NeurIPS 2023: limitations of test cases on HumanEval][5]
6. [StrykerJS Vitest Runner: installation and configuration][6]
7. [Stryker Mutator: comparison operator mutations][7]

