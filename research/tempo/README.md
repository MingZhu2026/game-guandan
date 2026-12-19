# Guandan strategy breakthrough · Eight-card bomb timing

The challenger (VU丙) won **463 of 800 full matches** against v1.1.0 Hard on 400 unseen, side-swapped seeds. It swept 117 seeds, lost both matches on 54 and split 229. That gives **57.88% of matches** and **68.42% of decisive pairs**. The estimated 95% interval for match wins is 54.76% to 60.99%. The exact sign test gives p = 0.00000164, or 0.00001476 after Holm correction across nine independent checks. This clears the preselected 55% and 65% point estimates and the statistical test against parity. It does not establish a true win rate above 55% with 95% confidence.

Two changes work together. First, on a fresh lead, let the planner choose freely instead of giving a large bonus to matching a partner's remaining one, two or three cards. Continue yielding when a partner controls the trick. Second, when choosing between a bomb and a pass against an opponent, subtract 0.28 from the learned score if that opponent has more than eight cards left. Otherwise add 0.15. The normal inventory adjustment and urgent finish exceptions still apply. The score adjustment is not a probability. Eight is an experimentally successful threshold against this opponent, not a universal Guandan rule.

The partnership change alone earned 54% on a different set of seeds. These tests establish the strength of the combined policy against Hard. They do not isolate how much each change contributes. No human playtest or mixed-team validation is included. Research stopped here with v1.1.0 unchanged.

See the [full results](results.md) and [raw paired outcomes](evidence.csv). To reproduce from this commit, run `bash research/tempo/run finish 400 VU丙` at the game repository root. The research code loads the challenger separately from the frozen engine.

# Guandan strategy lab · Tempo and partnership

