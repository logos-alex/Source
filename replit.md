# אפוקריפא — בית המדרש לספרים חיצוניים

## 📖 Project Overview

ספרייה עברית של ספרים חיצוניים, חזיונות ומסורות חוץ־תנ״כיות שנשתמרו בלשונות שונות ובכתבי־יד. האתר מציג תרגומים, נוסחים, מבואות וביאורים מתוך העדים והמהדורות ששרדו.

שני צירי המיון העיקריים: לפי ייחוס ולפי שפה. כל דף מיון מפריד בין שתי החטיבות הספרותיות: ספרים חיצוניים; אפוקריפים קטנים, מדרשים ומסורות יהודיות ונוצריות.

**Production:** https://logos-alex.github.io/Source/
**Repository:** GitHub (with GitHub Actions auto-deploy)

---

## 🏗️ Site Architecture

```
src/
├── _data/
│   ├── figures.json            # attribution keys → Hebrew labels
│   ├── languages.json          # language keys → Hebrew names
│   ├── sources-catalog.json    # Full catalog of books with metadata
│   ├── figureCatalogKeys.json  # List of active figure keys
│   ├── buildInfo.cjs           # Git commit/branch/date (auto at build time)
│   ├── site.json               # Site metadata (pathPrefix, origin, fonts, thirdParty)
│   └── updates.json            # Changelog entries for /updates/ page
├── _includes/
│   ├── base.njk                # Main layout (header, nav, footer, dark mode)
│   ├── text-page.njk           # Chapter display (reading progress, parallel layout, ToC, Disqus)
│   ├── book-index.njk          # Book listing (version groups)
│   ├── category-page.njk       # Book intro page (TOC, start-reading CTA, Disqus)
│   ├── content-page.njk        # Layout for standalone pages (about, methodology, etc.)
│   ├── breadcrumbs.njk         # Navigation path component
│   ├── disqus.njk              # Disqus comments (direct embed)
│   └── logo-mark.njk           # SVG logo mark
├── assets/
│   ├── style.css               # All styles (dark mode, mobile, print, RTL, tables)
│   ├── js/site.js              # Theme toggle, reading mode, parallel toggle, search, nav
│   ├── fonts/                  # Self-hosted: Frank Ruhl Libre, Noto Serif Hebrew, EB Garamond
│   ├── og-image.png            # Open Graph image (1200×630)
│   ├── favicon.svg / .ico / .png / apple-touch-icon
│   └── manifest.json           # PWA manifest
├── texts/
│   ├── hebrew/sefer-zerubbabel/        # 8 pages
│   ├── slavic/apocalypse-abraham/      # parent index + a/ (21 pages) + b/ (25 pages)
│   ├── aramaic/
│   │   ├── apoc-daniel-syriac/         # 32 pages (parallel Syriac+Hebrew)
│   │   ├── clementine-r1/              # 61 pages (parallel)
│   │   ├── clementine-r2/              # 76 pages (parallel)
│   │   ├── clementine-r3/              # 55 pages (parallel)
│   │   ├── clementine-r4/              # 3 pages (parallel)
│   │   ├── clementine-homilies/        # 23 pages (parallel)
│   │   ├── sichat-moshe/               # 8 pages (parallel)
│   │   ├── chazon-ezra-suri/           # 10 pages (parallel)
│   │   ├── enoch-qumran-aramaic/       # 8 pages
│   │   └── tsavaat-yeshua/             # index only (comingSoon)
│   ├── arabic/
│   │   ├── ketav-almagal/              # 34 pages
│   │   ├── ketav-almagal-nusach-b/     # 24 pages
│   │   ├── chazon-kifa-laklemis/       # 57 pages
│   │   ├── glia-de-klemis/             # 16 pages
│   │   ├── chazon-daniel-aravi/        # 7 pages
│   │   └── chazon-daniel-kopti/        # 8 pages
│   ├── greek/
│   │   ├── apokalypsis-esdras/         # 7 pages
│   │   ├── maale-yeshayahu/            # 7 pages
│   │   ├── sefer-hanoch-a/             # 10 pages
│   │   └── clementine-homilies-greek/  # 105 pages
│   ├── armenian/
│   │   ├── vision-daniel-armenian/     # 5 pages
│   │   └── vision-enoch-righteous-armenian/ # 8 pages
│   ├── geez/clementos/                # 9 pages
│   └── latin/
│       ├── chazon-ezra-sofer/         # 8 pages
│       ├── maasei-timotheos/          # 8 pages
│       └── klalot-hashvatim/          # 14 pages
├── by-figure/                 # Attribution index pages (abraham, daniel, enoch, ezra, isaiah, zerubbabel, talmidei-yeshua)
├── scripts/                   # CI/verify scripts (16 verifiers)
├── index.njk                  # Homepage
├── texts.njk                  # Library catalogue (literary shelves + attribution/language indexes)
├── by-figure.njk (מפתח לפי ייחוס)              # Attribution collection pages (pagination)
├── search.njk                 # Pagefind search page
├── updates.njk                # Updates/changelog page
├── updates-feed.njk           # RSS feed (/updates/feed.xml)
├── sitemap.njk                # XML sitemap (717 URLs)
├── about.njk                  # About page
├── methodology.njk            # Translation methodology
├── contact.njk                # Contact page
├── 404.md                     # Error page
├── robots.txt                 # Robots
└── _redirects                 # Netlify-style redirects (sitemap, RSS content-type)
```

