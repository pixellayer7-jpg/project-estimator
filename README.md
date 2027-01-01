# Project Quote Calculator — PixelLayer L.L.C

> **Portfolio highlight** · [My GitHub](https://github.com/pixellayer7-jpg) · **Live demo:** [project-estimator](https://pixellayer7-jpg.github.io/project-estimator/)  
> React 19 · Vite 8 · Vitest 5 · Playwright · ESLint 10 · i18n (EN/中文) · GitHub Actions CI · optional Fastify API · **Good for interviews:** config-driven pricing, `?load=<uuid>` share, tests & a11y.

A small React app that gives clients an **estimated price range** for common project types (landing page, company website, dashboard). Options include add-ons (design from scratch, multilingual, rush) and extra sections. Final CTA links to email for a fixed quote.

![React](https://img.shields.io/badge/React-19-61dafb?logo=react)
![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite)
[![CI](https://github.com/pixellayer7-jpg/project-estimator/actions/workflows/ci.yml/badge.svg)](https://github.com/pixellayer7-jpg/project-estimator/actions/workflows/ci.yml)
[![Pages](https://github.com/pixellayer7-jpg/project-estimator/actions/workflows/pages.yml/badge.svg)](https://github.com/pixellayer7-jpg/project-estimator/actions/workflows/pages.yml)

**Live demo:** [https://pixellayer7-jpg.github.io/project-estimator/](https://pixellayer7-jpg.github.io/project-estimator/) · **Marketing site:** [https://pixellayer7-jpg.github.io/1/](https://pixellayer7-jpg.github.io/1/) · **Client preview:** [Rongen Church](https://pixellayer7-jpg.github.io/rongen-church/)

Social share: **`og-image.svg`** (1200×630) injected at build via `VITE_SITE_URL` (Pages CI sets it).

Static **`<head>`** tweaks: `referrer` policy for outbound privacy, and **preconnect** to Google Fonts (used in `index.css`).

**`public/robots.txt`** — Allow + Sitemap; notes crawlable `?section=` deep links. **`public/sitemap.xml`** lists home, lang variants, and `?section=changelog|contact|calc|pricing`.

- **EN / 中文** — Language toggle in the header (choice is saved in `localStorage`).
- **Pricing overview** — Tier cards at top of page; landing pricing links use `?type=landing|website|dashboard&lang=`
- **Continue on main site** — Saves estimate to `sessionStorage` and opens the landing **contact form** pre-filled (same `github.io` origin).
- **Email pre-fill** — “Email this estimate” opens the mail client with subject + body listing project type, add-ons, extras, and USD range.
- **Copy summary** — One-click copy of the same text for WeChat / other channels.
- **Preview** — Expandable block shows the exact text that will appear in the email body.
- **Keyboard** — Arrow keys / Home / End move between project types when focused.
- **i18n** — `document` `lang` and page title update when switching EN / 中文.
- **Persistence** — Project type, add-ons, and extra sections are saved in `localStorage` (debounced while typing) until reset.
- **Timeline hints** — Typical delivery window per project type (editable in `pricing.js`).
- **Download** — Export the same summary as `pixellayer-quote-summary.txt`.
- **SOW draft** — Download Markdown SOW, or **Print proposal (SOW)** for a client-ready HTML page (browser Save as PDF).
- **PDF evidence pack** — **Download PDF evidence** saves proposal + deposit invoice as print-ready `.html` files (no popup). Open each file → Print → Save as PDF for OPT / interview artifacts. On [`?proposal=sow`](https://pixellayer7-jpg.github.io/project-estimator/?proposal=sow), **Download PDF-ready file** exports the active tab.
- **Deposit invoice** — Draft invoice (50% of midpoint fee) from the same quote state — print / PDF, no Stripe required.
- **CRM admin (demo)** — [`?admin=1`](https://pixellayer7-jpg.github.io/project-estimator/?admin=1) works **without** API secrets via seeded demo data (`localStorage`). If `VITE_QUOTE_API_URL` is set at build time, CRM still opens in demo mode until a Bearer token is saved in the session (interview-safe). Switch with **Use live API**, or force live with `?admin=1&live=1`. Filters by status, search, **project type**, and **date range**; includes an **Audit** tab, **readonly** UI via `GET /api/v1/me`, clearer empty/error copy, and a **Retry** control on live failures. **Details** next to the quote ID opens a drawer with notes, linked leads, and that quote’s audit events (`resourceId` on the live audit API). Notes, search, and date filters use the dark theme. Force demo with `?admin=1&demo=1`.
- **Shareable proposal** — **Open proposal** on the calculator opens [`?proposal=sow`](https://pixellayer7-jpg.github.io/project-estimator/?proposal=sow) with the **same price, scope, quote ID, and timeline dates**. With **`VITE_QUOTE_API_URL`** set and a UUID in **`ref`** (or **`load`**), the proposal **GET**s that quote from estimator-api (Live quote badge); share links can then carry only `?proposal=sow&ref=<uuid>`. On failure it falls back to URL/local params. Clients **type their name to accept**, print/PDF, then land on the matching portal. Optional **client name** appears on the proposal, invoice, and portal.
- **Kickoff on the portal** — After accept, clients can **Mark deposit sent** and check off assets / copy / access. Completing the checklist hands next action to PixelLayer. Stored in this browser only — no Stripe.
- **Engagement record** — Download JSON or Markdown of the signed quote, deposit mark, and kickoff checklist (OPT / interview evidence). CRM admin (`?admin=1`) shows **This browser** status for the current quote.
- **Client status portal** — [`?portal=demo`](https://pixellayer7-jpg.github.io/project-estimator/?portal=demo) is a static sample. **Preview client portal** on the calculator opens [`?portal=quote`](https://pixellayer7-jpg.github.io/project-estimator/?portal=quote) with the **same price, scope, and quote ID**. With **`VITE_QUOTE_API_URL`** set and a UUID in **`ref`** (or **`load`**), the portal **GET**s that quote from estimator-api (Live quote badge) and drives milestones from quote **status** (`draft` / `sent` / `accepted` / `declined`); on failure it falls back to URL/local params. Clients can **Accept this scope** (saved in this browser) unless the quote is declined. Portal artifacts open the in-app proposal. No login or API secrets. Zero-config `?portal=quote` pages keep static/local progress when the API URL is unset.
- **Client site link** — Ecosystem strip + footer link to the live Rongen Church bilingual preview (zh / EN) and the landing `#walkthrough`.
- **In-app changelog** — Bilingual release timeline at [`?section=changelog`](https://pixellayer7-jpg.github.io/project-estimator/?section=changelog) (hash `#changelog` still works).
- **Validation** — Extra sections are clamped to 0–20 in logic, on blur in the UI, and in quote/summary math.
- **Header** — Link to this repository on GitHub.
- **Landmarks** — `banner` / `contentinfo` roles for assistive tech; Twitter Card meta for sharing.
- **Config-driven** — Edit `src/data/pricing.js` to change base prices and add-ons (no code logic changes needed).
- **SEO (deploy)** — Set `VITE_SITE_URL` at build time to inject `rel=canonical`, `og:url`, `og:image` (site `favicon.svg`), and matching Twitter tags (see [Deploy](#deploy)). With **`VITE_QUOTE_API_URL`** also set, after saving a snapshot the UI offers a **`?load=<uuid>`** link on this same site for clients who should open the calculator UI (not raw JSON).
- **Contact form (optional)** — Set `VITE_FORMSPREE_FORM_ID` to show a Formspree-powered message form below the calculator (no mail client required). Fields have sensible **max lengths**; the lazy-loaded chunk shows a short **loading** status for assistive tech.
- **Dark UI hints** — `color-scheme: dark` in HTML/CSS so browsers use dark scrollbars and native controls where supported.
- **Quote reference** — Each device gets a persisted **UUID** for correspondence (email subject prefix + summary body). **Reset** issues a new id. No server; fine for lightweight commercial use until you add a backend.
- **Print / PDF** — “Print / Save as PDF” opens the system print dialog so clients can save the styled estimate (same print rules as before).
- **Save online copy (optional)** — If **`VITE_QUOTE_API_URL`** is set at build time, users can **POST** the current estimate to **estimator-api** and get a **shareable API link** to the stored JSON (configure **CORS** on the API for your site origin). Opening the calculator with **`?load=<uuid>`** (same API URL) **GET**s that quote and restores project type, add-ons, extras, and **quote reference** when valid; users can also paste a raw UUID, API URL, or calculator **`?load=`** URL into the calculator to restore a saved estimate manually. The snapshot’s **`lang`** (`en` / `zh`) also switches the header language when present. If **`VITE_SITE_URL`** is set as well, after a successful save the UI shows a **calculator page** URL with **`?load=<uuid>`** for sharing the full UI experience. **Browser back/forward** (`popstate`) re-reads the URL so returning to a history entry that still contains **`?load=`** loads that quote again.

## Commercial readiness / 商单准备（无需新账号即可完成的部分）

已在应用内提供：**报价编号**、**邮件主题短码**、**打印/PDF**、**robots.txt**、SEO 元数据、表单与测试。你仍需自行完成（涉及账号或法律）的事项示例：

| You still handle / 需你自行处理   | Why                                  |
| --------------------------------- | ------------------------------------ |
| **Stripe / Lemon Squeezy** 等收款 | 需商户身份与平台注册                 |
| **域名与 DNS**                    | 需购买与解析                         |
| **Terms of Service / 隐私政策**   | 站点提供摘要；正式合同仍建议律师定稿 |
| **企业邮箱与 SPF/DKIM**           | 提高邮件送达率                       |
| **服务端存报价、登录、分享链接**  | 需数据库与 API（可后续迭代）         |

## For clients / 给客户

- **English** — Estimates are indicative; email **pixellayer7@gmail.com** for a written proposal.
- **中文** — 页面数字仅为估算；正式报价请发邮件至 **pixellayer7@gmail.com**。

Related: [PixelLayer landing page repo](https://github.com/pixellayer7-jpg/1) · [estimator-api](https://github.com/pixellayer7-jpg/estimator-api) **v0.4.3+** — optional backend: `POST` / `GET` quote by **UUID** id (malformed id → 400), **`GET /api/v1/quotes?limit=`** list (no `summary` in list items; set **`LIST_QUOTES_TOKEN`** in production to require Bearer auth); **`POST`** body validated with JSON Schema (invalid body → 400 `Invalid request body`); **`extraSections`** persisted as a **string** (numeric JSON values are coerced); responses set **`X-Content-Type-Options: nosniff`**; **`POST`** JSON body max **256 KiB**. This calculator can **POST** the same snapshot from the UI when **`VITE_QUOTE_API_URL`** is set at build time, and **hydrate from `?load=<uuid>`**.

## Tech

- React 19 + Vite 8 (Node 22.13+)
- Vitest 5 + jsdom 29 + Testing Library
- Playwright e2e on the production build (Chromium, in CI), plus axe-core WCAG 2.1 AA scans that fail on serious or critical issues
- ESLint 10 flat config: `eslint-plugin-react-hooks` + `@eslint-react/eslint-plugin`
- Plain CSS (same dark theme as PixelLayer landing)

## Commands

```bash
npm install
nvm use      # if you use nvm; reads .nvmrc (Node 22)
npm run dev    # http://localhost:5173
npm run build
npm run preview
npm run lint   # ESLint
npm run format # Prettier write
npm run format:check
npm run check  # format:check + lint + test (same checks as CI before build)
npm test       # vitest run
npm run test:watch
npm run test:e2e # Playwright (first run: npx playwright install chromium)
npm run test:coverage # Vitest + v8 coverage with gates (see vite.config.js)
```

Unit tests live next to sources (`*.test.js` / `*.test.jsx`). Browser e2e specs live in `e2e/*.e2e.js` and run against the production build: marketing `?type=` prefill, reload persistence, quote → proposal → typed acceptance → CRM, CRM demo, `?section=` scroll, and axe accessibility scans of the calculator, proposal, portal and CRM. CI runs format, lint, and **`npm run test:coverage`** (coverage table in the job summary; ~99%+ lines over all `src` files, and a drop below the gates fails the build), then **`npm run build`**, with e2e as a parallel job. Duplicate pushes/PRs cancel older runs (**concurrency**).

- **Error boundary** — Uncaught render errors show a bilingual fallback with a reload button instead of a blank screen.
- **ESLint** — `npm run lint` (React, hooks, refresh plugin; config in `eslint.config.js`).

## Deploy

Copy `.env.example` to `.env.production.local` (or configure vars in the host UI). Do **not** commit real secrets.

| Variable                 | Purpose                                                                                                                                                                                                                                                                                                                                                                                     |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `VITE_SITE_URL`          | Public origin **without** trailing slash, e.g. `https://pixellayer7-jpg.github.io/project-estimator` or `https://your-app.vercel.app`. Injected at build as canonical, Open Graph / Twitter URL, and **image** (`…/favicon.svg`). Some networks prefer PNG for previews; replace `public/favicon.svg` or extend `vite.config.js` if needed.                                                 |
| `VITE_FORMSPREE_FORM_ID` | Formspree form id (from `https://formspree.io/f/<id>`). If empty, the contact section is hidden.                                                                                                                                                                                                                                                                                            |
| `VITE_QUOTE_API_URL`     | Optional **estimator-api** origin (no trailing slash). If set at build time, the calculator shows **Save online copy** and can **POST** a snapshot; the API must allow **CORS** from the Pages origin `https://pixellayer7-jpg.github.io`. For GitHub Pages, add an Actions **variable or secret** **`VITE_QUOTE_API_URL`** (see workflow). Leave unset until the API is actually deployed. |
| `VITE_LEAD_API_URL`      | Optional lead POST origin. Pages falls back to `VITE_QUOTE_API_URL` when this is unset.                                                                                                                                                                                                                                                                                                     |

### GitHub Pages

1. Repo **Settings → Pages → Build and deployment**: source **GitHub Actions**.
2. Optional: **Settings → Secrets and variables → Actions** → add **`FORMSPREE_FORM_ID`** (form on site) and/or **`VITE_QUOTE_API_URL`** / **`VITE_LEAD_API_URL`** as a variable or secret (server save + share link + contact POST). Do not set a placeholder API URL.
3. Push to `main`: workflow [`.github/workflows/pages.yml`](./.github/workflows/pages.yml) runs tests, builds with `VITE_SITE_URL` set to this repo’s Pages URL, and publishes `dist`.  
   If you fork or rename the repo, update `VITE_SITE_URL` in that workflow file.

### Vercel / Netlify

Connect the repo, set **build** `npm run build`, output **`dist`**. Add environment variables `VITE_SITE_URL`, `VITE_FORMSPREE_FORM_ID`, and optionally **`VITE_QUOTE_API_URL`** for **Production** (and Preview if you want them there).

## Customize prices

Open `src/data/pricing.js`:

- **projectTypes** — Base min/max (USD) per project type.
- **addOns** — Checkbox options with a `percent` applied to the base range.
- **extraSectionCost** — Min/max added per extra section/page.

## Contact

**PixelLayer L.L.C** — [pixellayer7@gmail.com](mailto:pixellayer7@gmail.com)

## Security

Report vulnerabilities privately: [SECURITY.md](./SECURITY.md).

## License

MIT. See [LICENSE](./LICENSE).
