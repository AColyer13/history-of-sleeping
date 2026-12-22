<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Public site

The public GitHub Pages site is titled **The Art and History of Sleeping**. Keep the live base path `/history-of-sleeping/` so existing links continue to resolve. `scripts/build.js` writes `_site/` from `site/` and `research/wiki/`.

## Research

The sleep-research workspace is governed by [`research/AGENTS.md`](research/AGENTS.md). Read it before any change under `research/`. `research/research-brief.md`, `research/findings.tsv`, and `research/findings-log.md` are immutable provenance. Application code stays under the Next.js rules above.
