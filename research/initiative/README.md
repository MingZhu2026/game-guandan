# Initiative experiments against Guandan v1.2.0

## Result

**Lruns+Mteamfit+duel met the breakthrough criteria.** Against v1.2.0 Hard it won 450 of 800 full matches (56.25%). It swept 94 pairs, split 262 and lost both matches on 44. Its decisive share was 68.12%. The approximate 95% match interval was 53.43%–59.07%. The two-sided sign test gave p = 0.00015022 after Holm correction across six confirmation comparisons. The interval supports an advantage over parity, with uncertainty about its exact size.

The winner combines a preference for straight leads, ranking possible hands from public behavior, simulating continuations and two-player search. The comparison establishes the joint result. It does not isolate the contribution of each part. The trained classifiers from other trials are unnecessary for this policy. The full-policy audit checked 1,700 decisions across 20 deals. Blocking private history fields changed none of them. The candidate chose a different move from Hard on 20 of those decisions.

These results cover bot teams against one specific strategy. Human partnership quality and mobile latency remain untested. Search stopped after verify6. The released game has not changed.

[Full results](results.md) · [Paired outcomes](evidence.csv)

## Protocol

Use the unmodified v1.2.0 engine at e3a9ef812cf2bcb12cc5d000a1576be97f9a65f4. Hard is ID 17. The league assigns experimental ID 18 to both seats on the challenger team. Every seed plays through the ace victory rules twice, swapping teams. Deck order for each deal is shared, while choices can change leaders, tribute, active levels and match length.

All policy decisions use only one's own cards and public information. Rollout training can observe subsequent outcomes. At inference time the fitted models get features from public play and hand counts. Only the existing visible-event filter has access to full event records.

Exploratory comparisons can share seeds. Sets starting with verify use fresh seeds for each independent check. A breakthrough needs at least 55% of matches and 65% of decisive pairs plus a significant two-sided exact sign test at 5%, adjusted by Holm across confirmations. Decisive pairs are seeds swept by one team. Other seeds split one game each. The approximate 95% interval uses the standard error of independent per-seed win proportions. Thresholds apply to point estimates. They are not lower bounds on true win probability.

## Reproduction

Run from research/initiative with Node 24. Example commands:

```sh
bash run verify1 400 Lruns+duel
python3 report.py > results.md
```

The runner writes two shards in data, replacing that experiment's previous shards. Rows hold set, policy, seed index, challenger win flag and deal count on even seats, then win flag and deal count on odd seats. The seed is initiative-SET-INDEX. A plus sign chains policies. A lead modification always runs first.

## Strategies

- open tests preserving combinations in tribute returns (RN, RH), passing or challenging after an opponent goes out (yield, save, relay) and preferring bombs over ordinary replies at specific opponent counts (cut).
- model uses counterfactual bomb decisions. Ball replaces all eligible decisions. Bpass compares bombing against passing. Bplay compares bombing with an ordinary reply.
- replies uses the same method for ordinary replies and passing. Pplay may decline an ordinary move, Ppass reopens passes. Numeric suffixes express model thresholds in hundredths of a signed deal reward.
- joker tests holding back big or small jokers or level singles. reopen looks for alternatives after a pass, usually protecting bomb inventory.
- lead tests small bonuses to combinations, ranks or hand sizes on a new trick. Lruns subtracts 0.52 from the planner's cost for leading a straight. It leaves the normal safeguards intact.
- ally learns when to overtake a partner with a non-bomb that maintains bomb inventory. Tmix uses separate thresholds for singles and groups. takeover tests direct rules about relative hand sizes, low ranks and how close the acting bot is to going out.
- urgency replaces learned timing with simple rules in optional bomb decisions. Emergency and immediate exit exceptions remain.
- ending uses a two-seat search. The opponent's cards are determined by removing our hand and public plays from the deck. The solver considers legal responses and passing. It tries the normal move first and changes it only when it finds a win against all replies it considers. It uses the engine's representative move generator, which can omit alternative physical copies, so these are not proofs of perfect play. It falls back on large hands, pending relays or after 1,200 search states. blend combines selected ideas.

## Training

Each training script plays 3,200 seeded opening deals of level two with v1.2.0 Hard. For sampled decisions it runs the alternative to settlement from the same state. The target is the difference in team reward, with magnitude 1, 2 or 3 for the level gain and sign from the acting side's perspective. This surrogate does not capture ace retries. The first 2,560 deal seeds train boosted trees. The remaining seeds are for model exploration. Independent full-match checks use separate prefixes. Model files are included. To retrain, install NumPy and scikit-learn and run:

```sh
for name in roll ordinary team; do
  script=collect-$name.js
  if [ "$name" = roll ]; then script=collect.js; fi
  for shard in 0 1; do node "$script" "$shard" > "/tmp/init-$name-$shard"; done
  OMP_NUM_THREADS=1 python3 train.py "$name"
done
```

Additional experiments:

- response uses read. In the two-seat ending it reconstructs the remaining hand exactly and searches our options against a projected Hard reply. It can simulate passes and the lead going to the partner of a player who just finished. The budget is 60 states for at most 24 remaining cards. Unlike duel, it assumes a specific opponent. The simulator creates future moves using only reconstructed cards and public history.
- profile changes costs in the planner, including the future value of high cards and the price of beating an opponent with a high rank. Lfaces sets remaining aces to 0.25 and jokers to −0.17. Lsoft reduces the rank penalty on replies from 0.036 to 0.012. Lspend increases it to 0.08.
- straight tests leading a straight outright when bomb inventory survives. The two and three variants require shedding at least that many isolated cards. Wild variants allow level hearts. The early and late versions split at 14 cards. This differs from Lruns, which gives a bonus in the ordinary planner while leaving other options available.
- pair combines direct partner rules with the two-seat search. verify1 and verify2 independently check Lruns with each endgame search.
- margins checks changes to the bomb timing cutoff and scale. Lbar6x28x15 means a cutoff at six, subtracting 0.28 above it and adding 0.15 otherwise. Lscale150 multiplies the learned margin by 1.5 before applying v1.2.0's offsets.
- infer and clue use the lowest strength on which each opponent has passed against the other team, by play type. The lead bonus is a tunable preference, never a constraint. Lsignal15 gives a bonus of 0.15 per opponent either short of cards or with a previous pass on that type at or below the move's strength. Clue isolates each source and also tests replies.
- verify3 checks Ltrap, a 0.34 penalty when replying with a level single or joker.

## Sampled continuation search

The search asks what would happen if Hard played the rest of the deal after each available choice. It runs when 24 or fewer cards remain on the table across hands, our hand has at most seven cards, at least three players remain and the normal move does not finish. The normal move is always the first candidate. Up to three alternatives prioritize longer combinations and then lower power, collapsing equivalent rank patterns. The engine checks legality in each simulation.

Build three possible assignments of the unseen cards by respecting public counts and reserving publicly transferred faces until the same face is seen played. The actual shuffle seed is never consulted. The deterministic sampling stream depends on seat and number played. Evaluate all options on the same assignments. Simulate to settlement using Hard for every seat, and prefer the highest total signed deal reward. Keep the original move on ties. The samples are plausible alternatives, not an exact posterior. This reward is a proxy for full-match value. Evaluation still uses actual full matches.

Mlead checks leads only. Mfollow checks replies against opponents only. Mteam includes leads and replies, including choices where the partner holds the trick. verify4 and verify5 use fresh seeds for Mlead and Mteam. Run node audit.js to deny the sampler access to nonpublic history fields and compare against ordinary execution. The audit also checks determinism, input preservation and legality on 36 deals.

Use a clean directory for new runs. With no data directory, report.py reads the archived evidence.csv. When shard files are present it reports on them and writes local-evidence.csv. Save the archive before regenerating from a subset.

## Combining lead planning, inference and search

In extend, strict requires a margin above one reward point across the sampled deals, ally limits replies to partner plays, deep samples eight deals and wide starts with nine cards in hand and 31 left across players. Each adds duel when two players are left.

In belief, Mteamfit generates ten assignments, retaining the three whose predicted actions best match recent public behavior. For each assignment it reconstructs earlier hands by undoing up to 14 plays, checking up to two nontrivial choices per other seat against Hard. It rewards matching the observed type, strength and bomb size and penalizes differences, especially a pass versus a play. This is a ranking heuristic. It assumes opponents behave like Hard and can misread a human's choices.

The fusion pilot adds Lruns to three endgame configurations. The third, Lruns+Mteamfit+duel, is the verify6 candidate. For a new play it starts with the straight preference, then tries sampled continuations in the late game. When two players remain it instead applies duel. The independent check uses seeds initiative-verify6-0 through initiative-verify6-399.

Run `bash run verify6 400 Lruns+Mteamfit+duel` to repeat it. Run `node audit-policy.js Lruns+Mteamfit+duel` to compare all decisions with and without access to private fields in the history. The audited decisions are played through the engine's legality checks.
