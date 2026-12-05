# אפוקריפה

בית המדרש הווירטואלי לכתבים גנוזים: ספרייה עברית של ספרים חיצוניים, חזיונות ומסורות קדומות שנשתמרו בלשונות שונות ובכתבי־יד. החותם היווני ΛΟΓΙΑ ("אמרות") נשמר כסמל האתר.

- **אתר חי:** https://logos-alex.github.io/Source/
- **מסמכי הכוונה:** `docs/PROJECT-MANIFEST.md`

## מצב המאגר — 5 בדצמבר 2026

הקטלוג `src/_data/sources-catalog.json` כולל **55 רשומות** בשמונה מדפי לשון. מתוכן **32 מסומנות `comingSoon: false`** ו־**23 מסומנות `comingSoon: true`**. אלה נתוני הקטלוג; הם אינם תחליף לבדיקת שלמותו של כל נוסח או לאימות העדים והתרגום.

| לשון | מספר רשומות |
|---|---:|
| ארמית וסורית | 13 |
| ערבית | 14 |
| עברית | 13 |
| יוונית | 7 |
| לטינית | 4 |
| ארמנית | 2 |
| געז | 1 |
| סלאבית | 1 |
| **סה״כ** | **55** |

בקטלוג מוגדרות **11 רשומות עם `parallelLayout: true`**. בין החיבורים שנוספו או הורחבו בימים האחרונים: דברי הימים של משה, ספר זרובבל, מדרשי פטירת משה ואהרן, מדרש יונה — נוסח פרמה, מעשה יונה, צוואת משה, חטיבת חנוכה ומעשה מרים וישוע.

**הערת דיוק על דוחות התוכן:** הקובץ [`docs/content-status-he.md`](docs/content-status-he.md) טרם נוצר מחדש לאחר הרחבת הקטלוג. הוא עדיין מציג 36 רשומות ו־172 פרקים, ולכן אין להסתמך כרגע על מספרי הפרקים, ההערות והמילים שבו. יש להריץ `npm run report:content` ולעדכן את הדוח לפני שימוש במדדים האלה.

---

## מה מוכן עכשיו

### תשתית טכנית מלאה

- **מנוע אתר:** Eleventy 3.x (Nunjucks templates) — 16 בדיקות אימות אוטומטיות
- **קטלוג:** `src/_data/sources-catalog.json` עם 55 רשומות, 8 לשונות, 17 ערכי ייחוס ו־11 עם `parallelLayout: true`
- **תבניות Nunjucks:** `base.njk`, `text-page.njk`, `category-page.njk`, `content-page.njk`, `breadcrumbs.njk`, `disqus.njk`, `logo-mark.njk`
- **עיצוב:** CSS מלא עם CSS variables — RTL, מצב כהה/בהיר, מערכת מרחבית, z-index scale מסודר, תמיכה ב-`prefers-reduced-motion`
- **פונטים:** Self-hosted — Frank Ruhl Libre (300/400/700), Noto Serif Hebrew (300/400/700), EB Garamond (לוגו לטיני) — WOFF2, עם `unicode-range` לחלוקת טעינה
- **חיפוש:** Pagefind (סטטי) — אינדקס נבנה אוטומטית ב-`npm run build`
- **תגובות:** Disqus (lazy-loaded)
- **דפי תוכן:** אודות וצור קשר
- **נכסי מותג:** og-image, favicon (svg/ico/192/512), apple-touch-icon, manifest.json (PWA מלא)
- **תכונות UX:** header-search, footer-nav מעוצב, back-to-top, font-controls (A-/A/A+/A++), RSS feed, reading-progress bar, reading-mode, parallel-toggle

### סקריפטים

- **CI:** `npm run ci:verify` מריץ 16 בדיקות אימות (frontmatter, catalog, permalinks, built-links, placeholders, third-party-controls, ועוד)
- **יצירת פרקים:** `npm run new:chapter -- <lang>/<book> <pageNumber> "<title>" <source> <figure> [version]`
- **דוחות:** `npm run report:content` — דוח אוטומטי של מצב התוכן
- **מודולים משותפים:** `scripts/_lib/` (walk.mjs, frontmatter.mjs, catalog.mjs) — לשימוש בסקריפטים חדשים

---

## מה חסר

23 רשומות בקטלוג נמצאות בהכנה או בבדיקה מחודשת עם `comingSoon: true`. בנפרד מהקטלוג, תיקיית `docs/held-texts/` כוללת כרגע קובץ עבודה אחד בלבד — איגרות הורדוס ופילטוס. קובץ העבודה של השריד הסורי של הבשורה על פי יעקב ושל הקטע הסורי של בשורת תומא על הילדות אינם נמצאים כעת בתיקייה זו; הרישום הישן על אודותיהם אינו הוכחה שהקבצים עצמם נשמרו שם.

