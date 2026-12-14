# Guandan · 荷塘掼蛋

[Play Guandan online · 在线玩掼蛋 · v0.8.0](https://mingzhu2026.github.io/game-guandan/?v=0.8.0)

## v0.8.0 · Spend Surplus · 多炸多用

New games default to Spend Surplus for your partner, both opponents and the Advisor. This is the baseline for future strategy comparisons. Each computer seat can use a different strategy. Existing saves keep their seat settings.

Spend Surplus weighs how many independent bombs remain, the stage of the deal and whether the player currently winning the trick is close to going out. The Advisor and Strategy Review show what a bomb would leave in your hand. The model compares a single candidate bomb with passing. It runs offline.

新牌局的搭档、两位对手和出牌建议默认使用「多炸多用」。策略会根据可独立使用的炸弹数量、牌局阶段及对手的剩余牌数，决定是否出炸。旧存档保留原有的电脑玩家设置。

[Download the offline game](https://github.com/MingZhu2026/game-guandan/releases/tag/v0.8.0)

## Playing the game

Open Settings in the lobby or during play to choose Premium Dark, Lotus (default), Moonrise, Jade Peaks or Lanterns, adjust sound and check the version.

Finishing medals keep the zero count visible. Your Pass clears when another player plays cards. The diamond marks the highest play. After the closing pass the table pauses briefly before clearing.

Open index.html in a browser. Choose English with EN. No network or installation is needed. You sit at the bottom with Lin opposite. The gold heart marks the active wild rank. Tap exposed card corners, then Play. If a selection has several legal meanings, choose one to commit it. Hint selects cards only if requested.

Try seed 1000089. Select the wild 2♥, both 7s and both 9s, then choose the triple you want. At each settlement inspect Strategy review. Use History to review earlier deals. The lobby retains an ongoing match and the last finished one in the current browser, subject to local storage permissions and capacity. Export completed deals as JSON before clearing storage or moving files. The export is for analysis. The in-game reviewer reads local records.

## Development

Run `node build.js` to regenerate the standalone HTML. Run `node test.js` for rules, conservation, deterministic action replay and scoring. Run `python browser_test.py` with Playwright and Chromium for the offline interaction checks. Run `node bench.js > results.jsonl` to repeat the paired simulation. Node 24 was used. No runtime dependencies.

Draft 2 is preserved in BRIEF.md and BRIEF.zh-CN.md. When teammates finish first and second, the two remaining seats both pay tribute. Their display order is seat order. An isolated wild plays at face value, two unaccompanied wild hearts form a level pair, and a matching joker pair can accompany a triple. Computer players sample representative card choices for each shape. A human may select specific physical copies. For simulations, pass [11, 11, 11, 11] to G.create and use G.step for Spend Surplus. The historical engine default remains Counting for reproducibility.

## Historical strategy notes

### Hard strategy · v0.3

Hard and the advisor reserve wild hearts for bombs, including straight flushes. Going out, blocking a near finish or having no other lead can justify using one elsewhere. Hard also protects natural groups and looks for a one-play finish after taking control. Saved computer explanations stay attached to the original moves. New decisions use the current policy.

To compare with the previous engine in the Git checkout, run the following.

```sh
git show d94c383:engine.js > /tmp/gd-old.cjs
node compare.js 250 gd-reserve-v1 /tmp/gd-old.cjs > paired.jsonl
```

## Partnership · v0.4

Easy, Medium, Hard and the advisor pass when their partner holds the highest play, unless they can empty their hand immediately. This includes passing to receive the next lead after a partner goes out unbeaten (接风). A rival taking control reopens normal responses. Human choices remain unrestricted.

To repeat the paired comparison, save the previous engine with `git show 1c4e528:engine.js > /tmp/gd03.cjs` and run `node partner_bench.js /tmp/gd03.cjs`. Both policies see identical information at each measured decision. Forced passes are excluded.

## Hand planning · v0.5.0-playtest

[Play online](https://mingzhu2026.github.io/game-guandan/?v=0.8.0) or open index.html offline. Select Hard · Planner (困难 · 规划) for any computer seat. New tables default to Hard for the partner and both opponents. Each difficulty can be changed independently. Advice also uses the planner. It compares possible groups in the remaining hand using only the acting player's view. Easy and Medium retain their previous policies.

[4B research](https://github.com/MingZhu2026/game-guandan/tree/a8b5e34/research/4b) won 792 of 1,000 seat-swapped matches against [previous Hard](https://github.com/MingZhu2026/game-guandan/tree/21f24b5). This measures automated teams. Human playtesting is underway. Save a replay with the deal and turn number for any surprising play.

## Card counting · v0.6.0-playtest

[Play online](https://mingzhu2026.github.io/game-guandan/?v=0.8.0) or open index.html offline. Hard · Counting (困难 · 记牌) and Advisor now count public plays in each deal. With twelve cards or fewer they use the remaining card pool to compare replies and look for a lead nobody can beat followed by a finish. The pool includes the partner. A possible bomb may be split among several hands. Strategy review reconstructs the cards seen before each human decision.

The [4D.1 challenger](https://github.com/MingZhu2026/game-guandan/tree/efcbd71/research/4d1) beat v0.5.0-playtest in 565 of 1,000 automated matches. The ownership and response-history experiments remain disabled. Easy and Medium retain their previous strategies.
