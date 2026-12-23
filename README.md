# WTC Montana Construction

Source for the [WTC Montana LLC Construction](https://www.wtcmontanaconstruction.com) website — a general contractor site for the Bitterroot Valley, Montana, rebuilt from the ground up as a fast, static, framework-free site with a set of custom-built construction calculators.

**Live site:** https://www.wtcmontanaconstruction.com

## Overview

A multi-page business site (services, portfolio, about, contact) plus a library of free jobsite calculators built from scratch — no calculator libraries or frameworks, just HTML/CSS/vanilla JS. The goal was a site that's genuinely fast, works well on a phone at a jobsite, and gives visitors real tools instead of a static brochure.

## Calculators

- **Rafter Calculator** — common rafters for a gable roof. Gives the length, saw settings, birdsmouth, tail, and boards to buy, warns when the notch gets too deep, and draws it to scale. The math is in `assets/js/rafters.js`.
- **Stair Calculator** — lays out a stair from floor to floor. Gives the riser height, the shortened first cut on the stringer, a mark for every step, the board to buy, code checks, and drawings to scale. The math is in `assets/js/stairs.js`.
- **Hip & Valley Sheathing Angle Calculator** — computes the sheet-cutting angle where two roof planes meet, from each plane's pitch. Uses the roof-plane-intersection dihedral-angle formula and shows exactly where to strike the cut line on a 4x8 sheet.
- **Concrete Calculator** — cubic yards for slabs/flatwork, plus a round-form (Sonotube) pier calculator with bagged-mix estimates.
- **Spacing Calculator** — spaces any number of pieces evenly (windows, balusters, deck boards, posts). Enter the count to get the gap, or leave it blank to get the fewest pieces under a maximum gap. Shows a scale drawing and tape marks. The math is in `assets/js/spacing.js`.
- **Just for Fun** — a probability/decision-tree calculator, a decision-scale calculator, and a Wordle helper (a from-scratch port of a constraint-satisfaction Wordle solver, with a click-to-cycle color-tile UI).

## Tech

- Plain HTML/CSS/JS, no build step, no frameworks.
- `gen_site.py` — a Python static-site generator used to keep shared markup (header/footer/nav) consistent across pages during larger rebuilds.
- Deployed on **Cloudflare Workers** (static assets) via Git integration — every push to `master` triggers an automatic rebuild and deploy.
- Custom domain + DNS managed through Cloudflare, registrar at Squarespace Domains.

## Project structure

```
├── index.html, about.html, contact.html, portfolio.html, tools.html, fun-tools.html
├── services/            service pages (new build, remodels, foundations, etc.)
├── portfolio/            individual project pages
├── calculators/          all the calculator tools
├── assets/                images, logo, fonts
├── assets/js/              calculator math and shared helpers
├── css/style.css          shared stylesheet
├── css/calculator.css     shared calculator layout
├── tests/                 tests for the calculator math
├── gen_site.py            static site generator
└── sitemap.xml, robots.txt
```

## Local development

No build step — clone the repo and open any `.html` file, or serve the folder locally:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

## Tests

The calculator math has tests that run in Node 18 or later, with nothing to install:

```bash
node --test tests/*.test.js
```

## Deployment

Connected to Cloudflare Workers via Git integration. Pushing to `master` triggers an automatic build and deploy — no manual upload step.