כדי להפוך חיבור לפעיל יש לעמוד קודם כל בתקן הבית — [`docs/STANDARD-2026-11.md`](docs/STANDARD-2026-11.md): הנוסח בשפת המקור ביד, השוואה של 5–7 נקודות ביקורת מילה מול מילה, ותיעוד הראיה. חיבור שאינו עומד בתקן אינו עולה, גם אם יש לו נוסח עברי שלם. ואז:

1. כתוב `index.md` עם מבוא לפי חמשת סעיפי התקן
2. צור קבצי `page-1.md`, `page-2.md`, … עם הפרקים
3. צור `main.json` עם `{"version": "main"}`
4. שנה `comingSoon: false` ב-`index.md` ובקטלוג, ושייך את החיבור לאחת משתי החטיבות ב-`src/_data/catalogShelves.json` (ספרים חיצוניים או אפוקריפים קטנים, מדרשים ומסורות). `bibleSections.json` משמש למפתחות עיון משלימים בלבד.
5. הרץ `npm run report:content` והוסף את הדוח המחודש לאותו קומיט
6. הרץ `npm run ci:verify` — כל 16 הבדיקות חייבות לעבור לפני דחיפה

---

## כיצד לתרום תוכן

### הוספת פרק חדש לחיבור קיים

```bash
npm run new:chapter -- <lang>/<book> <pageNumber> "<title>" <source> <figure> [version]
# Example:
npm run new:chapter -- aramaic/sichat-moshe 9 "פרק ט" aramaic moshe main
```

הסקריפט יוצר קובץ עם frontmatter תקין (`layout`, `title`, `book`, `source`, `figure`, `pageNumber`, `version`, `permalink`, `tags`).

### עריכת פרק קיים

1. פתח את הקובץ הרלוונטי ב-`src/texts/<lang>/<book>/page-N.md`
2. ערוך את הטקסט (markdown)
3. הוסף הערות שוליים ב-frontmatter תחת `notes:`
4. הרץ `npm run ci:verify` לפני commit
5. הרץ `npm run dev` לתצוגה מקומית

### מבנה frontmatter נדרש

```yaml
---
layout: text-page
title: "פרק א"
book: sichat-moshe
source: aramaic
figure: moshe
pageNumber: 1
version: main
permalink: /texts/aramaic/sichat-moshe/page-1/
tags:
  - texts
  - aramaic
  - moshe
description: "תיאור קצר של תוכן הפרק (מופיע ב־meta description ובתצוגת חיפוש)."
notes:
  - "**הערה 1** — ביאור מילולי."
  - '**הערה 2** — הקבלה לחז"ל.'
---
```

### הוספת חיבור חדש

1. צור תיקייה: `src/texts/<lang>/<book-id>/`
2. צור `index.md` עם מבוא מלא (300+ מילים) ו-`comingSoon: true` בעת ההכנה, `false` בעת השלמה
3. צור קבצי `page-1.md`, `page-2.md`, … עם הפרקים
4. צור `main.json` עם `{"version": "main"}`
5. הוסף רשומה ל-`src/_data/sources-catalog.json`:
   ```json
   {
     "id": "new-book-id",
     "title": "שם החיבור בעברית",
     "lang": "aramaic",
     "description": "תיאור קצר.",
     "figure": "moshe",
     "parallelLayout": false
   }
   ```
6. הרץ `npm run ci:verify` — אם עבר, החיבור מוכן.

### תצוגה מקבילית (מקור + תרגום)

חיבורים עם `parallelLayout: true` בקטלוג מציגים שתי עמודות. בכל פרק:

```markdown
#### מקור סורי

[טקסט המקור בתעתיק עברי]

### תרגום עברי

[תרגום עברי]
```

התבנית מפצלת אוטומטית על `### תרגום עברי` ומציגה את המקור מימין והתרגום משמאל.

---

## סטנדרטי תוכן

### מבוא (index.md)

מבוא איכותי כולל:

- **רקע היסטורי** — מתי, היכן, על־ידי מי נכתב החיבור (לפי המסורת או המחקר)
- **מקורות הנוסח** — כתבי־יד, מהדורות, תרגומים קודמים
- **מבנה החיבור** — חלוקה לפרקים, חלקים, נושאים מרכזיים
- **מעמד במסורת** — יחס חז"ל, הכנסייה, הקאנון
- **עקרונות התרגום** — מתי מילולי, מתי משוחרר, החלטות עריכה מרכזיות
- **מראי מקום** — לפחות 3־5 מקורות אקדמיים מרכזיים

