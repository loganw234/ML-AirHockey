// Prints the run record (records/runs.jsonl) as a table. The record is the source; this only reads it.
//   node tools/summarize.ts [--curve <run id>] [--protocol docs/PINNED.md] [--steady]
// --steady is short for --protocol docs/STEADY.md.

import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const path = fileURLToPath(new URL('../records/runs.jsonl', import.meta.url));
if (!existsSync(path)) { console.log('no runs recorded yet (records/runs.jsonl is missing)'); process.exit(0); }
const runs = readFileSync(path, 'utf8').split('\n').filter((l) => l.trim() !== '').map((l) => JSON.parse(l));

const ci = process.argv.indexOf('--curve');
const pi = process.argv.indexOf('--protocol');
const protocol = process.argv.includes('--steady') ? 'docs/STEADY.md' : pi >= 0 ? process.argv[pi + 1] : '';
if (protocol) {
  // The measures of docs/STEADY.md and docs/PINNED.md, from each run made under the protocol named. Only
  // runs made as those protocols say: the full 480 s, not stopping at the bar. That leaves out smoke runs.
  const made = runs.filter((x) => x.protocol === protocol && x.budgetSeconds === 480 && x.stopAtBar === false);
  if (made.length === 0) { console.log(`no 480 s runs recorded under ${protocol}`); process.exit(0); }
  console.log('run id | arm | reached 70% at (train s) | confirmed | drops > 20 points | worst drop | held >= 40% after first >= 50% | best | mean of last 5 | gens/s | M steps/s');
  console.log('---|---|---|---|---|---|---|---|---|---|---');
  const arms = new Map<string, { drops: number; held: number; after: number; times: number[] }>();
  for (const r of made) {
    const rates: number[] = r.curve.map((p: { vsRefRate: number }) => 100 * p.vsRefRate);
    let drops = 0, worst = 0;
    for (let k = 1; k < rates.length; k++) { const d = rates[k - 1] - rates[k]; if (d > 20) drops++; worst = Math.max(worst, d); }
    const first50 = rates.findIndex((v) => v >= 50);
    const after = first50 >= 0 ? rates.slice(first50 + 1) : [];
    const heldN = after.filter((v) => v >= 40).length;
    const held = after.length ? `${Math.round((100 * heldN) / after.length)}% of ${after.length}` : 'never reached 50%';
    const last5 = rates.slice(-5);
    const arm = r.evo.pinBest ? 'pinned' : r.evo.rescoreTop > 0 ? 'steady' : 'baseline';
    const reached = r.result.reached ? String(r.result.trainSeconds) : 'not reached';
    const confirmed = r.result.reached ? `${(100 * r.result.confirmRate).toFixed(1)}%` : '';
    console.log(`${r.runId} | ${arm} | ${reached} | ${confirmed} | ${drops} | ${worst.toFixed(1)} | ${held} | ${Math.max(...rates).toFixed(1)}% | ${(last5.reduce((a, b) => a + b, 0) / last5.length).toFixed(1)}% | ${(r.totals.generations / r.totals.trainSeconds).toFixed(2)} | ${(r.totals.steps / r.totals.trainSeconds / 1e6).toFixed(2)}`);
    const a = arms.get(arm) ?? { drops: 0, held: 0, after: 0, times: [] };
    a.drops += drops; a.held += heldN; a.after += after.length;
    a.times.push(r.result.reached ? r.result.trainSeconds : Infinity); // a run that did not reach is slower than any that did
    arms.set(arm, a);
  }
  console.log('');
  console.log('arm | runs | drops > 20 points, in total | held, pooled | median time to a confirmed 70% (train s)');
  console.log('---|---|---|---|---');
  for (const [arm, a] of arms) {
    const t = [...a.times].sort((x, y) => x - y);
    const median = t.length % 2 ? t[(t.length - 1) / 2] : (t[t.length / 2 - 1] + t[t.length / 2]) / 2;
    const held = a.after ? `${(100 * a.held / a.after).toFixed(1)}% (${a.held} of ${a.after})` : 'never reached 50%';
    console.log(`${arm} | ${a.times.length} | ${a.drops} | ${held} | ${Number.isFinite(median) ? median : 'not reached'}`);
  }
} else if (ci >= 0) {
  const id = process.argv[ci + 1];
  const run = runs.find((r) => r.runId === id);
  if (!run) { console.log(`RUN-UNKNOWN: no run ${id} in the record`); process.exitCode = 1; }
  else {
    console.log('gen\ttrain s\tvs ref\tW-L-D\tvs statue\tM steps/s');
    for (const p of run.curve) {
      console.log(`${p.gen}\t${p.trainSeconds}\t${(100 * p.vsRefRate).toFixed(1)}%\t${p.vsRef.wins}-${p.vsRef.losses}-${p.vsRef.draws}\t${(100 * p.vsStatueRate).toFixed(0)}%\t${(p.stepsPerSecond / 1e6).toFixed(2)}`);
    }
  }
} else {
  console.log('run id | regime | hidden | pop | sigma | workers | reached 70% | gens | train s | best vs ref | yardstick | note');
  console.log('---|---|---|---|---|---|---|---|---|---|---|---');
  for (const r of runs) {
    const hidden = r.evo.sizes.slice(1, -1).join(',');
    const best = Math.max(...r.curve.map((p: { vsRefRate: number }) => p.vsRefRate));
    const reached = r.result.reached ? `yes (confirm ${(100 * r.result.confirmRate).toFixed(1)}%)` : 'no';
    const gens = r.result.reached ? r.result.gen : r.totals.generations;
    const secs = r.result.reached ? r.result.trainSeconds : r.totals.trainSeconds;
    console.log(`${r.runId} | ${r.evo.regime} | ${hidden} | ${r.evo.popSize} | ${r.evo.sigma} | ${r.workers} | ${reached} | ${gens} | ${secs} | ${(100 * best).toFixed(1)}% | ${r.yardstick.version} ${r.yardstick.hash.slice(0, 8)} | ${r.note}`);
  }
}
