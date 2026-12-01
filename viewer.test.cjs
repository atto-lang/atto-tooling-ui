const {test} = require("node:test");
const assert = require("node:assert/strict");
const {parseTrace, visibleRows} = require("./viewer.js");

test("keeps large IDs exact and filters by actor or event kind", () => {
  const rows = parseTrace("v1 1 9007199254740993 Alpha send -\nv1 2 9007199254740994 beta receive 9007199254740993");
  assert.equal(rows[1].cause, "9007199254740993");
  assert.deepEqual(visibleRows(rows, "ALPHA"), rows.slice(0, 1));
  assert.deepEqual(visibleRows(rows, "receive"), rows.slice(1));
});

test("rejects invalid references and malformed rows", () => {
  assert.throws(() => parseTrace("v1 1 2 worker receive 1"), /earlier event/);
  assert.throws(() => parseTrace("v1 1 2 worker send -\nv1 1 2 worker send -"), /repeated event/);
  assert.throws(() => parseTrace("v1 1 18446744073709551616 a timer -"), /out of range/);
  assert.throws(() => parseTrace("v1 1 2 a bogus -"), /expected/);
});
