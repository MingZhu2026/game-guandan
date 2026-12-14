# Guandan 4E.4 · Hard Forecast

Open index.html offline. All three bots default to Forecast (3) in this branch. Choose Counting (2) per seat for the released strategy. The advisor always uses Forecast. Saves and preferences use a separate storage prefix. This is an experimental build of 0.7.0.

## Decision path

G.step dispatches Forecast seats to G.learned.policy(g). G.policy(view,2) is the unchanged counting baseline. The predictor receives a seat view and a projection of preceding public actions. It excludes hidden hands, the seed, deck order, future actions and other bots' rationales. A deterministic 512-sample estimate reserves publicly transferred faces. No network or training runs during play.

At 48 or fewer cards still held, Forecast checks selected decisions. At 30 or fewer it uses the late checkpoint feature, otherwise the middle one. Existing partner deference, immediate finishes, proven exits, setups, relays and partner feeds take precedence.

* Intercept with the cheapest available bomb when otherwise passing against a live leader holding at most ten cards, with estimated finish at least 54% and bomb below 55%.
* Prefer a natural pair of kings over a lower pair with at most ten cards in hand, exactly two kings and estimated probability above 58% that neither opponent can beat KK.
* Save a bomb when Counting chose a defensive bomb against a leader with at least three cards, finish below 16% and bomb below 30%.

These thresholds are hand-selected hypotheses. Only the probability estimators were learned. A finish means a legal one-play lead. Bomb means any bomb, regardless of whether it beats a particular move. The KK probe is hypothetical. Independent estimates can disagree. The advisor displays all three estimates on request in this phase even when the forecast did not change the decision.

## Reproduction

Run from the game root with Node 24. The bundled models suffice for play and league runs. For an optional rebuild of the model file, supply the path to the factory's 08-ownership-behavior directory or the archive's training directory. Use scikit-learn 1.8.0 and NumPy 2.3.5. The exporter also verifies the JavaScript predictor against Python.

```sh
OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 python3 research/4e4/export.py training
node build.js
node test.js
node research/4e4/test.cjs
python3 research/4e4/browser.py
out=$(mktemp -d)
node research/4e4/league.cjs 0 > "$out/even.jsonl"
node research/4e4/league.cjs 1 > "$out/odd.jsonl"
python3 research/4e4/report.py "$out"
```

Browser checks use Playwright and Chromium. In league rows, changes counts every triggered forecast by returned reason. Only saveBomb, intercept and holdLead change a move. Scores store sample count, summed probability, observed positives and summed squared error. The audit scores only other players, whose cards have not changed following the acting move.
