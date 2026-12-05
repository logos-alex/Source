import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const TEXTS_ROOT = "src/texts";
const BY_FIGURE_ROOT = "src/by-figure";
const CATALOG = JSON.parse(
  readFileSync("src/_data/sources-catalog.json", "utf8"),
);
const FIGURES = JSON.parse(readFileSync("src/_data/figures.json", "utf8"));
const FIGURE_CATALOG_KEYS = JSON.parse(
  readFileSync("src/_data/figureCatalogKeys.json", "utf8"),
);

// Bible-section indexes remain supplementary. They no longer define
// the primary public catalogue or determine whether a work is discoverable.
let BIBLE_SECTION_KEYS = new Set();
let SECTIONED_BOOK_IDS = new Set();
try {
  const bibleSections = JSON.parse(
    readFileSync("src/_data/bibleSections.json", "utf8"),
  );
  if (bibleSections && bibleSections.sections) {
    BIBLE_SECTION_KEYS = new Set(Object.keys(bibleSections.sections));
    SECTIONED_BOOK_IDS = new Set(
      Object.values(bibleSections.sections).flatMap((section) => section.books || []),
    );
  }
} catch (e) {
  // Supplementary Bible-section indexes are optional.
}

const KNOWN_BOOK_IDS = new Set(CATALOG.map((entry) => entry.id));
const BOOK_BY_ID = new Map(CATALOG.map((entry) => [entry.id, entry]));
const ACTIVE_FIGURE_KEYS = new Set(FIGURE_CATALOG_KEYS);
const usedFigures = new Map();
const errors = [];

// The two literary shelves are the canonical catalogue assignment: every
// catalogue record must occur exactly once, regardless of its biblical links.
const CATALOG_SHELVES = JSON.parse(
  readFileSync("src/_data/catalogShelves.json", "utf8"),
);
const PRIMARY_SHELF_IDS = [
  ...(CATALOG_SHELVES.books?.items || []),
  ...(CATALOG_SHELVES.traditions?.items || []),
];
const duplicateShelfIds = PRIMARY_SHELF_IDS.filter(
  (id, index) => PRIMARY_SHELF_IDS.indexOf(id) !== index,
);
const missingShelfIds = [...KNOWN_BOOK_IDS].filter((id) => !PRIMARY_SHELF_IDS.includes(id));
const unknownShelfIds = PRIMARY_SHELF_IDS.filter((id) => !KNOWN_BOOK_IDS.has(id));
if (duplicateShelfIds.length || missingShelfIds.length || unknownShelfIds.length) {
  errors.push(
    `src/_data/catalogShelves.json: primary shelf assignment mismatch — duplicates: [${duplicateShelfIds.join(", ")}]; missing: [${missingShelfIds.join(", ")}]; unknown: [${unknownShelfIds.join(", ")}]`,
  );
}
for (const bookId of SECTIONED_BOOK_IDS) {
  if (!KNOWN_BOOK_IDS.has(bookId)) {
    errors.push(
      `src/_data/bibleSections.json: unknown book '${bookId}' in a supplementary section`,
    );
  }
}

function walk(dir) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) walk(full);
    else if (full.endsWith(".md")) check(full);
  }
}

function getFrontmatter(content) {
  // CRLF-safe: accept both \n and \r\n line endings.
  const m = content.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
  return m ? m[1] : null;
}

function readKey(frontmatter, key) {
  const m = frontmatter.match(new RegExp(`^${key}:\\s*(.+?)\\s*$`, "m"));
  return m ? m[1].replace(/^['"]|['"]$/g, "") : "";
}

function noteUsedFigure(figure, file) {
  if (!figure) return;
  const files = usedFigures.get(figure) ?? [];
  files.push(file);
  usedFigures.set(figure, files);
}

function check(file) {
  const content = readFileSync(file, "utf8");
  const fm = getFrontmatter(content);
  if (!fm) return;

  const book = readKey(fm, "book");
  const version = readKey(fm, "version");
  const figure = readKey(fm, "figure");

  noteUsedFigure(figure, file);

  if (book && !KNOWN_BOOK_IDS.has(book)) {
    errors.push(
      `${file}: unknown book '${book}' (not found in sources-catalog.json)`,
    );
  }

  // Verify that the catalog figure matches the frontmatter figure (if catalog declares one).
  if (book && BOOK_BY_ID.has(book)) {
    const entry = BOOK_BY_ID.get(book);
    if (entry.figure && figure && entry.figure !== figure) {
      errors.push(
        `${file}: figure mismatch — frontmatter has '${figure}' but catalog declares '${entry.figure}' for book '${book}'`,
      );
    }
  }
}

walk(TEXTS_ROOT);

for (const [figure, files] of usedFigures) {
  if (!(figure in FIGURES)) {
    errors.push(
      `${files[0]}: unknown figure '${figure}' (not found in src/_data/figures.json)`,
    );
  }

  const manualPagePath = join(BY_FIGURE_ROOT, figure, "index.md");
  const hasManualPage = existsSync(manualPagePath);
  const hasDynamicPage =
    ACTIVE_FIGURE_KEYS.has(figure) || BIBLE_SECTION_KEYS.has(figure);

  if (!hasDynamicPage && !hasManualPage) {
    errors.push(
      `${files[0]}: figure '${figure}' is used in content but has no active category page (add it to src/_data/figureCatalogKeys.json or create ${manualPagePath})`,
    );
  }
}

for (const figureKey of FIGURE_CATALOG_KEYS) {
  if (!(figureKey in FIGURES)) {
    errors.push(
      `src/_data/figureCatalogKeys.json: figure '${figureKey}' is missing from src/_data/figures.json`,
    );
  }
}

if (errors.length) {
  console.error("Catalog consistency verification failed:\n");
  for (const err of errors) console.error(`- ${err}`);
  process.exit(1);
}

console.log("Catalog consistency verification passed.");
