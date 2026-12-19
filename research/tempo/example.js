// Compare both policies before revealing any other hand for retrospective review.
const G = require("../../engine"),
  alt = require("./variants")("VU");
for (let i = 0; i < 50; i++) {
  const g = G.create("tempo-confirm-" + i, [16, 16, 16, 16]);
  while (g.result?.win == null) {
    if (g.phase === "end") {
      G.next(g);
      continue;
    }
    const v = G.view(g),
      d = G.timing(v, g.events, 16);
    if (d.reason === "feed" && d.a.cards.length >= 2) {
      const a = alt.timing(v, g.events, 16).a;
      const partner = g.hands[(v.turn + 2) % 4];
      if (
        a.t !== d.a.t &&
        !G.moves(partner, v.l, null, true).some((m) => G.beats(m, d.a))
      ) {
        const ranks = (h) => h.map(G.rank);
        console.log({
          seed: g.seed,
          deal: g.num,
          event: g.events.length + 1,
          seat: g.turn,
          level: g.l,
          hand: ranks(v.hand),
          counts: v.counts,
          baseline: d.a,
          alternative: a,
          partnerAfterReview: ranks(partner),
        });
        process.exit(0);
      }
    }
    G.step(g);
  }
}
