// Run from the repo root with: node --test tests/spacing.test.js
const test = require("node:test");
const assert = require("node:assert/strict");
const { parseLength, formatLength, solveEvenSpacing } = require("../assets/js/spacing.js");

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} should be ${b}`);

test("three 3' windows on a 24' wall leave 45\" gaps", () => {
    const r = solveEvenSpacing({ total: 288, widths: [36, 36, 36], ends: "same" });
    near(r.gap, 45);
    near(r.end, 45);
    assert.deepEqual(r.pieces, [
        { left: 45, center: 63, right: 81 },
        { left: 126, center: 144, right: 162 },
        { left: 207, center: 225, right: 243 }
    ]);
});

test("end gap choices", () => {
    const wall = { total: 288, widths: [36, 36, 36] };
    let r = solveEvenSpacing({ ...wall, ends: "half" });
    near(r.gap, 60); near(r.end, 30);
    r = solveEvenSpacing({ ...wall, ends: "none" });
    near(r.gap, 90); near(r.pieces[0].left, 0); near(r.pieces[2].right, 288);
    r = solveEvenSpacing({ ...wall, ends: "set", endSize: 24 });
    near(r.gap, 66); near(r.end, 24);
});

test("mixed widths: 3', 5', 3' on 24'", () => {
    const r = solveEvenSpacing({ total: 288, widths: [36, 60, 36], ends: "same" });
    near(r.gap, 39);
    near(r.pieces[1].center, 144);
});

test("one piece is centered", () => {
    const r = solveEvenSpacing({ total: 100, widths: [20], ends: "same" });
    near(r.end, 40);
    assert.equal(r.gap, null);
    assert.ok(solveEvenSpacing({ total: 100, widths: [20], ends: "none" }).error);
    assert.ok(solveEvenSpacing({ total: 100, widths: [20], ends: "set", endSize: 5 }).error);
});

test("pieces that don't fit give an error, not a number", () => {
    assert.match(solveEvenSpacing({ total: 100, widths: [36, 36, 36], ends: "same" }).error, /8" more/);
    assert.match(solveEvenSpacing({ total: 100, widths: [40, 40], ends: "set", endSize: 12 }).error, /4" more/);
    near(solveEvenSpacing({ total: 108, widths: [36, 36, 36], ends: "same" }).gap, 0);
});

test("every layout adds back up to the wall", () => {
    for (let count = 2; count <= 40; count++) {
        for (const ends of ["same", "half", "none", "set"]) {
            const widths = Array.from({ length: count }, (_, i) => 1.5 + (i % 3));
            const total = 211.3125;
            const r = solveEvenSpacing({ total, widths, ends, endSize: 2.25 });
            const sum = widths.reduce((a, b) => a + b, 0) + r.gap * (count - 1) + r.end * 2;
            near(sum, total);
            for (let i = 1; i < count; i++) near(r.pieces[i].left - r.pieces[i - 1].right, r.gap);
        }
    }
});

test("reads measurements the way people write them", () => {
    const cases = {
        "24'": 288, "24 ft": 288, "24": 24, "3' 2 1/2\"": 38.5, "3'-2 1/2\"": 38.5,
        "3'2": 38, "38 1/2": 38.5, "38-1/2\"": 38.5, "38.5": 38.5, "1/2": 0.5, ".5": 0.5,
        "3½\"": 3.5, "½": 0.5, "3’ 2”": 38, "3 ft 2 in": 38, "3 feet 2 inches": 38, "2 1/2'": 30, "0": 0
    };
    for (const [text, inches] of Object.entries(cases)) assert.equal(parseLength(text), inches, text);
    for (const bad of ["", "abc", "3 2", "1/0", "-5", "3'' 2'", "5\" 3'"]) assert.equal(parseLength(bad), null, bad);
});

test("writes measurements the way a tape reads", () => {
    assert.equal(formatLength(45), '45"');
    assert.equal(formatLength(45, "ft"), "3' 9\"");
    assert.equal(formatLength(0.25), '1/4"');
    assert.equal(formatLength(27 / 7), '3 7/8"');
    assert.equal(formatLength(11.99, "ft"), "1'");
    assert.equal(formatLength(0), '0"');
});
