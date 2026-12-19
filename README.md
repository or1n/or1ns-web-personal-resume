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

### Screenshots

| Screenshot | File | What it shows |
| --- | --- | --- |
| 01-preview | `docs/screenshots/01-preview.png` | A4 preview |
| 02-content | `docs/screenshots/02-content.png` | Content editor |
| 99-light | `docs/screenshots/99-light.png` | Light theme |

Dark theme, transparent PNG, one isolated element, rounded corners, tight crop; one light-theme shot per repo.

![01-preview.png](docs/screenshots/01-preview.png)
![02-content.png](docs/screenshots/02-content.png)
![99-light.png](docs/screenshots/99-light.png)


<!-- showcase:end -->

Local web app for a Dutch (or English) CV: blocks you move around, A4 portrait or landscape, ATS-readable text and PDF.

- **Inhoud**: name, introduction, optional photo, personal details (each with a show toggle), languages, skill groups, strengths, and work, education, courses and personal items with dates.
- **Indeling**: rows and up to 4 columns per row, column widths. Drag blocks in the map or in the preview; drop on "Niet getoond" to hide one.
- **Stijl**: colours, fonts, sizes, heading weight, line height, margins, spacing, side panel, timeline and lifeline style, heading language.
- **Versies**: several CVs (for example one per vacancy), duplicate, rename, delete, JSON export and import.
- **Exporteer PDF**: the browser's print dialog, page size and margins set from the layout. Choose "Save as PDF", headers and footers off.
- **Tekstversie** and **ATS-weergave**: the CV as plain text or one column in reading order; the page also carries schema.org JSON-LD (`#ld` in `index.html`).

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
