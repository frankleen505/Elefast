# Elefast Transport & Logistics

A responsive, multi-page logistics/freight company website built with plain
HTML, CSS and JavaScript — no build tools, no frameworks. Includes a full
admin panel backed by localStorage (no real backend required).

## Run it

Requires a local server (the header/footer are loaded via `fetch`, which
browsers block on `file://`). Any of these work:

```bash
npx serve .
python3 -m http.server 8080
```

Or use VS Code's "Live Server" extension — right-click `index.html` → "Open
with Live Server".

## Pages

```
index.html              Home — hero, live tracker preview, service/hub previews
about.html               About Us
services.html            Full services list
service-details.html     Dynamic detail page — reads ?code=ROAD-01 etc.
how-it-work.html         The 4-step dispatch process
faq.html                 FAQ accordion
testimonial.html         Full testimonials grid
contact.html             Contact info + "Get a quote" form
track.html                Live shipment tracking (real lookup against the store)
admin.html                Admin panel (see below)
```

## Admin panel

Visit `admin.html` (also linked at the bottom of every page's footer).

**Demo login:** `admin` / `admin123`

From the dashboard you can:
- **Shipments** — add/edit/remove shipments, update their stage live (the
  public Track page looks these up for real)
- **Services** — add/edit/remove the services shown on the site, pick an icon
- **Testimonials** — add/edit/remove client quotes
- **Hubs** — add/edit/remove network hub cities
- **Quote requests** — view submissions from the Contact page's quote form
- **Subscribers** — view newsletter signups
- **Settings** — change the admin username/password

## Structure

```
elefast/
  index.html, about.html, services.html, ...   one file per page
  partials/
    header.html           shared nav, injected into every page by layout.js
    footer.html            shared footer, injected into every page by layout.js
  css/
    style.css              design tokens + all public-site styling
    admin.css              admin-only layout (reuses tokens from style.css)
  js/
    store.js                the "database" — localStorage read/write per collection
    icons.js                shared SVG icon set (used by site + admin icon picker)
    layout.js                injects header/footer, highlights active nav link
    script.js                 public-site behavior: renders services/hubs/testimonials
                              from the store, live tracking lookup, quote/newsletter forms
    service-details.js        powers the dynamic service detail page
    admin.js                   admin panel: auth, tabs, CRUD tables, dashboard
```

## How the "database" works

Everything lives in the browser's `localStorage` under keys prefixed
`elefast_*` (see `js/store.js`). On first load, sensible defaults are
seeded automatically. Editing anything in the admin panel updates
`localStorage` immediately, and the public site reads from the same store —
so, for example, editing a shipment's stage in the admin panel changes what
a visitor sees when they track that waybill on `track.html`.

There's no real backend — this is intentional, matching how the earlier "The
Stacks" project worked. If you want this backed by a real server/database
instead of localStorage, that's a separate rebuild (Node/Express + a real
DB) — just ask.

## Notes

- All content (services, testimonials, hub cities, contact details, sample
  shipments) is placeholder — edit it via the admin panel or the seed data
  in `js/store.js` before using this for real.
- Respects `prefers-reduced-motion`.
- The quote and newsletter forms save into localStorage only — there's no
  email sending. Wire up a real form service or backend before going live.
