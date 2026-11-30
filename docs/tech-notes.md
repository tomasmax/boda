# Tech notes: boda Irlanda & Tomas

> F0-A3 (fe-researcher, Haiku), researched 2026-11-29 against official docs. **VERIFY** means unconfirmed and needs a test. Sources at the end.

## 0. Versions

| Major | Latest (npm) | Node | Notes |
|---|---|---|---|
| Astro 5 | 5.18.2 | 18.20.8 / ^20.3 / >=22 | Fonts API experimental |
| Astro 6 | 6.4.8 | >=22.12 | Fonts API stable; `<ViewTransitions />` removed |
| Astro 7 | 7.4.13 | >=22.23.4 | current major; removes `TRANSITION_*` constants |

**Coordinator decision pending:** scaffold on **Astro 7** (current) unless the user objects. Everything below (`glob()`, `render()`, `ClientRouter`, `<Picture>`, `withastro/action@v6`) exists in 5/6/7.

## 1. Content Layer: `src/content.config.ts`
- Config lives at `src/content.config.ts`. Entries use `id`, not `slug`. Render with `render(entry)`, not `entry.render()`. Sort by an explicit `order` field, because collection order is not deterministic. [S1][S2]

```ts
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const timelineItem = z.object({
  time: z.string(),
  icon: z.enum(['llegada', 'ceremonia', 'banquete', 'fiesta']),
  title: z.string(),
  text: z.string().optional(),
});

const site = defineCollection({
  loader: glob({ base: './src/content/site', pattern: 'site.md' }),
  schema: z.object({
    coupleNames: z.string(),
    weddingDate: z.coerce.date(),
    rsvpDeadline: z.coerce.date(),          // "2027-04-30T23:59:00+02:00"
    place: z.string(),
    contactEmail: z.string(),               // not .email(): "TODO:" must pass
    contactPhone: z.string().optional(),
  }),
});

const sections = defineCollection({
  loader: glob({ base: './src/content/sections', pattern: '**/*.md' }),
  schema: z.object({
    order: z.number(),
    title: z.string(),
    align: z.enum(['left', 'center', 'right']).default('left'),
    timeline: z.array(timelineItem).default([]),
    faq: z.array(z.object({ question: z.string(), answer: z.string() })).default([]),
    stays: z.array(z.object({ name: z.string(), town: z.string(), distance: z.string().optional(),
      info: z.string().optional(), status: z.enum(['pending', 'ready']).default('pending') })).default([]),
    weather: z.object({ afternoon: z.string(), night: z.string() }).optional(),
    gift: z.object({ holder: z.string(), iban: z.string(), concept: z.string() }).partial().optional(),
  }),
});

export const collections = { site, sections };
```
Quote dates in YAML frontmatter.

```ts
import { getEntry, getCollection, render } from 'astro:content';
const siteEntry = await getEntry('site', 'site');
const list = (await getCollection('sections')).sort((a, b) => a.data.order - b.data.order);
const { Content } = await render(await getEntry('sections', '01-hero'));
```
- **Privacy:** everything in `src/content/` is public on GitHub, and that includes the private weekend page.

## 2. Images: `astro:assets`
- `<Picture>` outputs WebP by default; add AVIF explicitly (`formats={['avif','webp']}`). `widths` requires `sizes`. [S6]
- Hero LCP: `loading="eager" fetchpriority="high"` (or `priority`, available since 5.10). Decorative tape: `alt=""`.
- PNG alpha is kept for AVIF, WebP and PNG. **VERIFY** in the built output.

## 3. Fonts
- In Astro 6+, the Fonts API is stable [S7]. Config entries look like `{ provider: fontProviders.fontsource(), name, cssVariable, weights, styles, subsets: ['latin'] }`, plus `<Font cssVariable="--font-script" preload />` from `astro:assets`.
- The alternative is `@fontsource/*` packages, with per-subset CSS such as `@fontsource/pinyon-script/latin-400.css`. [S33]
- Preload only the hero script font. **VERIFY** that the script font has á é í ó ú ñ ¿ ¡.

## 4. View Transitions
- No ClientRouter: it broke the back button (URL changed, page did not). We use native cross-document view transitions instead: `@view-transition { navigation: auto; }` in Base.astro and `view-transition-name: couple-names` on the names.
- ClientRouter skips transition animations when reduced motion is on. Our own CSS animations still need `@media (prefers-reduced-motion: no-preference)`.
- Module scripts run once. Initialize in `astro:page-load` and clean up in `astro:before-swap`. Read `location.search` **inside** init.

```ts
let timer: number | undefined;
function init() {
  const root = document.querySelector<HTMLElement>('[data-countdown]');
  if (!root) return;
  const tick = () => { /* update DOM */ };
  tick(); timer = window.setInterval(tick, 60_000);
}
document.addEventListener('astro:page-load', init);
document.addEventListener('astro:before-swap', () => window.clearInterval(timer));
```

## 5. Deploy (GitHub Pages)
Settings → Pages → Source: **GitHub Actions**. [S11]

