# SSL Site — Headless WordPress + Next.js (multilingual)

- **Backend:** WordPress at `https://gomostaging.com/ssl` with WPML, Contact Form 7, Yoast and ACF
- **Frontend:** Next.js 16 (App Router, `.jsx`, no TypeScript) in `frontend/`
- **Languages:** Swedish (default, no URL prefix) + English (`/en/…`). Add more without code changes.

- **Content model:** ACF Pro — a `page_builder` Flexible Content field on pages and 5 custom post types
  (Customer cases, Services, Industries, Team, Destinations), plus *Theme Options* for header and footer.
- **Styling:** Tailwind CSS v4 (design tokens in `frontend/src/app/globals.css`), built from the Figma file.

```
SSL Site/
├── frontend/                          Next.js app (deploy this folder)
│   ├── src/proxy.js                   Language routing (/ → sv, /en → en, /sv/* → 308 to /*)
│   ├── src/app/[lang]/                All routes, once per language
│   │   ├── page.jsx                       Home (front page's page_builder)
│   │   ├── [...uri]/page.jsx              WordPress pages (page_builder or classic content)
│   │   ├── solutions|industries|customer-cases/[slug]/   CPT single pages
│   │   └── blog/, category/, search/      Posts
│   ├── src/app/api/                   contact (CF7 submit) · revalidate (WordPress webhook)
│   ├── src/components/
│   │   ├── major/                     Header, Footer, PageBuilder + per-CPT builders
│   │   ├── sections/home|inner-pages/ One component per ACF layout
│   │   ├── templates/                 Shell (header/main/footer), EntryTemplate (CPT pages)
│   │   └── ui/                        Buttons, cards, eyebrow, dropdown, images…
│   ├── src/lib/                       wordpress.js (REST, cached) · entries.js (CPT cards) · content.js (ACF helpers) · i18n
│   ├── src/i18n/                      WPML language snapshot + UI dictionaries
│   ├── SECTIONS.md                    ACF layouts/fields reference
│   └── public/figma/                  Static UI assets (globe glows, drag arrows, flags)
└── wordpress/
    ├── headless-helper/               WordPress plugin (required): languages, menus, Theme Options API, revalidation
    ├── acf/acf-import.json            ACF field groups, post types and options page → ACF → Tools → Import
    ├── acf/definitions.php            Source for acf-import.json (php build-acf-json.php regenerates it)
    └── seed/seed-demo.mjs             Imports the Figma demo content (+ media/) into WordPress
```

---

## 1. WordPress setup (one-time)

### 1.1 Install the Headless Helper plugin
Zip the `wordpress/headless-helper/` folder (`headless-helper.zip`), then go to *Plugins → Add New → Upload Plugin* and activate it.
Under *Settings → Headless*:

| Field | Value |
|---|---|
| Frontend URL | the **public** frontend URL (e.g. `https://ssl-frontend.vercel.app`). WordPress calls it on every publish, so `localhost` won't work from the staging server. |
| Revalidate secret | the value of `REVALIDATE_SECRET` in `frontend/.env.local` |
| Redirect theme | turn on once the frontend is live |

The settings page also lists the WPML languages the frontend sees and has a **Refresh frontend now** button.

The plugin adds these endpoints (all public, read-only):
`/wp-json/headless/v1/languages`, `/site?lang=`, `/menu/{location}?lang=`, `/form/{id}?lang=`,
and a `translations` + `language` field on every post/page.

### 1.2 WPML
1. *WPML → Languages*: Swedish = default, English active, **"Different languages in directories"**
   with the default language *without* a directory. This is already the case: `/ssl/` and `/ssl/en/`.
2. *WPML → Settings → Post Types Translation*: set **Posts, Pages and Contact Forms** to *Translatable*.
3. Translate each page/post (the **+** icon in the list). The language switcher links to the
   translation automatically. If there is no translation, it links to that language's home page.
4. *WPML → String Translation*: translate **Site Title** and **Tagline** (domain `WP`).

### 1.3 Menus (per language)
*Appearance → Menus*: create a Swedish menu, assign it to **Primary (Headless)**, then use
WPML's language switch at the top of the screen to create/translate the English menu and assign it to the same location.
An optional **Footer (Headless)** location appears in the footer.
Without a menu, the header shows top-level pages.

### 1.4 Permalinks
Any structure except "Plain". Posts always live at `/blog/<slug>` on the frontend, and old
WordPress post URLs (`/hello-world/`) redirect there.

### 1.5 ACF (fields, post types, Theme Options)
*ACF → Tools → Import* `wordpress/acf/acf-import.json`. It creates the 5 post types, the *Theme Options*
page (Header + Footer groups) and all field groups; everything stays editable in the ACF admin.
After changing `wordpress/acf/definitions.php`, run `php wordpress/acf/build-acf-json.php` and import again.
Layout and field names are documented in `frontend/SECTIONS.md`.

