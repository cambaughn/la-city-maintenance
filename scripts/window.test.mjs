import test from "node:test";
import assert from "node:assert/strict";
import { discover, recentWindow, shift } from "./window.mjs";
const categories = { Trees: ["Tree"], Dumping: ["Items", "Food"] };
const sources = { 2026: "old", 2027: "new" };
const sample = Array.from({ length: 14 }, (_, i) =>
  shift("2027-01-07", i - 14),
).flatMap((day, i) => [
  { day, type: "Tree", total: i < 7 ? "1" : "2" },
  { day, type: "Items", total: "3" },
  { day, type: "Unrelated", total: "500" },
]);
const windowFor = (rows) =>
  recentWindow("2027-01-07", sources, categories, (id) =>
    rows.filter((r) => sources[r.day.slice(0, 4)] === id),
  );
test("Two weeks spanning annual datasets exclude unrelated cases and the partial day", () => {
  assert.deepEqual(windowFor(sample), {
    start: "2026-12-31",
    through: "2027-01-06",
    requests: 35,
    previous: 28,
  });
});
test("Missing days, vanished categories and duplicate records fail closed", () => {
  assert.throws(() => windowFor(sample.slice(3)), /Missing daily/);
  assert.throws(
    () => windowFor(sample.filter((r) => r.type !== "Tree")),
    /Missing service/,
  );
  assert.throws(() => windowFor([...sample, sample[0]]), /Duplicate/);
});
test("Only a unique official annual dataset is eligible", () => {
  const result = {
    metadata: { domain: "data.lacity.org" },
    resource: { type: "filter", name: "MyLA311 Cases – 2027", id: "abcd-1234" },
  };
  assert.equal(discover([result], 2027), "abcd-1234");
  assert.throws(() => discover([result, result], 2027));
  assert.throws(() =>
    discover([{ ...result, metadata: { domain: "other" } }], 2027),
  );
  assert.throws(() => discover([result], 2028));
});
