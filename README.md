# Family Tree App

An Angular client for the [family-tree API](https://github.com/abdoun/family-tree-api): sign in, manage families, persons and admin users, and browse each family tree generation by generation.

> **Demo version.** Do not enter personal or real data — use fictional test values only. See the [privacy notes](#privacy-notes) for details.

## Features

- Signup and login with JWT authentication (`Authorization: Bearer …`).
- Role-based access:
  - **super** — manage users (create editor/reader admins, edit or remove own account), create/update/delete families, and edit persons.
  - **editor** — create, edit and delete persons in their family; browse everything they can access.
  - **reader** — browse only.
- Families, persons and users CRUD screens with validation and API error messages.
- Vertical family-tree browse view: each family is a folder, persons are listed with their details, spouse and children indented generation by generation (the page never grows sideways).
- Demo hints in the UI plus an in-app privacy notes page (`/privacy`).
- Four languages with live switching: **English** (default), **Arabic** (right-to-left layout), **Turkish** and **German**.
- Responsive design with Tailwind CSS.

## Tech stack

- [Angular](https://angular.dev) 22 (standalone components, signals)
- [Tailwind CSS](https://tailwindcss.com) v4 (via PostCSS)
- TypeScript
- Zone.js-based change detection

## Prerequisites

- Node.js 20+ (developed with Node 26)
- npm
- The family-tree API running locally (default `http://localhost:8080`)

## Getting started

```bash
npm install
npm start
```

Open `http://localhost:4200/`.

## API configuration

The API base URL is resolved at runtime (no rebuild needed) from `public/config.js`:

```js
window.__APP_CONFIG__ = { apiBaseUrl: 'http://localhost:8080/api/v1' };
```

If nothing is set it defaults to `http://localhost:8080/api/v1`. The Docker image regenerates this file at startup from the `API_BASE_URL` environment variable. The API allows the Angular dev server origin through CORS (`CORS_ALLOWED_ORIGINS` on the API side, `http://localhost:4200` by default).

## Test accounts

The seeded API database contains these fictional accounts (all with the password `password`):

| Email               | Role   | Notes                                |
| ------------------- | ------ | ------------------------------------ |
| `super@example.com` | super  | Owns "Doe Family"; can manage users  |
| `admin@example.com` | editor | Member of "Doe Family"               |
| `other@example.com` | super  | Not assigned to a family             |

Login uses email, not a username. You can also register a new account (it defaults to the `editor` role), and super admins can create reader/editor users from the Users page.

## Languages

Translations live in `src/app/i18n/`:

- `en.ts` is the source of truth for the keys.
- `ar.ts`, `tr.ts` and `de.ts` are typed against the English keys, so a missing translation is a compile error.
- The selected language is stored in `localStorage`; Arabic switches the document to RTL.

## Project structure

```
src/app/
├── auth/            login and register pages
├── browse/tree/     family tree browse view
├── families/        families list + family form
├── persons/         persons list + person form
├── users/           users list + user form (super only)
├── guards/          auth and role route guards
├── i18n/            translation dictionaries, service and pipe
├── interceptors/    JWT interceptor
├── nav/             header navigation
├── shared/          logo and footer components
├── api.service.ts   thin HTTP wrapper
├── auth.service.ts  token + current user state
├── models.ts        API types
├── config.ts        API base URL and storage keys
└── app.routes.ts    routes
```

## Scripts

| Command         | Description                        |
| --------------- | ---------------------------------- |
| `npm start`     | Run the dev server on port 4200    |
| `npm run build` | Production build into `dist/`      |
| `npm test`      | Run unit tests (no specs yet)       |
| `npm run ng`    | Angular CLI passthrough            |

## Docker

Build and run the app with nginx serving the production bundle:

```bash
docker compose up -d --build
```

Open `http://localhost:8091` (or your `FRONTEND_PORT`).

Configuration via environment variables (see `.env.example`, copy it to `.env` to override):

| Variable        | Default                        | Description                                                                 |
| --------------- | ------------------------------ | --------------------------------------------------------------------------- |
| `FRONTEND_PORT` | `8091`                         | Port the app is published on                                                |
| `API_UPSTREAM`  | `host.docker.internal:8090`    | Where nginx proxies `/api/` (the family-tree API, host-published port)      |
| `API_BASE_URL`  | `/api/v1`                      | API base URL used by the browser; same origin through the proxy, so no CORS  |

Without compose:

```bash
docker build -t family-tree-app .
docker run -d --name family-tree-app -p 8091:80 \
  -e API_UPSTREAM=host.docker.internal:8090 \
  --add-host host.docker.internal:host-gateway family-tree-app
```

If you set `API_BASE_URL` to an absolute URL on another origin, also allow the app's origin in the API's `CORS_ALLOWED_ORIGINS`.

## Privacy notes

> Also available in-app at `/privacy` (linked from the demo hint and footer). It covers the controller, processed data, legal bases (GDPR/DSGVO), browser storage (§ 25 TDDDG), encryption, retention, your rights and the lack of tracking.

- This is a **demo application**. Only enter fictional data (fake names, dates and notes).
- Sensitive fields (person names, dates, spouse names, notes, user names and emails) are **stored encrypted** at rest. The encryption is reversible: the API decrypts them only for authorized responses, so the stored data is protected while it sits in the database. Encryption does not replace HTTPS for data in transit.
- The login token (JWT) is kept in `localStorage` as strictly necessary storage (§ 25(2) TDDDG).
- The **language preference is only persisted after consent** via the in-app banner; declining keeps it in memory for the visit and stores nothing (§ 25(1) TDDDG). The consent decision itself is remembered so the banner does not reappear.
- Super admins can delete their own account in-app under **Account** (after deleting the families they own). Editors/readers cannot delete their own account; a super admin can remove them. Deletion removes the account record, unlinks records you created, and clears browser storage.
- The demo database can be reset or discarded at any time. Inactive super (owner) accounts with no successful login for 90 days are automatically deleted by a scheduled cleanup, together with the families they own.
- No analytics or third-party trackers are included.

## License

[MIT](LICENSE) © 2026 Abdullah Alaswad

## Links

- Author: [www.abdullah-alaswad.link](https://www.abdullah-alaswad.link)
- Source: [github.com/abdoun/family-tree-app](https://github.com/abdoun/family-tree-app)
- API: [github.com/abdoun/family-tree-api](https://github.com/abdoun/family-tree-api)