---

## 🔧 Key Technologies

- **Generator:** Eleventy 3.1.6
- **Template Language:** Nunjucks (`markdownTemplateEngine: "njk"`, `htmlTemplateEngine: "njk"`)
- **Styling:** CSS with CSS variables (RTL, dark mode, print, WCAG AA contrast)
- **Fonts:** Self-hosted Frank Ruhl Libre (Hebrew) + EB Garamond (Latin display) + Noto Serif Hebrew (fallback)
- **pathPrefix:** `/Source/` (set in site.json, used in .eleventy.js)
- **Search:** Pagefind (runs after build, indexes 661 pages, 49,215 words)
- **Comments:** Disqus (direct embed, hebrew-aramaic-sources)
- **Analytics:** Google Analytics + Microsoft Clarity (direct load)
- **Translate:** Google Translate (button-triggered)
- **Deploy:** GitHub Actions → GitHub Pages

---

## ⚙️ Custom Filters in .eleventy.js

| Filter                                           | Purpose                                                                                          |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------ |
| `renderMarkdownInline(text)`                     | Processes `**bold**`, `*italic*`, `` `code` ``, `---`→`<hr>`, `[text](url)` for YAML note fields |
| `renderNoteRefs(html)`                           | Renders inline markdown + converts `[N]` → `<sup>` footnote refs                                 |
| `findIndexByUrl(items, url)`                     | Finds index of current page in array                                                             |
| `findCollectionItemByUrl(items, url)`            | Finds collection item by URL                                                                     |
| `displayBookTitle(item)`                         | Human-readable book title                                                                        |
| `bookPages(items, url, book, includeIndex=true)` | Pages in same book, sorted by pageNumber                                                         |
| `toHebrewNumeral(num)`                           | Converts number to Hebrew letters (א, ב, ...)                                                    |
| `usesHebrewChapterTitles(book)`                  | Whether book uses parallel layout (from catalog)                                                 |
| `chapterDisplayTitle(item, book)`                | Human-readable chapter title for nav                                                             |
| `normalizeBookTitle(value)`                      | Cleans up book titles for display                                                                |

---

## 📊 Content Statistics (current)

