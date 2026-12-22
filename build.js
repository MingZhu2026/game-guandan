const fs = require("fs"),
  read = (f) => fs.readFileSync(f, "utf8");
const rules = ["BRIEF.md", "BRIEF.zh-CN.md"].map((f) =>
  read(f)
    .split("## 2. ")[1]
    .split("\n")
    .slice(1)
    .join("\n")
    .replace(/\*\*|\(for review\)|（待确认）/g, "")
    .replace(/^#+ (.*)$/gm, "<h3>$1</h3>")
    .replaceAll("\n\n", "<br><br>"),
);
const inference = read("research/4e1/infer.cjs")
  .replace('const G = require("../../engine");', "")
  .replace("module.exports =", "return");
const timing = read("research/4f/timing.cjs")
  .replace('const G = require("../../engine");', '').trim()
  .replace('require("./model.json")', "model")
  .replace("module.exports =", "return");
const inventory = read("research/4f2b/inventory.cjs").split("module.exports")[0]
  .replace(/const G\s*=\s*require\([^)]*\);?/, "");
const runtime = [
  read("agreement.js"),
  `const contextModel=${read("research/coordination/context.json")}, pooledModel=${read("research/coordination/pooled.json")};`,
  `function makeInventory(G) {${inventory.trim()}
return inventory; }`,
  read("research/4f2b/dynamic.js"),
  `function makeTiming(G) {
    const model = ${read("research/4f/model.json")};
    ${timing.trim()}
  }`,
  `function makeInference(G){
${inference}
}`,
  ...["models.js", "sampling.js", "learned.js", "research/low/strategy.js", "engine.js", "organizer.js"].map(read),
  ...["belief","sample","duel"].map(name => {
    const body = read("research/initiative/"+name+".js")
      .replace(/const G = require[^;]+;/, "")
      .replace("module.exports =", "return")
      .replace('require("./belief")', "searchBelief");
    return `const search${name[0].toUpperCase()+name.slice(1)} = ((I)=>{${body}})(makeInference(G));`;
  }),
].join("\n");
fs.writeFileSync(
  "index.html",
  `<!doctype html><html lang="zh"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>掼蛋 · Guandan</title><style>${read("style.css")}</style><body><main></main><dialog></dialog><div role="status" id="toast"></div><script>const gameVersion=${JSON.stringify(JSON.parse(read("manifest.json")).version)};\nconst rules=${JSON.stringify(rules)};\n${runtime}\n${read("ui.js")}</script></body></html>`,
);
const manifest = JSON.parse(read("manifest.json"));
manifest.sha256 = require("node:crypto").createHash("sha256").update(fs.readFileSync("index.html")).digest("hex");
fs.writeFileSync("manifest.json", JSON.stringify(manifest, null, 2) + "\n");
