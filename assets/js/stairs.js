/*
  Stair math: riser height, stringer cuts, and the board to cut it from.
  No page code in here, so tests/stairs.test.js can run it in Node. All
  lengths are plain numbers in inches.

  The layout this assumes:
    - The stringer stands on the lower subfloor (or slab). Finish flooring,
      if any, goes in after it.
    - A stair with N risers has N - 1 treads. The last riser is the face of
      the upper floor, so the top tread sits one riser below it.
    - "Run" is one tread's depth from riser to riser, not counting nosing.
*/
(function (root) {

    const MAX_RISERS = 40;

    /*
      floorToFloor    lower subfloor to upper subfloor
      bottomFinish    finish flooring thickness, lower floor
      topFinish       finish flooring thickness, upper floor
      treadThickness  thickness of the tread boards
      run             tread depth, riser to riser
      maxRiser        tallest riser allowed, used when risers is null
      risers          how many risers, or null for the fewest under maxRiser
      board           actual width of the stringer stock, such as 11.25

      Returns the plan described at the bottom, or { error }.
    */
    function planStairs({ floorToFloor, bottomFinish, topFinish, treadThickness, run, maxRiser, risers, board }) {

        const fail = error => ({ error });

        if (!(floorToFloor > 0)) return fail("Floor to floor has to be more than zero.");
        if (!(run > 0)) return fail("Tread depth has to be more than zero.");
        if (!(treadThickness > 0)) return fail("Tread thickness has to be more than zero.");
        if (risers === null && !(maxRiser > 0)) return fail("Tallest riser has to be more than zero.");

        // What your feet climb: finished floor to finished floor. Tread
        // thickness isn't part of it, because every tread adds the same amount.
        const totalRise = floorToFloor + topFinish - bottomFinish;
        if (!(totalRise > 0)) return fail("The finish floors leave no height to climb.");

        const count = risers === null ? Math.ceil(totalRise / maxRiser - 1e-9) : risers;
        if (count < 2) return fail("That's a single step, so there's no stringer to cut.");
        if (count > MAX_RISERS) return fail(`That takes more than ${MAX_RISERS} risers. Check the measurements.`);

        const rise = totalRise / count;
        const treads = count - 1;
        const totalRun = treads * run;

        // Tread boards raise every step by their thickness, so the bottom of
        // the stringer is trimmed to match. Standing on the subfloor instead of
        // the finish floor adds the finish thickness back.
        const firstCut = rise + bottomFinish - treadThickness;
        if (!(firstCut > 0)) return fail("The treads are thicker than one step is tall.");

        const steps = Array.from({ length: treads }, (_, i) => ({
            along: i * Math.hypot(rise, run),   // along the board's top edge, from the first corner
            cut: firstCut + i * rise,           // tread cut, above the lower subfloor
            finished: (i + 1) * rise            // top of tread, above the lower finish floor
        }));
        const topCut = steps[treads - 1].cut;

        const angle = Math.atan2(rise, run);
        const throat = board - rise * Math.cos(angle);
        const outline = stringerOutline({ rise, run, treads, firstCut, board, angle });

        // Length of the outline measured along the board.
        const reach = outline.map(p => p.x * Math.cos(angle) + p.y * Math.sin(angle));
        const boardLength = Math.max(...reach) - Math.min(...reach);

        return {
            risers: count, treads, rise, run, totalRise, totalRun,
            angle: angle * 180 / Math.PI,
            firstCut,                              // height of the first riser cut on the stringer
            topDrop: floorToFloor - topCut,        // upper subfloor down to the top tread cut
            throat,                                // solid wood left behind the notches
            boardLength,
            buyFeet: Math.max(8, Math.ceil(boardLength / 24 - 1e-9) * 2),   // lumber comes in 2' steps
            steps,
            outline
        };
    }

    // Corners of the cut stringer. x runs from the first riser toward the
    // upper floor, y runs up from the lower subfloor.
    function stringerOutline({ rise, run, treads, firstCut, board, angle }) {
        const points = [{ x: 0, y: 0 }, { x: 0, y: firstCut }];
        for (let i = 1; i <= treads; i++) {
            points.push({ x: i * run, y: firstCut + (i - 1) * rise });
            if (i < treads) points.push({ x: i * run, y: firstCut + i * rise });
        }

        // The board's top edge touches every step's outer corner. Its bottom
        // edge is one board width away, measured square to the slope.
        const drop = board / Math.cos(angle);
        const end = treads * run;
        const bottomEdge = x => firstCut + x * rise / run - drop;
        if (bottomEdge(end) > 0) {
            points.push({ x: end, y: bottomEdge(end) });
            const heel = (drop - firstCut) * run / rise;
            if (heel > 0) points.push({ x: heel, y: 0 });
        } else {
            points.push({ x: end, y: 0 });   // short stair: the board's bottom edge never shows
        }
        return points;
    }

    const api = { planStairs, MAX_RISERS };
    if (typeof module !== "undefined" && module.exports) {
        module.exports = api;
    } else {
        root.Stairs = api;
    }

})(typeof window !== "undefined" ? window : globalThis);
