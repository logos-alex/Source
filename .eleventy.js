const site = require("./src/_data/site.json");
const { displayBookTitle } = require("./lib/display-book-title.cjs");

// Lightweight inline-markdown renderer for YAML note fields.
// Processes: **bold**, *italic*, `code`, --- (hr), and [N] footnote refs.
function renderInlineMarkdown(text) {
  if (!text) return "";
  let result = String(text);
  // Bold: **text** → <strong>text</strong>
  result = result.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  // Horizontal rule: --- on its own line → <hr>
  result = result.replace(/^---$/gm, "<hr>");
  // Italic: *text* → <em>text</em>
  result = result.replace(
    /(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)/g,
    "<em>$1</em>",
  );
  // Inline code: `text` → <code>text</code>
  result = result.replace(/`(.+?)`/g, "<code>$1</code>");
  // Links: [text](url) → <a href="url">text</a> (but not [N] footnote refs)
  result = result.replace(
    /\[([^\]\d][^\]]*)\]\(([^)]+)\)/g,
    '<a href="$2">$1</a>',
  );
  return result;
}

// Normalize a URL for safe comparison (trailing slashes, etc.)
function normalizeUrlForCompare(value = "") {
  return String(value).replace(/\/+$/, "");
}

module.exports = function (eleventyConfig) {
  const getPageNumber = (item, { prefix = "", book } = {}) => {
    const explicitPageNumber = Number(item?.data?.pageNumber);
    if (Number.isInteger(explicitPageNumber) && explicitPageNumber >= 0) {
      return explicitPageNumber;
    }

    const itemUrl = item?.url || "";
    const inCurrentBook = book
      ? item?.data?.book === book
      : itemUrl.startsWith(prefix);
    const normalizedPrefix = normalizeUrlForCompare(prefix);
    const isIntroPage =
      inCurrentBook &&
      (item?.inputPath?.endsWith("/index.md") ||
        (itemUrl &&
          !itemUrl.includes("/page-") &&
          normalizeUrlForCompare(itemUrl) === normalizedPrefix));

    return isIntroPage ? 0 : null;
  };

  eleventyConfig.addFilter("renderMarkdownInline", renderInlineMarkdown);

  // Wrap each Hebrew sentence in <span class="sent" data-si="N"> so the
  // client-side parallel view can slice exact sentence ranges. The split regex
  // MUST stay in sync with tools used to build apocalypse-abraham-alignment.json.
  eleventyConfig.addFilter("sentenceMarks", (text) => {
    if (!text) return "";
    let body = String(text).replace(/\n{2,}/g, "\n");
    const parts = body.split(/(?<=[\.\?\!\"\u05C3])\s+/);
    let out = "";
    let si = 0;
    for (const p of parts) {
      const s = p.trim();
      if (!s || s === "---") {
        out += s === "---" ? s + "\n" : "";
        continue;
      }
      // Skip block-level markdown openers (quotes, lists, headings, hr) so we
      // don't break rendering; they are also excluded from the sentence map.
      if (/^(>|#|[-*] |\||\d\.)/.test(s)) {
        out += s + " ";
        continue;
      }
      out += `\n\n<div class="sent" data-si="${si}">${s}</div>\n`;
      si++;
    }
    return out.trim();
  });

  eleventyConfig.addFilter("extractNoteNumbers", (text) => {
    if (!text) return [];
    const seen = new Set();
    const numbers = [];
    for (const match of String(text).matchAll(/\\[(\\d+)\\]/g)) {
      const number = Number(match[1]);
      if (!seen.has(number)) {
        seen.add(number);
        numbers.push(number);
      }
    }
    return numbers;
  });

  // Wraps «...» and ‹‹...›› witness-marks in a quiet gold span (scribe marks).
  eleventyConfig.addFilter("scribeMarks", (text) => {
    if (!text) return "";
    return text
      .replace(/«/g, '<span class="scribe-mark">«</span>')
      .replace(/»/g, '<span class="scribe-mark">»</span>')
      .replace(/‹‹/g, '<span class="scribe-mark">‹‹</span>')
      .replace(/››/g, '<span class="scribe-mark">››</span>');
  });

  // ---------------------------------------------------------------------------
  // A chapter page carries its title in the front matter (rendered as the page
  // h1). Some bodies also open with the same heading. Rendering both puts the
  // title twice on the page — so the leading h2 is dropped when it merely
  // repeats the title.
  // ---------------------------------------------------------------------------
  eleventyConfig.addFilter("dropDuplicateTitle", (html, title) => {
    if (!html || !title) return html;
    const norm = (v) =>
      String(v)
        .replace(/<[^>]+>/g, "")
        .replace(/[\s\u200e\u200f]/g, "")
        .replace(/["'\u05f4\u05f3]/g, "");
    const wanted = norm(title);
    let out = String(html);
    let dropped = false;
    out = out.replace(/^\s*<h2[^>]*>([\s\S]*?)<\/h2>\s*/, (whole, inner) => {
      if (norm(inner) !== wanted) return whole;
      dropped = true;
      return "";
    });
    // Without its h2 the chapter opens on h3 subsections — promote them one level.
    if (dropped && !/<h2[\s>]/.test(out)) {
      const shift = (level) => Math.max(2, Number(level) - 1);
      out = out
        .replace(/<h([3-6])([^>]*)>/g, (m, l, a) => `<h${shift(l)}${a}>`)
        .replace(/<\/h([3-6])>/g, (m, l) => `</h${shift(l)}>`);
    }
    return out;
  });

  // Move an authored table-of-contents block out of the introduction body.
  // The next editorial section (sources, articles, edition notes, etc.) remains
  // in the introduction; the TOC itself is rendered after the complete article.
  eleventyConfig.addFilter("splitBookToc", (html) => {
    const source = String(html || "");
    const marker =
      /<h[1-6]\b(?=[^>]*\bid\s*=\s*["']table-of-contents["'])[^>]*>[\s\S]*?<\/h[1-6]\s*>/i;
    const match = marker.exec(source);
    if (!match) return { body: source, toc: "" };

    const tocStart = match.index;
    const afterTitle = tocStart + match[0].length;
    const headingRe = /<h[1-6]\b[^>]*>([\s\S]*?)<\/h[1-6]\s*>/gi;
    let tocEnd = source.length;
    let heading;

    while ((heading = headingRe.exec(source)) !== null) {
      if (heading.index < afterTitle) continue;
      const label = heading[1].replace(/<[^>]*>/g, " ").replace(/&[^;]+;/g, " ").trim();
      if (/^(?:מקורות|ה?מאמר(?:ים)?|מהדורת(?:\s|$)|הערות(?:\s|$)|נספח(?:\s|$)|ביבליוגרפיה)/.test(label)) {
        tocEnd = heading.index;
        break;
      }
    }

    const toc = source.slice(tocStart, tocEnd).trim();
    const body = (source.slice(0, tocStart) + source.slice(tocEnd))
      .replace(/\n{3,}/g, "\n\n")
      .trim();

    return { body, toc };
  });

  // In the published Aramaic Daniel and Moses texts, present the source heading
  // under the language name used by the site; the Syriac dialect is explained
  // in the language introduction, not treated as a separate language.
  eleventyConfig.addFilter("normalizeAramaicSourceHeading", (html, book) => {
    if (!["apoc-daniel-syriac", "daniel-zura", "sichat-moshe"].includes(book)) {
      return html || "";
    }
    return String(html || "").replace(
      /(<h[2-4]\\b[^>]*>)מקור סורי/g,
      "$1מקור ארמי",
    );
  });

  eleventyConfig.addFilter("stripSourceHeadings", (text) => {
    if (!text) return "";
    return String(text).replace(
      /<h([2-4])>מקור (?:ארמי|סורי|יווני|ערבי|לטיני|סלאבי|ארמני|געז|עברי)<\/h\1>/g,
      "",
    );
  });

  eleventyConfig.addFilter("renderNoteRefs", (text) => {    if (!text) return "";
    // Apply renderInlineMarkdown on raw markdown text (not yet rendered to HTML).
    let result = renderInlineMarkdown(text);
    const seenRefs = new Set();
    result = result.replace(/\[(\d+)\]/g, (_, noteNumber) => {
      const isFirstReference = !seenRefs.has(noteNumber);
      seenRefs.add(noteNumber);
      const idAttr = isFirstReference ? ` id="ref-${noteNumber}"` : "";
      return `<sup class="note-ref"><a${idAttr} href="#note-${noteNumber}" aria-label="הערה ${noteNumber}">[${noteNumber}]</a></sup>`;
    });
    return result;
  });

  // ---------------------------------------------------------------------------
  // Verse-by-verse parallel alignment.
  //
  // `parallelVerseRows` receives the RENDERED source-column HTML and the
  // RENDERED translation-column HTML (both already piped through
  // renderNoteRefs) and pairs them verse-by-verse, so that every verse pair
  // occupies its own grid row ("absolute parallelism": verse N on one side
  // always sits exactly opposite verse N on the other side, regardless of how
  // many lines each side wraps to).
  //
  // Returns an array of { n, source, translation } rows, or `null` when the
  // two sides cannot be paired safely — in which case the template falls back
  // to the classic two-column flow (zero-regression guarantee for any book
  // whose source/translation paragraphs are not numbered in lockstep).
  // ---------------------------------------------------------------------------
  const tokenizeTopLevelBlocks = (html) => {
    if (typeof html !== "string" || !html.trim()) return null;
    const tokens = [];
    const blockRe =
      /<p>([\s\S]*?)<\/p>|<h([1-6])(?:\s[^>]*)?>([\s\S]*?)<\/h\2>|<hr\s*\/?>/g;
    let lastIndex = 0;
    let m;
    while ((m = blockRe.exec(html)) !== null) {
      const between = html.slice(lastIndex, m.index);
      if (between.replace(/\s/g, "")) return null; // unknown structure → bail
      if (m[1] !== undefined) {
        tokens.push({ type: "p", inner: m[1] });
      } else if (m[3] !== undefined) {
        tokens.push({ type: "h", level: Number(m[2]), inner: m[3] });
      } else {
        tokens.push({ type: "hr" });
      }
      lastIndex = blockRe.lastIndex;
    }
    if (html.slice(lastIndex).replace(/\s/g, "")) return null;
    return tokens;
  };

  const VERSE_NUM_RE = /^<strong>(\d+)[.:]\s*<\/strong>/;

  const extractNumberedVerses = (tokens) => {
    if (!tokens) return null;
    const verses = [];
    for (const tok of tokens) {
      if (tok.type === "p") {
        const vm = tok.inner.match(VERSE_NUM_RE);
        if (!vm) return null; // non-verse paragraph → conservative fallback
        verses.push({ n: Number(vm[1]), inner: tok.inner });
      } else if (verses.length > 0) {
        return null; // heading/hr in mid-column → conservative fallback
      }
      // Headings BEFORE the first verse (e.g. chapter title, "מקור סורי") are
      // decorative labels — the chapter title already appears in the page
      // header, so they are intentionally dropped in the aligned layout.
    }
    return verses;
  };

  eleventyConfig.addFilter(
    "parallelVerseRows",
    (sourceHtml, translationHtml) => {
      try {
        const srcVerses = extractNumberedVerses(
          tokenizeTopLevelBlocks(String(sourceHtml || "")),
        );
        const trVerses = extractNumberedVerses(
          tokenizeTopLevelBlocks(String(translationHtml || "")),
        );
        if (!srcVerses || !trVerses) return null;
        if (srcVerses.length === 0 || srcVerses.length !== trVerses.length) {
          return null;
        }
        const rows = [];
        for (let i = 0; i < srcVerses.length; i++) {
          if (srcVerses[i].n !== trVerses[i].n) return null;
          rows.push({
            n: srcVerses[i].n,
            source: srcVerses[i].inner,
            translation: trVerses[i].inner,
          });
        }
        return rows;
      } catch {
        return null;
      }
    },
  );

  // Custom filter to find an index by URL (with URL normalization for robustness)
  eleventyConfig.addFilter("findIndexByUrl", (items, url) => {
    if (!items || !url) return -1;
    const normalizedUrl = normalizeUrlForCompare(url);
    return items.findIndex(
      (item) => normalizeUrlForCompare(item.url || "") === normalizedUrl,
    );
  });

  eleventyConfig.addFilter("findCollectionItemByUrl", (items, url) => {
    if (!items || !url) return null;
    const normalizedUrl = normalizeUrlForCompare(url);
    return (
      items.find(
        (item) => normalizeUrlForCompare(item.url || "") === normalizedUrl,
      ) || null
    );
  });

  eleventyConfig.addFilter("displayBookTitle", displayBookTitle);

  // Returns the catalog entry for a book id, or null.
  // Usage: {{ book | bookCatalogEntry }}
  eleventyConfig.addFilter("bookCatalogEntry", (bookId) => {
    if (!bookId) return null;
    try {
      const catalog = require("./src/_data/sources-catalog.json");
      return catalog.find((entry) => entry.id === bookId) || null;
    } catch (_) {
      return null;
    }
  });

  // Returns true if a book has more than one declared version (multi-version book).
  // Usage: {% if book | hasMultipleVersions %}...show version tabs...{% endif %}
  eleventyConfig.addFilter("hasMultipleVersions", (bookId) => {
    if (!bookId) return false;
    try {
      const catalog = require("./src/_data/sources-catalog.json");
      const entry = catalog.find((e) => e.id === bookId);
      if (!entry || !entry.versions) return false;
      return Object.keys(entry.versions).length > 1;
    } catch (_) {
      return false;
    }
  });

  // Only the versions that belong to the current source language. A book id may
  // be shared by two traditions (e.g. sichat-moshe in Aramaic and in Arabic);
  // each page must offer tabs only to its own language.
  eleventyConfig.addFilter("versionsForSource", (entry, source) => {
    if (!entry || !entry.versions) return {};
    const out = {};
    for (const [key, value] of Object.entries(entry.versions)) {
      if (!value || !value.source || value.source === source) out[key] = value;
    }
    return out;
  });

  // Returns the keys of an object as an array.
  // Usage: {{ myObject | keys }}
  eleventyConfig.addFilter("keys", (obj) => {
    if (!obj || typeof obj !== "object") return [];
    return Object.keys(obj);
  });

  // Returns the length of an array or number of keys in an object.
  // Usage: {{ myArray | length }}
  eleventyConfig.addFilter("length", (val) => {
    if (Array.isArray(val)) return val.length;
    if (val && typeof val === "object") return Object.keys(val).length;
    if (typeof val === "string") return val.length;
    return 0;
  });

  // Matches a regex against a string and returns the match array (or null).
  // Usage: {% set m = someString | regexMatch("/page-(\\d+)/") %}
  eleventyConfig.addFilter("regexMatch", (str, pattern, flags = "") => {
    if (!str || !pattern) return null;
    try {
      // Strip surrounding /.../  if user wrapped the pattern
      let p = pattern;
      let f = flags;
      if (p.startsWith("/") && p.lastIndexOf("/") > 0) {
        const lastSlash = p.lastIndexOf("/");
        f = p.slice(lastSlash + 1) || f;
        p = p.slice(1, lastSlash);
      }
      const re = new RegExp(p, f);
      return str.match(re);
    } catch (_) {
      return null;
    }
  });

  // Push a value to an array and return the new array (immutable).
  // Usage: {% set arr = arr | push(item) %}
  eleventyConfig.addFilter("push", (arr, value) => {
    if (!Array.isArray(arr)) return [value];
    return arr.concat([value]);
  });

  // Book pages with memoization to avoid O(n²) behavior across repeated calls.
  // Respects `version` frontmatter: when a page declares `version: a` (or b/c/main),
  // it only appears in navigation for the same version. This prevents cross-version
  // leakage in multi-version books like apocalypse-abraham (a/b/c).
  const _bookPagesCache = new Map();
  eleventyConfig.addFilter(
    "bookPages",
    (items, currentUrl, book, includeIndex = true) => {
      if (!items || !currentUrl) return [];
      const cacheKey = `${currentUrl}|${book}|${includeIndex ? 1 : 0}`;
      if (_bookPagesCache.has(cacheKey)) return _bookPagesCache.get(cacheKey);

      // Detect version from URL: /texts/<source>/<book>/<version>/page-N/ → version=<version>
      // For /texts/<source>/<book>/page-N/ (no version segment), version is "main" or "".
      const versionMatch = currentUrl.match(new RegExp(`/${book}/([^/]+)/`));
      let currentVersion = versionMatch ? versionMatch[1] : null;
      // A segment like "page-N" is a page number, NOT a version segment — treat as no version.
      if (currentVersion && /^page-\d+$/.test(currentVersion)) {
        currentVersion = null;
      }

      const prefix = currentUrl.replace(/[^/]+\/?$/, "");
      const byBook = (item) => book && item.data?.book === book;
      const byPrefix = (item) => item.url && item.url.startsWith(prefix);
      const byVersion = (item) => {
        // If current page has a version segment (e.g. /a/), only include items
        // whose frontmatter version matches OR whose URL is within the same version subpath.
        if (currentVersion) {
          const itemVersion = item.data?.version || "main";
          const itemUrlHasVersion =
            item.url && item.url.includes(`/${book}/${currentVersion}/`);
          return (
            itemUrlHasVersion &&
            (itemVersion === currentVersion || itemVersion === "main")
          );
        }
        // No version segment in current URL — only include items without a version segment.
        // Exclude both versioned chapter URLs and versioned introduction URLs:
        // /<book>/<version>/ and /<book>/<version>/page-N/ must not enter the
        // navigation sequence of the unversioned main recension.
        return !(
          item.url && item.url.match(new RegExp(`/${book}/(?!page-)[^/]+(?:/|$)`))
        );
      };
      // When both book and currentUrl are provided, filter by BOTH book AND prefix.
      // This allows multi-version books (e.g. apocalypse-abraham with a/ and b/)
      // to share the same book id while still being navigated separately.
      const matches = (item) =>
        book
          ? byBook(item) && byPrefix(item) && byVersion(item)
          : byPrefix(item);

      const result = items
        .filter((item) => !item.data?.draft)
        .filter((item) => !item.data?.appendix)
        .filter((item) => matches(item))
        .map((item) => {
          const pageNumber = getPageNumber(item, { prefix, book });
          const explicitReadingOrder = Number(item.data?.readingOrder);
          return {
            item,
            pageNumber,
            sortOrder:
              Number.isInteger(explicitReadingOrder) && explicitReadingOrder > 0
                ? explicitReadingOrder
                : pageNumber,
          };
        })
        .filter(({ pageNumber, item }) => {
          // Warn about items that look like book chapters but have no resolvable pageNumber.
          if (pageNumber === null) {
            const looksLikeBookItem =
              (book && item?.data?.book === book) ||
              (item?.url || "").startsWith(prefix);
            if (looksLikeBookItem && !item?.inputPath?.endsWith("/index.md")) {
              console.warn(
                `[bookPages] Item without pageNumber in book="${book}": ${item?.inputPath} (url=${item?.url})`,
              );
            }
            return false;
          }
          return true;
        })
        .filter(({ pageNumber }) => (includeIndex ? true : pageNumber > 0))
        .sort((a, b) => {
          const ap = a.sortOrder;
          const bp = b.sortOrder;
          if (ap !== bp) return ap - bp;
          return (a.item.url || "").localeCompare(b.item.url || "");
        })
        .map(({ item }) => item);

      _bookPagesCache.set(cacheKey, result);
      return result;
    },
  );

  const toHebrewNumeral = (num) => {
    const n = Number(num);
    if (!Number.isInteger(n) || n <= 0) return "";
    if (n >= 1000) {
      // For very large numbers, fall back to gematria with thousands separator (geresh)
      const thousands = Math.floor(n / 1000);
      const remainder = n % 1000;
      const thousandsPart = toHebrewNumeral(thousands) + "'";
      return thousandsPart + (remainder > 0 ? toHebrewNumeral(remainder) : "");
    }
    const units = ["", "א", "ב", "ג", "ד", "ה", "ו", "ז", "ח", "ט"];
    const tens = ["", "י", "כ", "ל", "מ", "נ", "ס", "ע", "פ", "צ"];
    const hundreds = ["", "ק", "ר", "ש", "ת"];

    // Special: 15 = טו, 16 = טז (avoid divine name)
    if (n === 15) return "טו";
    if (n === 16) return "טז";

    if (n < 10) return units[n];
    if (n < 100) {
      const t = Math.floor(n / 10);
      const u = n % 10;
      return `${tens[t]}${units[u]}`;
    }
    if (n < 400) {
      const h = Math.floor(n / 100);
      const remainder = n % 100;
      return `${hundreds[h]}${remainder > 0 ? toHebrewNumeral(remainder) : ""}`;
    }
    // 400–999: combine multiple ת's
    const tavs = Math.floor(n / 400);
    const remainder = n % 400;
    return "ת".repeat(tavs) + (remainder > 0 ? toHebrewNumeral(remainder) : "");
  };

  // Books marked with `parallelLayout: true` in sources-catalog.json use
  // Hebrew chapter titles (e.g. "פרק א", "פרק ב") and parallel source/translation layout.
  let _parallelBooksCache = null;
  function getParallelBooks() {
    if (_parallelBooksCache) return _parallelBooksCache;
    _parallelBooksCache = new Set();
    try {
      const catalog = require("./src/_data/sources-catalog.json");
      for (const book of catalog) {
        if (book && book.parallelLayout === true) {
          _parallelBooksCache.add(book.id);
        }
      }
    } catch (err) {
      throw new Error(
        `sources-catalog.json is required for parallelLayout resolution: ${err.message}`,
      );
    }
    return _parallelBooksCache;
  }

  const usesHebrewChapterTitles = (book) => getParallelBooks().has(book);

  eleventyConfig.addFilter("toHebrewNumeral", toHebrewNumeral);
  eleventyConfig.addFilter("usesHebrewChapterTitles", usesHebrewChapterTitles);

  eleventyConfig.addFilter("chapterDisplayTitle", (item, book) => {
    if (!item) return "";
    const rawTitle = item.data?.title || "";
    if (!usesHebrewChapterTitles(book)) return rawTitle;
    if (!rawTitle.includes("פרק")) return rawTitle;
    const pageNumber = Number(item.data?.pageNumber || 0);
    if (pageNumber > 0) {
      return `פרק ${toHebrewNumeral(pageNumber)}`;
    }
    return rawTitle;
  });

  eleventyConfig.addFilter("normalizeBookTitle", (value) => {
    if (!value) return "";

    return String(value)
      .replace("מבוא לחיבור ", "")
      .replace("מבוא לספר ", "")
      .replace("חזון דניאל (סורי-ארמי) – הקדמה", "חזון דניאל הארמי")
      .replace("חזון דניאל הסורי-ארמי: הקדמה", "חזון דניאל הארמי")
      .replace("ספר דניאל הקטן — דניאל זעורא", "ספר דניאל הקטן — דניאל זעורא")
      .replace(": הקדמה", "")
      .replace("הקדמה", "")
      .replace("מבוא", "")
      .trim();
  });

  // Helper filter: check if a value exists in an array (works for both arrays and strings).
  eleventyConfig.addFilter("hasTag", (tags, tag) => {
    if (!tags) return false;
    if (Array.isArray(tags)) return tags.includes(tag);
    if (typeof tags === "string") return tags === tag;
    return false;
  });

  // ISO date string for JSON-LD / schema.org
  eleventyConfig.addFilter("toISOString", (date) => {
    if (!date) return "";
    const d = date instanceof Date ? date : new Date(date);
    if (isNaN(d.getTime())) return "";
    return d.toISOString();
  });

  // JSON stringify for safe embedding in <script type="application/ld+json">
  eleventyConfig.addFilter("jsonify", (value) => {
    return JSON.stringify(value || "");
  });

  // Strip leading slash for URL construction
  eleventyConfig.addFilter("stripLeadingSlash", (url) =>
    url ? String(url).replace(/^\//, "") : "",
  );

  // Get a global data file by key (e.g. "abraham-alignment" → src/_data/abraham-alignment.json)
  // Returns the data object or null if not found.
  eleventyConfig.addFilter("getGlobalData", (key) => {
    if (!key) return null;
    try {
      const fs = require("fs");
      const path = require("path");
      // Try multiple base paths — __dirname and process.cwd()
      const candidates = [
        path.join(__dirname, "src", "_data", key + ".json"),
        path.join(process.cwd(), "src", "_data", key + ".json"),
      ];
      for (const dataPath of candidates) {
        if (fs.existsSync(dataPath)) {
          return JSON.parse(fs.readFileSync(dataPath, "utf8"));
        }
      }
    } catch (e) {
      console.error("getGlobalData error for key '" + key + "':", e.message);
    }
    return null;
  });

  // Dump object as JSON string (for embedding in <script> tags)
  eleventyConfig.addFilter("dump", (value) => {
    return JSON.stringify(value || null);
  });

  // ---------------------------------------------------------------------------
  // סדר החיבורים ברשימות (דף הבית, דפי הדמויות, דפי הלשונות) — קבוע, ולפי סדר הספרייה.
  //
  // ברירת המחדל של Eleventy ממיינת אוסף לפי תאריך העמוד, ותאריך העמוד הוא זמן
  // העריכה של הקובץ בדיסק. בכל פריסה (הוצאה טרייה מן הגיט) הסדר יצא אחר:
  // ב־24.11.2026 נמצא ששתי בניות של אותו קומיט הציגו את „מן האוסף” בסדר שונה.
  // מכאן ואילך: חלקי התנ״ך → מקום החיבור במדף → נוסח → פרק; ומי שאינו על
  // אף מדף — לפי סדר הקטלוג.
  // ---------------------------------------------------------------------------
  const catalogForOrder = require("./src/_data/sources-catalog.json");
  const sectionOrder = require("./src/_data/bibleSectionOrder.json");
  const sectionBooks = require("./src/_data/bibleSections.json").sections || {};
  const catalogIndex = new Map(
    catalogForOrder.map((entry, index) => [entry.id, index]),
  );
  const shelfIndex = new Map();
  sectionOrder.forEach((sectionKey, s) => {
    for (const [b, bookId] of (sectionBooks[sectionKey]?.books || []).entries()) {
      if (!shelfIndex.has(bookId)) shelfIndex.set(bookId, s * 1000 + b);
    }
  });
  const workRank = (item) => {
    const book = item.data?.book || "";
    if (shelfIndex.has(book)) return shelfIndex.get(book);
    return 100000 + (catalogIndex.get(book) ?? 9999);
  };

  // סקריפטי הבדיקה טוענים את הקובץ הזה עם אובייקט־תצורה מצומצם (לצורך הפילטרים בלבד).
  if (typeof eleventyConfig.addCollection === "function") {
    eleventyConfig.addCollection(
      "texts",
      (collectionApi) =>
        collectionApi
          .getFilteredByTag("texts")
          .sort((a, b) => {
            const ra = workRank(a);
            const rb = workRank(b);
            if (ra !== rb) return ra - rb;
            const va = a.data?.version && a.data.version !== "main" ? a.data.version : "";
            const vb = b.data?.version && b.data.version !== "main" ? b.data.version : "";
            if (va !== vb) return va.localeCompare(vb, "en");
            const pa = Number(a.data?.pageNumber ?? 0);
            const pb = Number(b.data?.pageNumber ?? 0);
            if (pa !== pb) return pa - pb;
            return String(a.url || "").localeCompare(String(b.url || ""), "en");
          }),
    );
  }

  // Passthrough copy for assets and static files
  eleventyConfig.addPassthroughCopy("src/assets");
  eleventyConfig.addPassthroughCopy("src/robots.txt");
  eleventyConfig.addPassthroughCopy("src/_redirects");
  eleventyConfig.addPassthroughCopy("src/manifest.json");

  return {
    pathPrefix: site.pathPrefix,
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
    dir: {
      input: "src",
      includes: "_includes",
      data: "_data",
      output: "_site",
    },
  };
};
