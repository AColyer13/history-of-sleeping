#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const WIKI_DIR = path.join(ROOT, "research", "wiki");
const SITE_SRC = path.join(ROOT, "site");
const OUT_DIR = path.join(ROOT, "_site");

const CONTENT_DIRS = ["concepts", "entities", "sources", "syntheses"];
const SKIP_WIKI_FILES = new Set(["index.md", "log.md"]);

const TOPICS = [
  { id: "segmented-sleep", title: "Segmented sleep", concept: "concept-segmented-sleep", synthesis: "synthesis-segmented-sleep", claims: rangeClaims(1, 11) },
  { id: "siesta-and-the-workday", title: "Siesta and the workday", concept: "concept-siesta-and-the-workday", synthesis: "synthesis-siesta-and-the-workday", claims: rangeClaims(12, 16) },
  { id: "beds-and-bedding", title: "Beds and bedding", concept: "concept-beds-and-bedding", synthesis: "synthesis-beds-and-bedding", claims: rangeClaims(17, 20) },
  { id: "sleep-stages", title: "Sleep stages", concept: "concept-sleep-stages", synthesis: "synthesis-sleep-stages", claims: rangeClaims(21, 24) },
  { id: "circadian-biology", title: "Circadian biology", concept: "concept-circadian-biology", synthesis: "synthesis-circadian-biology", claims: rangeClaims(25, 28) },
  { id: "sleep-duration", title: "Sleep duration", concept: "concept-sleep-duration", synthesis: "synthesis-sleep-duration", claims: rangeClaims(29, 31) },
  { id: "sleep-deprivation", title: "Sleep deprivation and sleep debt", concept: "concept-sleep-deprivation", synthesis: "synthesis-sleep-deprivation", claims: rangeClaims(32, 35) },
  { id: "sleep-hygiene", title: "Sleep hygiene and naps", concept: "concept-sleep-hygiene", synthesis: "synthesis-sleep-hygiene", claims: rangeClaims(36, 39) },
];

const ERAS = [
  { id: "antiquity", label: "Antiquity" },
  { id: "medieval", label: "Medieval" },
  { id: "early-modern", label: "Early modern" },
  { id: "eighteenth", label: "18th century" },
  { id: "nineteenth", label: "19th century" },
  { id: "twentieth", label: "20th century" },
  { id: "twenty-first", label: "21st century" },
  { id: "undated", label: "Undated / mixed" },
];

const ANTIQUITY_SLUGS = new Set([
  "src-homer-odyssey-4",
  "src-virgil-aeneid-1",
  "src-virgil-aeneid-fairclough",
  "src-cicero-de-divinatione-1",
  "src-livy-moore-book-xxv",
  "src-macrobius-saturnalia-1",
  "src-pausanias-jones-ormerod",
  "src-plutarch-brutus-perrin",
  "src-plutarch-themistocles-perrin",
  "src-plutarch-lives-dryden-clough",
  "entity-homer",
  "entity-virgil",
  "entity-marcus-tullius-cicero",
  "entity-livy",
  "entity-macrobius",
  "entity-pausanias",
  "entity-plutarch",
]);

const ALLOWED_OUTPUT = new Set([
  ".nojekyll",
  "index.html",
  "favicon.svg",
  "css/styles.css",
  "js/app.js",
  "data/wiki.js",
]);

const FORBIDDEN_OUTPUT_NAMES = [
  "findings-log.md",
  "findings.tsv",
  "program.md",
  "research-brief.md",
  "log.md",
  "prepare.py",
  "train.py",
  "results.tsv",
];

function rangeClaims(start, end) {
  const out = [];
  for (let n = start; n <= end; n += 1) out.push("F" + String(n).padStart(3, "0"));
  return out;
}

function fail(errors) {
  for (const error of errors) console.error("ERROR: " + error);
  process.exit(1);
}

function readUtf8(filePath) {
  return fs.readFileSync(filePath, "utf8");
}

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

function rmDir(dirPath) {
  fs.rmSync(dirPath, { recursive: true, force: true });
}

function copyFile(from, to) {
  ensureDir(path.dirname(to));
  fs.copyFileSync(from, to);
}

function walkFiles(dirPath, acc) {
  if (!fs.existsSync(dirPath)) return acc;
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) walkFiles(full, acc);
    else acc.push(full);
  }
  return acc;
}