### 1.6 Demo content (optional)
`node wordpress/seed/seed-demo.mjs` fills WordPress with the Figma content: CPT entries, homepage
`page_builder`, menu, Theme Options for each language, and images from `wordpress/seed/media/`.
It is safe to re-run (entries are matched by slug, media by file name). It needs `WP_SEED_USER` and
`WP_SEED_APP_PASSWORD` (an Application Password) in `frontend/.env.local`.

---

## 2. Contact Form 7

1. *Contact → Add New*: build the form and set up the **Mail** tab (recipient, subject…).
   Make sure the server can send mail; an SMTP plugin is recommended.
2. Translate it: with WPML, *Contact → Contact Forms → +* for English. Translate the labels and
   **Messages** tab. CF7 messages are shown to visitors exactly as written there.
3. Put the shortcode in a page, e.g. a page *Kontakt* (sv) and its English translation *Contact*:
   `[contact-form-7 id="abc1234" title="Kontakt"]`

That's it. The form renders inside the page, and submissions go through
`/api/contact` to CF7 (validation errors, success/failure messages, mail).

**In code** (e.g. a footer form), use the component:
```jsx
import ContactForm from "@/components/ContactForm";
<ContactForm id="abc1234" />   // loads the translated form for the current language
```

For **analytics**, the usual CF7 DOM events still fire on the form wrapper:
`wpcf7mailsent`, `wpcf7invalid`, `wpcf7spam`, `wpcf7mailfailed`, `wpcf7submit`.

---

## 3. Adding a new language (e.g. German)

**No code changes needed:**
1. *WPML → Languages → Add/Remove languages*: add German. WPML gives it a folder, e.g. `/de/`.
2. Translate pages/posts/menus/forms/strings in WordPress, as for English.
3. Click *Settings → Headless → Refresh frontend now* (or wait ~5 minutes).
   `/de`, `/de/blog`, … now work, and DE appears in the language switcher with hreflang tags.

**Optional:** for German interface labels ("Search", "Latest posts"…), copy
`frontend/src/i18n/dictionaries/en.json` to `de.json` and translate it, then redeploy.
Until then, those labels show in English. Content from WordPress is always translated.

> Changing the **default** language: set it in WPML, then click *Refresh frontend now*.

---

## 4. Running the frontend

```bash
cd frontend
npm install
npm run dev          # http://localhost:3000   (en: http://localhost:3000/en)
npm run build && npm start
```
`dev` and `build` first run `sync:languages`, which saves the current WPML languages to
`src/i18n/languages.json`. That file is only a fallback for when WordPress is unreachable.

| Variable (`frontend/.env.local`) | Purpose |
|---|---|
| `WORDPRESS_URL` | `https://gomostaging.com/ssl` (no trailing slash) |
| `NEXT_PUBLIC_SITE_URL` | Public URL of the frontend (canonical/hreflang/OG URLs) |
| `REVALIDATE_SECRET` | Shared with the plugin |
| `WORDPRESS_AUTH_USER` / `_PASSWORD` | Optional Application Password for private content |
| `WP_SEED_USER` / `WP_SEED_APP_PASSWORD` | Only for the demo content import script |

### Deploy
Deploy `frontend/` to Vercel (or any Node host). Set the env vars there, then put the live URL in
*Settings → Headless → Frontend URL*. `npm run build` needs WordPress to be reachable.

---

## 5. Customising

| I want to… | Where |
|---|---|
| Change UI texts | `src/i18n/dictionaries/<lang>.json` |
| Change the design | `src/app/globals.css` (Tailwind `@theme` tokens, `web-width` container) |
| Change the header/footer | `src/components/major/Header.jsx`, `Footer.jsx` (content: *Theme Options*) |
| Add a page-builder section | See *Adding a section* in `frontend/SECTIONS.md` |
| Add a field | Edit it in the ACF admin (or `wordpress/acf/definitions.php` + rebuild the import JSON), then read it from `data` in the section component |

## Troubleshooting

| Symptom | Fix |
|---|---|
| Edits don't appear | Frontend URL / secret wrong in *Settings → Headless*, or the frontend isn't publicly reachable. Click *Refresh frontend now* to check; it shows an error if it can't connect. |
| New language 404s | Click *Refresh frontend now*; check `/wp-json/headless/v1/languages` lists it. |
| Language switcher goes to home page | The page has no published translation in that language (WPML). |
| Form shows "kunde inte hittas" | Wrong form id in the shortcode, or the form isn't translated into this language. |
| Form says mail failed | CF7 couldn't send mail. Check *Contact → Mail* and the server's SMTP setup. |
| Images not loading | Image host not covered by `images.remotePatterns` in `next.config.mjs`. |
