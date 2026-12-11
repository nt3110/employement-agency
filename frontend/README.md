# Verda Jobs – Frontend

Multi-page web UI for Verda Jobs, written in plain HTML, CSS and JavaScript (ES modules).
There is no framework, no npm and no build step: the browser loads the files as they are.

## Where the code is

The frontend source lives in **`backend/src/main/webapp/`**, not in this folder.
The backend WAR serves the pages and the JSON API (`/api/v1/*`) from the same origin,
because login uses a session cookie that must stay on one origin. This folder only holds
the frontend documentation, to match the course's required repository structure.

## Tech stack

| Part | Choice |
|---|---|
| Markup | Static HTML pages, one per screen (no JSP) |
| Styles | Plain CSS with design tokens (`assets/css/tokens.css`) |
| Scripts | Vanilla JavaScript, native ES modules (`<script type="module">`) |
| Icons | Lucide SVG sprite (`assets/icons/lucide-sprite.svg`) |
| Fonts | Self-hosted Plus Jakarta Sans, DM Sans, JetBrains Mono (`assets/fonts/`, OFL licence) |
| Languages | Vietnamese (default) and English, switched with VI / EN in the header |

Supported browsers: current Chrome, Edge, Firefox and Safari (ES modules and `fetch` are required).

## Run it

The frontend runs together with the backend; see [`backend/README.md`](../backend/README.md).
In short, from `backend/`:

```bash
mvn jetty:run
```

Then open http://localhost:8080/. Edits to HTML, CSS and JS show up after a browser refresh;
no restart is needed.

## Folder layout (`backend/src/main/webapp/`)

```
*.html                  Public pages: index, jobs, job-detail, login, register, 403, 404
candidate/*.html        Candidate pages: dashboard, profile, cvs, applications, saved-jobs
employer/*.html         Employer pages: dashboard, jobs, job-new, applications
admin/*.html            Admin pages: dashboard, moderation, users
assets/css/             tokens.css, base.css, layout.css, components.css, pages/*.css
assets/fonts/, icons/   Self-hosted fonts and the icon sprite
js/
  config.js             DATA_SOURCE ('http' or 'mock') and API_BASE ('/api/v1')
  app.js                Page bootstrap: session check, role guard, layout, render
  core/                 dom helpers + HTML escaping, i18n, validation, formatting, guard, errors
  data/                 http-adapter.js (fetch to the API), mock/ (in-browser demo data)
  services/             One module per API area (auth, job, cv, application, employer, admin, ...)
  components/ui/        Reusable UI: button, field, modal, table, pagination, toast, tabs, ...
  components/domain/    Job card, apply modal, interview modal, CV preview, notification panel, ...
  components/layout/    Header, sidebar, footer
  pages/<role>/         One script per page, loaded by the matching HTML file
  i18n/vi.js, en.js     UI text dictionaries
```

## How a page works

1. The HTML page sets `data-role` and `data-active` on `<body>` and loads its script from `js/pages/`.
2. `app.js` asks the API for the current session (`GET /auth/session`).
3. `core/guard.js` sends visitors without a session to `login.html` and wrong roles to `403.html`.
4. The page script calls `services/*`, which go through `data/data-source.js` to the API.
5. API errors arrive as `{code, message, details}`. Forms show `details` next to each field.

## Conventions

- **XSS:** every value from the API is passed through `esc()` (`core/dom.js`) before it goes into
  `innerHTML`. Keep doing this for any new template.
- **Text:** never hard-code UI text. Add a key to both `i18n/vi.js` and `i18n/en.js` and use `t('key')`.
- **API calls:** only from `services/`, never `fetch` directly in a page.
- **Validation:** client-side checks live in `core/validate.js`; the server validates again.

## Data source

`js/config.js` sets `DATA_SOURCE = 'http'`, so the UI talks to the real backend.
`'mock'` switches to the in-browser demo data in `js/data/mock/`, which was used while the
backend was being built. Ship with `'http'`.
