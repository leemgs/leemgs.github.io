# leemgs.github.io docs

> This folder **is the live GitHub Pages site** (profile, yearly goals, published-projects list and software-trend archive). This hub maps every page to the scripts, styles and data it loads, and shows how the one generated data file is refreshed.

Site: <https://leemgs.github.io/> · no build step (`python3 -m http.server 8000 --directory docs` to preview, per the root README).

## At a glance

| Item | Value | Source |
|---|---|---|
| HTML pages | **25** (13 swtrends legacy + 3 swtrends current + 9 others) | `find docs -name '*.html'` |
| Page groups | 5 — profile, goals, projects, software trends, redirect | table below |
| Shared JS | 4 — `site-theme.js`, `first-author-chart.js`, `record-overview.js`, `external-links.js` | `<script src>` in each page |
| Generated data | 1 file — `github-projects.json` (18 projects, generated 2027-01-01 19:16 UTC) | `count`, `generated_at` in the JSON |
| Refresh workflow | 1 — twice daily, 09:00 and 21:00 KST, plus manual run | `.github/workflows/update-github-projects.yml` |
| Trend diagrams | 13 years × (SVG + PNG) | `swtrends/assets/diagrams/` |

```mermaid
pie showData
    title "HTML pages by group (25)"
    "Software trends legacy archive" : 13
    "Software trends current (hub, 2026, 2027)" : 3
    "Profile and about-me (incl. editor)" : 4
    "Goals, projects, menu" : 3
    "Redirect and trends archive extra" : 2
```

> [!NOTE]
> "Redirect and trends archive extra" = `trends/index.html` (meta refresh to `/swtrends/`) and `swtrends/legacy/archive/it-trends-2025.html`. The 13 legacy pages are `swtrends/legacy/{2001,2008,2017…2025}/`, `legacy/index.html` and `legacy/archive/index.html`.

## Page map

| Page file | What it shows (from `<title>` / `<h1>`) | Loads |
|---|---|---|
| `index.html` | Profile & Resume | `site-theme`, `first-author-chart`, `record-overview`, `cv-section-map.css`, `external-links.js`, `/audio/my_photo01.wav` |
| `profile/index.html` | Profile & Resume (same layout as `index.html`) | same as `index.html` |
| `about-me/index.html` | Profile & Resume (about-me variant) | same set as `index.html` |
| `about-me/editor.html` | 프로필 HTML 편집기 — edits `docs/about-me/index.html` through the GitHub contents API | `site-theme`, `site-shell.css`, `external-links.js` |
| `plan.html` | 🎯 Yearly Goals & Roadmap | `record-overview`, `external-links.js` |
| `github-projects.html` | Published Projects | `github-projects.json` → fallback: live GitHub API |
| `menu.html` | Menu | `site-shell.css`, `external-links.js` |
| `swtrends/index.html` | Software Stack Trends · 2026 Verified & 2027 Outlook | `site-theme`, `swtrends/assets/trends.css` |
| `swtrends/2026/`, `swtrends/2027/` | Trends for 2026 · Verified / 2027 · Outlook | same as hub |
| `swtrends/legacy/index.html` | Legacy Trends Archive (2001–2025) | same as hub |
| `swtrends/legacy/<year>/` | Trends for 2001, 2008, 2017–2025 · Legacy Archive | same as hub |
| `swtrends/legacy/archive/` | Software Trends Forecast; 2025년도 IT 기술 트렌드 | inline only |
| `trends/index.html` | "Software Trends 페이지가 이동했습니다" → `/swtrends/` | meta refresh |

## Data flow

```mermaid
flowchart LR
    subgraph GH["⏰ GitHub Actions"]
        WF["update-github-projects.yml<br/>cron 00:00 and 12:00 UTC"]
        GEN["scripts/generate-github-projects.mjs<br/>Node 20"]
    end
    API[("GitHub REST API<br/>repos of leemgs")]
    JSON[("docs/github-projects.json")]
    WF --> GEN
    GEN -->|"list repos"| API
    GEN -->|"write only if changed"| JSON
    JSON --> GP["github-projects.html"]
    API -.->|"fallback if JSON missing"| GP

    subgraph SHARED["🎨 shared assets"]
        TH["site-theme.js / .css"]
        FA["first-author-chart.js"]
        RO["record-overview.js"]
        EL["external-links.js"]
    end
    TH --> PROF["index.html · profile/ · about-me/"]
    FA --> PROF
    RO --> PROF
    RO --> PLAN["plan.html"]
    EL --> PROF
    EL --> PLAN
    EL --> GP
    TH --> SW["swtrends/ pages"]
    ED["about-me/editor.html"] -->|"contents API, token typed per save"| PROF
```

