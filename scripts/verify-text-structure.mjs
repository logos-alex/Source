import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, dirname } from "node:path";

const ROOT = "src/texts";
const books = new Map();
const intros = new Set();
const errors = [];

function walk(dir) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) walk(full);
    else if (full.endsWith(".md")) checkFile(full, name);
  }
}

function getFrontmatter(content) {
  const m = content.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
  return m ? m[1] : null;
}

function readValue(frontmatter, key) {
  const m = frontmatter.match(new RegExp(`^${key}:\\s*(.+)$`, "m"));
  return m ? m[1].trim().replace(/^['"]|['"]$/g, "") : "";
}

function checkFile(file, base) {
  const fm = getFrontmatter(readFileSync(file, "utf8"));
  if (!fm) return;
  if (base === "index.md") {
    const book = readValue(fm, "book");
    if (book) intros.add(book);
    return;
  }
  if (!/^page-\d+\.md$/.test(base)) return;

  const book = readValue(fm, "book");
  const version = readValue(fm, "version") || "main";
  const n = Number(readValue(fm, "pageNumber"));
  if (!book || !Number.isInteger(n) || n <= 0) return;

  // Supplementary apparatus pages are linked from the introduction but are
  // not part of the numbered reading sequence. Do not let an appendix page
  // create artificial gaps in the main text's pageNumber sequence.
  if (readValue(fm, "appendix").toLowerCase() === "true") return;

  // For books with multiple versions (e.g. apocalypse-abraham), key by book+version+dir
  // so duplicate page numbers across versions are not flagged as duplicates.
  const key = `${book}__${version}__${dirname(file)}`;
  if (!books.has(key)) books.set(key, { book, version, pages: [] });
  const explicitReadingOrder = readValue(fm, "readingOrder");
  const readingOrder = explicitReadingOrder ? Number(explicitReadingOrder) : n;
  books.get(key).pages.push({ n, readingOrder, file });
}

walk(ROOT);

for (const [key, { book, version, pages }] of books.entries()) {
  pages.sort((a, b) => a.n - b.n);
  const seen = new Set();
  for (const p of pages) {
    if (seen.has(p.n)) {
      errors.push(
        `${book} (version=${version}): duplicate pageNumber ${p.n} (${p.file})`,
      );
    }
    seen.add(p.n);
  }

  for (let expected = 1; expected <= pages[pages.length - 1].n; expected++) {
    if (!seen.has(expected)) {
      errors.push(
        `${book} (version=${version}): missing pageNumber ${expected}`,
      );
    }
  }
  const orderSeen = new Map();
  for (const page of pages) {
    if (!Number.isInteger(page.readingOrder) || page.readingOrder <= 0) {
      errors.push(
        `${book} (version=${version}): invalid readingOrder ${page.readingOrder} (${page.file})`,
      );
      continue;
    }
    if (orderSeen.has(page.readingOrder)) {
      errors.push(
        `${book} (version=${version}): duplicate readingOrder ${page.readingOrder} (${orderSeen.get(page.readingOrder)} and ${page.file})`,
      );
    } else {
      orderSeen.set(page.readingOrder, page.file);
    }
  }

  for (let expected = 1; expected <= pages.length; expected++) {
    if (!orderSeen.has(expected)) {
      errors.push(
        `${book} (version=${version}): missing readingOrder ${expected}`,
      );
    }
  }

  if (!intros.has(book)) {
    errors.push(
      `${book}: missing index.md introduction with matching 'book' key`,
    );
  }
}

if (errors.length) {
  console.error("Text structure verification failed:\n");
  for (const e of errors) console.error(`- ${e}`);
  process.exit(1);
}

console.log("Text structure verification passed for all books.");
