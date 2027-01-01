# Skill release test

[![Check](https://github.com/j2project/skill-release-test/actions/workflows/check.yml/badge.svg?branch=main)](https://github.com/j2project/skill-release-test/actions/workflows/check.yml)

Does a new version of an AI skill lead to better decisions than the old one? This repository answers that in the open, in five steps that can be checked.

> **Finished on December 28, 2026: the original stays.** The new version made no more right decisions. Both got 40 of 40, so these tasks were too easy to tell them apart. [Read the report](results/report.md).

A skill is a page of instructions that an AI follows. This one is about checking a claim before acting on it. The new version adds five extra steps to the original.

## How it works

1. **Rules.** 40 invented tasks, both versions of the skill, the scoring rules and the rule for switching are locked by hash before the first answer exists.
2. **Answers.** The original does every task twice and the enhanced version once. Every answer gets a random code.
3. **Scores.** An AI scores all 120 answers three times without knowing that there are versions. The owner scores 24 by code.
4. **Keys.** The list of versions and the answer key are opened. Both must match the hashes published earlier.
5. **Report.** A script builds the result from the files above.

Each step is its own push, so the dates on GitHub show the order. The result is published either way.

The original runs twice to show how big a gap appears when there is no difference at all.

## Check it yourself

You need Node 22 or newer.

```
node --test test/test.mjs     checks the rules and plays the whole test with a fake AI
node run.mjs                  shows what is done and whether a locked file changed
node run.mjs report           builds the report again from the published files
```

New answers and scores need Claude Code and use your own account. Each one runs in an empty folder, without tools, memory or project files. See `src/claude.mjs`.

## What's here

| | |
|---|---|
| `tasks/`, `skills/`, `prompts/`, `settings.json` | What is tested, and how |
| `lock.json` | The hashes, after step 1 |
| `practice/` | Four practice tasks. They never count |
| `results/` | Answers, scores, keys and report, as they come |
| `FABLE.md` | The plan for the AI that runs the steps |

## Limits

- The tasks are invented and short. They aren't real work.
- One company's models write and score the answers, so they may miss the same mistakes. The owner's 24 scores are the only check from outside.
- 40 tasks can miss a small improvement. If both versions get nearly every decision right, the test can't tell them apart on decisions.
- An AI drafted the tasks and the answer key. The owner checks them before the lock.

MIT License.
