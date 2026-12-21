const fs = require("fs"),
  { createRequire } = require("module");
module.exports = (G, id) => {
  if (id.startsWith("G")) return require("./evolve")(id);
  if (id.startsWith("U_")) return require("./pooled")(G, id);
  if (id.startsWith("A_")) return require("./contextual")(G, id);
  if (id.startsWith("L_")) return require("./learned")(G, id);
  if (id.startsWith("S_")) return require("./search")(G, id);
  const path = require.resolve("../../engine");
  let code = fs
    .readFileSync(path, "utf8")
    .replace("value: cost(a) + penalty", "value: cost(a) + penalty + tune(v,a)")
    .replaceAll("a.p * 0.036", "a.p * 0.036 - play(v,a)");
  const mod = {};
  const [mode, kind, amount, unit, cut] = id.split("_");
  if (mode === "C")
    code = code.replace(
      "const bits = new Int32Array(108);",
      `if(v.groupPlan && (${kind === "lead" ? "!v.top" : kind === "reply" ? "v.top" : "true"})){const f=copies(v,leads,cost,rank,wild,'${kind}'); if(f)return f;} const bits = new Int32Array(108);`,
    );
  if (mode === "T") {
    if (cut) {
      code = code.replace(
        "level - 13);",
        cut.includes("d") ? "1);" : "base.a.cards.length>=3?1:3);",
      );
      if (cut.includes("k"))
        code = code.replace("v.hand.length > 12", "v.hand.length > 18");
      if (cut.includes("w"))
        code = code
          .replace(
            "const hasReserve =",
            "const relaxed=wilds && !top; v.relaxed=relaxed; const hasReserve = !relaxed &&",
          )
          .replaceAll(
            "a.b || !a.cards.some((c) =>",
            "a.b || v.relaxed || !a.cards.some((c) =>",
          );
    }

    code = code
      .replace("    exchangeCards,", "    plan, exchangeCards,")
      .replace(
        "duel(v, sample(v, base,",
        "duel(v, sample(v, relay(G,v,base," +
          [kind, amount, unit].map(Number).join(",") +
          "),",
      );
  }
  if (mode === "K") {
    code = code
      .replace("v.hand.length > 12", "v.hand.length > " + Number(kind))
      .replace(
        "control: 0.42, threats: 0.025",
        "control: " + amount / 100 + ", threats: " + unit / 1000,
      );
    if (cut === "1")
      code = code.replace("level - 13);", "base.a.cards.length>=3?1:3);");
  }
  if (mode === "W") {
    const allow = {
      free: "!moves(hand,l).some(m=>m.b&&m.as.length)",
      late: "hand.length<=10",
      reply: "!!top",
      lead: "!top",
      any: "true",
      few: "hand.length<=6",
    }[kind];
    code = code
      .replace(
        "const hasReserve =",
        "const relaxed=wilds && (" +
          allow +
          "); v.relaxed=relaxed; const hasReserve = !relaxed &&",
      )
      .replaceAll(
        "a.b || !a.cards.some((c) =>",
        "a.b || v.relaxed || !a.cards.some((c) =>",
      );
    if (amount === "1")
      code = code.replace("level - 13);", "base.a.cards.length>=3?1:3);");
  }
  if (mode === "Z") {
    code = code
      .replace("    exchangeCards,", "    plan, exchangeCards,")
      .replace(
        "duel(v, sample(v, base,",
        "duel(v, sample(v, bomb(G,v,base," +
          [kind, amount, unit].map(Number).join(",") +
          "),",
      );
  }
  if (mode === "X") {
    code = code.replace("level - 13);", "base.a.cards.length>=3?1:3);");
    if (cut === "1")
      code = code.replace(
        "threat && top;",
        "top && counts.some((n,i)=>i%2!==turn%2&&n===top.cards.length&&n<=2);",
      );
  }
  if (mode === "B") {
    const change = Number(kind) / 100;
    if (amount === "1") code = code.replace("level - 13);", "1);");
    if (amount === "g")
      code = code.replace("level - 13);", "base.a.cards.length>=3?1:3);");
    code = code.replace(
      "if (best === base.a) return base;",
      `
 if(v.top && !best.b && v.counts[v.top.seat]>4 && v.hand.length>6 &&
 remaining(best) > remaining(pass()) - (${change}) + 1e-8)
 return {a:pass(),reason:'preserve',alt:best};
 if (best === base.a) return base;`,
    );
  }
  if (mode === "H") {
    const drop = {
      early: "v.hand.length>12",
      late: "v.hand.length<=12",
      group: "base.a.cards.length>=3",
      single: 'base.a.t==="one"',
      pair: 'base.a.t==="pair"',
      multi: "base.a.cards.length>=2",
      run: 'base.a.t==="run"',
      small: "base.a.p<=10",
      weak: "base.a.p<=7",
      strong: "base.a.p>10",
      open: "v.hand.length>18",
      straight: "base.a.cards.length>=5",
    }[kind];
    if (!drop) throw Error(kind);
    code = code.replace("level - 13);", "(" + drop + ")?1:3);");
  }
  if (mode === "D") {
    code = code.replace("level - 13);", kind + " );");
    if (amount === "off") code = code.replace("threat && top;", "false;");
    if (amount === "late")
      code = code.replace("threat && top;", "threat && top && hand.length<=6;");
    if (amount === "pair")
      code = code.replace(
        "threat && top;",
        "top && counts.some((n,i)=>i%2!==turn%2&&n===top.cards.length&&n<=2);",
      );
  }
  if (mode === "E") {
    const test = {
      size: "threat && top.cards.length<=2",
      exact: "counts.some((n,i)=>i%2!==turn%2&&n===top.cards.length&&n<=2)",
      next: "counts[(turn+1)%4]===top.cards.length&&top.cards.length<=2",
      one: "counts[(turn+1)%4]===1&&top.cards.length===1",
      none: "false",
      late: "threat&&hand.length<=6",
    }[kind];
    if (test) code = code.replace("threat && top;", "top && (" + test + ");");
  }
  function play(v, a) {
    if (mode === "X" && !a.b) {
      if (v.top) return -(kind / 100) * a.p;
      return (
        (a.t === "three" || a.t === "pairs" || a.t === "plates"
          ? amount / 100
          : 0) + (a.t === "run" ? unit / 100 : 0)
      );
    }
    if (mode === "Q" && v.top && !a.b) {
      if (
        (kind === "one" && a.t !== "one") ||
        (kind === "pair" && a.t !== "pair")
      )
        return 0;
      return (
        (amount / 100) * (a.p >= (+unit || 13)) + ((+cut || 0) * a.p) / 100
      );
    }
    if (mode === "E" && !v.top && !a.b && a.cards.length <= +amount) {
      const n = a.cards.length;
      if (v.counts[(v.turn + 1) % 4] === n || v.counts[(v.turn + 3) % 4] === n)
        return -(18 - a.p) * 0.1;
    }
    if (mode !== "P" || v.top || a.b) return 0;
    const n = a.cards.length;
    const yes =
      kind === "big"
        ? n >= 3
        : kind === "many"
          ? n >= 5
          : kind === "length"
            ? n - 1
            : kind === "high"
              ? a.p
              : kind === "weak"
                ? a.p <= 9
                : a.t === kind;
    return (+yes * amount) / 100 + ((+unit || 0) * (a.p <= +cut)) / 100;
  }
  function tune(v, a) {
    if (
      mode === "T" ||
      mode === "K" ||
      mode === "W" ||
      mode === "Z" ||
      mode === "X" ||
      mode === "Q" ||
      mode === "B" ||
      mode === "H" ||
      mode === "D" ||
      mode === "C" ||
      mode === "E" ||
      mode === "P" ||
      !v.groupPlan ||
      a.b
    )
      return 0;
    const q = a.p,
      friend = v.counts[(v.turn + 2) % 4],
      behind = v.hand.length > friend && friend > 0;
    if (id.startsWith("R")) {
      const [, lo, hi, size, amt, save] = id.split("_").map(Number);
      if (v.top) return save && a.t === "pair" ? -0.25 : 0;
      return q >= lo && q <= hi && (!size || a.cards.length === size)
        ? amt / 100
        : 0;
    }
    const boost = {
      passpair: v.top && a.t === "pair" ? -0.25 : 0,
      leadpair: !v.top && a.t === "pair" ? -0.25 : 0,
      passhigh: v.top && q >= 14 ? -0.28 : 0,
      leadhigh: !v.top && q >= 14 ? -0.28 : 0,
      passlow: v.top && q <= 9 ? 0.18 : 0,
      leadlow: !v.top && q <= 9 ? 0.18 : 0,
      partner: behind && a.t === "one" && q >= 13 ? -0.35 : 0,
      leadrun: !v.top && a.t === "run" ? 0.42 : 0,
      passrun: v.top && a.t === "run" ? -0.42 : 0,
      reply: v.top && a.cards.length >= 3 ? 0.24 : 0,
      attack: !v.top && a.cards.length >= 3 ? 0.24 : 0,
    }[id];
    if (boost == null) throw Error(id);
    return boost;
  }
  Function(
    "module",
    "require",
    "tune",
    "play",
    "copies",
    "bomb",
    "relay",
    code,
  )(
    mod,
    createRequire(path),
    tune,
    play,
    require("./copies"),
    require("./bomb"),
    require("./relay"),
  );
  return (v, e) => mod.exports.timing(v, e, 19);
};
