const fs = require("fs"),
  { createRequire } = require("module");
module.exports = (id) => {
  const file = require.resolve("../../engine");
  let code = fs.readFileSync(require.resolve("./v120.txt"), "utf8");
  if (
    require("crypto").createHash("sha256").update(code).digest("hex") !==
    "48102a548563a53e4a238229947ad600f0a192f699b7155bac0619cc6a14660d"
  )
    throw Error("Use v1.2.0");
  const terms = {
    runs: 'a.t==="run"?-.52:0',
    trips: 'a.t==="three"?-.52:0',
    house: 'a.t==="house"?-.52:0',
    pair: 'a.t==="pair"?-.52:0',
    single: 'a.t==="one"?-.52:0',
    rare: "a.cards.length>=5?-.5:0",
    mid: "a.p>=8&&a.p<=12?-.32:0",
    top: "a.p>=14?-.7:0",
    lows: "a.p<8?-.5:0",
    control: "a.p>=15?.6:0",
    stay: 'a.t==="one"?.4:0',
    ladder: 'a.t==="pairs"||a.t==="plates"?-.6:0',
  };
  for (const key of id.slice(1).split("_")) {
    if (terms[key])
      code = code.replaceAll(
        "remaining(a) + (a.b ?",
        "remaining(a) + (!v.top&& !a.b?(" + terms[key] + "):0) + (a.b ?",
      );
    else if (key === "plain")
      code = code.replace(
        "const choice = lowPolicy.choose(v, level === 16 ? G.cover(v, base) : base, level - 13);",
        "const choice=G.cover(v,base);",
      );
    else if (key === "chain")
      code = code.replace(
        "if (a.b) return -0.45;",
        "if (a.b) return -0.45; if(['run','pairs','plates'].includes(a.t))return 0.2;",
      );
    else if (key === "faces")
      code = code.replace(
        "if (a.b) return -0.45;",
        "if (a.b) return -0.45; if (a.p===14)return .25; if (a.p>=16)return -.17;",
      );
    else if (key === "burden")
      code = code.replace(
        "if (a.b) return -0.45;",
        "if (a.b) return -0.45; if(a.t==='one'&&a.p<=8)return 1.45;",
      );
    else if (key === "cheap")
      code = code.replace(
        "if (a.b) return -0.45;",
        "if (a.b) return -0.45; if(a.t==='one'&&a.p<=12)return .8;",
      );
    else if (key === "soft")
      code = code.replaceAll("a.p * 0.036", "a.p * (v.top?.012:.036)");
    else if (key === "spend")
      code = code.replaceAll("a.p * 0.036", "a.p * (v.top?.08:.036)");
    else if (key === "trap")
      code = code.replaceAll(
        "remaining(a) + (a.b ?",
        'remaining(a) + (v.top && a.t==="one" && a.p>=15 ? .34:0) + (a.b ?',
      );
    else if (key === "reach")
      code = code.replaceAll(
        "remaining(a) + (a.b ?",
        'remaining(a) + (v.top && a.t==="one" && a.p>=15 ? -.34:0) + (a.b ?',
      );
    else if (key === "safe")
      code = code.replaceAll(
        "remaining(a) + (a.b ?",
        "remaining(a) + (!v.top && v.counts.some((n,i)=>i%2!==v.turn%2&&n===a.cards.length)&&a.p<14?.65:0) + (a.b ?",
      );
    else if (key === "wild")
      code = code.replace(
        "a.b || !a.cards.some((c) => wild(c, v.l))",
        "a.b || a.cards.length>=5 || !a.cards.some((c) => wild(c, v.l))",
      );
    else if (key === "flex")
      code = code.replace("a.b || !a.cards.some((c) => wild(c, v.l))", "true");
    else if (key === "suits")
      code = code.replace(
        "if (a.b) return -0.45;",
        'if(a.t==="flush")return -1.25; if (a.b) return -0.45;',
      );
    else if (key.startsWith("reply"))
      code = code.replaceAll(
        "a.p * 0.036",
        "a.p * (v.top?" + +key.slice(5) / 1000 + ":.036)",
      );
    else if (key.startsWith("lead"))
      code = code.replaceAll(
        "a.p * 0.036",
        "a.p * (v.top?.036:" + +key.slice(4) / 1000 + ")",
      );
    else if (key.startsWith("ace"))
      code = code.replace(
        "if (a.b) return -0.45;",
        "if(a.b)return -.45; if(a.p===14)return " + +key.slice(3) / 100 + ";",
      );
    else if (key.startsWith("king"))
      code = code.replace(
        "if (a.b) return -0.45;",
        "if(a.b)return -.45; if(a.p===13)return " + +key.slice(4) / 100 + ";",
      );
    else if (key.startsWith("joker"))
      code = code.replace(
        "if (a.b) return -0.45;",
        "if(a.b)return -.45; if(a.p>=16)return " + +key.slice(5) / 100 + ";",
      );
    else if (key.startsWith("bar")) {
      const [limit, early, late] = key.slice(3).split("x").map(Number);
      code = code.replace(
        "v.counts[v.top.seat] > 8 ? -0.28 : 0.15",
        "v.counts[v.top.seat] > " +
          limit +
          " ? -" +
          early / 100 +
          " : " +
          late / 100,
      );
    } else if (key.startsWith("scale"))
      code = code.replace(
        "delta:d.delta + margin",
        "delta:d.delta * " + +key.slice(5) / 100 + " + margin",
      );
    else if (key.startsWith("signal")) {
      const strength = +key.slice(6) / 100;
      code = code.replace(
        "if (level === 17) return G.timing({...v, eightCard:true}",
        'if (level === 17) return G.timing({...v, signal:v.top?null:require("./research/initiative/signals")(v,events), eightCard:true}',
      );
      code = code.replaceAll(
        "remaining(a) + (a.b ?",
        "remaining(a) - (v.signal && !a.b && !v.top? v.signal(a)*" +
          strength +
          ":0) + (a.b ?",
      );
    } else if (key.startsWith("clue")) {
      const [power, kind] = key.slice(4).split("x");
      code = code.replace(
        "if (level === 17) return G.timing({...v, eightCard:true}",
        'if (level === 17) return G.timing({...v, clue:require("./research/initiative/signals")(v,events,"' +
          kind +
          '"), eightCard:true}',
      );
      code = code.replaceAll(
        "remaining(a) + (a.b ?",
        "remaining(a) - (v.clue && !a.b && " +
          (kind === "reply" ? "v.top" : kind === "both" ? "true" : "!v.top") +
          "? v.clue(a)*" +
          +power / 100 +
          ":0) + (a.b ?",
      );
    } else throw Error(key);
  }
  const m = {};
  Function("module", "require", code)(m, createRequire(file));
  return m.exports;
};
