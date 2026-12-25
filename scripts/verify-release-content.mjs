import fs from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const yaml = require("js-yaml");

const updates = JSON.parse(fs.readFileSync("src/_data/updates.json", "utf8"));
const site = JSON.parse(fs.readFileSync("src/_data/site.json", "utf8"));

const sitePrefix = normalizePrefix(site.pathPrefix || "/");

function normalizePrefix(prefix) {
  if (!prefix || prefix === "/") {
    return "";
  }

  return prefix.endsWith("/") ? prefix.slice(0, -1) : prefix;
}

function withSitePrefix(pathname) {
  return `${sitePrefix}${pathname}`;
}

function readBuiltFile(file) {
  if (!fs.existsSync(file)) return null;
  if (!fs.existsSync(file)) {
    throw new Error(`Missing built file: ${file}`);
  }

  return fs.readFileSync(file, "utf8");
}

function expectIncludes(html, marker, description, file, failures) {
  if (!html.includes(marker)) {
    console.error(`❌ Missing ${description} in ${file}: ${marker}`);
    failures.count += 1;
  }
}

function expectMatch(html, pattern, description, file, failures) {
  if (!pattern.test(html)) {
    console.error(`❌ Missing ${description} in ${file}: ${pattern}`);
    failures.count += 1;
  }
}

function expectMinimumCount(
  html,
  pattern,
  minimum,
  description,
  file,
  failures,
) {
  const matches = html.match(pattern) || [];
  if (matches.length < minimum) {
    console.error(
      `❌ Expected at least ${minimum} ${description} in ${file}, found ${matches.length}`,
    );
    failures.count += 1;
  }
}

const failures = { count: 0 };

try {
  const updatesFile = "_site/updates/index.html";
  const updatesHtml = readBuiltFile(updatesFile);

  expectMatch(
    updatesHtml,
    /<div\s+class="updates-grid"[^>]*aria-label="רשימת עדכונים"[\s\S]*?>/,
    "updates grid container",
    updatesFile,
    failures,
  );
  expectIncludes(
    updatesHtml,
    `data-release-series="${updates.release.series}"`,
    "release series marker",
    updatesFile,
    failures,
  );
  expectIncludes(
    updatesHtml,
    `data-release-id="${updates.release.id}"`,
    "release id marker",
    updatesFile,
    failures,
  );
  expectIncludes(
    updatesHtml,
    `data-min-cards="${updates.release.minimumCardCount}"`,
    "minimum-card marker",
    updatesFile,
    failures,
  );
  expectMinimumCount(
    updatesHtml,
    /<article\b[^>]*class="[^"]*\bupdate-card\b[^"]*"[^>]*data-update-id="[^"]+"/g,
    updates.release.minimumCardCount,
    "release cards with stable ids",
    updatesFile,
    failures,
  );

  for (const item of updates.items) {
    expectIncludes(
      updatesHtml,
      `data-update-id="${item.id}"`,
      `update id '${item.id}'`,
      updatesFile,
      failures,
    );
    expectIncludes(
      updatesHtml,
      `id="${item.id}"`,
      `update anchor '${item.id}'`,
      updatesFile,
      failures,
    );

    const joinedFlags = (item.flags || []).join(" ");
    if (joinedFlags) {
      expectIncludes(
        updatesHtml,
        `data-update-flags="${joinedFlags}"`,
        `flag set for update '${item.id}'`,
        updatesFile,
        failures,
      );
    }

    for (const link of item.links || []) {
      expectIncludes(
        updatesHtml,
        `data-critical-link="${link.id}"`,
        `critical link id '${link.id}'`,
        updatesFile,
        failures,
      );
      expectIncludes(
        updatesHtml,
        `href="${withSitePrefix(link.href)}"`,
        `critical link href '${link.href}'`,
        updatesFile,
        failures,
      );
    }
  }
} catch (error) {
  console.error(`❌ ${error.message}`);
  failures.count += 1;
}

