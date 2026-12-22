# Guandan · 荷塘掼蛋

[Play Guandan online · 在线玩掼蛋 · v1.5.0](https://mingzhu2026.github.io/game-guandan/?v=1.5.0)

## v1.5.0 · Lead agreement · 双重评估领出

Hard and the Advisor compare alternative leads using two evaluations trained on simulated play. Both must favor a change and the new lead must preserve the estimated number of bombs relative to the original plan. Endgame search still has the final say. Start a new match to use the updated bots. Saved matches retain their original bot versions.

困难电脑与出牌建议会用两套基于模拟对局训练的评估方法比较领出方案。只有两者都认为新方案更好，且预计可用的炸弹数量不比原方案少时，才会调整领出。残局仍由推演结果决定。新开对局即可体验，旧存档保留原电脑版本。

[Research and results · 实验报告](research/coordination/README.md) · 476 wins in 800 full matches against v1.4 Hard.

## v1.4.0 · Group planning · 余牌规划

Hard and the Advisor now give more priority to playing triples, three consecutive pairs and two consecutive triples earlier when planning the rest of the hand. Start a new game to try the update. Existing saves keep their original bots.

困难电脑和出牌建议在规划余牌时，会更倾向于提前打出三张、三连对和钢板。开新局即可体验，旧存档保留原来的电脑策略。

[Research and results](https://github.com/MingZhu2026/game-guandan/tree/v1.4.0/research/foresight)
## v1.3.0 · Endgame search · 残局推演

Hard and the Advisor now favor straight leads when planning, compare late-game moves across three likely deals inferred from public play, and search for a winning line against the last opponent.

困难电脑与出牌建议在规划时更重视顺子。残局中根据公开出牌推测三种可能的手牌分布，模拟不同选择。只剩两位玩家时，会推演获胜路线。

Start a new game to try the updated bots. Saved matches retain their original bot settings. 开新局体验新版电脑，旧存档保留原有电脑策略。

[Research and results](https://github.com/MingZhu2026/game-guandan/tree/v1.3.0/research/initiative)

## v1.2.0 · Hard and Advisor · 困难与出牌建议

Hard bots and the Advisor now save bombs more often when the opponent winning the trick has more than eight cards left. At eight or fewer, they contest the lead more readily. They also stop assuming that a partner with three cards holds a triple.

困难电脑和出牌建议会根据当前压牌对手的剩余张数调整炸弹时机。对手超过八张时更倾向于留炸，剩八张或更少时更积极争夺牌权。首出时也不再仅凭搭档的剩余张数判断牌型。

Start a new game to try the updated bots. Saved games keep their previous bots. 开新局即可体验新版电脑，旧存档保留原有电脑策略。

In 800 side-swapped matches against v1.1.0 Hard, the new team won 463 (57.88%) and swept 117 of 171 decisive seed pairs (68.42%). [Strategy report](https://github.com/MingZhu2026/game-guandan/tree/v1.2.0/research/tempo)

## Hand organizer · 理牌

Tap a group name to select its cards. Use **Organize** to pin custom combinations, assign wild hearts or switch to rank order. Try seed **36** for two bombs, three consecutive pairs and a straight.

点击组名即可整组选牌。打开**理牌**可固定自选牌组、指定逢人配用法或切换为按点数排列。试试种子 **36**，体验双炸、三连对和顺子。

## Difficulty levels · 难度选择

[Download the offline game · 下载离线版](https://mingzhu2026.github.io/game-guandan/Guandan-1.5.0.zip), extract the ZIP and open index.html in a browser without installation or an account.

| Level | Strategy | Bot ID |
|---|---|---|
| Easy · 简单 | Counting | 2 |
| Medium · 中等 | Original 4F bomb timing | 4 |
| Hard · 困难 | Lead agreement · 双重评估领出 | 20 |

Choose each seat independently. All computer seats start on Hard and the Advisor uses Hard. Saved matches retain their original strategies.

搭档和两位对手的难度可以分别设置，默认均为困难。出牌建议使用困难策略。旧存档保留原来的策略。

## Previous Hard strategy · Low Cards Combined · 小牌综合

With two singles left, Combined and the Advisor now favor leading the lower card so the higher one can win a later reply. They keep the previous strategy when the higher card is unbeatable or an opponent has only one card left.

只剩两张单牌时，「小牌综合」和出牌建议会优先出小牌，留下大牌争取接牌走完。如果大牌无人能压，或对手只剩一张牌，则沿用原来的策略。

Combined and the Advisor now include the last matching card in a natural bomb unless keeping it sets up a one-play finish or preserves another bomb.

「小牌综合」和出牌建议会尽量整副出炸，避免留下一张同点数的单牌。如果保留这张牌能让余牌一手走完或保住另一副炸弹，仍会考虑拆炸。

When the next opponent could go out, Combined and the Advisor now check for an unbeatable reply that leaves a single finishing play, even when your partner is ahead.

下家可能走完时，即使搭档暂时领先，「小牌综合」和出牌建议也会检查能否用无人能压的一手拿到牌权，再一次走完余牌。

New games default to Combined for your partner, both opponents and the Advisor. Existing saves keep their seat settings. Combined keeps Spend Surplus bomb timing and looks for natural straights that clear several low singles. It can also lead an isolated low single early. Spend Surplus remains available in the v0.9.3 release.

Combined v0.9.0 won 324 of 600 seat-swapped matches against Spend Surplus. To reproduce that baseline, check out v0.9.0 and use bot 16 for both reference seats with G.step or call G.timing(view, events, 16). The historical G.create default remains unchanged.

新牌局的搭档、两位对手和出牌建议默认使用「小牌综合」。在「多炸多用」的基础上，优先考虑用自然顺子带走多张小单，或趁有牌权提前走掉难以成顺的小单。旧存档保留原有设置。

[Release notes](https://github.com/MingZhu2026/game-guandan/releases/tag/v1.5.0)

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

[Play online](https://mingzhu2026.github.io/game-guandan/?v=1.5.0) or open index.html offline. Select Hard · Planner (困难 · 规划) for any computer seat. New tables default to Hard for the partner and both opponents. Each difficulty can be changed independently. Advice also uses the planner. It compares possible groups in the remaining hand using only the acting player's view. Easy and Medium retain their previous policies.

[4B research](https://github.com/MingZhu2026/game-guandan/tree/a8b5e34/research/4b) won 792 of 1,000 seat-swapped matches against [previous Hard](https://github.com/MingZhu2026/game-guandan/tree/21f24b5). This measures automated teams. Human playtesting is underway. Save a replay with the deal and turn number for any surprising play.

## Card counting · v0.6.0-playtest

[Play online](https://mingzhu2026.github.io/game-guandan/?v=1.5.0) or open index.html offline. Hard · Counting (困难 · 记牌) and Advisor now count public plays in each deal. With twelve cards or fewer they use the remaining card pool to compare replies and look for a lead nobody can beat followed by a finish. The pool includes the partner. A possible bomb may be split among several hands. Strategy review reconstructs the cards seen before each human decision.

The [4D.1 challenger](https://github.com/MingZhu2026/game-guandan/tree/efcbd71/research/4d1) beat v0.5.0-playtest in 565 of 1,000 automated matches. The ownership and response-history experiments remain disabled. Easy and Medium retain their previous strategies.
