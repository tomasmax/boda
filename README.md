# Irlanda & Tomas: wedding site

Wedding website for Irlanda & Tomas: **26 June 2027**, Casa Miralles (Catalunya).

- **Live URL:** https://www.tomasmadariaga.com/boda/
- **Language:** the content is in Spanish (the couple's text lives in `src/content/`).

## What it is

A static site with:

- **Public page** (`/boda/`): one scrolling page with the sections (hero, countdown, venue, schedule, dress code, stays, transport, RSVP teaser, gifts, FAQ, contact).
- **RSVP** (`/boda/rsvp/?c=CODE`): each invitation has its own code. Guests confirm attendance, companions, menus, transport and a few details. Answers are saved in a Google Sheet by an Apps Script web app, which also sends a notification email.
- **Private weekend page**: not linked from anywhere. Its link appears only in the RSVP confirmation of invitations that include the weekend.
- **Privacy**: every page is `noindex, nofollow, noarchive`, including the 404 page.

## Stack

- [Astro 7](https://astro.build), static output, Content Collections with Zod schemas
- Native CSS with custom properties (no framework, no Tailwind)
- Vanilla TypeScript for the few client scripts (countdown, navigation, RSVP flow)
- Fonts self-hosted through Astro's font API (Fontsource)
- RSVP backend: Google Sheets + Google Apps Script (see `apps-script/README.md`, in Spanish)
- Hosting: GitHub Pages, deployed by GitHub Actions

## Project structure

```
.github/workflows/   deploy.yml (GitHub Pages) and ci.yml (pull requests)
apps-script/         Code.gs (RSVP backend), appsscript.json, test/ (local tests), README.md (setup, in Spanish)
docs/                design notes and the RSVP API contract (docs/rsvp-api.md)
public/              static files copied as they are: favicon.svg, og.jpg, robots.txt
references/          initial design and content (not published)
sheet-template/      CSV templates for the two Google Sheet tabs
src/
  assets/            images processed by astro:assets
  components/        page sections, RSVP app (components/rsvp/), icons
  content/           editable content (Markdown with YAML frontmatter)
  content.config.ts  content schemas (strict Zod schemas)
  layouts/Base.astro shared layout: meta tags, noindex, fonts, View Transitions
  lib/               RSVP API client and mock, ICS export, withBase() URL helper, date helpers
  pages/             public page, RSVP, 404, private weekend page
  scripts/           client-side TypeScript
  styles/            tokens.css (colours, type, spacing) and global.css
tests/               unit tests (Vitest)
```

## Editing the content

All the text is in `src/content/`, so no code changes are needed.

- `src/content/site/site.md`: names, date, venue and the RSVP deadline.
- `src/content/sections/*.md`: one file per section. The number in the file name only sorts the files; the order on the page is set in `src/pages/index.astro`.
- `src/content/private/fin-de-semana.md`: content of the private weekend page.

Each file starts with a comment explaining what can be edited. Structured data (schedule, FAQ, stays) goes in the frontmatter, between the `---` lines. Prose goes in the body.

The schemas are strict: a misspelt key or a wrong value fails the build, and the error names the entry and the field. Pending items are written as `TODO: ...`; in development the home page lists them.

To edit from GitHub, open the file and press the pencil icon. Committing to `main` deploys the site in about two minutes.

## Local development

Requirements: Node 22.23.4 or newer (CI uses Node 24) and npm.

```sh
npm ci
npm run dev        # http://localhost:4321
```

Without an RSVP API URL, `npm run dev` runs the RSVP against a local mock stored in `localStorage`. Test codes:

| Code     | Companions | Weekend | Notes                 |
| -------- | ---------- | ------- | --------------------- |
| `TEST01` | 0          | no      |                       |
| `TEST02` | 1          | yes     |                       |
| `TEST03` | 3          | no      |                       |
| `CLOSED` | 1          | no      | always after deadline |

Other codes return "not found". To use the mock in a build, set `PUBLIC_RSVP_MOCK=1`. Copy `.env.example` to `.env` to set the variables locally; `.env` is git-ignored.

## Scripts

| Script                 | What it does                                                        |
| ---------------------- | ------------------------------------------------------------------- |
| `npm run dev`          | Development server                                                  |
| `npm run build`        | Type check (`astro check`) and production build into `dist/`        |
| `npm run preview`      | Serves `dist/` locally                                              |
| `npm run check`        | Type check of Astro, TypeScript and content (`astro check`)         |
| `npm run lint`         | ESLint (TypeScript, Astro)                                          |
| `npm run format`       | Prettier, writes changes                                            |
| `npm run format:check` | Prettier, only reports                                              |
| `npm test`             | Vitest unit tests, then the Apps Script tests (`apps-script/test/`) |

## Continuous integration

`.github/workflows/ci.yml` runs on every pull request and on manual dispatch: `npm ci`, then typecheck, lint, format check, tests and build, as separate steps. It deploys nothing.

## Deployment

`.github/workflows/deploy.yml` runs on every push to `main` (and on manual dispatch): it builds with `withastro/action` and publishes with `actions/deploy-pages`.

One-time repository setup: Settings → Pages → Source: **GitHub Actions**.

Repository variables (Settings → Secrets and variables → Actions → Variables). All are optional; an empty value falls back to the default in `astro.config.mjs`.

| Variable              | Default                          | Purpose                                                                                            |
| --------------------- | -------------------------------- | -------------------------------------------------------------------------------------------------- |
| `PUBLIC_RSVP_API_URL` | (empty)                          | URL of the Apps Script web app. Empty: `/rsvp` shows "Muy pronto" and the workflow adds a warning. |
| `SITE_URL`            | `https://www.tomasmadariaga.com` | Origin used for absolute URLs (Open Graph image, page URLs).                                       |
| `BASE_PATH`           | `/boda`                          | Path where the site lives.                                                                         |

`PUBLIC_*` variables are inlined when the site is built. If you change `PUBLIC_RSVP_API_URL`, run the workflow again.

## RSVP backend

The Google Sheet and the Apps Script web app are described in [`apps-script/README.md`](apps-script/README.md) (in Spanish, written for the couple). The request and response contract is in [`docs/rsvp-api.md`](docs/rsvp-api.md).

## Moving the site to its own subdomain

Target: `https://boda.irlanda.tomasmadariaga.com/`, served from the root of that subdomain.

1. DNS for `tomasmadariaga.com`: add `CNAME boda.irlanda → tomasmax.github.io`.
2. Repository variables: `SITE_URL=https://boda.irlanda.tomasmadariaga.com` and `BASE_PATH=/`.
3. Add `public/CNAME` with one line, the bare host name: `boda.irlanda.tomasmadariaga.com`. It is not in the repository on purpose, because GitHub Pages reads it as the custom domain of the site it belongs to. Without this file, the next Actions deploy can reset the custom domain.
4. Settings → Pages → Custom domain: `boda.irlanda.tomasmadariaga.com`. When the DNS check passes, enable **Enforce HTTPS** (it can take up to 24 hours).
5. Run the deploy workflow again so the build uses the new values.

## Privacy

- `noindex, nofollow, noarchive` is set on every page with a meta tag. That is the real protection: crawlers that are blocked from a page never see the tag, so `robots.txt` (`Disallow: /`) is only a courtesy. It is also only read at the domain root, so at `/boda/` crawlers ignore it.
- No guest data is stored in the repository. Responses live in the Google Sheet.
- Notification recipients are stored in the Apps Script **Script Properties** (`NOTIFY_TO`), never in the code or the workflow.
- The weekend details and gift account details are in the repository's Markdown, as decided. They are not linked from the public pages except where noted above.
