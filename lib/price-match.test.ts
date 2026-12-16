import assert from "node:assert/strict";
import test from "node:test";
import { exactPriceHits } from "./price-match";

const hits = [
  { partNumber: "FAKE1", description: "Air filter" },
  { partNumber: "FAKE2", description: "Belt" },
  { partNumber: "756-3054A", matchedOem: [{ brand: "MTD", number: "756-3054A" }] },
];

test("one exact rotary number is the only choice", () => {
  assert.deepEqual(exactPriceHits(hits, "fake1").map((hit) => hit.partNumber), ["FAKE1"]);
});

test("oem numbers match with or without dashes", () => {
  assert.deepEqual(exactPriceHits(hits, "7563054A").map((hit) => hit.partNumber), ["756-3054A"]);
  assert.deepEqual(exactPriceHits(hits, "MTD 756-3054A").map((hit) => hit.partNumber), ["756-3054A"]);
});

test("a prefix is not treated as exact, so the caller can show a pick list", () => {
  assert.deepEqual(exactPriceHits(hits, "FAKE"), []);
});

test("no matches stay empty for manual entry", () => {
  assert.deepEqual(exactPriceHits([], "ZZZ"), []);
});