The generator lists public, non-fork, non-archived repositories that have Pages enabled and a top-level `docs/` directory, excluding this repository (root README). The workflow commits `docs/github-projects.json` only when `git diff` shows a change.

## Feature cards

| | Feature | What it does | Source |
|---|---|---|---|
| 👤 | Profile & résumé | CV page with a section map, first-author chart and record overview figures | `index.html`, `assets/cv-section-map.css`, `first-author-chart.js`, `record-overview.js` |
| 🎯 | Yearly goals | Goals & roadmap page with a goal overview figure | `plan.html` (`#goal-overview`) |
| 📦 | Published projects | Cards for every leemgs repo that publishes Pages from `docs/`, newest first | `github-projects.html`, `github-projects.json` |
| 📈 | Software trends | Verified 2026, 2027 outlook, yearly timeline, 13-year stack diagrams, 6-layer stack map | `swtrends/index.html` section headings |
| 🗄️ | Legacy archive | Rebuilt trend pages for 2001, 2008 and 2017–2025 | `swtrends/legacy/` |
| ✏️ | In-browser editor | Edits `about-me/index.html` and saves via the GitHub API; the token field is cleared after saving | `about-me/editor.html` |
| 🌗 | Site theme | Shared theme script and stylesheet | `assets/site-theme.js`, `.css` |

> [!WARNING]
> The editor asks for a GitHub fine-grained token on each save and does not store it in the page. Never commit a token (root README).

## How to update

1. **Project list** — wait for the scheduled run, or run *Update published projects list* from the Actions tab.
2. Locally: `node scripts/generate-github-projects.mjs` (Node 18+; optional `GH_TOKEN` raises rate limits), then review the diff of `docs/github-projects.json` before committing.
3. **Profile / goals / trends** — edit the HTML under `docs/` directly (or use `about-me/editor.html` for the about-me page) and push to `main`.
4. Check the scripts: `node --check scripts/generate-github-projects.mjs` and `node --test scripts/generate-github-projects.test.mjs scripts/site-theme.test.mjs`.
5. Preview: `python3 -m http.server 8000 --directory docs` → <http://localhost:8000/>.

## Where to start

1. **Visitor** → `index.html` (profile) → `plan.html` → `github-projects.html`.
2. **Trend reader** → `swtrends/index.html` → a year page → `swtrends/legacy/` for history.
3. **Maintainer of the project list** → `.github/workflows/update-github-projects.yml` → `scripts/generate-github-projects.mjs`.
4. **Related sites and templates** → [github-websites.md](../github-websites.md).

## Folder tree

```text
docs/                         ← GitHub Pages root
├── README.md                 ← this hub
├── index.html                ← profile & résumé
├── profile/index.html        ← profile (same layout)
├── about-me/
│   ├── index.html            ← about-me profile
│   └── editor.html           ← in-browser HTML editor
├── plan.html                 ← yearly goals & roadmap
├── menu.html                 ← menu
├── github-projects.html      ← published projects (reads the JSON)
├── github-projects.json      ← generated by Actions
├── assets/                   ← site-theme, first-author-chart, record-overview, cv-section-map
├── external-links.js · site-shell.css · style.css · style-extension.css
├── audio/                    ← README.md + my_photo01.wav (audio player on profile pages)
├── swtrends/
│   ├── index.html · 2026/ · 2027/
│   ├── assets/               ← trends.css, matrix-2027.svg, diagrams/ (13 SVG + 13 PNG)
│   └── legacy/               ← index, 2001, 2008, 2017–2025, archive/
├── trends/index.html         ← redirect to /swtrends/
├── enfj-geunsiklim.pdf · favicon.ico · github-mark.svg
└── .nojekyll
```
