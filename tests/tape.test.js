const test = require("node:test");
const assert = require("node:assert/strict");
const { formatLength } = require("../assets/js/tape.js");

test("writes measurements the way a tape reads", () => {
    assert.equal(formatLength(45), '45"');
    assert.equal(formatLength(45, "ft"), "3' 9\"");
    assert.equal(formatLength(0.25), '1/4"');
    assert.equal(formatLength(27 / 7), '3 7/8"');
    assert.equal(formatLength(11.99, "ft"), "1'");
    assert.equal(formatLength(0), '0"');
    assert.equal(formatLength(13 / 49, "in", 64), '17/64"');
    assert.equal(formatLength(0.25, "in", 64), '1/4"');
});
