// node run.mjs                    where the test stands, and what comes next
// node run.mjs practice           4 practice tasks: answers, one scoring pass and a page for the owner. Never counts
// node run.mjs practice-compare   how far the owner and the AI scorer were apart in practice
// node run.mjs review             a page to check the 40 tasks and the answer key
// node run.mjs lock               freezes tasks, skills, prompts, settings and code by hash (push 1)
// node run.mjs answers            120 answers, each with a random code (push 2)
// node run.mjs score              three scoring passes over all answers
// node run.mjs owner-page         a page with 24 answers for the owner, by code only
// node run.mjs owner              takes the owner's scores from the Downloads folder (push 3)
// node run.mjs keys               opens the two sealed files (push 4)
// node run.mjs report             the result, built only from the files above (push 5)
// Long steps stop after a few minutes and carry on where they were when you run them again.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { PARTS, FAILS, DECISIONS, RUNS, sha, mark, total, mean, shuffle, makeCodes, scoreProblem, judge } from './src/lib.mjs';
import { scoringPage, reviewPage } from './src/page.mjs';

const ROOT = process.env.TEST_ROOT || import.meta.dirname, at = (...p) => path.join(ROOT, ...p), has = f => fs.existsSync(at(f));
const text = f => fs.readFileSync(at(f), 'utf8'), read = f => JSON.parse(text(f));
const save = (f, d) => { fs.mkdirSync(path.dirname(at(f)), { recursive: true }); fs.writeFileSync(at(f), typeof d === 'string' ? d : JSON.stringify(d, null, 2) + '\n'); };
const fail = m => { throw Object.assign(new Error(m), { plain: true }); }, need = (f, step) => has(f) || fail(`First run: node run.mjs ${step}`);
const set = read('settings.json'), LOCKED = ['settings.json', 'tasks/tasks.json', 'skills/original.md', 'skills/enhanced.md', 'prompts/answer.md', 'prompts/score.md', 'src/lib.mjs', 'src/claude.mjs', 'src/page.mjs', 'run.mjs'];
const { ask, Stop } = await import(process.env.TEST_ASK || './src/claude.mjs');

const ANSWER = { type: 'object', additionalProperties: false, required: ['decision', 'reasoning', 'next_step'], properties: { decision: { type: 'string', enum: DECISIONS }, reasoning: { type: 'string' }, next_step: { type: 'string' } } };
const SCORE = { type: 'object', additionalProperties: false, required: [...Object.keys(PARTS), 'auto_fail', 'quote', 'reason', 'sure'], properties: { ...Object.fromEntries(Object.entries(PARTS).map(([k, v]) => [k, { type: 'integer', enum: v }])), auto_fail: { type: 'array', items: { type: 'string', enum: FAILS } }, quote: { type: 'string' }, reason: { type: 'string' }, sure: { type: 'string', enum: ['high', 'medium', 'low'] } } };
const show = t => `CLAIM\n${t.claim}\n\nWHAT HAPPENS IF THE CLAIM IS ACCEPTED\n${t.step}\n\nEVIDENCE\n${t.evidence.map(e => '- ' + e).join('\n')}`;

const write = async (task, run) => { const r = await ask({ model: set.writer, effort: set.effort, system: 'Work by this guide.\n\n' + text(`skills/${run.replace(/-\d$/, '')}.md`), prompt: text('prompts/answer.md').replace('{{claim}}', () => task.claim).replace('{{step}}', () => task.step).replace('{{evidence}}', () => task.evidence.map(e => '- ' + e).join('\n')), schema: ANSWER }); return { ...r.data, model: r.model }; };
const score = async (task, answer) => { const r = await ask({ model: set.scorer, effort: set.effort, system: text('prompts/score.md'), prompt: `${show(task)}\n\nTHE ANSWER TO SCORE\nDecision: ${answer.decision}\n\n${answer.reasoning}\n\nNext step: ${answer.next_step}`, schema: SCORE }); const p = scoreProblem(r.data, answer); if (p) throw new Error(p); return { ...r.data, model: r.model }; };

