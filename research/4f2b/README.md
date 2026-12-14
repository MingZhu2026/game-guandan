# Guandan 4F.2b

Open index.html offline. In the lobby choose Stage only, Spend surplus, Protect surplus or Last resort for each computer. The default and Advisor remain 4F. All four alternatives intervene on eligible decisions if the leader has one to three cards or using the candidate leaves a whole-hand lead. The rules change only the decision between a bomb and passing. Review and Advisor show independent bomb counts before and after using the candidate. These numbers measure capacity, not power against a particular reply.

## Reproduce

From the game root use Node.js 24 and Python 3 with NumPy. The archive includes evidence. Regenerate to a fresh folder or run the report on the included evidence directory.

```sh
D=$(mktemp -d)
node research/4f2b/inventory.cjs > "$D/opening.json"
node research/4f2b/strength.cjs > "$D/strength.jsonl"
node research/4f2b/check.cjs
for i in 0 1; do node research/4f2b/run.cjs fit "$i" "$D" > "$D/fit$i.jsonl"; done
node research/4f2b/select.cjs "$D" > "$D/selection.json"
for i in 0 1; do node research/4f2b/run.cjs test "$i" "$D" > "$D/test$i.jsonl"; done
node research/4f2b/positive.cjs > "$D/positive.jsonl"
OPENBLAS_NUM_THREADS=1 python3 research/4f2b/report.py "$D"
node build.js
```

For optional browser tests run python3 research/4f2b/browser.py with Playwright and Chromium. The league uses strategy identifiers E/k in hundredths of a nominal level step. A decision uses a strict greater-than threshold. The file positive.jsonl contains the exploratory arm added after the training tie. The reporter expects this experiment's frozen finalist IDs. Each behavior counter records opportunities and uses. Keys starting with free exclude the explicit threat and exit overrides.

## Inventory

Enumerate disjoint five-card straight flushes, then group the remaining rank cards into sets of four. Allocate remaining wild hearts to triples before pairs. A four-joker crown is independent. Using a natural face in a flush when available is sufficient for maximum count because a displaced wild could replace it in another group. Eight cards of one rank may represent two non-overlapping four-card bombs. Counts can exceed the number a player would actually choose to play. The check script independently searches card partitions on small hands.
