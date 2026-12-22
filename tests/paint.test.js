const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

// The color list lives in the page, so pull out just that object.
const page = fs.readFileSync(path.join(__dirname, "../calculators/paint_color_matcher.html"), "utf8");
const PAINT_DB = new Function(page.match(/var PAINT_DB = \{[\s\S]*?\n\};/)[0] + "return PAINT_DB;")();

const find = (brand, code) => PAINT_DB[brand].colors.find(c => c[0] === code);

test("every color has a code, a name and a hex value, and no code repeats", () => {
    for (const [brand, { colors }] of Object.entries(PAINT_DB)) {
        const codes = new Set();
        for (const [code, name, hex] of colors) {
            assert.ok(code && name, `${brand} ${code} ${name}`);
            assert.match(hex, /^#[0-9A-Fa-f]{6}$/, `${brand} ${code}`);
            assert.ok(!codes.has(code), `${brand} ${code} is listed twice`);
            codes.add(code);
        }
    }
});

test("well-known colors have the right codes", () => {
    const known = [
        ["sw", "SW 7069", "Iron Ore"], ["sw", "SW 9130", "Evergreen Fog"], ["sw", "SW 6204", "Sea Salt"],
        ["sw", "SW 7029", "Agreeable Gray"], ["sw", "SW 6258", "Tricorn Black"],
        ["bm", "HC-154", "Hale Navy"], ["bm", "HC-172", "Revere Pewter"], ["bm", "OC-117", "Simply White"],
        ["bm", "HC-166", "Kendall Charcoal"], ["bm", "HC-170", "Stonington Gray"]
    ];
    for (const [brand, code, name] of known) assert.equal(find(brand, code)?.[1], name, code);
});
