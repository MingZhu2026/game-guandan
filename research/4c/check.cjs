const build = require("./play.cjs"),
  ctrl = require("../../engine"),
  assert = require("assert/strict");
const tuned = build(
  JSON.parse(require("fs").readFileSync(process.argv[2])).weights,
);
let evaluated = 0;
const copy = build([0.45, 0.18, 0.65, 1.8, 0.04, 0.036]);
const probe = {};
const code = require("fs")
  .readFileSync(require.resolve("../../engine"), "utf8")
  .replace("const remaining = plan(", "count(); const remaining = plan(");
new Function("module", "count", code)(probe, () => evaluated++);
let checked = 0,
  changed = 0,
  moreBomb = 0,
  lessBomb = 0;
for (let i = 1; i <= 6; i++) {
  const g = ctrl.create("gd4c-diagnostic-" + i);
  while (g.result?.win == null) {
    if (g.phase === "end") {
      ctrl.next(g);
      continue;
    }
    const v = ctrl.view(g),
      d = ctrl.policy(v),
      t = tuned.policy(v);
    assert.deepEqual(copy.policy(v), d);
    assert.deepEqual(probe.exports.policy(v), d);
    checked++;
    if (JSON.stringify(d.a) !== JSON.stringify(t.a)) {
      changed++;
      if (!d.a.b && t.a.b) moreBomb++;
      if (d.a.b && !t.a.b) lessBomb++;
    }
    ctrl.act(g, d.a, d);
  }
}
console.log({ checked, evaluated, changed, moreBomb, lessBomb });
require.cache[require.resolve("../../engine")].exports = tuned;
require("../../test");
