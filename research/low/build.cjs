const fs = require("fs");
let html = fs.readFileSync("index.html", "utf8");
function edit(a, b) {
  if (!html.includes(a)) throw Error(a);
  html = html.replaceAll(a, () => b);
}
const intro =
  fs.readFileSync("research/low/strategy.js", "utf8") +
  `
const lowCardPolicy=makeLow(G), normalTiming=G.timing;
G.timing=(v,events,level=4)=>level>=14?
  lowCardPolicy.choose(v,normalTiming(v,events,11),level-13):normalTiming(v,events,level);
`;
edit("const $ = (s) =>", intro + "\nconst $ = (s) =>");
edit("gd1-", "gd-low-v1-");
edit('const gameVersion="0.8.0"', 'const gameVersion="0.8.0-low-cards"');
edit(
  "seed: rand(), bots: [11, 11, 11, 11]",
  'seed: "3", bots: [11, 11, 16, 11]',
);
edit(
  '"Last resort"][i]',
  '"Last resort", "Low straights", "Low singles", "Both · Low cards"][i]',
);
edit('"最后关头"][i]', '"最后关头", "小牌顺子", "先走小单", "小牌综合"][i]');
edit("[11, 4, 10, 12", "[16, 14, 15, 11, 4, 10, 12");
edit("G.timing(v, events, 11);", "G.timing(v, events, 16);");
edit(
  "The Advisor uses Spend surplus.",
  "The Advisor uses Both · Low cards with Spend surplus timing.",
);
edit(
  "出牌建议使用多炸多用。",
  "出牌建议使用小牌综合，沿用多炸多用的出炸时机。",
);
edit(
  "    plan: t(",
  `    lowRun: t("Lead the straight to clear several low singles together while keeping the same number of bombs.", "先出顺子，一次带走多张小单牌，同时保留炸弹数量。"),
    lowSingle: t("Lead a low single while you have control. It has no natural straight and may be hard to play later.", "趁有牌权先走小单。这张牌无法自然成顺，留到后面可能难以脱手。"),
    plan: t(`,
);
fs.writeFileSync(process.argv[2], html);
