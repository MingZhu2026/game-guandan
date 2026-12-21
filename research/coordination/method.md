# Protocol and reproduction

The reference is Hard ID 19 in Guandan v1.4.0 at dea47bffd80aa2659cc81b8c6e2616404e0e532d. ID 20 runs inside the Node league only. The released engine, UI and advisor stay unchanged. All strategies use the actor's cards and public information at decision time.

## Full matches

For each seed coordination-SET-INDEX, play two matches to completion, including tribute and ace retries. The candidate plays seats 0 and 2 first, then 1 and 3. The opening deal is identical. Later decisions, promotions, levels, tribute and match lengths can diverge. Swapping seats reduces deal bias but does not remove luck.

Each verification uses 400 fresh seeds. Targets fixed before the search are 55% match wins, 65% of decisive pairs, and two-sided p below .05 after Holm correction across completed confirmations. A sweep means winning both matches on one seed. Splits contribute one match win and no decisive result. The sign test compares sweep wins and losses. The approximate 95% interval uses the variation across 400 pair averages. The rate thresholds apply to point estimates. The test addresses parity. Multiple sequential attempts with a stopping rule can inflate false positives even with a correction over the completed tests. Pilots and training are exploratory.

Run from this directory with Node 24.22.3 and Python 3. Use the included model to reproduce league play without Python dependencies. Each row of evidence.csv is set, policy, zero-based seed index, first win flag, first final deal number, second win flag, second final deal number. Run python3 report.py in a clean archive to summarize it. Once local data shards exist, the report uses those instead. Run bash run SET COUNT 'ID ID' to repeat one set. The check script is for progress only.

## Counterfactual leads

Run the following to retrain. This uses NumPy 2.3.5 and scikit-learn 1.8.0. Temporary files are overwritten.

    node lesson.js 0 > /tmp/lead0
    node lesson.js 1 > /tmp/lead1
    OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 python3 fit.py

The 3,200 separate training deals cycle the level through 2 to ace, with four v1.4 bots. Each eligible lead supplies a randomly sampled alternative. Replay at most five such branches per deal, changing only that decision and letting v1.4 finish. The label is the difference in signed deal advancement (+1 to +3 for winning, -1 to -3 for losing). It is not a win probability. This proxy omits the full match context. A level-ace deal still uses the same label.

The model sees own hand size, partner and rival counts in seat order, own planner cost and bomb inventory. For the original lead and the candidate it sees size, strength, change in residual cost, substitutions, group types, whether each count matches the group size and strength bands. It also sees their differences. Neither shuffled seed nor actual unseen hands enter the features. The planner filters out expensive alternatives. Bomb leads, immediate finishes, protected setups and hands of three or fewer cards stay with the original policy. The existing public-information endgame simulation and duel search have final say.

Fit ridge regression and 110 depth-three gradient boosted trees. Inspect training-deal indices 2400–3199 using fits on the first 2400 only, then refit on all deals before full-match testing. Among the 3,999 validation alternatives, the mean signed gain was -0.111. The 535 with positive tree predictions averaged +0.159. These correlated branches are diagnostic. Independent full matches decide promotion.

## Experiment key

- Roles and rank change the planner cost of groups left in hand. R specifies power range, card count (0 means any), surcharge in hundredths and optional pair retention on replies.
- P changes priority for leading a group, E changes emergency behavior, C counts repeated ranks instead of assigning physical cards. C_safe keeps physical masks when a flush exists. C_all is a deliberately approximate comparison.
- D and H remove all or part of the low-card overrides. D_1 keeps straight extraction. B allows passes on destructive replies, Q adjusts reply strength, X blends lead and response priorities.
- Z selects between available bombs, W relaxes wildcard reservations, K changes counting range or control weights.
- G tests lead preferences evolved over five generations of paired single deals. Run python3 evolve.py to regenerate gen0–4.json. The two highest signed advancement sums survive each generation. G40 means the top policy from generation 4.
- T lets a partner take over when their own plan can advance at low cost. Parameters are maximum residual cost in tenths, maximum power and minimum teammate count (exclusive). The g and d suffixes relax low-single overrides, w allows wild leads, k extends counting. T_10_10_27_gw disables takeovers.
- S changes sampling limits, proposed moves, simulation policy or reward. L compares the trained linear, tree and equal-blend lead scores with thresholds in hundredths. See policy.js and the named modules for exact definitions.

## Selection and further training

The selective suffixes restrict alternatives. The default with a suffix preserves bomb inventory unless the suffix contains free. One limits changes to original singles, big requires five or more new cards, move requires playing more cards, low requires the lowSingle override. guard applies only the inventory check. The guard applies before rollout, which may itself pick another move.

A adds context features including passes by seat, the number of low singletons and remaining bombs, and the reason for the original decision. Its 5,000 new deals yield 24,996 alternatives. It fits 160 depth-four trees. U uses the original features across both corpora with 190 depth-three trees and a minimum of 260 observations per leaf. To reproduce after collecting the first training set, run these commands.

    node context.js 0 > /tmp/context0
    node context.js 1 > /tmp/context1
    OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 python3 fitcontext.py
    OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 python3 fitpool.py

The later training sets are exploratory. Their validation portions overlap each other and are all included in final model fitting. Verification seeds remain separate. The model score is a signed estimate of how many more advancement points our team will gain or prevent by choosing a particular lead versus the original bot lead. The bot takes the highest estimate over its threshold. Tree prediction uses float32 features for branch comparisons.

Use node audit.js POLICY for a behavior sample on 200 separate reference deals, keeping the actual trajectory fixed at v1.4. The script compares legal leads and checks a sample of replies. It reports how many changed leads reduce bomb inventory relative to v1.4 (broken), increase it (improved), newly touch any natural group of at least four (natural), or play an undersized natural bomb (split). Changes to whether a lead matches the next opponent's card count are also recorded. These are diagnostics of behavior, not causal estimates.
