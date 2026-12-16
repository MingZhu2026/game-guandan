# Guandan difficulty calibration

Use Node and Python with NumPy. Run from the game root. The two shards of a stage can run concurrently. Both must complete before reporting.

```sh
D=$(mktemp -d)
for stage in pilot confirm mixed; do
  for shard in 0 1; do
    node research/difficulty/league.cjs "$stage" "$shard" > "$D/$stage$shard.jsonl"
  done
done
python3 research/difficulty/report.py "$D" pilot confirm mixed
```

The pilot compares 16 (v0.9.3 Combined), 4 (original learned timing), 11 (Spend Surplus) and 2 (Counting). Confirmation uses separate seeds and IDs 16, 4 and 2. The first listed team occupies seats 0 and 2 for side 0 and seats 1 and 3 for side 1. Each match runs through the full ace victory condition. The engine retains its internal IDs for replay compatibility. See the tagged releases for historical strategy menus.

Report the two-sided exact sign test on decisive seeds and a 95% percentile interval resampling 10,000 sets of seed pairs. Shared shuffles across comparisons are intentional. In mixed matches, one seat per team always plays Hard and the other two seats test the indicated levels. The fixed seats alternate between the two seat pairs across seeds. Neither test measures human skill.
