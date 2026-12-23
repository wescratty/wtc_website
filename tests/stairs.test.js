const test = require("node:test");
const assert = require("node:assert/strict");
const { planStairs } = require("../assets/js/stairs.js");

const near = (a, b, within = 1e-6) => assert.ok(Math.abs(a - b) < within, `${a} should be ${b}`);

const house = {
    floorToFloor: 109, bottomFinish: 0.75, topFinish: 0.75, treadThickness: 1,
    run: 10, maxRiser: 7.75, risers: null, board: 11.25
};

test("9'1\" floor to floor", () => {
    const p = planStairs(house);
    assert.equal(p.risers, 15);
    assert.equal(p.treads, 14);
    near(p.totalRise, 109);
    near(p.rise, 109 / 15);
    near(p.totalRun, 140);
    near(p.angle, 36.004, 0.001);        // atan(7.267 / 10)
});

test("tread thickness never changes the riser height", () => {
    for (const treadThickness of [0.75, 1, 1.5, 2.5]) {
        near(planStairs({ ...house, treadThickness }).rise, 109 / 15);
    }
});

// Builds the stair the way a carpenter would and measures every step.
function measuredRisers(job, plan) {
    const lowerFloor = job.bottomFinish;
    const upperFloor = job.floorToFloor + job.topFinish;
    const surfaces = [lowerFloor, ...plan.steps.map(s => s.cut + job.treadThickness), upperFloor];
    return surfaces.slice(1).map((y, i) => y - surfaces[i]);
}

test("every finished riser is equal, including the first and last", () => {
    for (const bottomFinish of [0, 0.75, 1.5]) {
        for (const topFinish of [0, 0.375, 0.75]) {
            for (const treadThickness of [0.75, 1, 1.5]) {
                for (let floorToFloor = 20; floorToFloor <= 150; floorToFloor += 6.3125) {
                    const job = { ...house, floorToFloor, bottomFinish, topFinish, treadThickness };
                    const plan = planStairs(job);
                    const risers = measuredRisers(job, plan);
                    assert.equal(risers.length, plan.risers);
                    risers.forEach(r => near(r, plan.rise));
                    assert.ok(plan.rise <= 7.75 + 1e-9);
                    assert.ok(plan.totalRise / (plan.risers - 1) > 7.75, "one fewer riser would be too tall");
                }
            }
        }
    }
});

test("first cut and top drop", () => {
    const p = planStairs(house);
    near(p.firstCut, 109 / 15 + 0.75 - 1);
    near(p.topDrop, 109 / 15 + 1 - 0.75);
    near(p.firstCut + 13 * p.rise + p.topDrop, 109);
});

test("a chosen riser count is used as given", () => {
    const p = planStairs({ ...house, risers: 14 });
    assert.equal(p.risers, 14);
    near(p.rise, 109 / 14);
});

test("an exact fit doesn't add a riser", () => {
    assert.equal(planStairs({ ...house, floorToFloor: 7.75 * 14 }).risers, 14);
    assert.equal(planStairs({ ...house, floorToFloor: 7.1 * 10, maxRiser: 7.1 }).risers, 10);
});

test("throat matches the distance from a notch to the bottom of the board", () => {
    const p = planStairs(house);
    const n = p.outline.length;
    const a = p.outline[n - 2], b = p.outline[n - 1];         // ends of the bottom edge
    const notch = p.outline[2];                               // inside corner of the first step
    const distance = Math.abs((b.x - a.x) * (a.y - notch.y) - (a.x - notch.x) * (b.y - a.y))
        / Math.hypot(b.x - a.x, b.y - a.y);
    near(p.throat, distance);
    near(p.throat, 5.371, 0.001);
});

test("the cut stringer fits on the board it says to buy", () => {
    for (const board of [9.25, 11.25, 14]) {
        for (let floorToFloor = 16; floorToFloor <= 150; floorToFloor += 3.7) {
            const p = planStairs({ ...house, floorToFloor, board });
            const t = p.angle * Math.PI / 180;
            const across = p.outline.map(q => -q.x * Math.sin(t) + q.y * Math.cos(t));
            assert.ok(Math.max(...across) - Math.min(...across) <= board + 1e-6);
            assert.ok(p.boardLength <= p.buyFeet * 12 + 1e-6);
            p.outline.forEach(q => assert.ok(q.y >= -1e-9 && q.x >= -1e-9));
        }
    }
});

test("problems give an error, not a number", () => {
    assert.match(planStairs({ ...house, floorToFloor: 0 }).error, /more than zero/);
    assert.match(planStairs({ ...house, floorToFloor: 7 }).error, /single step/);
    assert.match(planStairs({ ...house, floorToFloor: 900 }).error, /more than 40/);
    assert.match(planStairs({ ...house, treadThickness: 9 }).error, /thicker/);
});
