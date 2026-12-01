# Pinning the best champion: does it stop the late collapses?

Written 2026-12-01, before the first run it describes. Every run made under it carries this file's hash as `protocolHash` and `docs/PINNED.md` as `protocol` in `records/runs.jsonl`.

## Why

[STEADY.md](STEADY.md) made steady the default, but "steady is not steady": both arms still collapsed late, and steady seed 3 fell from 99% to 13% by its last evaluation. Its results named a next step, untested: keep the best champion by evaluation as a permanent member of the hall of fame, so the population always has to beat it.

Logan, 2026-12-01: "Add the best champion to the hall of fame permanently as well as going over any smaller wrap up items for a v1.0 release".

## What is compared

Both arms use the shared loop in `src/trainer.ts`, on `table-v2`, against `ref-v1`, with steady's settings (`STEADY_EVO`) and every other setting as in Phase 0.

- **Steady:** `--steady`, the page's default now.
- **Pinned:** `--steady --pin` (`PIN_EVO`, `pinBest`). Whenever an evaluation against the reference bot beats every earlier one, that champion is pinned, in the place of the last one pinned. The pinned champion is kept apart from the hall of fame, where nothing evicts it. From then on:
  - **every genome plays it,** in the first of its 6 matches each generation;
  - **it heads the re-scoring panel,** taking one of the panel's 8 places, so 2 of each re-scored genome's 16 matches are against it.

Pinning adds no matches: it takes the place of one training match and one panel member. The cost should be the same, and the record will show it.

**What pinning changes about honesty.** In steady, the reference bot never has a say in training. In pinned, it chooses one opponent: the pin is chosen by the 200-match evaluation, on the same 200 seeds every evaluation uses. So the evaluations of a pinned run are not wholly a test the model was not trained for. The confirmation on 400 fresh seeds is untouched, and time to the bar is measured by it.

## How it is measured

- **Six runs, one at a time,** on seeds 4, 5 and 6, which neither STEADY.md nor Phase 0 used:

      node tools/train.ts --steady [--pin] --seed N --budget 480 --no-stop --protocol docs/PINNED.md

  Each trains for the full 480 s. The order is steady 4, pinned 4, steady 5, pinned 5, steady 6, pinned 6, so a drift in the machine's load falls on both arms alike. Steady is run again rather than taken from STEADY.md, so both arms share one code hash, one day and one machine state.
- **Evaluation** as in Phase 0 and STEADY.md: 200 matches against the reference bot every 15 s of training, and a first evaluation over 70% confirmed on 400 fresh seeds.
- **Steadiness,** from each run's curve, by `node tools/summarize.ts --protocol docs/PINNED.md`:
  - **held:** after a run's first evaluation at or over 50%, the share of its later evaluations at or over 40%;
  - also reported, not deciding: drops of more than 20 points from one evaluation to the next, the worst drop, the best evaluation, and the mean of the last five.
- **The machine:** the desktop, 6 workers. The TimeSheet is checked before each run, and a notice booking is held for the series. Nothing else heavy runs meanwhile. The lead writes code in `web/` and documents during the runs, but does not touch `src/`, `tools/train.ts`, `tools/worker.ts` or this file.

## The decision, fixed now

**Pinned becomes the page's default** if, over its three runs against steady's three:

1. **it holds better:** pooled over the three runs, a larger share of evaluations after each run's first at or over 50% stay at or over 40%. An arm with no evaluation at or over 50% has not held. And
2. **its median time to a confirmed 70% is no more than 1.25 times steady's.** A run that does not reach the bar counts as slower than any that does.

Otherwise steady stays the default. Either way the page offers both.

Held decides, not the drop count, because STEADY.md found the drop count "rewards a run that never climbs".

## What a result here does not show

- **That three seeds are the distribution.** A median of three is not a rate.
- **Which of pinning's two parts mattered:** the training match or the panel place.
- **Anything about a browser's speed.** The page measures its own, on 100-match evaluations every 5 s, so it pins more often and on noisier figures than this protocol.

## Results

Appended below after the runs, each figure with its run id.

### 2026-12-01: the six runs (MEASURED)

**How they ran:**
- All six share one code hash (`sourceHash` `a06b6e20…`), one yardstick and this protocol (`6bf92f20…`). The yardstick is `ref-v1` on `table-v2`, `49aae26c…`, the same as STEADY.md's.
- They ran one at a time, in the planned order, from 14:45 to 15:34 local, on the desktop's i5-12400F with 6 workers.
- The TimeSheet was free before each run, and a notice booking, B0570, was held for the series and then released.
- A 15-second smoke run came first, `20261201T214528Z-self-steady-pin-s9`. `summarize.ts` leaves it out.
- No run had a failed confirmation.

From `node tools/summarize.ts --protocol docs/PINNED.md`:

| run | arm | confirmed 70% at (training s) | confirmed rate | held ≥ 40% after first ≥ 50% | drops > 20 points | worst drop | best | mean of last 5 | M steps/s |
|---|---|---|---|---|---|---|---|---|---|
| `20261201T214558Z-self-steady-s4` | steady | 450.1 | 83.5% | 50% of 18 | 4 | 32.5 | 84.0% | 62.0% | 2.22 |
| `20261201T215405Z-self-steady-pin-s4` | pinned | not reached | | 21% of 24 | 2 | 29.5 | 66.5% | 24.6% | 2.19 |
| `20261201T220210Z-self-steady-s5` | steady | 210.0 | 79.8% | 56% of 18 | 5 | 57.0 | 88.5% | 26.2% | 2.04 |
| `20261201T221020Z-self-steady-pin-s5` | pinned | 240.1 | 94.0% | 44% of 16 | 5 | 48.0 | 91.0% | 38.8% | 2.17 |
| `20261201T221828Z-self-steady-s6` | steady | 30.1 | 71.0% | 63% of 30 | 10 | 43.0 | 94.5% | 41.0% | 2.18 |
| `20261201T222635Z-self-steady-pin-s6` | pinned | not reached | | never reached 50% | 1 | 24.5 | 27.0% | 5.1% | 2.16 |

**The decision, by the rule fixed above:**
- **Holds better:** pinned held 30.0% pooled (12 of 40), steady 57.6% (38 of 66). Not met.
- **Median time:** pinned's median is a run that did not reach the bar; steady's is 210.0 s. Not met.
- **Steady stays the page's default.** The page still offers pinned, as the protocol says.

**What else the curves show:**
- **Pinning did not stop the collapses.** Pinned seed 5 pinned a champion at 91% and was down to 28% two evaluations later. Pinned seed 6 never passed 27%. Pinned seed 4 pinned 5 times and ended at 24.6% over its last five. Every pin is marked in the record: `"pinned": true` on its evaluation.
- **Fewer drops, again for the wrong reason.** Pinned had 8 drops to steady's 19, mostly because two of its runs never climbed high enough to fall far. This is the flaw STEADY.md found in the drop count, and why held decided here.
- **No cost.** Pinned ran 2.16 to 2.19 million steps a second, against steady's 2.04 to 2.22.

### What the lead reads in it (BELIEVED, not measured)

- **Beating the best champion is not the same as beating the reference bot.** A sixth of every genome's fitness came from one fixed opponent. The population may have learned that opponent's particular weaknesses rather than play that also holds against the bot.
- **Steady over six seeds.** STEADY.md's steady runs on seeds 1 to 3 were on the same yardstick, but under an earlier code hash, whose steady path pinning left alone. Taken with these three, steady reached a confirmed 70% in 5 of 6 runs: 30 s, 60 s, 150 s, 210 s and 450 s, and not in 480 s once.
