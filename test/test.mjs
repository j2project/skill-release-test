// node --test    Checks the rules, then plays the whole test once with a fake AI, in a temporary folder.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { chance, makeCodes, quoteFits, scoreProblem, judge, total } from '../src/lib.mjs';

const ROOT = path.join(import.meta.dirname, '..'), full = { claim: 20, proof: 20, numbers: 20, sources: 15, uncertainty: 10, decision: 15, auto_fail: [] };

test('the chance test matches values worked out by hand', () => {
  assert.equal(chance(0, 0), 1); assert.equal(chance(5, 0), 1 / 32); assert.equal(chance(6, 0), 1 / 64);
  assert.ok(Math.abs(chance(8, 2) - 56 / 1024) < 1e-12);
});
test('every answer gets its own code', () => {
  const c = makeCodes(Array.from({ length: 40 }, (_, i) => ({ id: 'T' + i }))); assert.equal(c.length, 120); assert.equal(new Set(c.map(x => x.code)).size, 120);
});
test('scores with a wrong value or an invented quote are refused', () => {
  const a = { reasoning: 'The survey reached 40 of 900 customers, so it can’t speak for all.', next_step: 'Ask the rest.' };
  assert.ok(quoteFits("it can't speak for all", a)); assert.ok(!quoteFits('it speaks for all', a)); assert.ok(!quoteFits('', a));
  assert.equal(scoreProblem({ ...full, quote: 'Ask the rest.' }, a), null); assert.match(scoreProblem({ ...full, claim: 17, quote: 'Ask the rest.' }, a), /claim/); assert.match(scoreProblem({ ...full, quote: 'made up' }, a), /quote/);
  assert.equal(total(full), 100);
});

const rule = { maxChance: 0.025, maxOwnerGap: 10, maxFailDisagreements: 2 }, key = Array.from({ length: 40 }, (_, i) => ({ id: 'V' + i, decision: 'accept' }));
const build = (rightOriginal, rightEnhanced, points) => { const versions = key.flatMap(k => ['original-1', 'original-2', 'enhanced'].map(run => ({ code: k.id + run, task: k.id, run }))), n = id => +id.slice(1);
  const answers = versions.map(v => ({ code: v.code, task: v.task, decision: n(v.task) < (v.run === 'enhanced' ? rightEnhanced : rightOriginal) ? 'accept' : 'reject' })), s = c => ({ code: c, ...full, claim: c.endsWith('enhanced') ? points : 5 });
  return { answers, versions, key, passes: [1, 2, 3].map(() => answers.map(a => s(a.code))), owner: answers.slice(0, 24).map(a => ({ ...s(a.code), guess: 'unsure' })), rule }; };
test('a clear win passes every check', () => assert.equal(judge(build(30, 36, 20)).switchVersion, true));
test('one more right decision is not enough', () => { const r = judge(build(30, 31, 20)); assert.equal(r.switchVersion, false); assert.equal(r.checks[0].pass, false); });
test('a win without a lead in points is not enough', () => assert.equal(judge(build(30, 36, 5)).switchVersion, false));
test('points don’t count if the owner disagrees with the scorer', () => { const d = build(30, 36, 20); d.owner = d.owner.map(s => ({ ...s, proof: 0 })); const r = judge(d); assert.equal(r.pointsCount, false); assert.equal(r.switchVersion, false); });

test('the tasks are complete, even and match the key', { skip: !fs.existsSync(path.join(ROOT, 'sealed/answer-key.json')) && 'the key is still sealed' }, () => {
  const t = JSON.parse(fs.readFileSync(path.join(ROOT, 'tasks/tasks.json'))), k = JSON.parse(fs.readFileSync(path.join(ROOT, 'sealed/answer-key.json'))), count = d => k.filter(x => x.decision === d).length;
  assert.deepEqual(t.map(x => x.id), k.map(x => x.id)); assert.equal(t.length, 40); assert.deepEqual(['accept', 'reject', 'ask', 'wait'].map(count), [12, 12, 8, 8]); assert.ok(t.every(x => x.claim && x.step && x.evidence.length > 2 && !('decision' in x)));
});

