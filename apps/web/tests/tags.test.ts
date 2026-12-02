import assert from "node:assert/strict";
import test from "node:test";
import { normalizeTags, parseTagInput } from "../lib/tags";

test("tags trim, deduplicate and accept Chinese or English commas", () => {
  assert.deepEqual(parseTagInput(" 工作，读书,工作,, 生活 "), ["工作", "读书", "生活"]);
  assert.deepEqual(parseTagInput(""), []);
});
test("tags enforce count, length and input types", () => {
  assert.throws(() => normalizeTags("工作"));
  assert.throws(() => normalizeTags([null]));
  assert.throws(() => normalizeTags(["a".repeat(31)]));
  assert.throws(() => normalizeTags(Array.from({ length: 11 }, (_, i) => String(i))));
  assert.throws(() => normalizeTags(["工作,生活"]));
  assert.equal(normalizeTags(Array(11).fill("工作")).length, 1);
});
