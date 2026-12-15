# Partner cover regression study

From the game checkout at the candidate commit with these scripts, use Node and Python with NumPy. The two league shards can run concurrently. Run the audit and report after both finish.

```sh
B=$(mktemp -d)
D=$(mktemp -d)
git archive c880e6f2651456eaf8b44c7361510193a3cb7655 | tar -x -C "$B"
node research/cover/league.cjs "$B" 0 > "$D/even.jsonl"
node research/cover/league.cjs "$B" 1 > "$D/odd.jsonl"
node research/cover/audit.cjs "$B" "$D" > "$D/audit.jsonl"
python3 research/cover/report.py "$D"
```

The league uses the candidate rules engine, unchanged from the tag. Both policies get the same public view and events. For each candidate seat the harness checks that every decision outside the partner-cover exception equals the tagged action. Every exception must replace a yield. Each changed position forks into two continuations through deal end with the frozen policy for all subsequent decisions. Signed placement scores from the candidate team's perspective range from −3 through −1 and +1 through +3, before level caps and ace rules. The full matches use the real progression rules including ace attempts.

The independent audit reruns affected shuffles from the beginning with all four seats on the tag, including the original engine. Each row's side is the candidate partnership parity. Seed indices start at zero. The report verifies the complete side-swapped design and bootstraps entire pairs. For very few decisive pairs use the exact sign test and avoid claiming equivalence.
