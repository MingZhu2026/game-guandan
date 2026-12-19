// Load a second copy of the frozen source with experimental planner costs.
const fs = require("fs"),
  { createRequire } = require("module");
module.exports = (mode) => {
  const file = require.resolve("../../engine");
  let code = fs.readFileSync(require.resolve("./v110.txt"), "utf8");
  if (
    require("crypto").createHash("sha256").update(code).digest("hex") !==
    "34b760b58184859e9e61bb65cc16d6fdaebbf04c7ea1f4385fed77b935458ab4"
  )
    throw Error("Use v1.1.0 engine");
  const costs = {
    A: "if(a.p>=16)return -0.42; if(a.p===15)return -0.08;",
    B: "if(a.p>=15)return 0.5; if(a.p>=13)return 0.85;",
    C: "if(a.cards.length>=5)return 0.4;",
    D: "if(a.cards.length>=5)return 1.55;",
    E: "if(a.p>=16)return -0.5; if(a.p>=15)return 0.1; if(a.p>=14)return 0.3; if(a.p>=13)return 0.6; if(a.p>=11)return 0.82;",
    F: "if(a.b)return -1.3;",
    H: "if(a.b)return 0.1;",
  };
  for (const c of mode.slice(1)) {
    if (costs[c])
      code = code.replace(
        "if (a.b) return -0.45;",
        c === "F" || c === "H" ? costs[c] : "if (a.b) return -0.45;" + costs[c],
      );
    else if (c === "I" || c === "J")
      code = code.replaceAll(
        "a.p * 0.036",
        "a.p * " + (c === "I" ? 0.09 : 0.005),
      );
    else if (c === "K")
      code = code.replace(
        "const m = mask(a);",
        `
 const m = mask(a);
 if(a.cards.length>1&&a.t!=="flush"){
 for(const x of a.cards){
 for(const y of v.hand){
 if(rank(y)!==rank(x)||wild(y,v.l)!==wild(x,v.l)||m&bits[y])continue;
 const alt=m^bits[x]^bits[y];
 groups[31-Math.clz32(alt&-alt)].push({m:alt,value:cost(a)});
 }
 }
 }`,
      );
    else if (c === "L" || c === "M")
      code = code.replace(
        "if (a.p >= 15) return 0.18;",
        'if(a.t==="one"&&a.p<=12)return ' +
          (c === "L" ? 1.25 : 0.8) +
          ";if (a.p >= 15) return 0.18;",
      );
    else if (c === "N")
      code = code.replaceAll(
        "a.p * 0.036",
        "a.p * 0.036 - a.cards.length*0.045",
      );
    else if (c === "O")
      code = code.replaceAll(
        "a.p * 0.036",
        "a.p * 0.036 + a.cards.length*0.045",
      );
    else if (c === "P")
      code = code.replace("v.hand.length > 12", "v.hand.length > 20");
    else if (c === "R")
      code = code.replace("v.hand.length > 12", "v.hand.length > 6");
    else if (c === "S" || c === "T")
      code = code.replace("n <= 2);", "n <= " + (c === "S" ? 0 : 5) + ");");
    else if ("abcdefg".includes(c)) {
      const alpha = {
        a: 0,
        b: -0.45,
        c: 0.24,
        d: -0.2,
        e: 0.05,
        f: -0.35,
        g: -0.65,
      }[c];
      code = code
        .replace(
          "const bits = new Int32Array(108);",
          `
     const remaining=new Array(18).fill(8);
     remaining[16]=remaining[17]=2;remaining[v.l]=0;
     for(const card of v.played.concat(v.hand))remaining[power(rank(card),v.l)]--;
     function adaptive(a){
       if(a.b||a.p<10||a.cards.length>3)return cost(a);
       const n=remaining.slice(a.p+1).reduce((s,x)=>s+Math.max(0,x),0);
       const scale=a.t==='one'?1:a.t==='pair'?.45:.15;
       return Math.min(cost(a),${alpha}+n*scale*${"de".includes(c) ? 0.035 : 0.065});
     }
     const bits = new Int32Array(108);`,
        )
        .replace("value: cost(a)", "value: adaptive(a)");
      if ("fg".includes(c)) code = code.replace("control: 0.42", "control: 0");
    } else if (c === "h" || c === "i")
      code = code.replace(
        "control: 0.42, threats: 0.025",
        c === "h"
          ? "control: 0, threats: 0"
          : "control: -0.42, threats: -0.025",
      );
    else if ("jklmnopqrstuvwxyz甲乙丙丁戊己庚辛壬癸".includes(c)) {
      const offset = {
        甲: "v.counts[v.top.seat]>6?-0.23:0.15",
        乙: "v.counts[v.top.seat]>5?-0.20:0.2",
        丙: "v.counts[v.top.seat]>8?-0.28:0.15",
        丁: "v.counts[v.top.seat]>7?-0.21:0",
        戊: "v.counts[v.top.seat]>8&&v.hand.length>8?-0.34:0.12",
        己: "v.counts[v.top.seat]>6&&G.inventory(v.hand,v.l)<3?-0.26:0.1",
        庚: "v.counts[v.top.seat]>6&&!v.top.b?-0.23:0.12",
        辛: "v.counts[v.top.seat]>7&&v.top.b?-0.4:-0.06",
        壬: "Math.max(-.31,Math.min(.2,.26-.05*v.counts[v.top.seat]))",
        癸: "v.counts[v.top.seat]>5&&v.hand.length>=v.counts[v.top.seat]?-0.25:0",
        t: "-0.16",
        u: "-0.24",
        v: "-0.32",
        w: "v.played.length<65?-0.25:0",
        x: "v.counts[v.top.seat]>9?-0.25:0",
        y: "v.hand.length>10?-0.25:0",
        z: "v.counts[v.top.seat]>6?-0.14:0.1",
        j: "0.08",
        k: "-0.08",
        l: "v.played.length<48?0.15:0",
        m: "v.played.length<48?-0.15:0",
        n: "v.played.length>=48?0.15:0",
        o: "v.played.length>=48?-0.15:0",
        p: "v.counts[v.top.seat]<9?0.16:0",
        q: "v.counts[(v.turn+2)%4]<7?-0.25:0",
        r: "v.hand.length<10?0.25:0",
        s: "v.counts[v.top.seat]===0?1:0",
      }[c];
      code = code.replace(
        "dynamicTiming().choose(v,d,id)",
        "dynamicTiming().choose(v,{...d,delta:d.delta+(" + offset + ")},id)",
      );
    } else if ("αβγδεζηθ".includes(c)) {
      const limit = { α: 1, β: 2, γ: 3, δ: 5, ε: 2, ζ: 1, η: 2, θ: 5 }[c];
      const amt = "ηζ".includes(c) ? 2 : "εθ".includes(c) ? 0.2 : 0.65;
      code = code.replaceAll(
        "remaining(a) + (a.b ?",
        `remaining(a) + (!v.top && a.cards.length<=${limit} && a.p<14 && v.counts.some((num,seat)=>num===a.cards.length&&seat%2!==v.turn%2)?${amt}:0) + (a.b ?`,
      );
    } else if (c === "2")
      code = code.replace(
        "if (used && !a.b && holdWild)",
        "if (used && !a.b && holdWild && n<5)",
      );
    else if (c === "3")
      code = code.replace(
        "if (emergency) {",
        "if (emergency && n===top.cards.length && counts[top.seat]<=2) {",
      );
    else if (c === "4")
      code = code.replace(
        "if (emergency) {",
        "if (emergency && counts[top.seat]<=3) {",
      );
    else if (c === "5")
      code = code.replace("rest <= 6 &&", "rest <= 6 && a.b &&");
    else if (c === "6")
      code = code.replace(
        "if (a.b) return -0.45;",
        "if (a.b) return -0.45; if (a.p>=16)return -0.15; if(a.p===14)return 0.37;",
      );
    else if (c === "7")
      code = code.replace(
        "if (a.b) return -0.45;",
        "if (a.b) return -0.45; if(a.p>=14&&a.t==='pair')return -0.15;",
      );
    else if (c === "8")
      code = code.replace(
        "const base = G.timing(v, events, 11);",
        "const base = G.timing(v, events, 12);",
      );
    else if (c === "9")
      code = code.replace(
        "if (a.b) return -0.45;",
        "if (a.b) return -0.45; if(a.p>=14&&a.t==='one')return 0.12;",
      );
    else if (c === "1")
      code = code.replace(
        "counts[partner] === n && n <= 3",
        "counts[partner] === n && n === 1",
      );
    else if (c === "U")
      code = code.replace(
        "if (!top && counts[partner] === n && n <= 3)",
        "if (false)",
      );
    else if (c === "W")
      code = code.replaceAll(
        "a.b || !a.cards.some((c) => wild(c, v.l))",
        "a.b || a.cards.length>=5 || !a.cards.some((c) => wild(c, v.l))",
      );
    else if (c === "X")
      code = code.replaceAll(
        "a.b || !a.cards.some((c) => wild(c, v.l))",
        "true",
      );
    else if (c === "Y")
      code = code.replace("n <= 2);", "n <= 2 && n===top?.cards.length);");
    else if (c === "Z")
      code = code.replace(
        "const emergency = threat && top",
        "const emergency = top && counts[top.seat] <= 4 && counts[top.seat]>0",
      );
    else throw Error(c);
  }
  const mod = {};
  Function("module", "require", code)(mod, createRequire(file));
  return mod.exports;
};
