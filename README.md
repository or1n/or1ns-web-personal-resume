# Resume Builder

**A Dutch or English CV with an A4 layout and ATS-readable output**

![Node 26](https://img.shields.io/badge/Node_26-5FA04E?style=flat-square&logo=nodedotjs&logoColor=white) ![lit-html](https://img.shields.io/badge/lit--html-324FFF?style=flat-square&logo=lit&logoColor=white) ![no build step](https://img.shields.io/badge/no_build_step-555555?style=flat-square) [![Apache 2.0](https://img.shields.io/badge/licence-Apache_2.0-blue?style=flat-square)](LICENSE)

[What it does](#what-it-does) · [Features](#features) · [How it is built](#how-it-is-built) · [Run](#run) · [Security](#security) · [Credits](#credits-and-licence)

<img src="docs/screenshots/resume.png" width="900" alt="Resume Builder">

## What it does

- Blocks you drag into rows and columns, portrait or landscape.
- Several versions, one per application.
- Export to PDF, plain text or a one-column ATS view.

Screenshots use the invented demo profile `jane-doe`; dark theme.

<details>
<summary><b>More screenshots (2)</b></summary>
<br>

Wide screens: the same page at 1440 and 3840 wide.

<img src="docs/screenshots/resume-1440.png" width="900" alt="Resume Builder">

<img src="docs/screenshots/resume-3840.png" width="900" alt="Resume Builder">

</details>

## Features

| Feature | What you get |
| --- | --- |
| **A4 preview** | The CV as it prints: A4 portrait or landscape, with the same layout as the editor. |
| **Content** | Name, introduction, optional photo and personal details (each with a show toggle), languages, skill groups, strengths, and work, education, courses and personal items with dates. |
| **Layout** | Rows with up to 4 columns and adjustable column widths. Drag blocks in the map or in the preview, or drop one on "Niet getoond" to hide it. |
| **Style** | Colours, fonts, sizes, heading weight, margins, side panel and timeline style. |
| **Versions** | Several CVs, for example one per vacancy: duplicate, rename, delete, JSON export and import. |
| **Profiles** | Each profile has its own set of CVs. "main" is your own data; the profile picker in the top bar switches (`?profile=<name>`) and "+ Profile" makes a new one. |
| **Export** | PDF through the print dialog (page size and margins set from the layout), a plain text version, and an ATS view in reading order. |

<details>
<summary><b>Feature screenshots (5)</b></summary>
<br>

**A4 preview**

<img src="docs/screenshots/f1-preview.png" width="900" alt="A4 preview">

**Content**

<img src="docs/screenshots/f2-content.png" width="900" alt="Content">

**Layout**

<img src="docs/screenshots/f3-layout.png" width="900" alt="Layout">

**Style**

<img src="docs/screenshots/f4-style.png" width="900" alt="Style">

**Versions**

<img src="docs/screenshots/f5-versions.png" width="900" alt="Versions">

</details>

## How it is built

<img src="docs/diagrams/how-it-works.svg" width="900" alt="How Resume Builder works">

| Layer | How |
| --- | --- |
| **Front end** | Plain ES modules drawn with lit-html; Trusted Types and a strict Content-Security-Policy; styling from the shared library only; flat theme, English and Dutch |
| **Back end** | Personal suite server on port 8780, plain `node:http`, no packages |
| **Data** | `cv.json` per profile, repaired to the current shape on every write; atomic, conflict-checked, with a daily backup |
| **Speed** | Fingerprinted files cached for a year, ETag revalidation (304), gzip and brotli |
| **Safety** | Shared server guard: security headers, cross-site write check, rate limit with timed blocks; fonts served locally, so the page makes no outside requests |
| **Quality** | `node:test` files next to the code; type check, lint, raw-HTML and secret scan before every release |

<details>
<summary><b>Coding notes</b></summary>
<br>

- **The model repairs itself.** `js/model.mjs` holds the CV schema and `herstelCV`, which the server runs on every write, so an imported or old file is cleaned to the current shape instead of rejected.
- **Print-first rendering.** The preview and the PDF come from the same lit-html render; print CSS and the layout's page size do the export, no PDF library.
- **Fonts are stored with the app** (`fonts/`, SIL Open Font License), so the page makes no outside requests.
- **Safe writes.** `cv.json` is written atomically, one write at a time; each save sends the `saved` stamp it read and the server answers 409 if another tab saved first. A daily copy goes to `backups/cv-<day>.json` before the first change of the day; the optional server copy comes from `shared/node/userdir.mjs`.

</details>

## Run

Needs Windows 11 or any OS with **Node 26**, inside the [web apps checkout](https://github.com/or1n/or1ns-web-apps) (it provides `shared/`).

Double-click `Start CV.cmd`, or start the Personal suite, then open `http://localhost:8780/resume/`:

```powershell
node personal/tray/server.mjs
```

## Security

Listens on this PC only; writes need the app's own header and a local Origin. Your CV is saved outside the repository.

Report a problem privately through this repository's GitHub security advisories.

## Related

**Personal suite:** [Planner](https://github.com/or1n/or1ns-web-personal-planner) · [Invoices](https://github.com/or1n/or1ns-web-personal-invoices) · [Expense Splitter](https://github.com/or1n/or1ns-web-personal-splitter) · [Home Inventory](https://github.com/or1n/or1ns-web-personal-home-inventory) · [App Inventory](https://github.com/or1n/or1ns-web-personal-app-inventory) · [Tray](https://github.com/or1n/or1ns-web-personal-tray)

[All repositories](https://github.com/or1n/or1ns-web-apps) · [Shared UI library](https://github.com/or1n/or1ns-web-shared)

## Credits and licence

Code and design by or1n, under the [Apache License 2.0](LICENSE) ([NOTICE](NOTICE)). Third-party material is listed in [CREDITS.md](CREDITS.md) and keeps its own terms.

<!-- shared:begin -->
> [!NOTE]
> **How this is made.** I'm a software developer (or1n). I build and learn in the open and use AI coding assistants, mainly Claude (Anthropic), to draft, review and explain code. I design, test and decide every change myself.
<!-- shared:end -->
