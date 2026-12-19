# History of Sleeping

A zero-dependency static reading room for the research wiki on segmented sleep, the siesta, beds, sleep stages, circadian biology, and sleep debt.

The site is vanilla HTML, CSS, and JavaScript. `scripts/build.js` parses `research/wiki/` with Node’s built-in `fs` and `path` modules and writes an allowlisted `_site/` directory for GitHub Pages.

## Build locally

```bash
node scripts/build.js
```

Serve `_site/` with any static file server, then open the printed URL. Hash routes such as `#/page/concept-segmented-sleep` work on GitHub Pages without extra rewrite rules.

## Live site

[https://acolyer13.github.io/history-of-sleeping/](https://acolyer13.github.io/history-of-sleeping/)

## Research provenance

`research/research-brief.md`, `research/findings.tsv`, and `research/findings-log.md` are immutable provenance. The public site publishes compiled wiki pages only. It does not publish `research/lab/`, internal logs, or `program.md`.
