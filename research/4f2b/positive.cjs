const { game } = require("./run.cjs");
for (let i = 0; i < 150; i++)
  for (const id of ["4F", "15/0", "15/-10", "last"]) {
    for (const pair of [
      [id, "15/10"],
      ["15/10", id],
    ])
      console.log(JSON.stringify(game("gd4f2b-test-" + i, ...pair)));
  }