Baseline is the Hard policy (16) from [v1.1.0](https://github.com/MingZhu2026/game-guandan/tree/c6f62e39c5b00035c29791b4613a38854d84b908). The research branch leaves the released game unchanged.

## Protocol

Run full matches through the ace victory condition. On each seed the challenger plays both allied seats, then swaps sides. A deal's deck depends only on seed and deal number. Player choices can change the next level, tribute, leader and total deal count. A side swap controls initial deal allocation but cannot remove all luck.

The challenger sees its own hand, public counts and public plays. Both teams use the same engine for legality, deal progression and scoring. Strategy 17 exists only in the evaluation harness. The Q control is identical to Hard and must split every seed.

A sweep means one strategy won from both sides. Decisive share is challenger sweeps divided by all sweeps. Split seeds contribute one win to each strategy in the overall rate. The sign test is two-sided and exact on sweeps. The approximate 95% interval uses independent seed scores of 0, 0.5 and 1. Pilot results are exploratory. The confirmation bar is at least 55% of matches, 65% of sweeps and a significant sign test on unseen seeds. Use Holm correction across confirmation candidates.

## Experiments

- pilot — r compares passes and responses by remaining hand value. l replans leads. rl combines them. rla adds a larger penalty for passing.
- test — Qm and Qh prefer minimum and maximum singles in reply. Qs leads the lowest single on long hands. Qb spends the cheapest bomb on a pass.
- probe — Xe searches for chains of bombs into a final combination. Xp reopens ordinary replies. Xf sheds isolated singles through ten. Xw protects bomb inventory.
- costs — VA, VB and VE revalue high cards. VC and VD revalue long combinations. VF and VH change bomb value. VI and VJ vary the price of playing high.
- team — To slips a cheap single over a partner with many cards. Tj spends wilds on large replies without losing a bomb. Tk chooses a cheaper bomb. Tt substitutes a surplus bomb for a high single.
- slip — S extends cheap partner overtakes to other intact combinations. Sh raises the ceiling. Su requires a shorter or equal hand. Sd allows splitting small sets.
- plan — VK tries alternate physical copies. VL and VM increase and decrease the cost of keeping low singles. VN and VO reward and penalize shedding more cards. VP and VR extend and shorten the counting horizon.
- urgent — VS and VT disable and widen emergency play. VU removes the bonus for matching a partner's exact card count on lead. VW and VX allow more wilds. VY requires a matching play size for emergency defense. VZ focuses on the current winner.
- verify and confirm use independent prefixes for the selected candidates. Each prefix fixes the sample size before evaluation.

## Reproduce

Use Node.js 24 and Python 3 from the repository root. See [results.md](results.md) for the prefix, policy code and seed count. For example, run both shards of the partnership experiment with:

```sh
bash research/tempo/run confirm 350 VU
python3 research/tempo/summary.py research/tempo/evidence.csv
```

Raw shard rows contain seed index, number of challenger wins and total deals across the two matches. The runner writes to /tmp by default. Set OUT to a fresh directory to regenerate a report separately. The seed is tempo-PREFIX-INDEX. Policy variants are applied only to the challenger copy in memory.

## Example from a baseline replay

Run `node research/tempo/example.js`. In seed `tempo-confirm-0`, deal 7, event 86, level 8, the leader holds AA, Q, 77, 666, 44. The partner has three cards. Hard leads 666. VU plays 66644, shedding two extra cards at the same triple rank. Retrospective inspection shows the partner had K, Q, J and could never follow a triple. Neither policy knew those ranks. This illustrates the mechanism, not a claim about the outcome of that match.

VU keeps yielding when the partner already controls a trick. It removes a separate incentive on a new lead, where matching the partner's count can override the ordinary planner. It can still lead a matching combination by choice. With one card left the partner's shape is known, so removing even that incentive has a potential downside.

## Follow-up comparisons

Policy letters after V compose in order. Each run starts from a fresh copy of the v1.1.0 engine. The original baseline never adopts the challenger's changes.

- combine tests V1 (help only with a single left) and VU with different combinations of M, X, and N. The independent final set checks VUMX.
- refine holds U fixed. 2 broadens wildcard use on large sets. 3 and 4 focus emergency play on the trick winner. 5 restricts setup leads to bombs. 6 through 7 and 9 change the future values of specific high cards. 8 switches the bomb timing profile. The high set tests VU9, pricing remaining single aces, level cards and jokers at 0.12 in the planner.
- count adds a public-card ceiling to the cost of holding high sets. For a through g this ceiling is an intercept plus a slope times unseen higher cards (weighted by set size). The intercepts are 0, −0.45, 0.24, −0.2, 0.05, −0.35 and −0.65. Slopes are 0.065 except d and e at 0.035. f and g also remove the bonus for an unbeatable normal play. h and i separately neutralize or reverse the current control and threat coefficients.
- relative is the independent check for VUc. Timing variants j through s add an offset to the learned bomb decision margin before the existing inventory threshold. The immediate-threat and exit exceptions still take precedence. j and k shift the margin ±0.08 throughout. l and m shift ±0.15 early, n and o ±0.15 later. p through s target the trick owner's short hand, short partner, short own hand and an owner who has finished. The reserve check is VUk. A shift in model score is not a measured percentage change in winning chances.
- patience shifts the margin by −0.16, −0.24 and −0.32 throughout (t, u, v). w through y use −0.25 when fewer than 65 cards have been played, the current winner has over nine left or the acting bot has over ten left, respectively. z uses −0.14 above six cards for the trick winner and +0.10 otherwise. The close set checks VUx.
- guard adds a lead penalty when the combination matches an opponent's count and has power below ace. α through δ penalize 0.65 up through sizes 1, 2, 3 and 5. ε and θ use 0.2 through sizes 2 and 5. ζ and η use 2 through sizes 1 and 2.
- pressure checks VUz. The smart series uses the same margin adjustment mechanism. 甲, 乙, 丙, 丁 switch at 6, 5, 8, 7 cards respectively. 戊 and 己 also condition on own cards and inventory. 庚 and 辛 distinguish bomb tricks. 壬 uses a clipped linear adjustment. 癸 compares hand sizes. The finish set checks VU丙. See variants.js for the numeric values.
