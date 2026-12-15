// The production bundle already includes all three low-card variants.
const fs = require("fs");
fs.writeFileSync(process.argv[2], fs.readFileSync("index.html", "utf8")
  .replaceAll("gd1-", "gd-low-v1-")
  .replace("seed: rand(), bots: [16, 16, 16, 16]", 'seed: "3", bots: [11, 11, 16, 11]'));
