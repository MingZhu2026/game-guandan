# Guandan after v1.4.0 · Agreement on leads

**A_agree_0_guard won 476 of 800 matches against v1.4.0 Hard (59.50%).** The challenger swept 130 matched seeds, split 216 and lost both games on 54. It won 70.65% of decisive pairs. Its approximate paired 95% interval for match wins is 56.31%–62.69%. The two-sided sign test against parity gives p = 2.047 × 10⁻⁸, or 3.0704 × 10⁻⁷ after Holm correction over 15 confirmations. This cleared the predefined targets and ended the search at verify15. The candidate remains local. GitHub Pages still serves v1.4.0.

## How the bot decides

Start with the v1.4 planner's proposed lead. Compare each eligible alternative with that proposal in two ways.

1. A boosted tree model trained on 40,992 replay branches rates the play and its effect on hand structure.
2. A separate score averages a linear model and boosted trees trained on 24,996 of those branches. This score also considers earlier passes by seat and what cards would remain.

For each lead take the lower of its two estimated gains. Keep the highest positive minimum, provided that the remaining hand retains at least the original plan's estimated bomb count. Otherwise keep the original. Both scores must favor the change, though they may rank alternatives differently. They share training examples. The final decision still passes through v1.4's endgame search. Replies are unchanged. Only the acting hand and public observations are used at play time.

Averaging the two scores with a 0.05 threshold (verify14) yielded 56.50% wins and 64.61% of decisive pairs. The agreement policy cleared both targets on another seed set. These separate comparisons with v1.4 cannot establish that agreement beats averaging head-to-head.

## What changed on the table

On 200 independent deals played out by v1.4, the new policy proposed changes on 399 of 2,782 leads. The most frequent were switching from a single to three consecutive pairs (54) or a full house (54). In 33 positions it avoided matching the next opponent's remaining count and in two it newly matched that count. That does not measure actual prevented finishes.

No changed lead reduced estimated bomb inventory in this sample. Two touched a natural rank group of at least four that v1.4 left alone. Preserving total inventory cannot guarantee preserving each specific bomb. No changed lead played an undersized natural bomb. Human partnerships, other opponents, advisor explanations and mobile latency remain untested. The selection process may overestimate future gains.

## Reproduce

From research/coordination in the source archive run the commands below. Node alone suffices to play the matches with the saved models. The report reads archived evidence when there are no local data shards.

    python3 report.py
    node test.js
    node audit.js A_agree_0_guard
    bash run verify15 400 A_agree_0_guard

[Method and training instructions](method.md) · [All 167 evaluations](results.md) · [Raw outcomes](evidence.csv) · [Behavior audit](audit.json)

The full league comprised 29,512 matches, excluding training and diagnostic replays. Regenerating the first 12 verification seed pairs after formatting produced identical winners and deal counts.