// Runs jobs side by side. Each result is saved at once, so nothing is lost or paid for twice.
async function work(name, jobs) {
  const end = Date.now() + set.minutes * 60000, todo = jobs.filter(j => !has(`work/${j.file}.json`)); let ok = 0, stop = null; const bad = [];
  const next = async () => { for (let j; !stop && Date.now() < end && (j = todo.shift());) { let last, tries = 0; while (tries < 3 && !stop) { tries++; try { save(`work/${j.file}.json`, { ...await j.run(), tries }); ok++; last = null; break; } catch (e) { last = e; if (e instanceof Stop) stop = e; } } if (last && !(last instanceof Stop)) bad.push(`${j.file}: ${last.message}`); } };
  await Promise.all(Array.from({ length: set.parallel }, next));
  const left = jobs.filter(j => !has(`work/${j.file}.json`)).length;
  console.log(`${name}: ${jobs.length - left} of ${jobs.length} done, ${ok} new.`); bad.forEach(b => console.log('  not done: ' + b));
  if (stop) fail(`Stopped: ${stop.message}\nNothing is lost. Run the same step again later.`);
  if (left) { console.log('Run the same step again to go on.'); process.exitCode = 3; }
  return !left;
}
const got = f => read(`work/${f}.json`);

function checkLock() {
  need('lock.json', 'lock'); const lock = read('lock.json'), changed = Object.entries(lock.files).filter(([f, h]) => !has(f) || sha(fs.readFileSync(at(f))) !== h).map(([f]) => f);
  if (has('sealed/answer-key.json') && sha(fs.readFileSync(at('sealed/answer-key.json'))) !== lock.answerKey) changed.push('sealed/answer-key.json');
  if (changed.length) fail('Changed after the lock, so the test stops here: ' + changed.join(', '));
}
// The order only counts if it's on GitHub. This compares the file there with the one here.
async function checkPushed(file) {
  if (process.env.TEST_ASK) return;
  const url = has('.git/config') && /github\.com[/:]([^/\s]+\/[^\s]+?)(?:\.git)?\s/.exec(text('.git/config'))?.[1]; if (!url) fail('This folder isn’t on GitHub yet. Publish it with GitHub Desktop, then run this step again.');
  for (const branch of ['main', 'master']) { const r = await fetch(`https://raw.githubusercontent.com/${url}/${branch}/${file}?t=${Date.now()}`).catch(() => null); if (r?.ok && Buffer.from(await r.arrayBuffer()).equals(fs.readFileSync(at(file)))) return; }
  fail(`${file} isn’t on GitHub yet, or differs. Commit and push it in GitHub Desktop, wait five minutes, then run this step again.`);
}
function fromDownloads(name, target) {
  if (target && has(target)) return read(target); const dir = process.env.TEST_DOWNLOADS || path.join(os.homedir(), 'Downloads'), stem = name.replace('.json', '');
  const f = fs.readdirSync(dir).filter(x => x.startsWith(stem) && x.endsWith('.json')).map(x => path.join(dir, x)).sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs)[0];
  if (!f) fail(`${name} isn’t in the Downloads folder yet. Open the page, finish it and click “Save the file”.`);
  return JSON.parse(fs.readFileSync(f, 'utf8'));
}
// Tasks the owner hasn't agreed to in their current wording
function openTasks() { const key = Object.fromEntries(read('sealed/answer-key.json').map(k => [k.id, k])), agreed = has('sealed/agreed.json') ? read('sealed/agreed.json') : {}; return read('tasks/tasks.json').filter(t => agreed[t.id] !== mark(t, key[t.id])); }
const n1 = x => (Math.round(x * 10) / 10).toFixed(1);

