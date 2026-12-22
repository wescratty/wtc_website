/*
  Common rafter math for a gable roof. No page code in here, so
  tests/rafters.test.js can run it in Node. All lengths are plain numbers
  in inches, angles in degrees.

  Rafter lengths are measured along the top edge of the board, from the long
  point of the ridge cut. The building line is the outside face of the wall,
  straight up from the birdsmouth's heel cut.
*/
(function (root) {

    /*
      span      building width, outside of wall to outside of wall
      ridge     ridge board thickness, 0 for none
      pitch     inches of rise per 12 inches of run
      depth     actual width of the rafter stock, such as 7.25
      seat      length of the level birdsmouth cut
      overhang  level distance from the wall to the tail cut
      length    building length along the ridge
      spacing   on-center spacing

      Returns the plan described at the bottom, or { error }.
    */
    function planRafter({ span, ridge, pitch, depth, seat, overhang, length, spacing }) {

        const fail = error => ({ error });

        if (!(span > 0)) return fail("Building width has to be more than zero.");
        if (!(length > 0)) return fail("Building length has to be more than zero.");
        if (!(pitch > 0)) return fail("Pitch has to be more than zero.");
        if (!(ridge < span)) return fail("The ridge is thicker than the building is wide.");

        const angle = Math.atan(pitch / 12);
        const run = (span - ridge) / 2;           // building line to the face of the ridge
        const rise = run * pitch / 12;
        if (!(seat <= run)) return fail("The seat cut is longer than the rafter's run.");

        const common = run / Math.cos(angle);
        const tail = overhang / Math.cos(angle);

        // The birdsmouth is a triangle: level seat, plumb heel, and the
        // rafter's bottom edge as the long side.
        const plumbDepth = depth / Math.cos(angle);
        const heelCut = seat * Math.tan(angle);
        const heightAbovePlate = plumbDepth - heelCut;
        const notchDepth = seat * Math.sin(angle);   // measured square to the board
        if (!(heightAbovePlate > 0)) return fail("The seat cut goes all the way through this rafter. Shorten it or use a deeper board.");

        // The tail's plumb cut reaches past the top edge along the bottom edge.
        const boardLength = common + tail + depth * Math.tan(angle);

        const perSide = Math.ceil(length / spacing - 1e-9) + 1;

        return {
            run, rise, common, tail,
            angle: angle * 180 / Math.PI,         // saw setting for the plumb cuts
            seatAngle: 90 - angle * 180 / Math.PI, // seat cut, off the same square edge
            plumbDepth, heelCut, heightAbovePlate, notchDepth,
            ridgeTop: rise + heightAbovePlate,    // top of ridge above the wall plate
            boardLength,
            buyFeet: Math.max(8, Math.ceil(boardLength / 24 - 1e-9) * 2),   // lumber comes in 2' steps
            perSide,
            total: perSide * 2,
            outline: rafterOutline({ run, pitch, seat, overhang, plumbDepth, heelCut })
        };
    }

    // Corners of the cut rafter. x is 0 at the building line and grows toward
    // the ridge, y is 0 at the top of the wall plate.
    function rafterOutline({ run, pitch, seat, overhang, plumbDepth, heelCut }) {
        const top = x => plumbDepth - heelCut + x * pitch / 12;
        const bottom = x => top(x) - plumbDepth;
        const points = [
            { x: -overhang, y: top(-overhang) },
            { x: run, y: top(run) },
            { x: run, y: bottom(run) },
            { x: seat, y: 0 },
            { x: 0, y: 0 }
        ];
        if (overhang > 0) {
            points.push({ x: 0, y: bottom(0) }, { x: -overhang, y: bottom(-overhang) });
        }
        return points;
    }

    const api = { planRafter };
    if (typeof module !== "undefined" && module.exports) {
        module.exports = api;
    } else {
        root.Rafters = api;
    }

})(typeof window !== "undefined" ? window : globalThis);