for (const check of [
  {
    file: "_site/by-figure/index.html",
    markers: [
      'data-figure-key="talmidei-yeshua"',
      `href="${withSitePrefix("/by-figure/talmidei-yeshua/")}"`,
    ],
  },
  {
    file: "_site/by-language/index.html",
    markers: [`href="${withSitePrefix("/texts/coptic/")}"`],
  },
  {
    file: "_site/texts/coptic/index.html",
    markers: ["כתבים בלשון הקופטית", "סהידית ובוהיירית", "עדים קופטיים"],
  },
  {
    file: "_site/texts/coptic/tsavaat-avraham/index.html",
    markers: ['id="table-of-contents"', 'href="/Source/texts/coptic/tsavaat-avraham/page-1/"', "מהדורה", "הנוסחים היווניים"],
  },
  {
    file: "_site/texts/coptic/tsavaat-yitzchak/index.html",
    markers: ['id="table-of-contents"', 'href="/Source/texts/coptic/tsavaat-yitzchak/page-1/"', "סהידי"],
  },
  {
    file: "_site/texts/coptic/tsavaat-yaakov/index.html",
    markers: ['id="table-of-contents"', 'href="/Source/texts/coptic/tsavaat-yaakov/page-1/"', "בוהיירי"],
  },
  {
    file: "_site/texts/greek/tsavaat-avraham/index.html",
    markers: ['id="table-of-contents"', 'href="/Source/texts/greek/tsavaat-avraham/a/"', 'href="/Source/texts/greek/tsavaat-avraham/b/"', "שני הנוסחים היווניים"],
  },
  {
    file: "_site/texts/greek/tsavaat-avraham/a/index.html",
    markers: ['id="table-of-contents"', 'href="/Source/texts/greek/tsavaat-avraham/a/page-1/"', "עשרים פרקים"],
  },
  {
    file: "_site/texts/greek/tsavaat-avraham/b/index.html",
    markers: ['id="table-of-contents"', 'href="/Source/texts/greek/tsavaat-avraham/b/page-1/"', "ארבעה־עשר פרקים"],
  },
  {
    file: "_site/texts/greek/tsavaat-avraham/a/page-1/index.html",
    markers: ["תשע מאות ותשעים וחמש שנה", "פרק א"],
  },
  {
    file: "_site/texts/greek/tsavaat-avraham/b/page-11/index.html",
    markers: ["סופר הצדק, חנוך", "פרק י״א"],
  },
  {
    file: "_site/texts/coptic/athanasius-prologue/index.html",
    markers: ["פתיחת מימרת ניחום שלושת האבות", "אתנסיוס", "Vat. copt. 61"],
  },
  {
    file: "_site/texts/aramaic/apoc-daniel-syriac/index.html",
    markers: ['id="comments-section"', 'id="disqus_thread"'],
  },
  {
    file: "_site/texts/aramaic/apoc-daniel-syriac/page-1/index.html",
    markers: ['id="comments-section"', 'id="disqus_thread"'],
  },
]) {
  try {
    const html = readBuiltFile(check.file);
    if (!html) continue;
    for (const marker of check.markers) {
      expectIncludes(html, marker, "release marker", check.file, failures);
    }
  } catch (error) {
    console.error(`❌ ${error.message}`);
    failures.count += 1;
  }
}

// „בקרוב במאגר” אינו רשאי למנות חיבור שכבר פעיל — רשומה כזו סותרת את הספרייה פנים אל פנים.
try {
  const catalog = JSON.parse(
    fs.readFileSync("src/_data/sources-catalog.json", "utf8"),
  );
  const publishedTitles = catalog
    .filter((entry) => !entry.comingSoon && entry.title)
    .map((entry) => String(entry.title).trim());

  for (const group of updates.upcoming?.groups || []) {
    for (const text of group.texts || []) {
      const label = String(text).trim();
      const stale = publishedTitles.find(
        (title) => label === title || label.startsWith(`${title} —`),
      );
      if (stale) {
        console.error(
          `❌ updates.json "upcoming" lists an already-published work: "${label}" (catalog title: "${stale}")`,
        );
        failures.count += 1;
      }
    }
  }
} catch (error) {
  console.error(`❌ ${error.message}`);
  failures.count += 1;
}

