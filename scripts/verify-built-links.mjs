import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";

const SITE_ROOT = "_site";
const sitePrefix =
  JSON.parse(readFileSync("src/_data/site.json", "utf8")).pathPrefix || "/";
const errors = [];
const htmlFiles = [];

function walk(dir) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) walk(full);
    else if (full.endsWith(".html")) htmlFiles.push(full);
  }
}

function toFsPath(urlPath) {
  let clean = urlPath.split("#")[0].split("?")[0];
  if (sitePrefix !== "/" && clean.startsWith(sitePrefix)) {
    clean = clean.slice(sitePrefix.length - 1);
  }
  if (!clean || clean === "/") return join(SITE_ROOT, "index.html");

  const maybeFile = join(SITE_ROOT, clean.replace(/^\//, ""));
  if (existsSync(maybeFile) && statSync(maybeFile).isFile()) return maybeFile;

  const maybeIndex = join(SITE_ROOT, clean.replace(/^\//, ""), "index.html");
  if (existsSync(maybeIndex)) return maybeIndex;

  return null;
}

// Extract URLs from many attribute types, not just href/src.
// Covers: href, src, srcset (multiple URLs), link href, meta content (URLs only),
// form action, iframe src, image href (SVG), data-* that look like URLs.
const URL_ATTR_RE =
  /(?:href|src|action|poster|data-url|data-href|data-src)\s*=\s*"([^"]+)"/g;
const SRCSET_RE = /srcset\s*=\s*"([^"]+)"/g;
const META_URL_RE =
  /<meta[^>]+content\s*=\s*"((?:\/[^"]+"|https?:\/\/[^"]+))"/g;
