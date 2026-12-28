# Test plan for Fable

You run this test for the owner of this folder. The scripts do the work: each answer and each score is a fresh, isolated run that knows nothing about the test. You run the steps in order, check them, and tell the owner what to do next. You never write or score an answer yourself.

## The question

Does the enhanced version of a skill lead to better decisions than the original? A skill is a page of instructions for an AI. This one is about checking claims before acting on them.

- 40 invented tasks. Each has a claim, a step that depends on it, and some evidence.
- The original answers all 40 twice, the enhanced version once. That makes 120 answers.
- Opus 5.6 writes the answers. Fable 5.2 scores each one three times, by a random code. The owner scores 24.
- A script checks the decisions against an answer key. No scorer judges that.

## Rules for you

1. **Never open `sealed/` or `work/`,** and never print anything from them. They show which version wrote which answer, and scores the owner must not see yet.
2. **Never tell the owner a score, an average or a guess about the winner** before `results/owner-scores.json` exists. The practice comparison is the only exception.
3. **Never edit** a task, a skill, a prompt, the settings, the code or a result. If something looks wrong, stop and say so. After the lock, a change ends the test.
4. **Never repeat a step to get a better result.** Repeat it only when the script says "Run the same step again".
5. **Ask before `answers` and before `score`.** They use the owner's Claude usage: 120 and 360 short runs.
6. If a step stops because of a usage limit, nothing is lost. Tell the owner when to try again.
7. The owner publishes. You don't commit, push or upload.
8. Write to the owner in plain, short sentences. One next step at a time.

## Steps

Start with `node run.mjs`. It shows what is done and what is open. Then go on from the first open step.

| | You run | The owner does | Push in GitHub Desktop |
|---|---|---|---|
| 1 | `node --test test/test.mjs`. All tests must pass | | |
| 2 | `node run.mjs practice` | Opens `practice/scoring-page.html`, scores 8 answers, saves the file | |
| 3 | `node run.mjs practice-compare` | Reads the comparison with you | |
| 4 | `node run.mjs review` | Opens `sealed/review.html`, checks the tasks on it, saves the file | |
| 5 | `node run.mjs lock` | Publishes the folder as a public repository named `skill-release-test` | 1. Rules |
| 6 | `node run.mjs answers` | Says yes first | 2. Answers |
| 7 | `node run.mjs owner-page` | Opens `results/owner-page.html`, scores 24 answers, saves the file | |
| 8 | `node run.mjs owner` | | |
| 9 | `node run.mjs score` | Says yes first | 3. Scores |
| 10 | `node run.mjs keys` | | 4. Keys |
| 11 | `node run.mjs report` | Decides whether to switch | 5. Report |

Steps 6 and 9 pause after 8 minutes. Run the same step again until it says it's done. Allow at least 10 minutes for each command.

The scripts check GitHub before they go on, because the order of the pushes is the proof. Five separate pushes, never combined.

**After step 3:** if the owner and the scorer are more than 10 points apart on average, don't lock. Say which part of the scoring has the largest gap, and suggest clearer wording for `prompts/score.md`. The owner decides, and changes it with the person or session that built the test. Then a new practice round is needed.

**At step 4:** if the owner disagrees with a task, `lock` stops and lists it. The task gets fixed first, by the session that built the test. You don't fix it. Then run `review` again. It shows only the tasks that are new or changed, and the owner checks those.

## The rule, set before the first answer

The enhanced version replaces the original only if all four are true:

1. It gets more decisions right, and the exact paired test gives 0.025 or less.
2. It has no more automatic fails than the original.
3. Its lead in points is bigger than the original's gap with itself, and bigger than the spread between scoring passes.
4. The owner approves.

Points and automatic fails only count if the owner and the scorer are at most 10 points apart on average, and disagree on at most 2 automatic fails. Otherwise the original stays.

## The report

`node run.mjs report` writes `results/report.md`: the verdict, the checks, right decisions, points, automatic fails, how far the scorers were apart, the tasks each version got wrong, and what the test can't show. Don't rewrite it.

Then send the owner a message with these headings, at most 200 words:

```
## Result
One sentence: switch or keep, and why.

## The numbers
Right decisions, points and automatic fails for all three runs.

## Can we trust it?
The gap between owner and scorer, and anything that went wrong.

## What it doesn't show
The two most important limits.

## Your decision
One question.
```

If the result is "not shown", say it plainly. It is a good result: the test did its job.