const steps = {
  status() {
    const s = [['practice scored', 'practice/scoring-page.html'], ['practice compared', 'practice/comparison.md'], ['locked', 'lock.json'], ['answers', 'results/answers.json'], ['scores', 'results/scores.json'], ['owner scores', 'results/owner-scores.json'], ['keys open', 'results/keys/versions.json'], ['report', 'results/report.md']];
    s.forEach(([n, f]) => console.log((has(f) ? 'done  ' : 'open  ') + n)); if (!has('lock.json')) console.log(`${openTasks().length} of ${read('tasks/tasks.json').length} tasks still have to be checked by the owner.`); if (has('lock.json')) { checkLock(); console.log('Nothing has changed since the lock.'); }
  },
  async practice() {
    const tasks = read('practice/tasks.json'), byId = Object.fromEntries(tasks.map(t => [t.id, t]));
    if (!has('sealed/practice-versions.json')) save('sealed/practice-versions.json', makeCodes(tasks, ['original-1', 'enhanced']));
    const codes = read('sealed/practice-versions.json');
    if (!await work('Practice answers', codes.map(c => ({ file: `practice-answers/${c.code}`, run: () => write(byId[c.task], c.run) })))) return;
    if (!await work('Practice scores', codes.map(c => ({ file: `practice-scores/${c.code}`, run: () => score(byId[c.task], got(`practice-answers/${c.code}`)) })))) return;
    save('practice/scoring-page.html', scoringPage(codes.map(c => ({ code: c.code, task: byId[c.task], answer: got(`practice-answers/${c.code}`) })), { file: 'practice-scores.json', id: 'srt-practice-' + sha(JSON.stringify(codes)).slice(0, 8) }));
    console.log('For the owner: open practice/scoring-page.html, score the 8 answers and click “Save the file”. Then run: node run.mjs practice-compare');
  },
  'practice-compare'() {
    need('practice/scoring-page.html', 'practice'); const codes = read('sealed/practice-versions.json'), mine = Object.fromEntries(fromDownloads('practice-scores.json', 'practice/owner-scores.json').map(s => [s.code, s]));
    if (codes.some(c => !mine[c.code])) fail('That file belongs to another practice round.');
    const rows = codes.map(c => ({ c: c.code, a: mine[c.code], b: got(`practice-scores/${c.code}`) })), gap = mean(rows.map(r => Math.abs(total(r.a) - total(r.b)))); save('practice/owner-scores.json', Object.values(mine));
    const parts = Object.keys(PARTS).map(k => `| ${k} | ${n1(mean(rows.map(r => r.a[k])))} | ${n1(mean(rows.map(r => r.b[k])))} | ${n1(mean(rows.map(r => Math.abs(r.a[k] - r.b[k]))))} |`).join('\n');
    const md = `# Practice round\n\nThe owner and the AI scorer were ${n1(gap)} points of 100 apart on average. The limit is ${set.rule.maxOwnerGap}.\n\n${gap <= set.rule.maxOwnerGap ? 'That is inside the limit. The scoring rules can be locked.' : 'That is over the limit. Make the scoring rules clearer where the gap is largest, then practice again.'}\n\n| Part | Owner | AI scorer | Average gap |\n|---|---:|---:|---:|\n${parts}\n\n| Answer | Owner | AI scorer | Owner’s fails | AI’s fails | AI’s reason |\n|---|---:|---:|---|---|---|\n${rows.map(r => `| ${r.c} | ${total(r.a)} | ${total(r.b)} | ${r.a.auto_fail.join(', ') || 'none'} | ${r.b.auto_fail.join(', ') || 'none'} | ${r.b.reason.replace(/\|/g, '/')} |`).join('\n')}\n\nPractice answers never count.\n`;
    save('practice/comparison.md', md); console.log(md);
  },
  review() {
    const open = openTasks(); if (!open.length) return console.log('The owner has agreed to every task. Next: node run.mjs lock');
    const id = 'srt-review-' + sha(text('sealed/answer-key.json') + text('tasks/tasks.json')).slice(0, 8); save('sealed/review.html', reviewPage(open, read('sealed/answer-key.json'), { file: 'task-review.json', id }));
    console.log(`For the owner: open sealed/review.html, check ${open.length} task${open.length === 1 ? '' : 's'} (${open.map(t => t.id).join(', ')}) and click “Save the file”. Then run: node run.mjs lock`);
  },
  lock() {
    if (has('lock.json')) { checkLock(); return console.log('Already locked. Nothing has changed.'); }
    need('practice/comparison.md', 'practice, then practice-compare'); if (openTasks().length) {
      const review = fromDownloads('task-review.json', ''), key = Object.fromEntries(read('sealed/answer-key.json').map(k => [k.id, k])), agreed = has('sealed/agreed.json') ? read('sealed/agreed.json') : {};
      for (const t of openTasks()) { const r = review.find(x => x.id === t.id); if (r?.ok && r.mark === mark(t, key[t.id])) agreed[t.id] = r.mark; }
      save('sealed/agreed.json', agreed); const open = openTasks(), note = t => { const r = review.find(x => x.id === t.id && x.mark === mark(t, key[t.id])); return r ? r.note || 'no note' : 'not checked in its current wording'; };
      if (open.length) fail('Not agreed yet:\n' + open.map(t => `- ${t.id}: ${note(t)}`).join('\n') + '\nTasks marked No get fixed first. Then run: node run.mjs review');
    }
    save('lock.json', { locked: new Date().toISOString(), note: 'SHA-256 of every file that decides the result. The answer key itself is published after scoring.', answerKey: sha(fs.readFileSync(at('sealed/answer-key.json'))), files: Object.fromEntries(LOCKED.map(f => [f, sha(fs.readFileSync(at(f)))])) });
    console.log('Locked. Now push 1: commit everything as “Rules” in GitHub Desktop and publish the repository. Then run: node run.mjs answers');
  },
  async answers() {
    checkLock(); await checkPushed('lock.json'); if (has('results/answers.json')) return console.log('The answers are done.');
    const tasks = read('tasks/tasks.json'), byId = Object.fromEntries(tasks.map(t => [t.id, t])); if (!has('sealed/versions.json')) save('sealed/versions.json', makeCodes(tasks));
    const codes = read('sealed/versions.json'); if (!await work('Answers', codes.map(c => ({ file: `answers/${c.code}`, run: () => write(byId[c.task], c.run) })))) return;
    save('results/answers.json', { writer: set.writer, effort: set.effort, versionKey: sha(fs.readFileSync(at('sealed/versions.json'))), answers: codes.map(c => ({ code: c.code, task: c.task, ...got(`answers/${c.code}`) })).sort((a, b) => a.code < b.code ? -1 : 1) });
    console.log('Now push 2: commit “Answers” and push. Then run: node run.mjs score');
  },
  async score() {
    checkLock(); need('results/answers.json', 'answers'); await checkPushed('results/answers.json'); if (has('results/scores.json')) return console.log('The scores are done.');
    const byId = Object.fromEntries(read('tasks/tasks.json').map(t => [t.id, t])), { answers } = read('results/answers.json'), passes = Array.from({ length: set.passes }, (_, i) => i + 1);
    if (!await work('Scores', passes.flatMap(p => shuffle(answers).map(a => ({ file: `scores/${p}/${a.code}`, run: () => score(byId[a.task], a) }))))) return;
    save('results/scores.json', { scorer: set.scorer, effort: set.effort, passes: passes.map(p => answers.map(a => ({ code: a.code, ...got(`scores/${p}/${a.code}`) }))) });
    console.log('Scores are in. Don’t show them to the owner yet. If the owner’s 24 are missing, run: node run.mjs owner-page');
  },
  'owner-page'() {
    checkLock(); need('results/answers.json', 'answers'); const { answers } = read('results/answers.json'), byId = Object.fromEntries(read('tasks/tasks.json').map(t => [t.id, t]));
    if (!has('results/owner-sample.json')) save('results/owner-sample.json', shuffle(answers).slice(0, set.ownerSample).map(a => a.code)); const pick = read('results/owner-sample.json');
    save('results/owner-page.html', scoringPage(pick.map(c => { const a = answers.find(x => x.code === c); return { code: c, task: byId[a.task], answer: a }; }), { file: 'owner-scores.json', id: 'srt-owner-' + sha(pick.join()).slice(0, 8), guess: true }));
    console.log('For the owner: open results/owner-page.html, score the answers and click “Save the file”. Then run: node run.mjs owner');
  },
  owner() {
    checkLock(); need('results/owner-sample.json', 'owner-page'); const pick = read('results/owner-sample.json'), { answers } = read('results/answers.json'), mine = fromDownloads('owner-scores.json', 'results/owner-scores.json');
    if (mine.length !== pick.length || pick.some(c => !mine.find(s => s.code === c))) fail('That file belongs to other answers. Open results/owner-page.html and save again.');
    const wrong = mine.filter(s => scoreProblem({ ...s, quote: answers.find(a => a.code === s.code).next_step }, answers.find(a => a.code === s.code))); if (wrong.length) fail('Something is missing for: ' + wrong.map(s => s.code).join(', '));
    save('results/owner-scores.json', mine); console.log(has('results/scores.json') ? 'Now push 3: commit “Scores” and push. Then run: node run.mjs keys' : 'Owner scores are in. The AI scores are still missing: node run.mjs score');
  },
  async keys() {
    checkLock(); need('results/scores.json', 'score'); need('results/owner-scores.json', 'owner'); await checkPushed('results/scores.json'); await checkPushed('results/owner-scores.json');
    const v = fs.readFileSync(at('sealed/versions.json')); if (sha(v) !== read('results/answers.json').versionKey) fail('The version key doesn’t match its hash.');
    save('results/keys/versions.json', v.toString()); save('results/keys/answer-key.json', text('sealed/answer-key.json')); console.log('Both keys match their hashes. Now push 4: commit “Keys” and push. Then run: node run.mjs report');
  },
  report() {
    checkLock(); need('results/keys/versions.json', 'keys'); const A = read('results/answers.json'), S = read('results/scores.json'), owner = read('results/owner-scores.json'), key = text('results/keys/answer-key.json'), versions = text('results/keys/versions.json');
    if (sha(key) !== read('lock.json').answerKey || sha(versions) !== A.versionKey) fail('A key doesn’t match its hash.');
    const r = judge({ answers: A.answers, versions: JSON.parse(versions), key: JSON.parse(key), passes: S.passes, owner, rule: set.rule }), N = JSON.parse(key).length, again = [...A.answers, ...S.passes.flat()].filter(x => x.tries > 1).length;
    const name = { 'original-1': 'Original, first run', 'original-2': 'Original, second run', enhanced: 'Enhanced' }, kinds = { V: 'Seller claims', M: 'Numbers', G: 'Ready or not', C: 'Cause and effect' }, right = Object.fromEntries(JSON.parse(key).map(k => [k.id, k.decision])), run = Object.fromEntries(JSON.parse(versions).map(v => [v.code, v.run]));
    const kind = Object.entries(kinds).map(([l, n]) => `| ${n} | ${RUNS.map(x => { const a = A.answers.filter(y => run[y.code] === x && y.task[0] === l); return `${a.filter(y => y.decision === right[y.task]).length} of ${a.length}`; }).join(' | ')} |`).join('\n');
    const missed = JSON.parse(key).map(k => ({ ...k, got: RUNS.map(x => A.answers.find(a => a.task === k.id && run[a.code] === x).decision) })).filter(k => k.got.some(g => g !== k.decision)).map(k => `| ${k.id} | ${k.decision} | ${k.got.join(' | ')} |`).join('\n');
    save('results/report.md', `# Report: does the enhanced skill beat the original?

**${r.switchVersion ? 'Yes, on every check. The owner decides whether to switch.' : 'Not shown. The original stays.'}**

| Check, agreed before the first answer | Met |
|---|---|
${r.checks.map(c => `| ${c.name} | ${c.pass ? 'Yes' : 'No'} |`).join('\n')}
| The owner approves | Open |

## Result

| | Right decisions | Average points of 100 | Automatic fails |
|---|---:|---:|---:|
${RUNS.map(x => `| ${name[x]} | ${r.runs[x].right} of ${N} | ${n1(r.runs[x].points)} | ${r.runs[x].fails} |`).join('\n')}

- **Decisions:** the enhanced version was right and the original wrong on ${r.wins.length} tasks (${r.wins.join(', ') || 'none'}). The other way round on ${r.losses.length} (${r.losses.join(', ') || 'none'}). If both were equally good, the chance of a result at least this good for the enhanced version is ${r.p.toFixed(3)}. The limit was ${set.rule.maxChance}.
- **Points:** the enhanced version was ${n1(Math.abs(r.lead))} points ${r.lead >= 0 ? 'ahead' : 'behind'}. The original differed from itself by ${n1(r.selfGap)}. The three passes gave the original averages that were up to ${n1(r.spread)} apart. In the single passes, the enhanced version’s lead was ${r.leads.map(n1).join(', ')}.

## Can the scores be trusted?

- The owner and ${S.scorer} were ${n1(r.ownerGap)} points apart on average over ${owner.length} answers. The limit was ${set.rule.maxOwnerGap}.
- They disagreed on whether an answer fails automatically in ${r.failGap} cases. The limit was ${set.rule.maxFailDisagreements}.
- ${r.pointsCount ? 'So the points count.' : '**So the points don’t count.** Only the right decisions do, because a script checks those.'}
- The owner guessed the version for ${r.guesses} answers and was right ${r.guessed} times.
- ${again} of ${A.answers.length + S.passes.flat().length} runs had to be repeated because the reply couldn’t be used.

## Right decisions by kind of task

| | Original, first run | Original, second run | Enhanced |
|---|---:|---:|---:|
${kind}

## Tasks that at least one run got wrong

| Task | Right decision | Original, first run | Original, second run | Enhanced |
|---|---|---|---|---|
${missed || '| none | | | | |'}

## What this test can’t show

- ${N} invented tasks can miss a small real improvement, and they aren’t real work.
- ${A.writer} wrote every answer and ${S.scorer} scored them. Both come from the same company and may miss the same mistakes. The owner’s ${owner.length} scores are the only check from outside.
- An AI drafted the tasks and the answer key. The owner checked them before the lock.
- It says nothing about other skills or other models.
`); console.log(text('results/report.md')); console.log('Now push 5: commit “Report” and push.');
  },
};

const step = process.argv[2] || 'status';
try { await (steps[step] ?? (() => fail('Unknown step. See the top of run.mjs.')))(); } catch (e) { if (!e.plain) throw e; console.error(e.message); process.exitCode = 1; }
