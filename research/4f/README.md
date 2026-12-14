# Guandan 4F · Timing experiment

Research only. No change to the live game. The distribution includes the 4E.4 engine and its frozen models. Run commands from the game root with Node 24, NumPy 2.3.5 and scikit-learn 1.8.0. Use the packaged evidence to reproduce the report or set D to a new temporary directory and regenerate it.

```sh
D=evidence
OPENBLAS_NUM_THREADS=1 python3 research/4f/report.py "$D"
node research/4f/test.cjs "$D"
node research/4f/cases.cjs "$D" cases.html
```

Optional UI checks use Playwright and Chromium at /usr/bin/chromium. Run python3 research/4f/browser.py cases.html.

## Regenerate

```sh
D=$(mktemp -d)
export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1
node research/4f/collect.cjs 0 > "$D/even.jsonl"
node research/4f/collect.cjs 1 > "$D/odd.jsonl"
python3 research/4f/train.py "$D"
node research/4f/test.cjs "$D"
node research/4f/league.cjs 2 > "$D/counting.jsonl"
node research/4f/league.cjs 3 > "$D/forecast.jsonl"
node research/4f/league.cjs 2 always > "$D/always.jsonl"
python3 research/4f/report.py "$D"
```

Each data row identifies a seed suffix, deal and 1-based event index including transfers. Each x contains observable features. The two outcomes use the same actual deal, with Counting from the next turn onward. Predictions follow the even file then the odd file in stored order. Test seeds are 700–999.

In the league, win refers to the candidate, side to its team parity. The rival is Counting (2) or Forecast (3). The always control bombs only on the eligible binary decisions. All other choices stay with Counting. The ms field sums the additional decision wrapper time per match, including eligibility checks. Hardware load affects this field.

No match outcome enters training. Pairs share initial seats and deals, with strategies reversed. Future levels, transfers and deals can diverge. Decision rows are correlated within seeds. Intervals resample seeds with replacement 10,000 times using seed 46.
