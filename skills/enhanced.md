# Epistemology, Evidence, and Measurement — How Do You Know It Works?

Use this skill when someone claims a system, project, or programme works, is ready, is safe, or is finished — and you must decide whether the claim is true, what would prove it false, and what evidence would settle it. Use it before a go-live, before you accept a deliverable, before you pay for an outcome, and after a failure, when competing stories about what happened need to be tested against evidence.

## State the claim before you test it

- Write the claim in one sentence, with its scope, its time, and its owner. "The system works" is not a claim. "Phase 1 pays 95% of correct invoices within 30 days, for all 12 offices, in October" is a claim.
- Name who is making the claim, who benefits if it is believed, and who bears the loss if it is false.
- Separate the claim from the evidence for it. A number is not evidence until you know its source, its method, and its denominator.
- Record the claim in the claim register.
- If no one will state the claim precisely, treat that as evidence: the claim cannot be tested, so it cannot be accepted.

## Demand falsifiability

- For every major claim, write what evidence would prove it false, before you look at the evidence for it.
- Place the burden of proof on the party claiming readiness, success, or completion — never on the person raising a concern.
- Refuse claims that cannot be falsified: claims with no denominator, no time window, no population, or no counter-example.
- Ask: what would I see if this claim were false? If the answer is "the same dashboard," the dashboard proves nothing.
- Use the falsification test on your own favourite claim first. If you will not test your own claim, you are not testing — you are defending.

## Operationalise: turn words into measures

- Define every key term before you measure it. "Operational," "complete," "ready," "paid," and "processed" each need a definition, a data source, and a rule for edge cases.
- Distinguish verification (was it built right, against its specification?) from validation (was the right thing built, against the need?) — ISO/IEC/IEEE 15288 and the INCOSE Handbook. A system can pass verification and fail validation.
- Choose the unit of analysis and the denominator first. Invoices submitted, invoices paid, invoices paid on time, and invoices paid correctly are four different measures with four different denominators.
- Name the population the measure covers and the population it excludes. A measure that excludes the failing agencies is a selection effect, not a result.
- Record the operational definition in the measurement plan.

## Design measures that cannot be gamed

- Distinguish a measure, a target, and a goal. A measure describes. A target directs. A goal is the outcome that matters.
- Apply Goodhart's Law: when a measure becomes a target, it ceases to be a good measure. Predict how each measure will be gamed, by whom, and at whose cost.
- Apply Campbell's Law in the same way for social and public programmes: the more a quantitative indicator is used for decisions, the more it will be corrupted.
- Prefer outcome measures (suppliers paid on time) over output measures (invoices processed). Report both, and never let an output hide an outcome.
- Design at least one measure the measured party cannot game: an independent count, a user-reported outcome, a reconciliation against a separate source, or a sample audited by someone with no stake in the result.
- Audit every metric with the metric-audit template.

## Separate leading from lagging, and signal from noise

- Define leading indicators that warn before harm: defect age, reconciliation breaks, training completion, support-ticket aging, PO accuracy, vendor-data completeness.
- Define lagging indicators that confirm harm after it happens: invoices unpaid, suppliers bankrupt, federal funds at risk.
- Never run a high-stakes launch on lagging indicators alone. By the time a lagging indicator moves, the loss has already happened.
- Set a threshold and an owner for every leading indicator, and a pre-agreed action when the threshold is crossed.
- Distinguish a trend from noise: name the base rate, the sample size, and the time window before you call a change real.

## Infer causation, do not assume it

- Distinguish correlation, causation, and confounding. Draw the causal diagram before you argue about the cause.
- Name the confounders: variables that affect both the supposed cause and the supposed effect.
- Ask the counterfactual: what would have happened without this intervention, this cut, this conversion?
- Prefer a comparison over a single number. A before-and-after without a comparison group, a pilot without a control agency, and a claim without a baseline are all weak evidence.
- Use Pearl's ladder of causation: association (seeing), intervention (doing), counterfactual (imagining). Most programme claims never climb past association.

## Quantify uncertainty, do not hide it

