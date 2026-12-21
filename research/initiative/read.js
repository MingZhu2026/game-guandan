// Best response to a model of the remaining rival. Both hands are now deducible.
const G = require("../../engine");
module.exports = (v, d, raw) => {
  if (v.finish.length !== 2 || v.hand.length === d.a.cards.length) return d;
  const me = v.turn,
    them = v.counts.findIndex((n, i) => n && i !== me);
  const known = new Set([...v.hand, ...v.played]);
  const rival = G.sorted(
    Array.from({ length: 108 }, (_, c) => c).filter((c) => !known.has(c)),
    v.l,
  );
  if (rival.length + v.hand.length > 24) return d;
  const events = raw.map(({ seat, phase, a, top, to }) => ({
    seat,
    phase,
    a,
    top,
    to,
  }));
  const passes = v.top && events.at(-1).a.t === "pass" ? 1 : 0;
  const game = {
    ...v,
    hands: v.counts.map((n, i) => (!n ? [] : i === me ? v.hand : rival)),
    history: [],
    events,
    passes,
  };
  let budget = 60;
  function solve(g, root) {
    if (g.phase === "end") return g.finish[2] === me;
    if (--budget < 0) throw null;
    const view = G.view(g);
    const best = root ? d.a : G.timing(view, g.events, 17).a;
    const list =
      g.turn === me
        ? [
            best,
            ...G.choices(view)
              .filter((a) => a.cards.join() !== best.cards.join())
              .sort((a, b) => b.cards.length - a.cards.length),
          ]
        : [best];
    for (const a of list) {
      const next = {
        ...g,
        hands: g.hands.slice(),
        history: [],
        finish: g.finish.slice(),
        events: g.events.slice(),
      };
      G.act(next, a);
      if (solve(next, false)) return root ? a : true;
    }
    return false;
  }
  try {
    const a = solve(game, true);
    return a && a !== d.a ? { a, reason: "read" } : d;
  } catch (e) {
    if (e !== null) throw e;
    return d;
  }
};
