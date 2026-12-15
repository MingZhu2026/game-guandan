# Low-card lead study

The standalone low.html comparison defaults to seed 3, Lin on Both, both rivals on Spend Surplus and the Advisor on Both. Change only Lin to Low straights, Low singles or Spend surplus for comparison. Selective +0.15 was Lin's original setting in the supplied game. The original player history is not distributed.

Run in the game root with Node 24 and NumPy. The packaged evidence can be scored directly by setting D=evidence. The replay script optionally accepts the original JSON path for exact validation. No attachment is required to repeat the simulations.

```sh
D=$(mktemp -d)
node research/low/league.cjs 0 > "$D/even.jsonl"
node research/low/league.cjs 1 > "$D/odd.jsonl"
node research/low/replay.cjs > "$D/replay.jsonl"
python3 research/low/report.py "$D"
node research/low/build.cjs low.html
python3 research/low/browser.py low.html
```

The last test needs Playwright and Chromium. In each match stats lists reference then challenger. Modes 1, 2, 3 are straight, single, both. Replay results list pair, straight, single, each as Lin placement, signed team steps and cards left. Row zero is the real shuffle with automated continuation. Other rows keep Lin's hand and seat fixed while reshuffling the other hands. Baseline defaults in index.html are unchanged.
