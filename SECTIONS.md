# ACF setup — SSL

Everything below is in **one ACF import file**: `wordpress/acf/acf-import.json`.
Import it in **WP Admin → ACF → Tools → Import** (ACF Pro 6.2+). It creates the 5 post types,
the *Site Settings* options page and all field groups as normal ACF items, editable in the admin.

- Source of the JSON: `wordpress/acf/definitions.php` → rebuild with `php wordpress/acf/build-acf-json.php`.
  If you edit fields in the admin instead, that's fine — just keep the **field names** below
  (the frontend reads them) and don't re-import over your changes.
- Tip: create an empty `acf-json/` folder in the theme; ACF then saves every change there as JSON
  you can commit to git.

- Every field group: **Settings → Show in REST API ✔**
- **Image** = return format *Image Array* · **Link** = *Link Array* · **Relationship** = return format *Post ID*
- In title fields, wrap words in `*asterisks*` to colour them grey-blue: `…through *personal logistics* solutions.`
- Content updates reach the frontend automatically (headless-helper plugin → `/api/revalidate`).

Code structure (same as the caspeco project):

```
src/components/
├── major/        Header, Footer, FooterNavColumn, MobileNavToggle,
│                 PageBuilder (page_builder), CaseBuilder, ServiceBuilder, IndustryBuilder, DestinationBuilder
├── sections/
│   ├── home/         one file per homepage layout (+ a client part where it is interactive)
│   └── inner-pages/  InnerHero, ContentSection
├── templates/    Shell (header + main + footer), EntryTemplate (single CPT entry)
└── ui/           CtaButton, ArrowBox, SquareArrow, TextLink, Eyebrow, RichText, SectionHead,
                  CoverImage, MaskIcon, TagLine, CarouselArrow, CaseCard, InsightCard
src/lib/cpt.js       CPT keys, REST bases, URLs and builder field names
src/lib/entries.js   CPT entry → card data
```

---

## 1. Custom post types

**ACF → Post Types → Add New** for each. For all of them: *Show in REST API* ✔ and, with WPML,
*WPML → Settings → Post Types Translation* → Translatable.

| Plural / Singular | Post Type Key | REST API base | Permalink slug | Supports | Single page |
|---|---|---|---|---|---|
| Customer Cases / Customer Case | `case` | `cases` | `customer-cases` | Title, Editor, Featured Image | `/customer-cases/<slug>` |
| Services / Service | `service` | `services` | `solutions` | Title, Editor, Excerpt, Featured Image, **Page Attributes** | `/solutions/<slug>` |
| Industries / Industry | `industry` | `industries` | `industries` | Title, Editor, Excerpt, Featured Image, **Page Attributes** | `/industries/<slug>` |
| Team Members / Team Member | `team` | `team` | — (*Publicly Queryable* off) | Title (= name), Featured Image, **Page Attributes** | none |
| Destinations / Destination | `destination` | `destinations` | `destinations` | Title (= name), Editor, Excerpt, Featured Image, **Page Attributes** | `/destinations/<slug>` |

**Page Attributes** gives each entry an *Order* number; lists are sorted by it.

### Field group "Customer Case details" — Post Type = Customer Case
| Name | Type | Example |
|---|---|---|
| `tags` | Text | `Sea freight, Liner agency` |
| `stat_value` | Text | `19` |
| `stat_label` | Text | `days from Karlstad to Port Mellon` |
| `page_builder_case` | Flexible Content | the layouts of §3 (optional — without it the case page shows photo + editor content) |

### Field group "Service details" — Post Type = Service
| Name | Type | Notes |
|---|---|---|
| `icon` | Image | **SVG** (`public/figma/icon-*.svg`), recoloured automatically |
| `short_description` | Textarea | text on the homepage card |
| `card_image` | Image | optional; card photo (default: featured image) |
| `page_builder_service` | Flexible Content | layouts of §3 |

### Field group "Industry details" — Post Type = Industry
| Name | Type | Notes |
|---|---|---|
| `icon` | Image | **SVG** (`public/figma/ind-*.svg`) |
| `short_description` | Textarea | glass card text on the homepage |
| `page_builder_industry` | Flexible Content | layouts of §3 |

Featured image = the photo shown when the industry is selected.

