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

    const MAX_PIECES = 500;

    /*
      Spreads pieces of known width across a known space.

        total     whole space, inches
        widths    one width per piece, left to right
        ends      "same"  - end gaps match the middle gaps
                  "half"  - end gaps are half a middle gap
                  "none"  - first and last pieces sit tight to the ends
                  "set"   - end gaps are endSize, middle gaps share the rest
                  "split" - first and last pieces are centered on the ends,
                            so only half of each is inside the space
                  "over"  - first piece is tight to the start, last piece
                            runs past the far end by overhang

      Returns { gap, end, overhang, pieces: [{ left, center, right }] }
      or { error }. gap is null when there is only one piece.
    */
    function solveEvenSpacing({ total, widths, ends, endSize, overhang }) {

        const fail = (error, extra) => ({ error, ...extra });
        const count = widths.length;

        if (!(total > 0)) return fail("The total space has to be more than zero.");
        if (count < 1) return fail("You need at least one piece.");
        if (widths.some(w => !(w > 0))) return fail("Every piece needs a width more than zero.");
        if (ends === "set" && !(endSize >= 0)) return fail("Enter a size for the end gaps.");
        if (ends === "over" && !(overhang >= 0)) return fail("Enter how much overhang you want.");

        const past = ends === "over" ? overhang : 0;
        const fixedEnds = ends === "set" ? endSize * 2 : 0;
        const outside = ends === "split" ? (widths[0] + widths[count - 1]) / 2 : 0;
        const used = widths.reduce((sum, w) => sum + w, 0) - outside;
        const room = total + past - used - fixedEnds;

        if (count === 1 && ends !== "same" && ends !== "half") {
            return fail("With one piece there are no middle gaps, only the two ends. "
                + "Set the ends to \"Same gap as the middle\" to center it.");
        }

        if (room < -1e-9) {
            const what = fixedEnds > 0 ? "The pieces and end gaps" : "The pieces";
            return fail(`Doesn't fit. ${what} add up to ${formatLength(used + fixedEnds)}, `
                + `which is ${formatLength(-room)} more than the space.`, { tooBig: true });
        }

        const endShare = { same: 1, half: 0.5 }[ends] || 0;
        const gap = Math.max(0, room) / (count - 1 + endShare * 2);
        const end = ends === "set" ? endSize : gap * endShare;

        let position = ends === "split" ? -widths[0] / 2 : end;
        const pieces = widths.map(width => {
            const piece = { left: position, center: position + width / 2, right: position + width };
            position += width + gap;
            return piece;
        });

        // The tape has to close: the last piece must land where it's supposed to.
        const last = pieces[count - 1];
        const finish = ends === "split" ? last.center : last.right + end - past;
        if (Math.abs(finish - total) > 0.001) {
            return fail("This layout didn't add up to the total space, so no answer is shown.");
        }

        return { gap: count === 1 ? null : gap, end, overhang: past, pieces };
    }

    /*
      Finds the fewest equal pieces that keep every gap at or under maxGap.
      Takes the same ends as above. With ends "over" and overhang null, the
      gap is held at maxGap and the overhang is whatever is left to trim;
      flushGap is then the gap that would use the same count with no overhang.
    */
    function solveCount({ total, width, ends, endSize, overhang, maxGap }) {

        if (!(total > 0)) return { error: "The total space has to be more than zero." };
        if (!(width > 0)) return { error: "Every piece needs a width more than zero." };
        if (!(maxGap >= 0)) return { error: "Enter the largest gap you'll allow." };

        const tooMany = { error: `That takes more than ${MAX_PIECES} pieces. Check the measurements.` };

        if (ends === "over" && overhang === null) {
            const count = Math.ceil((total + maxGap) / (width + maxGap) - 1e-9);
            if (count > MAX_PIECES) return tooMany;
            if (count < 2) return { error: "One piece already covers the whole space." };
            const covered = count * width + (count - 1) * maxGap;
            const answer = solveEvenSpacing({
                total, widths: Array(count).fill(width), ends, overhang: Math.max(0, covered - total)
            });
            const flushGap = (total - count * width) / (count - 1);
            return { ...answer, flushGap: flushGap >= 0 ? flushGap : null };
        }

        let widest = null;   // last layout that fit but had too big a gap
        for (let count = 1; count <= MAX_PIECES; count++) {
            const answer = solveEvenSpacing({ total, widths: Array(count).fill(width), ends, endSize, overhang });
            if (answer.error) {
                if (!answer.tooBig) {
                    if (count === 1) continue;
                    return answer;
                }
                if (!widest) return answer;
                return {
                    error: `No count works. ${widest.count} pieces leave ${formatLength(widest.gap)} gaps, `
                        + `over your limit, and ${count} pieces don't fit. Allow a bigger gap, or change the ends.`
                };
            }
            const gap = answer.gap === null ? answer.end : answer.gap;
            if (gap <= maxGap + 1e-9) return answer;
            widest = { count, gap };
        }
        return tooMany;
    }

    const api = { parseLength, formatLength, isExact, solveEvenSpacing, solveCount, MAX_PIECES };
    if (typeof module !== "undefined" && module.exports) {
        module.exports = api;
    } else {
        root.Spacing = api;
    }

})(typeof window !== "undefined" ? window : globalThis);