אורך יעד: **300–600 מילים**.

### פרק (page-N.md)

פרק איכותי כולל:

- **נוסח המקור** (בחיבורי parallel) — בתעתיק עברי מדויק
- **תרגום עברי** — בלשון קלאסית מתונה, מילולי ככל האפשר
- **הערות שוליים** (`notes:` בפרונטמטר) — לפחות הערה אחת לכל פסוק/פסקה עם:
  - ביאור מילולי (מונחים זרים)
  - הקבלה למקרא
  - הקבלה לחז"ל / רמב"ם / רמב"ן
  - הקבלה בין־דתית (נצרות, אסלאם)
  - רקע היסטורי

אורך יעד: **300+ מילים לפרק** (למעט פרקים קצרים מטבעם, כמו קללות).

### תיאור (`description` בפרונטמטר)

תיאור קצר (עד 180 תווים) של תוכן הפרק. מופיע ב-meta description, בתצוגת חיפוש Pagefind, ובשיתוף חברתי. אם חסר — המערכת תשתמש בתיאור ברירת מחדל גנרי.

---

## טכנולוגיות

- **מנוע אתר:** Eleventy 3.x (Nunjucks templates)
- **עיצוב:** CSS עם CSS variables — RTL, מצב כהה/בהיר, מערכת מרחבית
- **פונטים:** Self-hosted — Frank Ruhl Libre (עברית, WOFF2) + Noto Serif Hebrew (גיבוי) + EB Garamond (לוגו לטיני)
- **חיפוש:** Pagefind (סטטי)
- **פריסה:** GitHub Pages דרך GitHub Actions
- **תגובות:** Disqus (lazy-loaded)

## הרצה מקומית

```bash
npm install
npm run dev        # שרת פיתוח ב-port 5000
npm run build      # בנייה מלאה + מיניפיקציה + Pagefind
npm run ci:verify  # כל 16 בדיקות האימות
```

## מבנה הפרויקט

```
src/
├── _data/              # קטלוגים (sources-catalog, figures, languages, updates)
├── _includes/          # תבניות Nunjucks
├── assets/             # פונטים, CSS, JS, תמונות
├── texts/              # כתבים לפי לשון הכתבים (8 שפות, 55 רשומות בקטלוג — 32 מסומנות כפעילות)
├── by-figure/          # כתבים לפי ייחוס (9 דמויות + חטיבת תלמידי ישוע)
├── about.njk, contact.njk
├── index.njk           # דף הבית
└── search.njk, updates.njk, sitemap.njk

scripts/
├── _lib/               # מודולים משותפים (walk, frontmatter, catalog)
├── verify-*.mjs        # 15 בדיקות אימות
├── ci-verify.mjs       # מריץ את כל הבדיקות
├── new-chapter.mjs     # יצירת פרק חדש
└── report-content-status.mjs  # דוח מצב תוכן

lib/
└── display-book-title.cjs  # פילטר כותרת תצוגה
```

## בדיקות איכות (CI)

הפרויקט כולל 16 בדיקות אימות אוטומטיות. בגיטהאב הן רצות בכל PR ובכל דחיפה ל-`main`, וצעד שנכשל מפרסם את שורות השגיאה כהערה ציבורית. במחשב המקומי הן רצות לפני כל דחיפה וחוסמות אותה בכשל — אם מפעילים את מנגנון ה-pre-push (פעם אחת בכל מכונה: `git config core.hooksPath .githooks`):

```bash
npm run ci:verify
```

בדיקות עיקריות:

- `verify-frontmatter` — סכמת פרונטמטר מלאה
- `verify-catalog-consistency` — התאמה בין קטלוג לפרונטמטר
- `verify-text-structure` — רצף מספור פרקים
- `verify-built-links` — קישורים פנימיים תקינים
- `verify-intro-navigation` — ניווט מבוא→פרק ראשון
- `verify-placeholders` — סמני TODO/FIXME
- `verify-third-party-controls` — תקינות אנליטיקס/Disqus/translate
- `verify-display-book-titles` — כותרות תצוגה עקביות

הערה: ה-CI בודק **עקביות מבנית** בלבד. הוא אינו בודק נוכחות תוכן טקסטואלי — לכן placeholder עם `comingSoon: true` עובר. לדוח אמיתי של מצב התוכן, הרץ `npm run report:content`. נאמנות התרגום למקור אינה נבדקת ב-CI — היא נבדקת ביד לפי תקן הבית.

## יצירת קשר

לשאלות, הצעות או תרומות תוכן — ראה עמוד [צור קשר](src/contact.njk) באתר, או פתח Issue ב-GitHub.
