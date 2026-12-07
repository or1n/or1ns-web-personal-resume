# CV builder

> **How this is made:** I am a software developer (or1n). I build and learn in the open, and I use Claude (Anthropic) as a coding assistant: for drafting, reviewing and explaining code. I write, test and decide on every change myself. This is stated openly, not hidden.

Local web app for a Dutch (or English) CV, built on the shared design in `web-apps/shared`.

- **Inhoud**: name, introduction, optional photo, personal details (each with a show toggle), languages, skill groups, strengths, and work, education, courses and personal items with dates.
- **Indeling**: rows and up to 4 columns per row, column widths, A4 portrait or landscape. Drag blocks in the map or straight in the preview; drop on "Niet getoond" to hide one.
- **Stijl**: colours (muted green by default), fonts, sizes, heading weight, line height, margins, spacing, line thickness, side panel, timeline style, lifeline style, heading language.
- **Versies**: several CVs (for example one per vacancy), duplicate, rename, delete, JSON export and import.
- **Exporteer PDF**: the browser's print dialog, with page size and margins set from the layout. Choose "Save as PDF", headers and footers off.
- **Tekstversie**: the CV as plain text in reading order, as an ATS or AI reads it; copy or download as `.txt`.
- **ATS-weergave**: shows every block in one column. The page also carries schema.org JSON-LD.

## Run

`Start CV.cmd` (or `node server.mjs`), then open http://localhost:8771. Data: `data/cv.json`, with a daily copy in `data/backups`.

## Test

`npm test`
