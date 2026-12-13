# Guandan (掼蛋)

**L2 functional specification · Draft 2 · Proposed for review**

## 1. Product vision and scope

One human partners with the opposite computer against two computer opponents. The central decisions are when to take control, when to let a partner go out and when to save a bomb for the team. Start with fixed partnerships and a multi-deal race through the levels.

- Support English and Simplified Chinese, offline desktop and mobile browsers, no account or installation, premium visuals, sound, animation and reduced motion. Reactions use public events only.
- Group 27 cards by rank. Distinguish level cards and wild hearts. Show remaining counts, both levels, the play to beat and finishing order. Allow selection changes before commitment. If several interpretations are legal, let the player confirm the type, strength and substitutions. Two sevens, two nines and a wild heart can mean sevens over nines or nines over sevens.
- Set Easy, Medium or Hard separately for each computer. Across comparable complete matches, Hard/Hard should significantly outperform Medium/Medium and Medium/Medium should significantly outperform Easy/Easy. Mixed teams have no target ordering. Choose strategies freely. Use only the acting seat’s hand, legally observed information and public history to date. No hidden hands, seed access, future knowledge or private signaling.
- Offer history and optional advice for tribute, returns, leads, responses and passes. Compare alternatives and risks without committing. Offer strategy review at every settlement and later through history. Start with partner plays and filter by deal, seat and phase. Show actual computer reasons. Compare human choices with retrospective advice limited to information available then. Label omniscient views and subsequent outcomes separately and restrict them to finished deals.
- Support seeded shuffles, local resume and offline replay. Export completed deals including version, settings, deals, exchanges, wild interpretations, plays, passes, decision evidence, finishes and advancement. Replay recorded actions. Keep simulation in testing tools under the same information limits.

## 2. Proposed complete rules

### 2.1 Deal and rank

Two decks including jokers give 108 cards, 27 each, no bottom. Play counterclockwise. Randomize the opening leader. Both teams start at 2. Later deals use the updated level of the previous first finisher’s team. Rank high to low is big joker, small joker, level, then ace through 2 skipping the level. Suits are equal. The two hearts of the level rank may play naturally or represent any non-joker card, including in straight flushes and bombs. Sequences use natural rank order including the level. Ace can be low or high without wrapping.

### 2.2 Plays and comparisons

- Singles, pairs, triples, a triple plus a pair of another rank, five-card straights, three consecutive pairs and two consecutive triples. Ordinary plays beat only the same type. Compare triples in full houses and highest ranks in sequences. Jokers can play singly or as identical pairs and cannot join sequences.
- Bombs ascend from four of a kind to five of a kind, five-card straight flush, six or more of a kind by length, then all four jokers. Bombs beat all ordinary plays. Compare equal-length rank bombs by rank and straight flushes by highest card. Ties cannot beat. Wild and natural combinations compare equally.

### 2.3 Control, partner lead and advancement

The leader must play. Others may beat or pass. Passing does not prevent a later response. Once every remaining player other than the last successful player passes in succession, that player leads again. If they went out unbeaten, their partner leads (接风). If both are out, the deal has ended.

Rank players by finishing order. Third place determines last place. Teammates finishing first and second earn a double victory. The first finisher’s team advances 3, 2 or 1 levels when the partner finishes second, third or last respectively. Cap at ace.

#### Three attempts at ace

Mark a team **A1** when it reaches ace. A1, A2 and A3 indicate the first, second and third attempts. Ace remains the level rank and both aces of hearts are wild throughout. The deal that earns ace does not count as an attempt.

Count an attempt only when the deal is played at that team’s own ace level. Finishing first with the partner second or third wins the match immediately, including on A3. Every other result is a failure, including first and last. On failure follow **A1 → A2 → A3 → 2** instead of applying ordinary advancement to that team. The third failure sends the team back to 2 and clears its counter. Reaching ace again starts at A1.

Track the teams independently. The next deal uses the first finisher’s team level after settlement. For example, if our team fails at A1 and a rival finishes first, we retain A2 while the rivals play their level. Even a deal at their ace costs us no attempts. Once we regain first place, our next deal is at A2.

Show both teams’ levels and identify whose level is active. Explain success, failure or reset at settlement. Preserve both counters across saves, resume, export and replay.

### 2.4 Tribute and return (for review)

No opening tribute. Later, last pays first. After a double victory both losing players pay. The higher tribute goes to first and the other to second. Break ties by proximity counterclockwise from first. Give the highest card excluding wild hearts. Return a non-level card of natural rank 2 through 10, otherwise the lowest non-joker, otherwise the lowest card. Exchanges are public.

If the sole payer holds both big jokers or the two payers hold both between them, cancel the exchange and let the previous first finisher lead. Otherwise the player paying first place leads.