// דף הבית — ציטוט, מפתח דמויות מרכזי, מפתח לשונות ומבחר חיבורים.
try {
  const homeFile = "_site/index.html";
  const home = readBuiltFile(homeFile);
  const catalogCount = JSON.parse(
    fs.readFileSync("src/_data/sources-catalog.json", "utf8"),
  ).length;
  const languageCount = Object.keys(
    JSON.parse(fs.readFileSync("src/_data/languages.json", "utf8")),
  ).length;
  const markers = [
    'id="home-title"',
    'class="home-entry-quote"',
    '<summary>ותרגומו</summary>',
    'class="home-description"',
    'class="home-on-deck"',
    'id="home-on-deck-title"',
    "כתבי ירמיהו וברוך החיצוניים",
    "מסורות איוב החיצוניות",
    "ספרות דניאל נוספת",
    "ספרים חיצוניים הם חיבורים",
    "הדים ומקבילות להם נשתמרו",
    'class="home-collection-stats"',
    `${catalogCount} חיבורים`,
    "<span>ייחוסים</span>",
    `${languageCount} לשונות מקור`,
    'class="home-figure-index"',
    "לפי ייחוס",
    'class="home-language-index"',
    "לפי שפה",
    "עברית",
    "ארמית",
    "מן האוסף",
    "אפוקריפים קטנים:",
    'class="home-closing-epigraph"',
    "וְהַשְׁתָּא הָא חַכִּימֵי עָלְמָא",
  ];
  for (const marker of markers) {
    expectIncludes(home, marker, "homepage entry element", homeFile, failures);
  }

  const onDeckCount = (home.match(/class="home-on-deck"/g) || []).length;
  if (onDeckCount !== 1 || home.includes("נוסח עדכני, שלם ומתוקן של שלוש צוואות האבות")) {
    console.error("❌ Homepage must retain one concise 'על הפרק' list without the retired Three Testaments item");
    failures.count += 1;
  }

  const focusCount = (home.match(/class="home-current-focus"/g) || []).length;
  if (focusCount !== 1 || home.includes("data-home-current-focus-secondary")) {
    console.error("❌ Homepage must contain exactly one consolidated current-focus section");
    failures.count += 1;
  }

  const quotationIndex = home.indexOf('class="home-entry-quote"');
  const descriptionIndex = home.indexOf('class="home-description"');
  const onDeckIndex = home.indexOf('class="home-on-deck"');
  const focusIndex = home.indexOf('class="home-current-focus"');
  if (!(quotationIndex >= 0 && quotationIndex < descriptionIndex && descriptionIndex < onDeckIndex && onDeckIndex < focusIndex)) {
    console.error("❌ Homepage opening order must be quotation, description, 'על הפרק', then current focus");
    failures.count += 1;
  }

  // המוקד הנוכחי בדף הבית חייב למשוך את נתוניו מעדכון פעיל ולחשוף את כל קישורי החיבורים.
  if (updates.spotlight) {
    expectIncludes(
      home,
      `data-home-current-focus="${updates.spotlight.id}"`,
      "homepage current-focus id",
      homeFile,
      failures,
    );
    expectIncludes(home, "במוקד עכשיו", "homepage current-focus eyebrow", homeFile, failures);
    expectIncludes(home, updates.spotlight.title, "homepage current-focus title", homeFile, failures);
    expectIncludes(home, updates.spotlight.note, "homepage current-focus note", homeFile, failures);
    const focusLinks = updates.spotlight.links || [];
    if (focusLinks.length !== 6) {
      console.error("❌ Homepage current focus must contain exactly six links");
      failures.count += 1;
    }
    if (home.includes("data-home-spotlight-primary") || home.includes("home-current-focus__all-updates")) {
      console.error("❌ Homepage current focus must not add generic links outside the curated work list");
      failures.count += 1;
    }
    for (const link of focusLinks) {
      expectIncludes(
        home,
        `data-home-spotlight-link="${link.id}"`,
        `homepage spotlight link '${link.id}'`,
        homeFile,
        failures,
      );
      expectIncludes(
        home,
        `href="${withSitePrefix(link.href)}"`,
        `homepage spotlight href '${link.href}'`,
        homeFile,
        failures,
      );
    }
  } else {
    console.error("❌ Missing updates.spotlight data for homepage current focus");
    failures.count += 1;
  }
  // The homepage uses one consolidated focus section; a secondary focus block is not required.

  for (const key of ["abraham", "moshe"]) {
    expectIncludes(
      home,
      'href="' + withSitePrefix("/by-figure/" + key + "/") + '"',
      "homepage figure link '" + key + "'",
      homeFile,
      failures,
    );
  }
  expectIncludes(
    home,
    'href="' + withSitePrefix("/texts/") + '#catalog-traditions',
    "full small-apocrypha shelf link",
    homeFile,
    failures,
  );

  const featuredCount = (home.match(/data-home-featured="[^"]+"/g) || []).length;
  if (featuredCount !== 4) {
    console.error("❌ Expected four curated homepage works, found " + featuredCount);
    failures.count += 1;
  }

  const smallCount = (home.match(/data-home-small-apocrypha="[^"]+"/g) || []).length;
  if (smallCount !== 5) {
    console.error("❌ Expected five small apocrypha on the homepage, found " + smallCount);
    failures.count += 1;
  }

  const figureLinks = (home.match(new RegExp('href="' + sitePrefix + '/by-figure/', "g")) || []).length;
  if (figureLinks < 15) {
    console.error("❌ Expected all 15 figure links on the homepage, found " + figureLinks);
    failures.count += 1;
  }

  for (const obsolete of [
    "פתח דבר מן המקורות",
    "דברי פתיחה",
    "על הספרים והמסורות",
    'class="home-latest"',
    'class="home-navigation"',
    "לפי דמות",
    "לפי דמות וייחוס",
    'class="home-indexes"',
  ]) {
    if (home.includes(obsolete)) {
      console.error("❌ Homepage still contains obsolete introductory/navigation block: " + obsolete);
      failures.count += 1;
    }
  }
} catch (error) {
  console.error("❌ " + error.message);
  failures.count += 1;
}

// הספרייה הראשית חייבת להציג כל רשומת קטלוג פעם אחת בלבד, בשתי החטיבות הספרותיות.
try {
  const catalog = JSON.parse(fs.readFileSync("src/_data/sources-catalog.json", "utf8"));
  const shelves = JSON.parse(fs.readFileSync("src/_data/catalogShelves.json", "utf8"));
  const assigned = [...(shelves.books?.items || []), ...(shelves.traditions?.items || [])];
  const catalogIds = catalog.map((entry) => entry.id);
  const duplicates = assigned.filter((id, index) => assigned.indexOf(id) !== index);
  const missing = catalogIds.filter((id) => !assigned.includes(id));
  const extra = assigned.filter((id) => !catalogIds.includes(id));
  if (duplicates.length || missing.length || extra.length) {
    console.error("❌ Catalog shelf mapping mismatch", { duplicates, missing, extra });
    failures.count += 1;
  }

  const libraryFile = "_site/texts/index.html";
  const library = readBuiltFile(libraryFile);
  for (const marker of [
    "ספרים חיצוניים",
    "אפוקריפים קטנים, מדרשים ומסורות יהודיות ונוצריות",
    'class="library-primary-indexes"',
    "שתי דרכי העיון העיקריות",
    "לפי ייחוס",
    "לפי שפה",
    "מפתחות משלימים",
  ]) {
    expectIncludes(library, marker, "library catalogue element", libraryFile, failures);
  }

  for (const id of catalogIds) {
    const matches = library.match(new RegExp('data-catalog-id="' + id + '"', "g")) || [];
    if (matches.length !== 1) {
      console.error(`❌ Expected catalog entry '${id}' exactly once in ${libraryFile}, found ${matches.length}`);
      failures.count += 1;
    }
  }
  if (library.includes("חיצוניים לתורה") || library.includes("חיצוניים לנביאים") || library.includes("חיצוניים לכתובים")) {
    console.error("❌ Primary library still displays the old Bible-section hierarchy");
    failures.count += 1;
  }
} catch (error) {
  console.error(`❌ Library catalogue verification: ${error.message}`);
  failures.count += 1;
}

// מפתחות הסוגה והמסורת יוצרים עמודי עיון נפרדים ומקשרים אליהם מדף הספרייה ודף הבית.
try {
  const facetIndex = readBuiltFile("_site/by-type/index.html");
  expectIncludes(facetIndex, "לפי סוגה ומסורת", "facet index", "_site/by-type/index.html", failures);
  for (const id of ["visions-apocalypses", "testaments", "jewish-midrash", "christian-midrash", "islamic-tradition"]) {
    const facetFile = `_site/by-type/${id}/index.html`;
    const facetHtml = readBuiltFile(facetFile);
    if (!facetHtml) {
      console.error(`❌ Missing facet page: ${facetFile}`);
      failures.count += 1;
    }
  }
  const library = readBuiltFile("_site/texts/index.html");
  expectIncludes(library, 'href="/Source/by-type/"', "library genre/tradition entry", "_site/texts/index.html", failures);
} catch (error) {
  console.error(`❌ Facet index verification: ${error.message}`);
  failures.count += 1;
}

// כל תוכני העניינים הידניים במבואות חייבים להופיע לאחר גוף המאמר, לא בתוכו.
try {
  const customTocPages = [
    "hebrew/petirat-moshe-paris",
    "hebrew/maalat-moshe",
    "hebrew/sefer-eliyahu",
    "arabic/maase-yitzchak",
    "hebrew/midrash-yona-parma",
    "arabic/maase-yona",
    "arabic/sichat-moshe-arabic",
    "aramaic/sichat-moshe",
    "greek/apokalypsis-esdras",
    "slavic/apocalypse-abraham/d",
    "hebrew/sefer-zerubbabel",
    "arabic/shivhei-iyov",
    "hebrew/petirat-aharon-parma",
    "latin/tsavaat-moshe",
    "coptic/tsavaat-yaakov",
    "hebrew/petirat-moshe-parma",
    "latin/maasei-timotheos",
    "slavic/apocalypse-abraham/a",
    "greek/maale-yeshayahu",
    "slavic/apocalypse-abraham/b",
    "coptic/tsavaat-yitzchak",
    "arabic/maase-avraham-sara",
    "greek/midrash-iyov-hanotzri",
    "slavic/apocalypse-abraham/c",
    "hebrew/dibre-hayamim-moshe",
    "coptic/tsavaat-avraham",
    "greek/tsavaat-avraham",
    "greek/tsavaat-avraham/a",
    "greek/tsavaat-avraham/b",
    "armenian/vision-daniel-armenian",
    "aramaic/apoc-daniel-syriac",
    "greek/maase-shlomo-binyan-hamikdash",
  ];

  const comingSoonIds = new Set(
    JSON.parse(fs.readFileSync("src/_data/sources-catalog.json", "utf8"))
      .filter((entry) => entry.comingSoon)
      .map((entry) => entry.id),
  );

  for (const bookPath of customTocPages) {
    // A withdrawn work intentionally has no contents list while it is marked as in preparation.
    const bookId = bookPath.split("/").at(-1);
    if (comingSoonIds.has(bookId)) continue;

    const file = `_site/texts/${bookPath}/index.html`;
    const html = readBuiltFile(file);
    if (!html) {
      console.error(`❌ Missing custom-TOC book page: ${file}`);
      failures.count += 1;
      continue;
    }

    const articleEnd = html.indexOf("</article>");
    const tocBlock = html.indexOf('class="table-of-contents c-section-divider custom-table-of-contents"');
    const tocHeading = html.indexOf('id="table-of-contents"');
    const tocCount = (html.match(/id="table-of-contents"/g) || []).length;

    const tocEnd = tocBlock >= 0 ? html.indexOf("</div>", tocBlock) : -1;
    const tocHtml = tocBlock >= 0 && tocEnd > tocBlock ? html.slice(tocBlock, tocEnd) : "";
    const misplacedEditorialHeading =
      /<h[1-6]\\b[^>]*>\\s*(?:מקורות|ה?מאמר(?:ים)?|מהדורת|הערות|נספח|ביבליוגרפיה)/.test(tocHtml);

    if (
      articleEnd < 0 ||
      tocBlock < articleEnd ||
      tocHeading < articleEnd ||
      tocCount !== 1 ||
      tocEnd < 0 ||
      misplacedEditorialHeading
    ) {
      console.error(
        `❌ Custom table of contents for ${bookPath} is missing, duplicated, still inside the introduction, or includes following editorial sections`,
      );
      failures.count += 1;
    }
  }
} catch (error) {
  console.error(`❌ Custom table-of-contents verification: ${error.message}`);
  failures.count += 1;
}

// מפתח הייחוסים חייב להציג גם את הדמויות שכבר יש להן חיבורים פעילים.
try {
  const figureFile = "_site/by-figure/index.html";
  const figuresHtml = readBuiltFile(figureFile);
  for (const key of ["yitzchak", "yaakov", "eliyahu"]) {
    expectIncludes(
      figuresHtml,
      `data-figure-key="${key}"`,
      `published figure '${key}' in the index`,
      figureFile,
      failures,
    );
  }
  expectIncludes(
    figuresHtml,
    "בהכנה",
    "preparation status in the figure index",
    figureFile,
    failures,
  );
} catch (error) {
  console.error("❌ " + error.message);
  failures.count += 1;
}

// שני מיוני הספרייה הראשיים — ייחוס ושפה — חייבים להיות נגישים מן התפריט ומדף הספרייה.
try {
  const homeFile = "_site/index.html";
  const home = readBuiltFile(homeFile);
  for (const path of ["/by-figure/", "/by-language/"]) {
    expectIncludes(
      home,
      `href="${withSitePrefix(path)}"`,
      `primary library index link '${path}'`,
      homeFile,
      failures,
    );
  }

  const libraryFile = "_site/texts/index.html";
  const library = readBuiltFile(libraryFile);
  const mainNav = library.match(/<nav id="mainNav"[\s\S]*?<\/nav>/)?.[0] || "";
  for (const path of ["/by-figure/", "/by-language/"]) {
    expectIncludes(mainNav, `href="${withSitePrefix(path)}"`, `main menu index '${path}'`, libraryFile, failures);
  }
  if (mainNav.includes("/by-section/")) {
    console.error("❌ Main library menu still exposes the old Bible-section hierarchy");
    failures.count += 1;
  }

  const languageIndexFile = "_site/by-language/index.html";
  const languageIndex = readBuiltFile(languageIndexFile);
  expectIncludes(languageIndex, "לפי שפה", "language index page", languageIndexFile, failures);
  expectIncludes(languageIndex, `href="${withSitePrefix("/texts/hebrew/")}"`, "Hebrew language link", languageIndexFile, failures);

  for (const [file, description] of [
    ["_site/by-figure/moshe/index.html", "attribution page"],
    ["_site/texts/arabic/index.html", "language page"],
    ["_site/by-section/torah/index.html", "supplementary Bible-section page"],
  ]) {
    const html = readBuiltFile(file);
    expectIncludes(html, 'data-catalog-shelf="books"', `${description}: external-books shelf`, file, failures);
    expectIncludes(html, 'data-catalog-shelf="traditions"', `${description}: small-apocrypha and traditions shelf`, file, failures);
  }
} catch (error) {
  console.error("❌ Primary library navigation verification: " + error.message);
  failures.count += 1;
}


// מאמרים: כל עמודי המדור מסומנים בניווט, וכל עמוד מאמר מופיע במפת האתר.
try {
  const articleRoot = "_site/articles";
  const articleFiles = [];
  const collectArticleFiles = (directory) => {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const fullPath = `${directory}/${entry.name}`;
      if (entry.isDirectory()) {
        collectArticleFiles(fullPath);
      } else if (entry.isFile() && entry.name === "index.html") {
        articleFiles.push(fullPath);
      }
    }
  };
  collectArticleFiles(articleRoot);

  if (articleFiles.length === 0) {
    throw new Error("No built article pages found");
  }

  const sitemapFile = "_site/sitemap.xml";
  const sitemap = readBuiltFile(sitemapFile);
  const sitemapLocations = [
    ...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g),
  ].map((match) => match[1]);
  if (new Set(sitemapLocations).size !== sitemapLocations.length) {
    console.error("❌ Sitemap contains duplicate URLs");
    failures.count += 1;
  }

  // Every published text Markdown page must be discoverable in the generated sitemap.
  // Keep this in sync with src/sitemap.njk: the "texts" tag is required, while
  // draft and comingSoon pages are intentionally excluded.
  const sitemapUrlSet = new Set(sitemapLocations);
  const sourceTextRoot = "src/texts";
  const sourceTextFiles = [];
  const collectSourceTextFiles = (directory) => {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const fullPath = `${directory}/${entry.name}`;
      if (entry.isDirectory()) {
        collectSourceTextFiles(fullPath);
      } else if (entry.isFile() && entry.name.endsWith(".md")) {
        sourceTextFiles.push(fullPath);
      }
    }
  };
  collectSourceTextFiles(sourceTextRoot);

  let publishedTextCount = 0;
  for (const file of sourceTextFiles) {
    const source = fs.readFileSync(file, "utf8");
    const frontmatterMatch = source.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
    if (!frontmatterMatch) continue;

    const data = yaml.load(frontmatterMatch[1]) || {};
    const tags = Array.isArray(data.tags) ? data.tags : [data.tags];
    const isPublishedText =
      tags.includes("texts") && !data.draft && !data.comingSoon;
    if (!isPublishedText) continue;

    publishedTextCount += 1;
    if (!data.permalink) {
      console.error(`❌ Published text page has no permalink: ${file}`);
      failures.count += 1;
      continue;
    }

    const expectedUrl = `${site.origin}${withSitePrefix(data.permalink)}`;
    if (!sitemapUrlSet.has(expectedUrl)) {
      console.error(
        `❌ Published text page is missing from sitemap: ${file} -> ${expectedUrl}`,
      );
      failures.count += 1;
    }
  }

  if (publishedTextCount === 0) {
    console.error("❌ No published text pages were found for sitemap verification");
    failures.count += 1;
  } else {
    console.log(
      `Sitemap coverage: ${publishedTextCount} published text pages checked.`,
    );
  }

  for (const file of articleFiles) {
    const html = readBuiltFile(file);
    const mainNav = html.match(/<nav id="mainNav"[\s\S]*?<\/nav>/)?.[0] || "";
    expectIncludes(
      mainNav,
      `href="${withSitePrefix("/articles/")}" aria-current="page"`,
      "current article section in main navigation",
      file,
      failures,
    );

    const route = file
      .slice("_site".length)
      .replace(/index\.html$/, "");
    const publicUrl = `${site.origin}${withSitePrefix(route)}`;
    expectIncludes(
      sitemap,
      `<loc>${publicUrl}</loc>`,
      "article URL in sitemap",
      sitemapFile,
      failures,
    );
  }

  const facets = JSON.parse(
    fs.readFileSync("src/_data/catalogFacets.json", "utf8"),
  );
  for (const route of [
    "/by-type/",
    ...facets.map((facet) => `/by-type/${facet.id}/`),
  ]) {
    const publicUrl = `${site.origin}${withSitePrefix(route)}`;
    expectIncludes(
      sitemap,
      `<loc>${publicUrl}</loc>`,
      `genre/tradition index URL '${route}' in sitemap`,
      sitemapFile,
      failures,
    );
  }
} catch (error) {
  console.error(`❌ Article navigation and sitemap verification: ${error.message}`);
  failures.count += 1;
}


 // מעשה יונה: הנוסח הנוכחי מחולק לשתים־עשרה פרשות קריאה.
 try {
   const yonaIndexFile = "_site/texts/arabic/maase-yona/index.html";
   const yonaIndex = readBuiltFile(yonaIndexFile);
   for (let i = 1; i <= 12; i++) {
     expectIncludes(yonaIndex, `href="${withSitePrefix(`/texts/arabic/maase-yona/page-${i}/`)}"`, `Maase Yona section ${i} in table of contents`, yonaIndexFile, failures);
     const chapterFile = `_site/texts/arabic/maase-yona/page-${i}/index.html`;
     if (!readBuiltFile(chapterFile)) { console.error(`❌ Missing Maase Yona reading section: ${chapterFile}`); failures.count += 1; }
   }
 } catch (error) { console.error(`❌ Maase Yona verification: ${error.message}`); failures.count += 1; }

if (failures.count > 0) {
  console.error(
    `\nRelease-content verification failed with ${failures.count} issue(s).`,
  );
  process.exit(1);
}

console.log("Release-content verification passed.");