```yaml
name: Deploy to GitHub Pages
on: { push: { branches: [main] }, workflow_dispatch: {} }
permissions: { contents: read, pages: write, id-token: write }
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7      # VERIFY current major tags
      - uses: withastro/action@v6
        env:
          PUBLIC_RSVP_API_URL: ${{ vars.PUBLIC_RSVP_API_URL }}   # VERIFY passthrough
  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment: { name: github-pages, url: '${{ steps.deployment.outputs.page_url }}' }
    steps:
      - id: deployment
        uses: actions/deploy-pages@v5
```
- `astro.config.mjs`: `site` and `base` come from `SITE_URL` and `BASE_PATH` (repo variables), with defaults `https://www.tomasmadariaga.com` and `/boda`. Every internal URL goes through `withBase()` (`src/lib/url.ts`).
- `public/CNAME` is **not** in the repo while the site lives under `/boda`: a CNAME in a project repo claims the custom domain. It is required again when the site moves to `boda.irlanda.tomasmadariaga.com` (README). [S13]
- DNS: `CNAME boda.irlanda → tomasmax.github.io`. Then Custom domain → Enforce HTTPS, which can take up to 24h.
- `PUBLIC_` env vars are inlined at build time, so a changed URL needs a rebuild. [S31]

## 6. noindex
- `<meta name="robots" content="noindex, nofollow, noarchive">` on every page, including 404.
- `robots.txt Disallow: /` is just a courtesy. A blocked crawler never sees the meta tag, so the meta tag is the real mechanism. [S17]
- No sitemap. GitHub Pages cannot send an `X-Robots-Tag` header.

## 7. Apps Script web app
**JSON API:** `doGet(e)` (`e.parameter`) and `doPost(e)` (`e.postData.contents`). Return `ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON)`. There is no way to set a status code, so errors go in the body. [S18][S20]

**CORS:** POST with `Content-Type: text/plain;charset=utf-8`. That is a simple request, so there is no preflight; Apps Script has no OPTIONS handler. GET uses no custom headers. [S27]
```ts
const res = await fetch(import.meta.env.PUBLIC_RSVP_API_URL, {
  method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
  body: JSON.stringify(payload), redirect: 'follow' });
const data = await res.json();
```
The 302 redirect to `script.googleusercontent.com` is followed as a GET. **VERIFY** the CORS headers on the redirected response with a real smoke test.

**Deploy:** Execute as **Me**, access **Anyone** (VERIFY the label). To update, go to Manage deployments → edit (pencil) → New version; that keeps the same `/exec` URL. A *new* deployment gets a new URL. Never use `/dev` publicly. [S19]

**LockService:** `getScriptLock()`, then `tryLock(10000)`, then work in `try/finally releaseLock()`. [S21]

**CacheService rate limit:** best effort only (max 1000 items, TTL ≤ 21600s, no increment). The key is `rl:<code>:<yyyyMMdd Madrid>`. For a hard limit, count rows under the lock. [S22]

**MailApp:** the quota counts recipients. Consumer Gmail allows **100 recipients/day**, so 2 per RSVP is about 50 RSVPs a day. **Always write the Sheet first**, then send mail inside try/catch and check `getRemainingDailyQuota()`. `sendEmail({to:'a,b', name, subject, body, htmlBody})`, where `body` is required. Keep the recipients in **Script Properties** (`NOTIFY_TO`), not in the repo. [S23][S24]

**Timezone:** set both the script and spreadsheet timezones to Europe/Madrid. Deadline: `new Date('2027-04-30T23:59:00+02:00')`. Format with `Utilities.formatDate(d,'Europe/Madrid','dd/MM/yyyy HH:mm')`. [S25][S26]

## 8. GitHub Pages gotchas
- `/rsvp?c=CODE` → static `rsvp/index.html`, and the client reads `location.search` (VERIFY with curl).
- Astro `build.format: 'directory'` and `trailingSlash: 'ignore'` (the defaults) work. [S30]
- `404.html` is served for missing pages (VERIFY the status). Limits: 1 GB site, 100 GB/month soft. [S14][S15]

## Sources
[S1] docs.astro.build/en/guides/content-collections · [S2] …/upgrade-to/v5 · [S3] …/upgrade-to/v6 · [S4] …/upgrade-to/v7 · [S6] …/reference/modules/astro-assets · [S7] …/guides/fonts · [S9] github.com/withastro/astro/releases/tag/astro@5.7.0 · [S10] …/guides/view-transitions · [S11] …/guides/deploy/github · [S12] github.com/withastro/action · [S13] docs.github.com/…/managing-a-custom-domain-for-your-github-pages-site · [S14] …/creating-a-custom-404-page · [S15] …/github-pages-limits · [S16] …/about-github-pages · [S17] developers.google.com/search/docs/crawling-indexing/robots-meta-tag · [S18] developers.google.com/apps-script/guides/web · [S19] …/concepts/deployments · [S20] …/reference/content/content-service · [S21] …/reference/lock/lock · [S22] …/reference/cache/cache · [S23] …/reference/mail/mail-app · [S24] …/guides/services/quotas · [S25] …/reference/base/session · [S26] …/reference/utilities/utilities · [S27] developer.mozilla.org/…/CORS · [S28] …/API/RequestInit · [S29] …/Status/302 · [S30] docs.astro.build/en/reference/configuration-reference · [S31] …/guides/environment-variables · [S33] npmjs.com/package/@fontsource/pinyon-script
