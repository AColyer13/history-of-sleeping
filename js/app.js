(function () {
  "use strict";

  var data = window.HISTORY_OF_SLEEPING;
  var main = document.getElementById("main");
  var searchInput = document.getElementById("search-input");
  var headerSearch = document.getElementById("header-search");
  var navToggle = document.querySelector(".nav-toggle");
  var mobilePanel = document.getElementById("mobile-panel");
  var SITE_TITLE = "The Art and History of Sleeping";
  var ART_TOPIC_IDS = [
    "beds-and-bedding",
    "sleep-hygiene",
    "siesta-and-the-workday",
    "sleep-duration",
    "circadian-biology",
  ];
  var ART_GUIDE = [
    {
      id: "beds-and-bedding",
      heading: "Sleep environments",
      body: "Beds, mattresses, and bedding are the physical setting of rest. The wiki files the Great Bed of Ware and James Marshall’s mattress patent as object and invention records, with measurements and dates kept on the source pages.",
    },
    {
      id: "sleep-hygiene",
      heading: "Routines, hygiene, and naps",
      body: "Sleep hygiene and planned rest sit here as practical craft: caffeine, timing, noise, and naps. The catalog keeps the Irish review and the NASA cockpit-rest study as what those documents themselves report, including where general-population tests are lacking.",
    },
    {
      id: "siesta-and-the-workday",
      heading: "The siesta and the workday",
      body: "Midday rest is a cultural practice as well as a labor question. The topic pages follow Spanish working-time rules and ask whether any statute actually orders a midday sleep.",
    },
    {
      id: "sleep-duration",
      heading: "How long to sleep",
      body: "Recommended duration is part of the art of a night’s rest. The wiki records the 2015 consensus ranges and the contested upper and lower tails, without treating eight hours as a required rule.",
    },
    {
      id: "circadian-biology",
      heading: "Timing and the body clock",
      body: "When sleep falls in the day is as much a craft of timing as a laboratory measurement. Circadian pages keep the intrinsic-period, lesion, camping, and long-night studies with their locators.",
    },
  ];

  var KIND_LABELS = {
    concept: "Topic",
    synthesis: "Synthesis",
    source: "Source",
    entity: "Entity",
  };

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function parseHash() {
    var raw = (location.hash || "#/").replace(/^#/, "");
    if (!raw || raw === "/") return { name: "home", params: {} };
    var parts = raw.split("?");
    var path = parts[0].replace(/\/+$/, "") || "/";
    var params = {};
    if (parts[1]) {
      parts[1].split("&").forEach(function (pair) {
        if (!pair) return;
        var kv = pair.split("=");
        params[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1] || "");
      });
    }
    var segs = path.split("/").filter(Boolean);
    if (segs[0] === "browse") return { name: "browse", params: params };
    if (segs[0] === "search") return { name: "search", params: params };
    if (segs[0] === "art") return { name: "art", params: params };
    if (segs[0] === "page" && segs[1]) {
      return { name: "page", slug: segs[1], section: segs[2] || "", params: params };
    }
    if (path === "/" || path === "") return { name: "home", params: {} };
    return { name: "missing", params: {} };
  }

  function setNav(route) {
    document.querySelectorAll("[data-nav]").forEach(function (link) {
      var key = link.getAttribute("data-nav");
      var current = false;
      if (route.name === "home" && key === "home") current = true;
      if (route.name === "art" && key === "art") current = true;
      if (route.name === "browse" && key === "browse" && !route.params.kind) current = true;
      if (route.name === "browse" && key === "syntheses" && route.params.kind === "synthesis") current = true;
      if (route.name === "browse" && key === "sources" && route.params.kind === "source") current = true;
      if (current) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
  }

  function pageBySlug(slug) {
    return data.pages[slug] || null;
  }

  function catalog() {
    return data.catalog;
  }

  function matchesQuery(entry, query) {
    if (!query) return true;
    var hay = (entry.title + " " + entry.summary + " " + entry.searchText).toLowerCase();
    return query
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean)
      .every(function (term) {
        return hay.indexOf(term) !== -1;
      });
  }

  function scoreEntry(entry, query) {
    if (!query) return 0;
    var q = query.toLowerCase();
    var title = entry.title.toLowerCase();
    var summary = entry.summary.toLowerCase();
    var body = entry.searchText.toLowerCase();
    var score = 0;
    if (title === q) score += 200;
    if (title.indexOf(q) !== -1) score += 80;
    if (summary.indexOf(q) !== -1) score += 30;
    if (body.indexOf(q) !== -1) score += 12;
    q.split(/\s+/).filter(Boolean).forEach(function (term) {
      if (title.indexOf(term) !== -1) score += 10;
      if (summary.indexOf(term) !== -1) score += 4;
      if (body.indexOf(term) !== -1) score += 1;
    });
    return score;
  }

  function filterEntries(params) {
    var query = params.q || "";
    var results = catalog().filter(function (entry) {
      if (params.kind && entry.kind !== params.kind) return false;
      if (params.topic && entry.topics.indexOf(params.topic) === -1) return false;
      if (params.era && entry.era !== params.era) return false;
      return matchesQuery(entry, query);
    });
    if (query) {
      results.sort(function (a, b) {
        var diff = scoreEntry(b, query) - scoreEntry(a, query);
        return diff || a.title.localeCompare(b.title);
      });
    }
    return results;
  }

  function highlight(text, query) {
    var safe = escapeHtml(text);
    if (!query) return safe;
    var terms = query
      .split(/\s+/)
      .filter(Boolean)
      .map(function (term) {
        return term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      });
    if (!terms.length) return safe;
    return safe.replace(new RegExp("(" + terms.join("|") + ")", "ig"), "<mark>$1</mark>");
  }

  function pills(entry) {
    var html = '<div class="meta-row">';
    html += '<span class="kind-pill">' + escapeHtml(KIND_LABELS[entry.kind] || entry.kind) + "</span>";
    html += '<span class="status-pill">' + escapeHtml(entry.wikiStatus) + "</span>";
    if (entry.era && entry.era !== "undated") html += '<span class="era-pill">' + escapeHtml(entry.eraLabel) + "</span>";
    html += "</div>";
    return html;
  }

  function card(entry, query) {
    return (
      '<a class="result-card search-hit" href="#/page/' +
      encodeURIComponent(entry.slug) +
      '">' +
      pills(entry) +
      "<h3>" +
      highlight(entry.title, query) +
      "</h3><p>" +
      highlight(entry.summary, query) +
      "</p></a>"
    );
  }

  function topicById(id) {
    return data.topics.filter(function (topic) {
      return topic.id === id;
    })[0] || null;
  }

  function topicCard(topic) {
    var page = pageBySlug(topic.concept);
    if (!page) return "";
    return (
      '<article class="topic-card"><p class="eyebrow">Topic</p><h3><a href="#/page/' +
      encodeURIComponent(page.slug) +
      '">' +
      escapeHtml(page.title) +
      "</a></h3><p>" +
      escapeHtml(page.summary) +
      '</p><p style="margin-top:0.7rem"><a href="#/page/' +
      encodeURIComponent(topic.synthesis) +
      '">Read the synthesis</a></p></article>'
    );
  }

  function renderHome() {
    var counts = data.counts;
    var topics = data.topics.map(function (topic) {
      return pageBySlug(topic.concept);
    }).filter(Boolean);
    var artTopics = ART_TOPIC_IDS.map(topicById).filter(Boolean);
    var syntheses = catalog().filter(function (entry) {
      return entry.kind === "synthesis";
    });
    var html = "";
    html += '<section class="hero">';
    html += "<div>";
    html += '<p class="eyebrow">Beds, routines, segmented nights, and measured sleep</p>';
    html += "<h1>The craft of rest, and what the record can actually show.</h1>";
    html +=
      '<p class="lede">This reading room gathers the research wiki on the art of sleeping—beds and bedding, sleep hygiene, naps, the siesta, and the timing of rest—and on the history of first and second sleep, sleep stages, circadian biology, recommended duration, deprivation, and sleep debt. Each page keeps its locators, quotations, and evidence labels.</p>';
    html +=
      '<p class="hero-actions"><a class="text-link" href="#/art">Open the art of sleeping guide</a></p>';
    html += "</div>";
    html += '<aside class="hero-panel"><h2>The catalog</h2><div class="stat-grid">';
    html += '<div class="stat"><strong>' + counts.concept + "</strong><span>Topics</span></div>";
    html += '<div class="stat"><strong>' + counts.synthesis + "</strong><span>Syntheses</span></div>";
    html += '<div class="stat"><strong>' + counts.source + "</strong><span>Sources</span></div>";
    html += '<div class="stat"><strong>' + counts.entity + "</strong><span>Entities</span></div>";
    html += "</div></aside></section>";
    html +=
      '<p class="notice">No primary source is currently deposited in the research raw folder. Wiki pages seeded from the legacy ledger remain <strong>LEGACY-UNVERIFIED</strong>. A ledger label of kept, contested, or dropped is provenance. It is not a wiki KEEP, CONTESTED, DROP, or SUPERSEDED ruling.</p>';
    html += '<h2 class="section-title">The art of sleeping</h2>';
    html +=
      '<p class="lede section-lede">Practical craft sits beside the historical record: the room and the bed, the night’s routine, planned naps, midday rest, and how long and when people sleep. These pages keep the same evidence labels as the rest of the catalog.</p>';
    html += '<div class="topic-grid">';
    artTopics.forEach(function (topic) {
      html += topicCard(topic);
    });
    html += "</div>";
    html += '<h2 class="section-title">Eight questions</h2>';
    html +=
      '<p class="lede section-lede">The historical and scientific questions remain the spine of the wiki: segmented nights, the workday, beds, stages, circadian biology, duration, deprivation, and hygiene.</p>';
    html += '<div class="topic-grid">';
    topics.forEach(function (page) {
      var topic = data.topics.filter(function (item) {
        return item.concept === page.slug;
      })[0];
      if (topic) html += topicCard(topic);
    });
    html += "</div>";
    html += '<h2 class="section-title">Syntheses</h2><div class="card-grid">';
    syntheses.forEach(function (entry) {
      html += card(entry, "");
    });
    html += "</div>";
    html +=
      '<h2 class="section-title">Browse the archive</h2><p class="lede">Use the catalog to filter by topic, era, sources, entities, and syntheses, or search a phrase such as <a href="#/search?q=first%20sleep">first sleep</a>, <a href="#/search?q=siesta">siesta</a>, <a href="#/search?q=mattress">mattress</a>, or <a href="#/search?q=sleep%20debt">sleep debt</a>.</p>';
    main.innerHTML = html;
    document.title = SITE_TITLE;
  }

  function renderArt() {
    var html = '<section class="browse-head">';
    html += '<p class="eyebrow">Art of sleeping</p>';
    html += "<h1>A guide to the craft of rest</h1>";
    html +=
      '<p class="lede">The art of sleeping, in this reading room, is the practical and cultural side of rest: sleep environments, routines and techniques, naps, the siesta, and the timing and duration of a night. The guide points to existing wiki pages. It does not add new findings, and it does not turn hygiene lists into proven cures.</p></section>';
    html +=
      '<p class="notice">Each linked page keeps its locators and evidence labels. Where a review finds that general-population support for a hygiene rule is lacking, that limit stays on the page.</p>';
    ART_GUIDE.forEach(function (section) {
      var topic = topicById(section.id);
      if (!topic) return;
      var page = pageBySlug(topic.concept);
      html += '<article class="art-section" id="' + escapeHtml(section.id) + '">';
      html += '<p class="eyebrow">Topic</p>';
      html += "<h2>" + escapeHtml(section.heading) + "</h2>";
      html += "<p>" + escapeHtml(section.body) + "</p>";
      if (page) {
        html +=
          '<p class="art-links"><a href="#/page/' +
          encodeURIComponent(page.slug) +
          '">' +
          escapeHtml(page.title) +
          '</a> · <a href="#/page/' +
          encodeURIComponent(topic.synthesis) +
          '">Read the synthesis</a> · <a href="#/browse?topic=' +
          encodeURIComponent(topic.id) +
          '">Browse this topic</a></p>';
      }
      html += "</article>";
    });
    html +=
      '<h2 class="section-title">History still on the shelf</h2><p class="lede">Segmented sleep, sleep stages, and sleep debt remain in the catalog with the same cross-links. Start with <a href="#/page/concept-segmented-sleep">segmented sleep</a>, <a href="#/page/concept-sleep-stages">sleep stages</a>, or <a href="#/page/concept-sleep-deprivation">sleep deprivation and sleep debt</a>.</p>';
    main.innerHTML = html;
    document.title = "Art of sleeping · " + SITE_TITLE;
  }

  function filterButton(label, key, value, current) {
    var pressed = current === value || (!current && !value);
    return (
      '<button class="chip" type="button" data-filter-key="' +
      escapeHtml(key) +
      '" data-filter-value="' +
      escapeHtml(value) +
      '" aria-pressed="' +
      (pressed ? "true" : "false") +
      '">' +
      escapeHtml(label) +
      "</button>"
    );
  }

  function browseHash(params) {
    var parts = [];
    Object.keys(params).forEach(function (key) {
      if (params[key]) parts.push(encodeURIComponent(key) + "=" + encodeURIComponent(params[key]));
    });
    return "#/browse" + (parts.length ? "?" + parts.join("&") : "");
  }

  function renderBrowse(route, asSearch) {
    var params = Object.assign({}, route.params);
    if (asSearch && searchInput.value && !params.q) params.q = searchInput.value;
    var results = filterEntries(params);
    var html = '<section class="browse-head">';
    html += '<p class="eyebrow">' + (asSearch ? "Search" : "Catalog") + "</p>";
    html += "<h1>" + (asSearch ? "Search the wiki" : "Browse the reading room") + "</h1>";
    html +=
      '<p class="lede">Filter by kind, topic, and era. Search looks through titles, summaries, and page text.</p></section>';
    html += '<div class="filters">';
    html += '<div class="filter-group"><h2>Kind</h2><div class="chip-row">';
    html += filterButton("All", "kind", "", params.kind || "");
    html += filterButton("Topics", "kind", "concept", params.kind || "");
    html += filterButton("Syntheses", "kind", "synthesis", params.kind || "");
    html += filterButton("Sources", "kind", "source", params.kind || "");
    html += filterButton("Entities", "kind", "entity", params.kind || "");
    html += "</div></div>";
    html += '<div class="filter-group"><h2>Topic</h2><div class="chip-row">';
    html += filterButton("All topics", "topic", "", params.topic || "");
    data.topics.forEach(function (topic) {
      html += filterButton(topic.title, "topic", topic.id, params.topic || "");
    });
    html += "</div></div>";
    html += '<div class="filter-group"><h2>Era</h2><div class="chip-row">';
    html += filterButton("All eras", "era", "", params.era || "");
    data.eras.forEach(function (era) {
      html += filterButton(era.label, "era", era.id, params.era || "");
    });
    html += "</div></div></div>";
    html +=
      '<p class="results-meta">' +
      results.length +
      " page" +
      (results.length === 1 ? "" : "s") +
      (params.q ? " for “" + escapeHtml(params.q) + "”" : "") +
      "</p>";
    if (!results.length) {
      html += '<p class="empty-state">No pages match those filters.</p>';
    } else {
      html += '<div class="card-grid">';
      results.forEach(function (entry) {
        html += card(entry, params.q || "");
      });
      html += "</div>";
    }
    main.innerHTML = html;
    main.querySelectorAll("[data-filter-key]").forEach(function (button) {
      button.addEventListener("click", function () {
        var next = Object.assign({}, params);
        var key = button.getAttribute("data-filter-key");
        var value = button.getAttribute("data-filter-value");
        if (!value) delete next[key];
        else next[key] = value;
        location.hash = browseHash(next);
      });
    });
    document.title = (asSearch ? "Search" : "Catalog") + " · " + SITE_TITLE;
  }

  function renderPage(route) {
    var page = pageBySlug(route.slug);
    if (!page) {
      main.innerHTML =
        '<section class="error-state"><h1>Page not found</h1><p>That page is not in the catalog. <a href="#/browse">Return to the catalog</a>.</p></section>';
      document.title = "Page not found · " + SITE_TITLE;
      return;
    }
    var html = '<article class="page-layout">';
    html += '<div class="page-article">';
    html += '<p class="crumb"><a href="#/browse">Catalog</a> · <a href="#/browse?kind=' + encodeURIComponent(page.kind) + '">' + escapeHtml(KIND_LABELS[page.kind]) + "</a></p>";
    html += '<header class="page-head">';
    html += pills(page);
    html += "<h1>" + escapeHtml(page.title) + "</h1>";
    html += "</header>";
    html += '<div class="prose">' + page.html + "</div>";
    html += "</div>";
    html += "<aside>";
    if (page.headings && page.headings.length) {
      html += '<nav class="toc" aria-label="On this page"><h2>On this page</h2><ol>';
      page.headings.forEach(function (heading) {
        html +=
          '<li><a href="#/page/' +
          encodeURIComponent(page.slug) +
          "/" +
          encodeURIComponent(heading.id) +
          '">' +
          escapeHtml(heading.text) +
          "</a></li>";
      });
      html += "</ol></nav>";
    }
    if (page.related && page.related.length) {
      html += '<div class="related-panel" style="margin-top:1rem"><h2>Related pages</h2><ul>';
      page.related.forEach(function (slug) {
        var rel = pageBySlug(slug);
        if (!rel) return;
        html +=
          '<li><a href="#/page/' +
          encodeURIComponent(slug) +
          '">' +
          escapeHtml(rel.title) +
          "</a></li>";
      });
      html += "</ul></div>";
    }
    html += "</aside></article>";
    main.innerHTML = html;
    document.title = page.title + " · " + SITE_TITLE;
    if (route.section) {
      var target = document.getElementById(route.section);
      if (target) target.scrollIntoView();
    } else {
      window.scrollTo(0, 0);
    }
  }

  function render() {
    if (!data || !data.pages) {
      main.innerHTML = '<p class="error-state">The catalog data failed to load.</p>';
      return;
    }
    var route = parseHash();
    setNav(route);
    if (mobilePanel) mobilePanel.hidden = true;
    if (navToggle) navToggle.setAttribute("aria-expanded", "false");
    if (route.name === "browse" || route.name === "search") {
      searchInput.value = route.params.q || "";
    } else if (document.activeElement !== searchInput) {
      searchInput.value = "";
    }
    if (route.name === "browse") renderBrowse(route, false);
    else if (route.name === "search") renderBrowse({ name: "browse", params: route.params }, true);
    else if (route.name === "page") renderPage(route);
    else if (route.name === "art") renderArt();
    else if (route.name === "missing") {
      main.innerHTML =
        '<section class="error-state"><h1>Page not found</h1><p>That route is not in the reading room. <a href="#/">Return home</a>.</p></section>';
      document.title = "Page not found · " + SITE_TITLE;
    } else renderHome();
    if (document.activeElement !== searchInput) main.focus({ preventScroll: true });
  }

  headerSearch.addEventListener("submit", function (event) {
    event.preventDefault();
    var q = searchInput.value.trim();
    location.hash = q ? "#/search?q=" + encodeURIComponent(q) : "#/browse";
  });

  searchInput.addEventListener("input", function () {
    var q = searchInput.value.trim();
    var route = parseHash();
    var params = route.name === "search" || route.name === "browse" ? Object.assign({}, route.params) : {};
    if (q) params.q = q;
    else delete params.q;
    var prefix = route.name === "browse" && !q ? "#/browse" : "#/search";
    if (route.name === "browse") prefix = "#/browse";
    var query = Object.keys(params)
      .filter(function (key) { return params[key]; })
      .map(function (key) {
        return encodeURIComponent(key) + "=" + encodeURIComponent(params[key]);
      })
      .join("&");
    history.replaceState(null, "", prefix + (query ? "?" + query : ""));
    setNav({ name: prefix === "#/browse" ? "browse" : "search", params: params });
    renderBrowse({ name: "browse", params: params }, prefix === "#/search" || Boolean(q));
    searchInput.focus();
    var caret = searchInput.value.length;
    searchInput.setSelectionRange(caret, caret);
  });

  navToggle.addEventListener("click", function () {
    var open = navToggle.getAttribute("aria-expanded") === "true";
    navToggle.setAttribute("aria-expanded", open ? "false" : "true");
    mobilePanel.hidden = open;
  });

  window.addEventListener("hashchange", render);
  render();
})();
