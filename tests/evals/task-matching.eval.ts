import assert from "node:assert/strict";
import { findBestMatchingTask } from "../../src/taskMatching";

const tasks = [
  { id: "attention", title: "Attention" },
  { id: "flash", title: "FlashAttention" },
  { id: "dpo", title: "DPO loss derivation" },
];

assert.equal(findBestMatchingTask(tasks, "DPO loss derivation")?.id, "dpo");
assert.equal(findBestMatchingTask(tasks, "Please review FlashAttention engineering tradeoffs")?.id, "flash");
assert.equal(findBestMatchingTask(tasks, "Attention")?.id, "attention", "exact match must beat partial matches");
assert.equal(findBestMatchingTask(tasks, "错题本综合抽查：Attention, DPO loss derivation"), undefined, "aggregate interviews must not mutate individual tasks");

console.log("task-matching.eval passed");