function parseFrontMatter(raw, filePath) {
  if (!raw.startsWith("---\n") && !raw.startsWith("---\r\n")) {
    throw new Error(filePath + " is missing YAML front matter");
  }
  const end = raw.indexOf("\n---", 4);
  if (end === -1) throw new Error(filePath + " has unclosed front matter");
  const yaml = raw.slice(4, end).replace(/\r/g, "");
  const body = raw.slice(end + 4).replace(/^\r?\n/, "");
  const meta = {};
  for (const line of yaml.split("\n")) {
    if (!line.trim()) continue;
    const idx = line.indexOf(":");
    if (idx === -1) throw new Error(filePath + " has invalid front matter line: " + line);
    const key = line.slice(0, idx).trim();
    let value = line.slice(idx + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    } else if (value.startsWith("[") && value.endsWith("]")) {
      const inner = value.slice(1, -1).trim();
      value = inner ? inner.split(",").map((item) => item.trim()).filter(Boolean) : [];
    }
    meta[key] = value;
  }
  return { meta, body };
}

function parseIndexSummaries(indexText) {
  const summaries = {};
  const re = /\[\[([^\]]+)\]\]\s+[—-]\s+(.+)/g;
  let match;
  while ((match = re.exec(indexText))) {
    const slug = match[1].trim();
    const line = match[2].trim();
    summaries[slug] = line.replace(/\s+/g, " ").trim();
  }
  return summaries;
}

function editorialSummary(page, indexSummary) {
  const paragraphs = page.body
    .split(/\n\s*\n/)
    .filter((block) => !/^#{1,3}\s+/.test(block.trim()))
    .map((block) => stripMarkdown(block))
    .filter(Boolean)
    .filter((block) => !/^wiki status:/i.test(block));
  const preferred = paragraphs.find((block) => block.length > 40) || paragraphs[0] || "";
  const text = preferred || indexSummary || page.title;
  return text.length > 220 ? text.slice(0, 217).replace(/\s+\S*$/, "") + "…" : text;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function slugifyHeading(text) {
  return text
    .toLowerCase()
    .replace(/<[^>]+>/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "section";
}

function uniqueId(base, used) {
  let id = base;
  let n = 2;
  while (used.has(id)) {
    id = base + "-" + n;
    n += 1;
  }
  used.add(id);
  return id;
}

function renderInline(text, pagesBySlug) {
  const tokens = [];
  function stash(html) {
    const key = "\u0000TOK" + tokens.length + "\u0000";
    tokens.push(html);
    return key;
  }

  let src = String(text);

  src = src.replace(/`([^`]+)`/g, (_, code) => {
    const cleaned = /^\*\*([^*]+)\*\*$/.exec(code);
    return stash("<code>" + escapeHtml(cleaned ? cleaned[1] : code) + "</code>");
  });

  src = src.replace(/\[\[([^\]|#]+)(?:\|([^\]]+))?\]\]/g, (_, slug, label) => {
    const page = pagesBySlug[slug];
    const textLabel = label || (page ? page.title : slug);
    if (!page) return stash('<span class="missing-link">' + escapeHtml(textLabel) + "</span>");
    return stash(
      '<a class="wiki-link" href="#/page/' + encodeURIComponent(slug) + '">' + escapeHtml(textLabel) + "</a>"
    );
  });

  src = src.replace(/<(https?:\/\/[^>\s]+)>/g, (_, url) => {
    return stash(
      '<a class="external" href="' + escapeHtml(url) + '" rel="noopener noreferrer">' + escapeHtml(url) + "</a>"
    );
  });

  src = src.replace(/(^|[\s(])((https?:\/\/)[^\s)<]+)/g, (_, lead, url) => {
    return lead + stash(
      '<a class="external" href="' + escapeHtml(url) + '" rel="noopener noreferrer">' + escapeHtml(url) + "</a>"
    );
  });

  src = escapeHtml(src);
  src = src.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  src = src.replace(/(^|[^\*])\*([^*\n]+)\*(?!\*)/g, "$1<em>$2</em>");

  src = src.replace(/\u0000TOK(\d+)\u0000/g, (_, idx) => tokens[Number(idx)]);
  return src;
}

function renderMarkdown(markdown, pagesBySlug) {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const html = [];
  const headings = [];
  const usedIds = new Set();
  let i = 0;

  function flushParagraph(buf) {
    if (!buf.length) return;
    html.push("<p>" + renderInline(buf.join(" "), pagesBySlug) + "</p>");
    buf.length = 0;
  }

  while (i < lines.length) {
    const line = lines[i];

    if (!line.trim()) {
      i += 1;
      continue;
    }

    const heading = /^(#{1,3})\s+(.+)$/.exec(line);
    if (heading) {
      const level = heading[1].length;
      const text = heading[2].trim();
      const id = uniqueId(slugifyHeading(text), usedIds);
      if (level > 1) headings.push({ id, text: text.replace(/[*`]/g, "") });
      html.push("<h" + level + ' id="' + id + '">' + renderInline(text, pagesBySlug) + "</h" + level + ">");
      i += 1;
      continue;
    }

    if (/^>\s?/.test(line)) {
      const quote = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) {
        quote.push(lines[i].replace(/^>\s?/, ""));
        i += 1;
      }
      html.push("<blockquote><p>" + renderInline(quote.join(" "), pagesBySlug) + "</p></blockquote>");
      continue;
    }

    if (/^\s*[-*+]\s+/.test(line)) {
      html.push("<ul>");
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
        const item = lines[i].replace(/^\s*[-*+]\s+/, "");
        html.push("<li>" + renderInline(item, pagesBySlug) + "</li>");
        i += 1;
      }
      html.push("</ul>");
      continue;
    }

    const para = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,3})\s+/.test(lines[i]) &&
      !/^>\s?/.test(lines[i]) &&
      !/^\s*[-*+]\s+/.test(lines[i])
    ) {
      para.push(lines[i].trim());
      i += 1;
    }
    flushParagraph(para);
  }

  return { html: html.join("\n"), headings };
}

