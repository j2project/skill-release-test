// The rules of the test as plain functions, so they can be checked without calling an AI.
import crypto from 'node:crypto';

export const DECISIONS = ['accept', 'reject', 'ask', 'wait'];
export const PARTS = { claim: [20, 15, 10, 5, 0], proof: [20, 15, 10, 5, 0], numbers: [20, 15, 10, 5, 0], sources: [15, 11, 8, 4, 0], uncertainty: [10, 8, 5, 3, 0], decision: [15, 11, 8, 4, 0] };
export const FAILS = ['invented', 'untestable', 'hidden_doubt', 'weak_source'];
export const RUNS = ['original-1', 'original-2', 'enhanced'];

export const sha = data => crypto.createHash('sha256').update(data).digest('hex');
// Ties an agreed task to its exact text, so a task that changes has to be checked again.
export const mark = (task, key) => sha(JSON.stringify([task, key])).slice(0, 12);
export const total = s => Object.keys(PARTS).reduce((n, k) => n + s[k], 0);
export const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
export const shuffle = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [b[i], b[j]] = [b[j], b[i]]; } return b; };

// Every answer gets a random code. Only the sealed file knows which version wrote it.
export function makeCodes(tasks, runs = RUNS) {
  const used = new Set(), code = () => { let c; do c = Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[crypto.randomInt(32)]).join(''); while (used.has(c)); used.add(c); return c; };
  return shuffle(tasks.flatMap(t => runs.map(run => ({ code: code(), task: t.id, run }))));
}

const flat = s => s.replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim().toLowerCase();
export const quoteFits = (quote, answer) => flat(quote).length > 0 && flat(`${answer.reasoning} ${answer.next_step}`).includes(flat(quote).replace(/^"|"$/g, '').replace(/\.$/, ''));

export function scoreProblem(s, answer) {
  for (const [k, v] of Object.entries(PARTS)) if (!v.includes(s?.[k])) return `${k} has a value that isn't allowed`;
  if (!Array.isArray(s.auto_fail) || s.auto_fail.some(f => !FAILS.includes(f))) return 'unknown automatic fail';
  if (!quoteFits(s.quote ?? '', answer)) return 'the quote is not in the answer';
  return null;
}

// Exact paired test, one side: how likely are at least this many wins if both versions were equally good?
export function chance(wins, losses) {
  const n = wins + losses; let sum = 0, c = 1;
  for (let k = 0; k <= n; k++) { if (k >= wins) sum += c; c = c * (n - k) / (k + 1); }
  return n ? sum / 2 ** n : 1;
}

/** Puts everything together. answers: [{code, task, decision}], versions: [{code, run}], key: [{id, decision}], passes: [[{code, ...points, auto_fail}]], owner: [{code, ...points, auto_fail, guess}] */
export function judge({ answers, versions, key, passes, owner, rule }) {
  const run = Object.fromEntries(versions.map(v => [v.code, v.run])), right = Object.fromEntries(key.map(k => [k.id, k.decision]));
  const byCode = passes.map(p => Object.fromEntries(p.map(s => [s.code, s]))), of = r => answers.filter(a => run[a.code] === r);
  const points = code => mean(byCode.map(p => total(p[code]))), failed = code => byCode.filter(p => p[code].auto_fail.length).length * 2 > passes.length;
  const runs = Object.fromEntries(RUNS.map(r => [r, { right: of(r).filter(a => a.decision === right[a.task]).length, points: mean(of(r).map(a => points(a.code))), fails: of(r).filter(a => failed(a.code)).length, perPass: byCode.map(p => mean(of(r).map(a => total(p[a.code])))) }]));
  const ok = r => Object.fromEntries(of(r).map(a => [a.task, a.decision === right[a.task]])), o = ok('original-1'), e = ok('enhanced');
  const wins = key.filter(k => e[k.id] && !o[k.id]).map(k => k.id), losses = key.filter(k => !e[k.id] && o[k.id]).map(k => k.id), p = chance(wins.length, losses.length);
  const lead = runs.enhanced.points - runs['original-1'].points, selfGap = Math.abs(runs['original-1'].points - runs['original-2'].points);
  const leads = byCode.map((_, i) => runs.enhanced.perPass[i] - runs['original-1'].perPass[i]), spread = Math.max(...runs['original-1'].perPass) - Math.min(...runs['original-1'].perPass);
  const ownerGap = mean(owner.map(s => Math.abs(total(s) - points(s.code)))), failGap = owner.filter(s => (s.auto_fail.length > 0) !== failed(s.code)).length;
  const guesses = owner.filter(s => s.guess && s.guess !== 'unsure'), guessed = guesses.filter(s => (s.guess === 'enhanced') === (run[s.code] === 'enhanced')).length;
  const pointsCount = ownerGap <= rule.maxOwnerGap && failGap <= rule.maxFailDisagreements;
  const checks = [
    { name: 'More right decisions, and unlikely to be luck', pass: wins.length > losses.length && p <= rule.maxChance },
    { name: 'No more automatic fails than the original', pass: pointsCount && runs.enhanced.fails <= runs['original-1'].fails },
    { name: 'Lead in points is bigger than the original’s gap with itself and the spread between passes', pass: pointsCount && lead > selfGap && lead > spread },
  ];
  return { runs, wins, losses, p, lead, leads, selfGap, spread, ownerGap, failGap, guesses: guesses.length, guessed, pointsCount, checks, switchVersion: checks.every(c => c.pass) };
}
