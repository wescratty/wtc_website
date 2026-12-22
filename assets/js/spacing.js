/*
  Spacing math: parsing tape measurements, solving equal gaps, and
  formatting answers. No page code in here, so tests/spacing.test.js can
  run it in Node. All lengths are plain numbers in inches.
*/
(function (root) {

    // "3 1/2", "3-1/2", "1/2", "3.5", "3"
    const NUM = "(?:\\d+[\\s-]+\\d+/\\d+|\\d+/\\d+|\\d+\\.?\\d*|\\.\\d+)";
    const LENGTH = new RegExp(`^(?:(${NUM})\\s*'\\s*-?\\s*)?(?:(${NUM})\\s*"?)?$`);

    function parseNumber(text) {
        const mixed = text.match(/^(?:(\d+)[\s-]+)?(\d+)\/(\d+)$/);
        if (mixed) {
            return Number(mixed[1] || 0) + Number(mixed[2]) / Number(mixed[3]);
        }
        return Number(text);
    }

    // Reads 24', 3' 2 1/2", 3'-2 1/2", 38 1/2, 38.5, 24 ft, 6 in.
    // A bare number is inches. Returns null if it can't be read.
    function parseLength(text) {
        const clean = String(text)
            .replace(/[¼½¾⅛⅜⅝⅞]/g, c => " " + c.normalize("NFKC").replace("\u2044", "/"))
            .toLowerCase()
            .replace(/\s*(?:feet|foot|ft)\.?/g, "'")
            .replace(/\s*(?:inches|inch|in)\.?/g, '"')
            .replace(/[‘’′]/g, "'")
            .replace(/[“”″]|''/g, '"')
            .trim();

        const match = clean.match(LENGTH);
        if (!match || (match[1] === undefined && match[2] === undefined)) {
            return null;
        }

        const inches = (match[1] ? parseNumber(match[1]) * 12 : 0)
                     + (match[2] ? parseNumber(match[2]) : 0);
        return Number.isFinite(inches) ? inches : null;
    }

    // Rounds to the nearest 1/16". style "ft" gives 3' 9", otherwise 45".
    function formatLength(inches, style) {
        let sixteenths = Math.round(Math.abs(inches) * 16);
        const sign = inches < 0 && sixteenths > 0 ? "-" : "";

        let feet = 0;
        if (style === "ft") {
            feet = Math.floor(sixteenths / 192);
            sixteenths -= feet * 192;
        }

        const whole = Math.floor(sixteenths / 16);
        let top = sixteenths % 16;
        let bottom = 16;
        while (top > 0 && top % 2 === 0) {
            top /= 2;
            bottom /= 2;
        }

        const parts = [];
        if (whole > 0) parts.push(whole);
        if (top > 0) parts.push(`${top}/${bottom}`);

        const inchText = parts.length ? parts.join(" ") + '"' : "";
        const feetText = feet > 0 ? feet + "'" : "";
        return sign + ([feetText, inchText].filter(Boolean).join(" ") || '0"');
    }

    function isExact(inches) {
        return Math.abs(inches * 16 - Math.round(inches * 16)) < 1e-6;
    }

    /*
      Spreads pieces of known width across a known space.

        total    whole space, inches
        widths   one width per piece, left to right
        ends     "same" - end gaps match the middle gaps
                 "half" - end gaps are half a middle gap
                 "none" - first and last pieces sit tight to the ends
                 "set"  - end gaps are endSize, middle gaps share the rest

      Returns { gap, end, pieces: [{ left, center, right }] }
      or { error }. gap is null when there is only one piece.
    */
    function solveEvenSpacing({ total, widths, ends, endSize }) {

        const fail = (error, extra) => ({ error, ...extra });
        const count = widths.length;

        if (!(total > 0)) return fail("The total space has to be more than zero.");
        if (count < 1) return fail("You need at least one piece.");
        if (widths.some(w => !(w > 0))) return fail("Every piece needs a width more than zero.");
        if (ends === "set" && !(endSize >= 0)) return fail("Enter a size for the end gaps.");

        const used = widths.reduce((sum, w) => sum + w, 0);
        const fixedEnds = ends === "set" ? endSize * 2 : 0;
        const left = total - used - fixedEnds;

        if (left < -1e-9) {
            const what = fixedEnds > 0 ? "The pieces and end gaps" : "The pieces";
            return fail(`Doesn't fit. ${what} add up to ${formatLength(used + fixedEnds)}, `
                + `which is ${formatLength(-left)} more than the space.`, { tooBig: true });
        }

        if (count === 1 && (ends === "none" || ends === "set")) {
            return fail("With one piece there are no middle gaps, only the two ends. "
                + "Set the end gaps to \"Same as the middle\" to center it.");
        }

        const room = Math.max(0, left);
        const endShare = { same: 1, half: 0.5, none: 0, set: 0 }[ends];
        const gap = room / (count - 1 + endShare * 2);
        const end = ends === "set" ? endSize : gap * endShare;

        let position = end;
        const pieces = widths.map(width => {
            const piece = { left: position, center: position + width / 2, right: position + width };
            position += width + gap;
            return piece;
        });

        // The tape has to close: last piece plus the end gap lands on the far wall.
        const finish = pieces[count - 1].right + end;
        if (Math.abs(finish - total) > 0.001) {
            return fail("This layout didn't add up to the total space, so no answer is shown.");
        }

        return { gap: count === 1 ? null : gap, end, pieces };
    }

    const api = { parseLength, formatLength, isExact, solveEvenSpacing };
    if (typeof module !== "undefined" && module.exports) {
        module.exports = api;
    } else {
        root.Spacing = api;
    }

})(typeof window !== "undefined" ? window : globalThis);
