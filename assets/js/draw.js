/*
  Small SVG helpers for the calculator drawings. Shapes are given in inches,
  with y pointing up, and a view turns inches into pixels.
*/
(function (root) {

    const COLORS = { wood: "#e3c08a", tread: "#96692e", finish: "#b9863f", framing: "#c9cbd0", line: "#1a2740" };

    function makeView(svg, height, box, margin) {
        const width = svg.clientWidth;
        const scale = Math.min((width - margin.left - margin.right) / (box.right - box.left),
                               (height - margin.top - margin.bottom) / (box.top - box.bottom));
        // Center whatever room is left over.
        const padX = (width - margin.left - margin.right - scale * (box.right - box.left)) / 2;
        svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
        svg.setAttribute("height", height);
        return {
            width, height,
            x: inches => margin.left + padX + (inches - box.left) * scale,
            y: inches => height - margin.bottom - (inches - box.bottom) * scale
        };
    }

    const shape = (view, points, fill) =>
        `<polygon points="${points.map(p => `${view.x(p.x).toFixed(1)},${view.y(p.y).toFixed(1)}`).join(" ")}" fill="${fill}" stroke="${COLORS.line}" stroke-width="1"/>`;

    const block = (view, left, bottom, right, top, fill) => top - bottom <= 0 ? "" :
        shape(view, [{ x: left, y: bottom }, { x: right, y: bottom }, { x: right, y: top }, { x: left, y: top }], fill);

    const label = (x, y, text, anchor = "middle") =>
        `<text x="${x}" y="${y}" text-anchor="${anchor}">${text.replace(/"/g, "&quot;")}</text>`;

    // A vertical dimension line between two heights, with its label beside it.
    function verticalDim(view, atX, from, to, text, side = "end") {
        const x = view.x(atX), a = view.y(from), b = view.y(to);
        return `<path d="M${x - 5} ${a}h10M${x - 5} ${b}h10M${x} ${a}V${b}" stroke="${COLORS.line}" stroke-width="1.5" fill="none"/>`
            + label(x + (side === "end" ? -9 : 9), (a + b) / 2 + 5, text, side);
    }

    // A level dimension line drawn at a fixed pixel height, label underneath.
    function levelDim(view, from, to, atY, text) {
        const a = view.x(from), b = view.x(to);
        return `<path d="M${a} ${atY - 5}v10M${b} ${atY - 5}v10M${a} ${atY}H${b}" stroke="${COLORS.line}" stroke-width="1.5" fill="none"/>`
            + label((a + b) / 2, atY + 19, text);
    }

    root.Draw = { COLORS, makeView, shape, block, label, verticalDim, levelDim };

})(window);
