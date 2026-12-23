/*
  Tape-measure helpers shared by the calculator pages: writing lengths as
  feet, inches and fractions, and the boxes people enter them in. All
  lengths are plain numbers in inches.
*/
(function (root) {

    // Rounds to the nearest 1/16", or to 1/parts" if given.
    // style "ft" gives 3' 9", otherwise 45".
    function formatLength(inches, style, parts = 16) {
        let units = Math.round(Math.abs(inches) * parts);
        const sign = inches < 0 && units > 0 ? "-" : "";

        let feet = 0;
        if (style === "ft") {
            feet = Math.floor(units / (12 * parts));
            units -= feet * 12 * parts;
        }

        const whole = Math.floor(units / parts);
        let top = units % parts;
        let bottom = parts;
        while (top > 0 && top % 2 === 0) {
            top /= 2;
            bottom /= 2;
        }

        const words = [];
        if (whole > 0) words.push(whole);
        if (top > 0) words.push(`${top}/${bottom}`);

        const inchText = words.length ? words.join(" ") + '"' : "";
        const feetText = feet > 0 ? feet + "'" : "";
        return sign + ([feetText, inchText].filter(Boolean).join(" ") || '0"');
    }

    function isExact(inches) {
        return Math.abs(inches * 16 - Math.round(inches * 16)) < 1e-6;
    }

    // ---- Everything below needs a page. ----

    const $ = id => document.getElementById(id);

    const FRACTIONS = ["0", "1/16", "1/8", "3/16", "1/4", "5/16", "3/8", "7/16",
                       "1/2", "9/16", "5/8", "11/16", "3/4", "13/16", "7/8", "15/16"];

    // Fills an element with feet, inches and fraction boxes. The boxes get the
    // ids nameFt, nameIn and nameFraction.
    function buildTape(target, name, title, ft = "", fraction = "0") {
        target.innerHTML = `
            <fieldset class="tape" id="${name}">
              <legend>${title}</legend>
              <label>Feet<input type="number" id="${name}Ft" value="${ft}" min="0" step="any" inputmode="decimal"></label>
              <label>Inches<input type="number" id="${name}In" min="0" step="any" inputmode="decimal"></label>
              <label>Fraction<select id="${name}Fraction">${
                  FRACTIONS.map(f => `<option${f === fraction ? " selected" : ""}>${f}</option>`).join("")
              }</select></label>
            </fieldset>`;
    }

    const isBlank = name => [$(name + "Ft"), $(name + "In")].every(box => box.value === "" && !box.validity.badInput)
        && $(name + "Fraction").value === "0";

    // Total inches, or null if it's blank or a box holds something that isn't a length.
    function readTape(name) {
        const boxes = [$(name + "Ft"), $(name + "In")];
        const blank = isBlank(name);
        boxes.forEach(box => box.setAttribute("aria-invalid", blank || !box.validity.valid));
        if (blank || !boxes.every(box => box.validity.valid)) return null;

        const [top, bottom] = $(name + "Fraction").value.split("/").map(Number);
        return Number(boxes[0].value) * 12 + Number(boxes[1].value) + (bottom ? top / bottom : 0);
    }

    // Fills every <div data-tape="name" data-label="..."> on the page.
    // data-ft, data-in and data-fraction set the starting values.
    function buildAllTapes() {
        document.querySelectorAll("[data-tape]").forEach(el => {
            const { tape, label, ft, in: inches, fraction } = el.dataset;
            buildTape(el, tape, label, ft, fraction);
            if (inches) $(tape + "In").value = inches;
        });
    }

    const api = { formatLength, isExact };
    if (typeof module !== "undefined" && module.exports) {
        module.exports = api;
    } else {
        root.Tape = { ...api, $, buildTape, buildAllTapes, isBlank, readTape };
    }

})(typeof window !== "undefined" ? window : globalThis);