### Field group "Team member details" — Post Type = Team Member
| Name | Type | Notes |
|---|---|---|
| `role` | Text | `Road transport specialist` |
| `location` | Text | `Gothenburg` |
| `email` | Email | shown on the Our people card |
| `contact_link` | Link | optional; replaces the "Find your contact" arrow link (default: `/our-people#<slug>`) |
| `services` | Relationship → Service | the services this person is a contact for ("Find your contact") |

### Field group "Destination details" — Post Type = Destination
The **title** is the name in the list ("Poland", "Central Europe", "Pacific Ocean").
| Name | Type | Notes |
|---|---|---|
| `countries` | Select (multiple, searchable) | ISO country codes. Their real borders are filled on the globe and the pin is placed inside them (far-off islands such as French Guiana are ignored). Several countries = a region. |
| `pin_lat` / `pin_lng` | Number | optional pin position (latitude / longitude, North and East positive). Needed only for entries without countries (e.g. Pacific Ocean: `0` / `-150`); with no countries and no position the entry is list-only. |
| `short_description` | Textarea | intro on the destination page when its page builder is empty |
| `page_builder_destination` | Flexible Content | layouts of §3 (the destination page) |
| `type` | Select | `road`, `sea`, `liner` → colour on the globe and dot in the list |
| `region` | Select | list column: `auto` (default — from the countries' continent), `europe`, `asia`, `africa`, `americas` |

### Field group "Post details" — Post Type = Post
| Name | Type | Example |
|---|---|---|
| `location` | Text | `Gothenburg` (shown after the category on insight cards) |

---

## 2. Page builder field — pages

Field group **"Page Builder"**, Location: *Post Type = Page*:

- `page_builder` — **Flexible Content**, with the layouts of §3.

The CPT builders (`page_builder_case`, `page_builder_service`, `page_builder_industry`,
`page_builder_destination`) use the
same layouts. Tip: build the layouts once in `page_builder`, then use ACF's **Clone** field
or duplicate the field group for the CPTs.

---

## 3. Layouts

The **layout name** must match (left column). Layouts marked *(CPT)* fetch their cards from a post type.

### `home_hero`
| Name | Type | Notes |
|---|---|---|
| `background_image` | Image | |
| `title` | Text | `We create value` |
| `title_alt` | Text | optional — the title animates to this (`Beyond Borders`) |
| `intro` | Textarea | |
| `button` | Link | |
| `scroll_label` | Text | `SCROLL DOWN` (empty = hidden) |

### `services_section` *(CPT Service)*
Place right after `home_hero`: the cards overlap the hero photo.
| Name | Type | Notes |
|---|---|---|
| `services` | Relationship → Service | which services, in order; empty = all (by Order) |
| `link_label` | Text | `Learn more` |

### `intro_section`
| Name | Type |
|---|---|
| `eyebrow` | Text |
| `title` | Textarea |
| `lead` | Textarea |
| `text` | Textarea |
| `button` | Link |

### `counter_section`
Place before `markets_section`: the globe slides in under the cards.
| Name | Type | Notes |
|---|---|---|
| `eyebrow` | Text | `THE SSL ADVANTAGE` |
| `title` | Textarea | `Trusted⏎across borders` |
| `button` | Link | |
| `counters` | Repeater | `label` (Text), `value` (Text, `35K`), `show_plus` (True/False) |

### `markets_section` *(CPT Destination)*
| Name | Type | Notes |
|---|---|---|
| `title` | Text | `We connect markets worldwide` |
| `drag_label` | Text | `Drag` |
| `legend_road` / `legend_sea` / `legend_liner` | Text | legend labels |
| `region_europe` / `region_asia` / `region_africa` / `region_americas` | Text | column headings |

All Destinations are listed (Europe over two columns, as in Figma). The globe is drawn from real
map data (Natural Earth): destination countries are filled, each destination gets a pin, and
visitors can drag to rotate it. Hovering a name in the list turns the globe to it and opens its
name pill; hovering inside a destination's borders opens the pill too. The list names are
hover only; the pin, the area inside its borders and the name pill go to the destination's own page
(`/destinations/<slug>`, page builder `page_builder_destination`). New destinations need no
code: add the entry and it appears in the list and on the globe.

### `casestudies_section` *(CPT Customer Case)*
| Name | Type | Notes |
|---|---|---|
| `eyebrow` | Text | |
| `title` | Textarea | |
| `button` | Link | `All customer cases` |
| `select_casestudy` | Relationship → Customer Case | empty = latest 6 |
| `read_more_label` | Text | `Read full case` |

### `industries_section` *(CPT Industry)*
| Name | Type | Notes |
|---|---|---|
| `eyebrow` | Text | |
| `title` | Textarea | |
| `intro` | Textarea | |
| `industries` | Relationship → Industry | empty = all |
| `default_active` | Number | row selected first (1 = first) |
| `button_label` | Text | `Learn more` |

### `contact_finder_section` *(CPT Service + Team Member)*
| Name | Type | Notes |
|---|---|---|
| `background_image` | Image | |
| `eyebrow` | Text | |
| `title` | Textarea | |
| `text` | Textarea | |
| `panel_title` | Text | `Find your contact` |
| `select_label` | Text | `I need help with` |
| `services` | Relationship → Service | dropdown options; empty = all services that have contacts |
| `footer_text` | Text | `Not sure who to ask?` |
| `button` | Link | `Meet the whole team` |

Each option lists the Team Members whose `services` field contains that service.

### `insights_section` *(posts)*
| Name | Type | Notes |
|---|---|---|
| `eyebrow` | Text | |
| `title` | Textarea | |
| `button` | Link | `View all insights` |
| `category` | Taxonomy → Category | optional filter, return format *Term ID* |
| `badge_label` | Text | `News` |

### `hero_section` (inner pages / CPT pages)
| Name | Type | Notes |
|---|---|---|
| `background_image` | Image | empty = featured image |
| `eyebrow` | Text | |
| `title` | Textarea | empty = page title |
| `intro` | Textarea | |
| `button` | Link | |

### `team_section` *(CPT Team Member)* — "Our people"
| Name | Type | Notes |
|---|---|---|
| `eyebrow` | Text | |
| `title` | Textarea | |
| `intro` | Textarea | |
| `members` | Relationship → Team Member | which people, in this order; empty = all (sorted by Order) |

One card per person (Featured Image, name, role · location, email). Each card has `id` = the team
member's slug, so `/our-people#jason-marverick` opens the page on that card and highlights it.
The arrows in `contact_finder_section` link there (path in `OUR_PEOPLE_PATH`, `src/lib/entries.js`),
so the page must be a WordPress page with the slug `our-people` that uses this layout.
A team member's `contact_link`, when filled, overrides that link.

### `content_section`
| Name | Type |
|---|---|
| `eyebrow` | Text |
| `title` | Textarea |
| `content` | WYSIWYG |

---

## 4. Options page "Theme Options" (header + footer)

Menu: **Theme Options** (slug `theme-options`) with two separate field groups. With WPML + ACFML,
make them translatable. Every **button** is a group: `title` (button text) + `link` (Link) —
the text field wins over the link's own text.

### Field group "Header"
| Name | Type | Notes |
|---|---|---|
| `logo` | Image | |
| `header_menu` | Select | a menu from **Appearance → Menus** (list filled by the headless-helper plugin); sub-items = dropdowns |
| `header_contact_button` | Button | black button in the menu bar, "Contact expert" |
| `header_quote_button` | Button | blue button, "Get a quote" |

### Field group "Footer"
| Name | Type | Notes |
|---|---|---|
| `footer_cta_heading` | Textarea | `*Have cargo to move?*⏎Let’s talk.` |
| `footer_cta_text` | Textarea | |
| `footer_cta_secondary` / `footer_cta_primary` | Button | black / blue button |
| `footer_background` | Image | |
| `footer_note` | Text | |
| `footer_phone` | Text | |
| `footer_contacts_button` | Button | "All contacts & offices" |
| `footer_columns` | Repeater | `heading` (Text), `links` (Repeater: `link`), `more_link` (Link, the "All solutions →" arrow link) |
| `head_office_title`, `head_office_address` | Text / Textarea | |
| `social_title` | Text | "Follow us on" |
| `social_links` | Repeater | `title` (Text), `icon` (Image, SVG/PNG ~24px), `url` (URL) — as many as needed |
| `copyright` | Text | |
| `legal_links` | Repeater | `title` (Text), `link` (Link) — as many as needed |

Empty header menu / footer columns / legal links fall back to the WordPress menu locations
*Primary / Footer / Footer legal links (Headless)*.

---

## Adding a section

1. `src/components/sections/<group>/MySection.jsx` — receives `data` (the layout's fields,
   plus `_layout`, `_prev`, `_next`) and `entry` (the page/CPT entry).
2. Register it in `SECTIONS` in `src/components/major/PageBuilder.jsx` under the ACF layout name
   (or only in one CPT builder's `REGISTRY`).
3. Add the layout in ACF with the same name.