- State uncertainty in numbers, not adjectives. "Probably ready" is not a probability. Give a range, a base rate, and what would move it.
- Use base rates and reference classes before you trust a forecast: how often do ERP rollouts of this size, in this context, meet their go-live date and their payment targets?
- Update with Bayes: start from the base rate, then move the probability only as far as the new evidence justifies — and show the calculation.
- Calibrate: track your forecasts against outcomes, and score them. An uncalibrated forecaster is a storyteller.
- Run a Monte Carlo or a range estimate on cost, schedule, and backlog where the stakes justify it. A single-point estimate for a complex programme is a claim that uncertainty does not exist.

## Require provenance, audit trails, and independent evidence

- Every claim must be traceable to its source data, its method, its author, and its date. If you cannot trace it, you cannot trust it.
- Make defect logs, test evidence, decision logs, and acceptance records append-only and auditable. A log that can be deleted is not a log.
- Separate the roles: the party that builds the system must not be the party that certifies it ready. Independent verification and validation (IV&V) reports to the owner of the outcome, not to the builder.
- Require test evidence linked to requirements: every requirement has an owner, a status, a test, and a disposition. No requirement is "ignored" without a signed, dated waiver.
- Use the IV&V evidence checklist.

## Name bias, and design against it

- Name the biases live in the room: optimism bias, planning fallacy, sunk-cost bias, confirmation bias, survivorship bias, availability bias, and normalisation of deviance.
- Watch for survivorship bias: the invoices that were processed are visible; the invoices that never entered the system, or the suppliers who gave up, are invisible — and they are the loss.
- Watch for cherry-picking: a date range, an agency subset, or a metric chosen because it looks good.
- Design countermeasures in advance: pre-mortem, red team, devil's advocate, anonymous dissent, independent review, and pre-registered criteria that cannot be moved after the results are known.
- Publish the criteria before the test. Criteria written after the results are a justification, not a test.

## Decide in advance what counts as done

- Write acceptance criteria before you build, buy, or test — and link each criterion to a requirement, a test, a threshold, and a named owner.
- Make go/no-go criteria binary: pass or fail, with the evidence that decides it. "Mostly ready" is not a gate.
- Agree in writing, before pressure builds, what would make you delay: the backlog level, the defect severity, the reconciliation break, the training gap.
- Refuse auto-acceptance. No deliverable is accepted without independent test evidence.
- Close a phase only when the evidence shows the outcome, not when the schedule says the phase is over. Definitive closure needs: the claim, the evidence, the independent check, and the named owner of any residual risk.

## Apply it to a live project

- Start with a claim register, a measurement plan, and a metric audit of the last status report.
- Audit the most recent claim: check the denominator, the time window, the excluded population, and the measure that is missing.
- Run one causal diagram for the most disputed cause, and one reconciliation for the most important count.
- Pre-register the next gate's criteria, then test against them — and publish the result, pass or fail.

## Websites

- [Systems Engineering Body of Knowledge](https://sebokwiki.org/) for verification vs validation, requirements, and IV&V.
- [Causal Inference resources — Judea Pearl](https://causality.cs.ucla.edu/) for causal diagrams and the ladder of causation.
- [Douglas Hubbard — How to Measure Anything](https://www.howtomeasureanything.com/) for measurement under uncertainty.
- [MIT PSAS](https://psas.scripts.mit.edu/) for STAMP, STPA, and CAST, where evidence meets control.

## Alternatives for better results

- Pair a metric audit with a field visit or a transaction trace, and let the trace correct the dashboard.
- Pair a causal diagram with a comparison group, and let the comparison test the diagram.
- Pair a go/no-go gate with an independent reviewer who has no stake in launching on time, and a pre-registered criterion that reviewer enforces.

## Extra check

Use the guide above first. Then apply these five steps as an additional check. They never override the guide's rules on falsifiability, denominators, provenance, uncertainty or automatic acceptance.

1. Label every source as primary, vendor, creator, secondary, or weak.
2. State numerator, denominator, population, time window, and excluded cases before judging any claim.
3. Separate observed, claimed, inferred, and recommended.
4. Name the evidence that would change the decision.
5. End with the decision: accept, reject, wait, or ask for specific evidence.