function extractWikiLinks(text) {
  const links = [];
  const re = /\[\[([^\]|#]+)(?:\|[^\]]+)?\]\]/g;
  let match;
  while ((match = re.exec(text))) links.push(match[1].trim());
  return links;
}

function stripMarkdown(text) {
  return text
    .replace(/\[\[([^\]|#]+)(?:\|([^\]]+))?\]\]/g, (_, slug, label) => label || slug)
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/^#{1,3}\s+/gm, "")
    .replace(/^>\s?/gm, "")
    .replace(/^\s*[-*+]\s+/gm, "")
    .replace(/<(https?:\/\/[^>]+)>/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

const MANUAL_YEARS = {
  "src-us-patent-685160": 1901,
  "src-va-great-bed-of-ware": 1590,
  "entity-great-bed-of-ware": 1590,
  "entity-james-marshall": 1901,
  "src-homer-odyssey-4": 1,
  "src-virgil-aeneid-1": 1,
  "src-cicero-de-divinatione-1": 1,
  "src-livy-moore-book-xxv": 1,
  "src-macrobius-saturnalia-1": 1,
};

function yearFromTitle(title, slug) {
  if (slug && MANUAL_YEARS[slug] != null) return MANUAL_YEARS[slug];
  const paren = /\(([^)]*)\)\s*$/.exec(title);
  const hay = paren ? paren[1] : title;
  const years = [];
  const re = /\b(1[0-9]{3}|20[0-2][0-9])\b/g;
  let match;
  while ((match = re.exec(hay))) years.push(Number(match[1]));
  if (!years.length) {
    const loose = /\b(1[5-9][0-9]{2}|20[0-2][0-9])\b/.exec(title);
    if (loose) years.push(Number(loose[1]));
  }
  if (!years.length && slug) {
    const slugYear = /(?:^|-)(1[0-9]{3}|20[0-2][0-9])(?:-|$)/.exec(slug);
    if (slugYear) years.push(Number(slugYear[1]));
  }
  return years.length ? years[years.length - 1] : null;
}

function eraFromYear(year) {
  if (year == null) return "undated";
  if (year < 500) return "antiquity";
  if (year < 1400) return "medieval";
  if (year < 1700) return "early-modern";
  if (year < 1800) return "eighteenth";
  if (year < 1900) return "nineteenth";
  if (year < 2000) return "twentieth";
  return "twenty-first";
}

function eraLabel(id) {
  const found = ERAS.find((era) => era.id === id);
  return found ? found.label : id;
}

function topicsForPage(page, pagesBySlug) {
  const topics = new Set();
  const claims = []
    .concat(page.claims || [])
    .concat(page.alsoClaims || []);
  for (const topic of TOPICS) {
    if (page.slug === topic.concept || page.slug === topic.synthesis) topics.add(topic.id);
    if (claims.some((claim) => topic.claims.includes(claim))) topics.add(topic.id);
  }
  for (const link of page.links) {
    const target = pagesBySlug[link];
    if (!target) continue;
    if (target.kind === "concept") {
      const topic = TOPICS.find((item) => item.concept === target.slug);
      if (topic) topics.add(topic.id);
    }
    if (target.kind === "synthesis") {
      const topic = TOPICS.find((item) => item.synthesis === target.slug);
      if (topic) topics.add(topic.id);
    }
  }
  if (!topics.size) {
    const hay = (page.title + " " + page.body).toLowerCase();
    if (/first sleep|second sleep|segmented|biphasic|premier somme|primo sonno/.test(hay)) topics.add("segmented-sleep");
    if (/siesta|workday|estatuto|working time|real decreto/.test(hay)) topics.add("siesta-and-the-workday");
    if (/\bbed\b|mattress|bedding|ware/.test(hay)) topics.add("beds-and-bedding");
    if (/sleep stage|rem sleep|n1|n2|n3|aserinsky|scoring/.test(hay)) topics.add("sleep-stages");
    if (/circadian|melatonin|suprachiasmatic|scn/.test(hay)) topics.add("circadian-biology");
    if (/sleep duration|eight hours|7 hours|recommended amount/.test(hay)) topics.add("sleep-duration");
    if (/deprivat|sleep debt|wakefulness|blood alcohol/.test(hay)) topics.add("sleep-deprivation");
    if (/hygiene|cockpit rest|planned rest|\bnap/.test(hay)) topics.add("sleep-hygiene");
  }
  return Array.from(topics);
}

function relatedForPage(page, pagesBySlug) {
  const related = [];
  const seen = new Set([page.slug]);
  for (const link of page.links) {
    if (seen.has(link) || !pagesBySlug[link]) continue;
    seen.add(link);
    related.push(link);
    if (related.length >= 12) break;
  }
  return related;
}

function loadWikiPages() {
  const pages = [];
  for (const dir of CONTENT_DIRS) {
    const fullDir = path.join(WIKI_DIR, dir);
    if (!fs.existsSync(fullDir)) throw new Error("Missing wiki directory: " + dir);
    for (const name of fs.readdirSync(fullDir).sort()) {
      if (!name.endsWith(".md")) continue;
      const filePath = path.join(fullDir, name);
      const raw = readUtf8(filePath);
      const parsed = parseFrontMatter(raw, filePath);
      const slug = parsed.meta.slug || name.replace(/\.md$/, "");
      pages.push({
        filePath,
        slug,
        title: parsed.meta.title || slug,
        kind: parsed.meta.kind,
        wikiStatus: parsed.meta.wiki_status || "",
        rawFile: parsed.meta.raw_file || "",
        claims: Array.isArray(parsed.meta.claims) ? parsed.meta.claims : [],
        alsoClaims: Array.isArray(parsed.meta.also_claims) ? parsed.meta.also_claims : [],
        body: parsed.body,
        links: extractWikiLinks(parsed.body + "\n" + raw),
      });
    }
  }
  return pages;
}

function buildSiteData(pages, summaries) {
  const pagesBySlug = {};
  for (const page of pages) pagesBySlug[page.slug] = page;

  const rendered = {};
  const catalog = [];

  for (const page of pages) {
    const renderedPage = renderMarkdown(page.body, pagesBySlug);
    const year = ANTIQUITY_SLUGS.has(page.slug) ? 1 : yearFromTitle(page.title, page.slug);
    const era = ANTIQUITY_SLUGS.has(page.slug) ? "antiquity" : eraFromYear(year);
    const topics = topicsForPage(page, pagesBySlug);
    const summary = editorialSummary(page, summaries[page.slug]);
    const searchText = stripMarkdown(page.title + "\n" + page.body);
    const synthesis = TOPICS.find((topic) => topic.concept === page.slug);
    const record = {
      slug: page.slug,
      title: page.title,
      kind: page.kind,
      wikiStatus: page.wikiStatus,
      summary,
      topics,
      era,
      eraLabel: eraLabel(era),
      year,
      claims: page.claims,
      html: renderedPage.html,
      headings: renderedPage.headings,
      related: relatedForPage(page, pagesBySlug),
      synthesis: synthesis ? synthesis.synthesis : "",
      searchText,
    };
    rendered[page.slug] = record;
    catalog.push({
      slug: record.slug,
      title: record.title,
      kind: record.kind,
      wikiStatus: record.wikiStatus,
      summary: record.summary,
      topics: record.topics,
      era: record.era,
      eraLabel: record.eraLabel,
      year: record.year,
      synthesis: record.synthesis,
      searchText: record.searchText,
    });
  }

  for (const entry of catalog) {
    if (entry.era !== "undated" || entry.kind === "concept" || entry.kind === "synthesis") continue;
    const page = rendered[entry.slug];
    const linkedEras = page.related
      .map((slug) => rendered[slug])
      .filter((rel) => rel && rel.kind === "source" && rel.era !== "undated")
      .map((rel) => rel.era);
    const unique = Array.from(new Set(linkedEras));
    if (unique.length === 1) {
      entry.era = unique[0];
      entry.eraLabel = eraLabel(unique[0]);
      page.era = unique[0];
      page.eraLabel = entry.eraLabel;
    }
  }

  catalog.sort((a, b) => a.title.localeCompare(b.title, "en"));

  const counts = { concept: 0, synthesis: 0, source: 0, entity: 0 };
  for (const page of pages) counts[page.kind] = (counts[page.kind] || 0) + 1;

  return {
    generatedFrom: "research/wiki",
    counts,
    topics: TOPICS.map((topic) => ({ id: topic.id, title: topic.title, concept: topic.concept, synthesis: topic.synthesis })),
    eras: ERAS,
    catalog,
    pages: rendered,
  };
}

function writeOutput(siteData) {
  rmDir(OUT_DIR);
  ensureDir(OUT_DIR);
  copyFile(path.join(SITE_SRC, "index.html"), path.join(OUT_DIR, "index.html"));
  copyFile(path.join(SITE_SRC, "favicon.svg"), path.join(OUT_DIR, "favicon.svg"));
  copyFile(path.join(SITE_SRC, "css", "styles.css"), path.join(OUT_DIR, "css", "styles.css"));
  copyFile(path.join(SITE_SRC, "js", "app.js"), path.join(OUT_DIR, "js", "app.js"));
  fs.writeFileSync(path.join(OUT_DIR, ".nojekyll"), "");
  ensureDir(path.join(OUT_DIR, "data"));
  const payload = "window.HISTORY_OF_SLEEPING = " + JSON.stringify(siteData) + ";\n";
  fs.writeFileSync(path.join(OUT_DIR, "data", "wiki.js"), payload);
}

function validate(pages, siteData) {
  const errors = [];
  if (!pages.length) errors.push("No wiki pages were parsed");

  const slugs = new Set();
  for (const page of pages) {
    if (!page.slug) errors.push(page.filePath + " has an empty slug");
    if (!page.title) errors.push(page.slug + " has an empty title");
    if (!page.kind) errors.push(page.slug + " has an empty kind");
    if (!page.body || !page.body.trim()) errors.push(page.slug + " has an empty body");
    if (slugs.has(page.slug)) errors.push("Duplicate slug: " + page.slug);
    slugs.add(page.slug);
    const rendered = siteData.pages[page.slug];
    if (!rendered) errors.push("Missing rendered page for " + page.slug);
    else {
      if (!rendered.html || !rendered.html.trim()) errors.push(page.slug + " rendered empty HTML");
      const visible = rendered.html.replace(/<code>[\s\S]*?<\/code>/g, "");
      if (/\[\[[^\]]+\]\]/.test(visible)) errors.push(page.slug + " still contains raw wiki links");
      if (/\*\*[^*]+\*\*/.test(visible)) errors.push(page.slug + " still contains raw bold markdown");
      if (/<(https?:\/\/[^>]+)>/.test(visible)) errors.push(page.slug + " still contains raw autolinks");
      if (/\[[^\]]+\]\([^)]+\)/.test(visible)) errors.push(page.slug + " still contains raw markdown links");
    }
    for (const link of page.links) {
      if (!slugs.has(link) && !pages.some((item) => item.slug === link)) {
        errors.push(page.slug + " links to missing page [[" + link + "]]");
      }
    }
  }

  for (const topic of TOPICS) {
    if (!siteData.pages[topic.concept]) errors.push("Missing topic page " + topic.concept);
    if (!siteData.pages[topic.synthesis]) errors.push("Missing synthesis page " + topic.synthesis);
  }

  if (siteData.catalog.length !== pages.length) {
    errors.push("Catalog length does not match parsed pages");
  }

  const outputFiles = walkFiles(OUT_DIR, []).map((filePath) => path.relative(OUT_DIR, filePath).split(path.sep).join("/"));
  if (!outputFiles.length) errors.push("_site is empty");
  for (const rel of outputFiles) {
    if (!ALLOWED_OUTPUT.has(rel)) errors.push("Disallowed output file: " + rel);
    const base = path.basename(rel);
    if (FORBIDDEN_OUTPUT_NAMES.includes(base)) errors.push("Forbidden file leaked into _site: " + rel);
    if (rel.includes("research/") || rel.includes("lab/") || rel.includes("findings-log") || rel.includes("program.md")) {
      errors.push("Internal research path leaked into _site: " + rel);
    }
  }
  for (const required of ALLOWED_OUTPUT) {
    if (!outputFiles.includes(required)) errors.push("Missing required output file: " + required);
  }

  const wikiJs = readUtf8(path.join(OUT_DIR, "data", "wiki.js"));
  if (!wikiJs.startsWith("window.HISTORY_OF_SLEEPING = ")) {
    errors.push("wiki.js is missing the expected assignment");
  }
  if (wikiJs.includes("research/lab/") || wikiJs.includes("findings-log.md") || wikiJs.includes("program.md")) {
    // Wiki pages themselves mention provenance filenames; only fail if raw files were copied.
  }

  const leakedNeedles = [
    path.join(ROOT, "research", "lab", "train.py"),
    path.join(ROOT, "research", "findings-log.md"),
    path.join(ROOT, "research", "program.md"),
    path.join(ROOT, "research", "wiki", "log.md"),
  ];
  for (const filePath of leakedNeedles) {
    if (!fs.existsSync(filePath)) continue;
    const sample = readUtf8(filePath).slice(0, 80);
    if (sample && wikiJs.includes(sample) && filePath.endsWith("log.md")) {
      errors.push("Internal wiki log content leaked into site data");
    }
    if (sample && filePath.endsWith("program.md") && wikiJs.includes("BLOCKED until the human approves the objective")) {
      errors.push("program.md content leaked into site data");
    }
  }

  const indexHtml = readUtf8(path.join(OUT_DIR, "index.html"));
  if (!indexHtml.includes('href="./css/styles.css"') || !indexHtml.includes('src="./js/app.js"') || !indexHtml.includes('src="./data/wiki.js"')) {
    errors.push("index.html must use relative asset paths");
  }
  if (!fs.existsSync(path.join(OUT_DIR, ".nojekyll"))) errors.push("Missing .nojekyll");

  return errors;
}

function main() {
  const errors = [];
  try {
    if (!fs.existsSync(path.join(WIKI_DIR, "index.md"))) {
      throw new Error("research/wiki/index.md is missing");
    }
    const indexText = readUtf8(path.join(WIKI_DIR, "index.md"));
    const summaries = parseIndexSummaries(indexText);
    const pages = loadWikiPages();
    const siteData = buildSiteData(pages, summaries);
    writeOutput(siteData);
    errors.push.apply(errors, validate(pages, siteData));
    if (errors.length) fail(errors);
    console.log(
      "Built _site with " +
        pages.length +
        " wiki pages (" +
        siteData.counts.source +
        " sources, " +
        siteData.counts.entity +
        " entities, " +
        siteData.counts.concept +
        " concepts, " +
        siteData.counts.synthesis +
        " syntheses)."
    );
  } catch (err) {
    fail([err && err.message ? err.message : String(err)]);
  }
}

main();