- **Total HTML pages built:** 720
- **Sitemap URLs:** 717
- **Pagefind indexed pages:** 661 (49,215 words)
- **Catalog records:** 55 (32 published, 23 in preparation; README snapshot of December 5, 2026)
- **Source languages:** Hebrew, Slavic, Aramaic, Arabic, Greek, Armenian, Geez, Latin
- **Attribution categories:** 7 (Abraham, Daniel, Enoch, Ezra, Isaiah, Zerubbabel, Talmidei Yeshua)
- **CI verification scripts:** 16 (all pass)

**מקור נתונים מומלץ:** `docs/content-status-he.md` (נוצר ע״י `npm run report:content`)

---

## 🎨 Color Scheme

### Light Mode (Default)

- Background: `#FAF6EE` (Warm ivory)
- Text: `#1C1813` (Deep ink)
- Accent: `#7C6233` (Antique bronze — WCAG AA compliant)
- Accent 2: `#A85C3C` (Faded terracotta)
- Border: `#D8C9A8` (Soft gold)

### Dark Mode

- Background: `#100D09` (Deep midnight)
- Text: `#EFE7D5` (Warm cream)
- Accent: `#C9A35D` (Antique gold)
- Accent 2: `#D88B5F` (Warm terracotta)

---

## 🚀 Deployment

**GitHub Actions auto-deploy on push to main:**

```bash
git add .
git commit -m "..."
git push origin main
```

Build command: `npm run build`
Output dir: `_site/`

**Important:** `_site/` ו-`node_modules/` הן תוצרי build; לא עורכים אותן ידנית.

---

## 📝 Content Guidelines

**חובה לקרוא לפני כל עבודה על תוכן:** `docs/PROJECT-MANIFEST.md` ואת `docs/content-guidelines-he.md`. המסמך השני הוא המקור המחייב והמפורט לקו העריכה; אין להסתפק בתקציר זה.

- Present the works respectfully as ancient writings and extra-biblical traditions attributed to biblical figures and preserved through different witnesses and languages. Do not adopt a skeptical framing that treats the denial of attribution as the starting point.
- Mention clear editing, adaptation, liturgical framing, and later Christian or other additions honestly, without dismissing older traditions preserved within the work.
- Connect texts to Scripture, Second Temple literature, Talmud, midrash, piyyut, Kabbalah, and Jewish commentary where grounded. A parallel does not by itself prove direct borrowing; distinguish shared tradition from demonstrable dependence.
- Every introduction should explain the work's contents, its witnesses/languages/collections/editions, and its echoes in the Jewish bookshelf.
- State the actual textual basis; mark lacunae, truncations, supplements, and significant variants. Never invent manuscript facts or transmission routes.
- Write dignified, clear Hebrew close to the beit-midrash tradition. Remove production notes such as OCR, anonymous scans, UI instructions, and template residue from published content.
- Prefer manuscripts, printed witnesses, text editions, and reliable translations in source lists; avoid bloated bibliographies.
- Never rewrite or fabricate source text. Preserve source-language distinctions and record editorial changes.

## 🔍 npm Scripts

| Script                      | Purpose                                           |
| --------------------------- | ------------------------------------------------- |
| `npm run dev`               | Dev server on port 5000                           |
| `npm run build`             | Full build (Eleventy + Pagefind)                  |
| `npm run ci:verify`         | Run all 16 verify scripts + build + Pagefind      |
| `npm run check:frontmatter` | Verify frontmatter completeness (including tags)  |
| `npm run check:pathprefix`  | Verify path prefix in built HTML                  |
| `npm run check:catalog`     | Verify catalog consistency                        |
| `npm run check:built-links` | Verify all internal links resolve                 |
| `npm run check:third-party` | Verify third-party service controls               |
| `npm run new:chapter`       | Helper to create a new chapter file               |
| `npm run report:content`    | Content status report → docs/content-status-he.md |

---

**Last Updated:** December 5, 2026
**Status:** Snapshot from December 5, 2026. For current catalog counts and project status, defer to `README.md`; rerun `npm run ci:verify` before making claims about CI or the generated sitemap.
