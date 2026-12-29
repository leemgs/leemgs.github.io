<p align="center">
  <img src="assets/repo-logo.svg" alt="leemgs.github.io logo" width="100%">
</p>

# Geunsik Lim — Homepage

Personal profile, research and project hub, published as a static GitHub Pages site.

- [Homepage / profile](https://leemgs.github.io/)
- [Yearly goals](https://leemgs.github.io/plan.html)
- [Published projects](https://leemgs.github.io/github-projects/)
- [Software trends](https://leemgs.github.io/swtrends/)

## Repository layout

| Path | Purpose |
| --- | --- |
| `docs/index.html`, `docs/profile/` | Profile and résumé |
| `docs/about-me/` | About-me pages and editor |
| `docs/plan.html` | Yearly goals |
| `docs/swtrends/` | Software trends and historical archive |
| `docs/assets/`, `docs/style*.css` | Shared styles, site theme and author chart |
| `docs/github-projects.html`, `docs/github-projects.json` | Generated published-projects listing |
| `scripts/generate-github-projects.mjs` | GitHub API project-list generator |
| `.github/workflows/update-github-projects.yml` | Scheduled list maintenance |

## Preview locally

No build or package installation is required for the static pages.

```sh
python3 -m http.server 8000 --directory docs
```

Open http://localhost:8000/. Some external API calls and links require network access.

## Refresh the project list

The Node.js 18+ generator lists public, non-fork, non-archived repositories
that have Pages enabled and a top-level `docs/` directory, excluding this
homepage repository. The workflow uses Node.js 20 and runs twice daily
(09:00 and 21:00 KST), or manually from Actions. The optional
`GH_TOKEN`/`GITHUB_TOKEN` raises API rate limits. Never commit a token.

```sh
node scripts/generate-github-projects.mjs
```

Unchanged project data does not rewrite the JSON file. Review the diff before
committing changes. The standalone listing can use a limited live API fallback
when the generated JSON is unavailable.

## Checks

```sh
node --check scripts/generate-github-projects.mjs
node --test scripts/generate-github-projects.test.mjs scripts/site-theme.test.mjs
```

See [website references](github-websites.md) for related sites and templates.
