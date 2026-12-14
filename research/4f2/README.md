# Guandan timing league

Use Node 24 and Python 3 with NumPy. Start in the game root. The evidence directory in the archive already has the outputs. Set D to a fresh folder to regenerate. The league uses the preserved 4F decision and changes only whether to accept the offered bomb. G.timing also exposes the six styles to the offline game. The league and browser use separate threshold dispatch code checked by replaying one whole seed.

```sh
D=$(mktemp -d)
node research/4f2/league.cjs 0 > "$D/even.jsonl"
node research/4f2/league.cjs 1 > "$D/odd.jsonl"
node research/4f2/seed13.cjs > "$D/seed13.jsonl"
OPENBLAS_NUM_THREADS=1 python3 research/4f2/report.py "$D"
node research/4f2/check.cjs "$D"
node build.js
```

Each row gives seed suffix i, strategy indices a and b for even and odd seats, winning strategy, total deals and late snapshots. In stats, use counts bombs at eligible decisions and split counts those leaving at least one matching natural rank card. Held counts nonempty hands with any legal bomb. Armed counts active teams with at least one such hand.

Seed 13 row zero records the original hidden cards. Other rows use the same hand and public opening faces. Shuffle the remaining unseen pool into 27, 27 and 22 cards. Return the opening cards to the leader and retain only deals where 4F chooses that same opening combination by visible face. Play pass, four natural threes and five natural threes on the same cards. Everyone continues with 4F to deal end. Scores are signed nominal level steps, positive if the acting team won. Results describe a simulation conditional on this one opening. The sampling scheme fixes physical copies of the exposed cards, so treat it as a sensitivity check.