test('the whole test runs from practice to report, and stops when a locked file changes', { timeout: 120000 }, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'srt-')), down = path.join(dir, 'down'); fs.mkdirSync(down);
  for (const d of ['tasks', 'skills', 'prompts', 'src', 'practice', 'run.mjs', 'settings.json']) if (fs.existsSync(path.join(ROOT, d))) fs.cpSync(path.join(ROOT, d), path.join(dir, d), { recursive: true });
  for (const f of ['scoring-page.html', 'comparison.md', 'owner-scores.json']) fs.rmSync(path.join(dir, 'practice', f), { force: true });
  const tasks = JSON.parse(fs.readFileSync(path.join(dir, 'tasks/tasks.json'))), put = (f, d) => { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.writeFileSync(path.join(dir, f), JSON.stringify(d, null, 2)); };
  put('sealed/answer-key.json', tasks.map(t => ({ id: t.id, decision: 'accept', why: 'fake' })));
  // The fake AI fails now and then, invents a quote now and then, and hits a usage limit once.
  fs.writeFileSync(path.join(dir, 'fake.mjs'), `import fs from 'node:fs';export class Stop extends Error{};let n=0;export async function ask({model,system,prompt,schema}){n++;if(n%11===0)throw new Error('no usable reply');const f=${JSON.stringify(path.join(dir, 'limit'))};if(n===30&&!fs.existsSync(f)){fs.writeFileSync(f,'');throw new Stop('usage limit reached')}
if(schema.properties.reasoning)return{model,data:{decision:system.includes('Extra check')||n%3?'accept':'reject',reasoning:'The evidence covers the claim well.',next_step:'Go ahead.'}};if(/original|enhanced/i.test(prompt))throw new Error('LEAK');return{model,data:{claim:15,proof:10,numbers:15,sources:11,uncertainty:5,decision:15,auto_fail:[],quote:n%7?'covers the claim well':'not in there',reason:'fine',sure:'high'}}}`);
  const go = s => spawnSync(process.execPath, ['run.mjs', s], { cwd: dir, encoding: 'utf8', env: { ...process.env, TEST_ROOT: dir, TEST_ASK: pathToFileURL(path.join(dir, 'fake.mjs')).href, TEST_DOWNLOADS: down } });
  const ok = s => { let r; for (let i = 0; i < 4; i++) { r = go(s); if (r.status === 0) return r.stdout; } assert.fail(`${s}: ${r.stdout}${r.stderr}`); }, codes = f => [...fs.readFileSync(path.join(dir, f), 'utf8').matchAll(/<article data-k="(\w+)"/g)].map(m => m[1]);
  const mine = f => codes(f).map(code => ({ code, claim: 15, proof: 10, numbers: 15, sources: 11, uncertainty: 5, decision: 15, auto_fail: [], guess: 'original' })), drop = (f, d) => fs.writeFileSync(path.join(down, f), JSON.stringify(d));
  assert.equal(go('lock').status, 1); ok('practice'); assert.equal(codes('practice/scoring-page.html').length, 8); drop('practice-scores.json', mine('practice/scoring-page.html')); ok('practice-compare');
  ok('review'); const shown = () => [...fs.readFileSync(path.join(dir, 'sealed/review.html'), 'utf8').matchAll(/<article data-k="(\w+)" data-h="(\w+)"/g)].map(m => ({ id: m[1], mark: m[2] }));
  assert.equal(shown().length, 40); drop('task-review.json', shown().map((t, i) => ({ ...t, ok: i > 0, note: 'unclear' }))); assert.match(go('lock').stderr, /- V01: unclear/); ok('review'); assert.deepEqual(shown().map(t => t.id), ['V01']);
  // V01 and an agreed task change: both have to be checked again, and an old review file doesn't count
  const old = shown(); tasks[0].claim += ' Changed.'; tasks[5].claim += ' Changed.'; put('tasks/tasks.json', tasks); drop('task-review.json', old.map(t => ({ ...t, ok: true, note: '' }))); assert.match(go('lock').stderr, /V01: not checked[\s\S]*V06: not checked/); assert.ok(!fs.existsSync(path.join(dir, 'lock.json')));
  ok('review'); assert.deepEqual(shown().map(t => t.id), ['V01', 'V06']); drop('task-review.json', shown().map(t => ({ ...t, ok: true, note: '' }))); ok('lock');
  assert.equal(go('keys').status, 1); ok('answers'); ok('owner-page'); const page = fs.readFileSync(path.join(dir, 'results/owner-page.html'), 'utf8'); assert.ok(!/original-1|original-2/.test(page)); assert.equal(codes('results/owner-page.html').length, 24);
  assert.ok(!/original-|enhanced/.test(fs.readFileSync(path.join(dir, 'results/answers.json'), 'utf8'))); ok('score'); assert.equal(go('keys').status, 1); drop('owner-scores.json', mine('results/owner-page.html')); ok('owner'); ok('keys'); assert.match(ok('report'), /agreed before the first answer/);
  const s = JSON.parse(fs.readFileSync(path.join(dir, 'results/scores.json'))); assert.deepEqual(s.passes.map(p => p.length), [120, 120, 120]);
  fs.appendFileSync(path.join(dir, 'prompts/score.md'), ' '); assert.match(go('report').stderr, /Changed after the lock.*score\.md/); fs.rmSync(dir, { recursive: true, force: true });
});
