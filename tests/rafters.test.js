const test = require("node:test");
const assert = require("node:assert/strict");
const { planRafter } = require("../assets/js/rafters.js");

const near = (a, b, within = 1e-6) => assert.ok(Math.abs(a - b) < within, `${a} should be ${b}`);
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

const shop = {
    span: 288, ridge: 1.5, pitch: 6, depth: 7.25, seat: 3.5, overhang: 12, length: 384, spacing: 16
};

test("24' building, 6/12, 12\" overhang", () => {
    const p = planRafter(shop);
    near(p.run, 143.25);
    near(p.rise, 71.625);
    near(p.common, 160.158, 0.001);
    near(p.tail, 13.416, 0.001);
    near(p.angle, 26.565, 0.001);
    near(p.seatAngle, 63.435, 0.001);
    assert.equal(p.perSide, 25);
    assert.equal(p.total, 50);
});

test("agrees with the rafter table on a framing square", () => {
    // Length of common rafter per foot of run, as stamped on the square.
    const table = { 3: 12.37, 4: 12.65, 5: 13, 6: 13.42, 7: 13.89, 8: 14.42, 9: 15, 10: 15.62, 12: 16.97 };
    for (const [pitch, perFoot] of Object.entries(table)) {
        const p = planRafter({ ...shop, span: 24, ridge: 0, pitch: Number(pitch) });
        near(p.common, perFoot, 0.006);
    }
});

test("lengths and cuts match the drawn outline", () => {
    for (const pitch of [2, 4, 6, 9, 12, 16]) {
        for (const overhang of [4, 12, 24]) {
            const job = { ...shop, pitch, overhang, seat: 2 };
            const p = planRafter(job);
            const [tailTop, ridgeTop, ridgeBottom, seatEnd, heel, heelBottom, tailBottom] = p.outline;
            near(gap(tailTop, ridgeTop), p.common + p.tail);
            near(gap(seatEnd, heel), job.seat);
            near(gap(heel, heelBottom), p.heelCut);
            near(ridgeTop.y, p.ridgeTop);
            near(ridgeTop.x, ridgeBottom.x);
            near(tailTop.x, tailBottom.x);

            // Square distance across the board, and into the notch.
            const t = p.angle * Math.PI / 180;
            const across = q => -q.x * Math.sin(t) + q.y * Math.cos(t);
            near(across(tailTop) - across(tailBottom), job.depth);
            near(across(heel) - across(tailBottom), p.notchDepth);
            near(across(seatEnd), across(tailBottom));

            const along = p.outline.map(q => q.x * Math.cos(t) + q.y * Math.sin(t));
            near(Math.max(...along) - Math.min(...along), p.boardLength);
            assert.ok(p.boardLength <= p.buyFeet * 12 + 1e-6);
        }
    }
});

test("rafter count covers both ends", () => {
    assert.equal(planRafter({ ...shop, length: 160, spacing: 16 }).perSide, 11);
    assert.equal(planRafter({ ...shop, length: 161, spacing: 16 }).perSide, 12);
    assert.equal(planRafter({ ...shop, length: 192, spacing: 19.2 }).perSide, 11);
});

test("problems give an error, not a number", () => {
    assert.match(planRafter({ ...shop, span: 0 }).error, /width/);
    assert.match(planRafter({ ...shop, ridge: 300 }).error, /ridge/);
    assert.match(planRafter({ ...shop, depth: 5.5, seat: 14 }).error, /all the way through/);
});
