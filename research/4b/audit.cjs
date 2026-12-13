// Run the original referee, replay and tactical checks with the new policy.
const G = require("../../engine");
G.policy = require("./planner.cjs").policy;
require("../4a/audit.cjs");