const JSONLD_URL_RE = /"(?:url|@id|image|logo|sameAs)"\s*:\s*"([^"]+)"/g;
const HREF_FRAGMENT_RE = /href\s*=\s*"([^"]*#[^"]*)"/g;
const ID_ATTR_RE = /\bid\s*=\s*(["'])(.*?)\1/g;
const idCache = new Map();

function looksLikeInternal(url) {
  return url.startsWith("/") || url.startsWith(sitePrefix);
}


function idsIn(file) {
  if (idCache.has(file)) return idCache.get(file);
  const html = readFileSync(file, "utf8");
  const ids = new Set();
  let match;
  ID_ATTR_RE.lastIndex = 0;
  while ((match = ID_ATTR_RE.exec(html))) ids.add(match[2]);
  idCache.set(file, ids);
  return ids;
}

function resolveHrefFile(url, currentFile) {
  const pathPart = url.split("#")[0].split("?")[0];
  if (!pathPart) return currentFile;
  if (pathPart.startsWith("/")) return toFsPath(pathPart);

  const relativePath = join(dirname(currentFile), pathPart);
  if (existsSync(relativePath) && statSync(relativePath).isFile()) {
    return relativePath;
  }
  const relativeIndex = join(relativePath, "index.html");
  if (existsSync(relativeIndex)) return relativeIndex;
  return null;
}

function checkHrefFragments(file, html) {
  let match;
  HREF_FRAGMENT_RE.lastIndex = 0;
  while ((match = HREF_FRAGMENT_RE.exec(html))) {
    const url = match[1];
    if (
      !url ||
      /^(https?:)?\/\//.test(url) ||
      /^(mailto:|tel:|javascript:|data:)/.test(url)
    ) continue;

    const hashIndex = url.indexOf("#");
    const fragment = url.slice(hashIndex + 1).split("?")[0];
    if (!fragment) continue;

    const targetFile = resolveHrefFile(url, file);
    if (!targetFile || !targetFile.endsWith(".html")) continue;
    let decoded = fragment;
    try { decoded = decodeURIComponent(fragment); } catch (_) { /* keep original */ }

    if (!idsIn(targetFile).has(decoded)) {
      errors.push(
        `${file}: broken fragment '#${decoded}' in link '${url}' (target: ${targetFile})`,
      );
    }
  }
}

function check(file) {
  const html = readFileSync(file, "utf8");

  // A reading chapter with both a source heading and a Hebrew-translation
  // heading must be rendered by the parallel source/translation component.
  // This catches heading-level regressions after duplicate-title normalization.
  if (html.includes("data-pagefind-body")) {
    const hasSourceHeading =
      /<h[2-4][^>]*>מקור (?:ארמי|סורי|יווני|ערבי|לטיני|סלאבי|ארמני|געז|עברי)<\/h[2-4]>/.test(html);
    const hasTranslationHeading =
      /<h[2-4][^>]*>תרגום עברי<\/h[2-4]>/.test(html);
    if (hasSourceHeading && hasTranslationHeading && !html.includes("data-parallel-container")) {
      errors.push(`${file}: מקור ותרגום עברי קיימים, אך לא נבנתה תצוגה מקבילה`);
    }
  }

  // 0. Local anchor fragments — check that the target id exists.
  checkHrefFragments(file, html);

  // 1. Standard attributes (href, src, action, etc.)
  let m;
  URL_ATTR_RE.lastIndex = 0;
  while ((m = URL_ATTR_RE.exec(html))) {
    const url = m[1];
    if (!url) continue;
    if (
      /^(https?:)?\/\//.test(url) ||
      /^(mailto:|tel:|javascript:|data:)/.test(url)
    )
      continue;
    if (url.startsWith("#")) continue;
    // Ignore false-positive Hebrew/Aramaic text misparsed as URL
    if (!url.startsWith("/") && /[\u0590-\u05FF\u0600-\u06FF\s]/.test(url))
      continue;

    let fsPath = null;
    if (url.startsWith("/")) {
      fsPath = toFsPath(url);
    } else {
      const rel = join(dirname(file), url.split("#")[0].split("?")[0]);
      if (existsSync(rel) && statSync(rel).isFile()) fsPath = rel;
      else {
        const relIndex = join(
          dirname(file),
          url.split("#")[0].split("?")[0],
          "index.html",
        );
        if (existsSync(relIndex)) fsPath = relIndex;
      }
    }
    if (!fsPath) {
      errors.push(`${file}: broken link/resource '${url}'`);
    }
  }

  // 2. srcset (responsive images) — comma-separated URL+descriptor pairs
  SRCSET_RE.lastIndex = 0;
  while ((m = SRCSET_RE.exec(html))) {
    const srcset = m[1];
    for (const entry of srcset.split(",")) {
      const url = entry.trim().split(/\s+/)[0];
      if (!url) continue;
      if (
        /^(https?:)?\/\//.test(url) ||
        /^(mailto:|tel:|javascript:|data:)/.test(url)
      )
        continue;
      if (!looksLikeInternal(url)) continue;
      const fsPath = toFsPath(url);
      if (!fsPath) {
        errors.push(`${file}: broken srcset URL '${url}'`);
      }
    }
  }

  // 3. meta content URLs (og:image, twitter:image, canonical)
  META_URL_RE.lastIndex = 0;
  while ((m = META_URL_RE.exec(html))) {
    const url = m[1];
    if (!looksLikeInternal(url)) continue;
    const fsPath = toFsPath(url);
    if (!fsPath) {
      errors.push(`${file}: broken meta URL '${url}'`);
    }
  }

  // 4. JSON-LD url/@id/image/logo/sameAs (only check internal)
  JSONLD_URL_RE.lastIndex = 0;
  while ((m = JSONLD_URL_RE.exec(html))) {
    const url = m[1];
    if (!looksLikeInternal(url)) continue;
    const fsPath = toFsPath(url);
    if (!fsPath) {
      errors.push(`${file}: broken JSON-LD URL '${url}'`);
    }
  }
}

walk(SITE_ROOT);
htmlFiles.forEach(check);

if (errors.length) {
  const shown = Math.min(errors.length, 120);
  console.error(
    `Built-link verification failed (${errors.length} issues, showing first ${shown}):\n`,
  );
  for (const err of errors.slice(0, shown)) console.error(`- ${err}`);
  if (errors.length > 120) console.error(`... and ${errors.length - 120} more`);
  process.exit(1);
}

console.log(
  `Built-link verification passed (${htmlFiles.length} HTML files scanned).`,
);
