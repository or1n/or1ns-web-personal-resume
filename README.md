# Resume Builder (or1ns-web-personal-resume)

**A Dutch or English CV builder with A4 layout and ATS-readable output**

<!-- shared:begin -->
> **How this is made.** I'm a software developer (or1n). I build and learn in the open and use AI coding assistants, mainly Claude (Anthropic), to draft, review and explain code. I design, test and decide every change myself. This is stated openly.
<!-- shared:end -->

<!-- showcase:begin -->

[![Open repo](https://img.shields.io/badge/Open%20repo-or1ns--web--personal--resume-2ea043?style=for-the-badge&logo=github)](https://github.com/or1n/or1ns-web-personal-resume)

**MSClassic:** [Hub (Wiki)](https://github.com/or1n/or1ns-web-msclassic-hub) · [Sin Builder](https://github.com/or1n/or1ns-web-msclassic-sin-builder) · [Scroll Lab](https://github.com/or1n/or1ns-web-msclassic-scroll-lab) · [Market](https://github.com/or1n/or1ns-web-msclassic-market) · [NX Portfolio](https://github.com/or1n/or1ns-web-msclassic-nx-portfolio) · [Chrome extension](https://github.com/or1n/or1ns-web-msclassic-market-chromium-extension) · [Tray](https://github.com/or1n/or1ns-web-msclassic-tray)  
**Personal:** [Planner](https://github.com/or1n/or1ns-web-personal-planner) · [Resume Builder](https://github.com/or1n/or1ns-web-personal-resume) · [Invoices](https://github.com/or1n/or1ns-web-personal-invoices) · [Expense Splitter](https://github.com/or1n/or1ns-web-personal-splitter) · [App Inventory](https://github.com/or1n/or1ns-web-personal-app-inventory) · [Tray](https://github.com/or1n/or1ns-web-personal-tray)  
**Monoframe:** [Monoframe site](https://github.com/or1n/or1ns-web-monoframe)  
**Shared base:** [Shared UI/UX library](https://github.com/or1n/or1ns-web-shared)

**Theme.** A flat, non-pixel theme with its own loading screen (percent, time left). The pixel-art style is only for the MapleStory Classic web apps, MWatch and the Chrome extension.

### How Resume Builder works

![How Resume Builder works](docs/diagrams/how-it-works.svg)

![Resume Builder with the example profile](docs/screenshots/00-app.png)

All screenshots use the built-in example profile "jane-doe": a made-up person, address and employers, with the layout of a real CV.

**Stack.** Front end: plain ES modules drawn with lit-html (Trusted Types and a strict CSP), flat non-pixel theme. Back end: the Personal suite server (Node 26, `node:http`) on port 8780, saving to local JSON files. The A4 layout and the ATS-readable text export are built in the browser.

**Coding methods.** Plain ES modules with lit-html under Trusted Types, print-to-PDF layout from the same data, one versioned JSON file per profile.

<!-- showcase:end -->

Local web app for a Dutch (or English) CV: blocks you move around, A4 portrait or landscape, ATS-readable text and PDF.

- **Inhoud**: name, introduction, optional photo, personal details (each with a show toggle), languages, skill groups, strengths, and work, education, courses and personal items with dates.
- **Indeling**: rows and up to 4 columns per row, column widths. Drag blocks in the map or in the preview; drop on "Niet getoond" to hide one.
- **Stijl**: colours, fonts, sizes, heading weight, line height, margins, spacing, side panel, timeline and lifeline style, heading language.
- **Versies**: several CVs (for example one per vacancy), duplicate, rename, delete, JSON export and import.
- **Exporteer PDF**: the browser's print dialog, page size and margins set from the layout. Choose "Save as PDF", headers and footers off.
- **Tekstversie** and **ATS-weergave**: the CV as plain text or one column in reading order; the page also carries schema.org JSON-LD (`#ld` in `index.html`).

## Screenshots

Dark theme, menu on the left, 1440 x 900. Demo profile jane-doe only; example email addresses are covered with black boxes.

Resume Builder: content and preview of the demo profile jane-doe (an invented CV; the example email address is boxed).

<img src="docs/screenshots/resume.png" width="900" alt="Resume Builder">

Wide screens: the same page at 1440 and 3840 wide.

<img src="docs/screenshots/resume-1440.png" width="900" alt="Resume Builder at 1440 wide">

<img src="docs/screenshots/resume-3840.png" width="900" alt="Resume Builder at 3840 wide">

## Features

### A4 preview
The CV as it prints: A4 portrait or landscape, with the same layout as the editor.

<img src="docs/screenshots/f1-preview.png" width="635" alt="A4 preview">

### Content
Name, introduction, optional photo and personal details (each with a show toggle), languages, skill groups, strengths, and work, education, courses and personal items with dates.

<img src="docs/screenshots/f2-content.png" width="434" alt="Content editor">

### Layout
Rows with up to 4 columns and adjustable column widths. Drag blocks in the map or in the preview, or drop one on "Niet getoond" to hide it.

<img src="docs/screenshots/f3-layout.png" width="460" alt="Layout map">

### Style
Colours, fonts, sizes, heading weight, margins, side panel and timeline style.

<img src="docs/screenshots/f4-style.png" width="460" alt="Style settings">

### Versions
Several CVs, for example one per vacancy: duplicate, rename, delete, JSON export and import.

<img src="docs/screenshots/f5-versions.png" width="460" alt="Versions">

### Profiles
Each profile has its own set of CVs. "main" is your own data; the profile picker in the top bar switches (`?profile=<name>`) and "+ Profile" makes a new one. The example profile "jane-doe" is created on first start so there is always something to look at.

### Export
PDF through the print dialog (page size and margins set from the layout), a plain text version, and an ATS view in reading order.

## How it works and how it is coded
- **The model repairs itself.** `js/model.mjs` holds the CV schema and `herstelCV`, which the server runs on every write, so an imported or old file is cleaned to the current shape instead of rejected.
- **Print-first rendering.** The preview and the PDF come from the same lit-html render; print CSS and the layout's page size do the export, no PDF library.
- **Fonts are stored with the app** (`fonts/`, SIL Open Font License), so the page makes no outside requests.
- **Safe writes.** `cv.json` is written atomically, one write at a time; each save sends the `saved` stamp it read and the server answers 409 if another tab saved first. A daily copy goes to `backups/cv-<day>.json` before the first change of the day; the optional server copy comes from `shared/node/userdir.mjs`.

## Run
`Start CV.cmd` starts the Personal suite (port 8780); open http://localhost:8780/resume/. Data lives in the user data folder (see `userDataDir` in `shared/node/userdir.mjs`), not in the repo.

## Test
`npm test` (`node --test tests/model.test.mjs`)

## Security
Shared guard first, writes need the `x-cv-app` header and a local Origin; static files come from a fixed allow-list.

## Your data and the example profile
A fresh clone needs no real data: the app opens the shipped example profile **jane-doe** (a made-up person with a full example CV). Your own data is saved outside this repository, in the Personal user data folder on your computer, and is never committed (`data/` is git-ignored; `tests/profile-guard.test.mjs` fails if a tracked file looks like saved profile data).


Language and theme: English and Dutch through the suite toggle; the shell strings come from `shared/js/i18n-shell.mjs`, the language and theme choice from `shared/js/suite-prefs.mjs` (suite defaults in `shared/js/suite-config.mjs`), the same mechanism as Monoframe.

Language: the page text is in `js/i18n-strings.mjs` (English and Dutch, one key per string) and drawn with `t("key")` on the shared i18n module; the language is the suite's (`suite_lang` cookie, set before first paint by `/shared/js/boot-prefs.js`). `tests/i18n.test.mjs` checks that every key exists in both languages with the same placeholders, that none is unused, and that no new hard-coded English appears in the templates (`tests/i18n-allowlist.json`, may only shrink). Your own data is never translated.
