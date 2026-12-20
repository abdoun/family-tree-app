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

The API base URL is defined in [`src/app/config.ts`](src/app/config.ts):

```ts
export const API_BASE_URL = 'http://localhost:8080/api/v1';
```

Change it there if your API runs elsewhere. The API allows the Angular dev server origin through CORS (`CORS_ALLOWED_ORIGINS` on the API side, `http://localhost:4200` by default).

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

## Privacy notes

> Also available in-app at `/privacy` (linked from the demo hint).

- This is a **demo application**. Only enter fictional data (fake names, dates and notes).
- Sensitive fields (person names, dates, spouse names, notes, user names and emails) are **stored encrypted** at rest. The encryption is reversible: the API decrypts them only for authorized responses, so the stored data is protected while it sits in the database. Encryption does not replace HTTPS for data in transit.
- The demo database can be reset or discarded at any time.
- The JWT is kept in the browser's `localStorage`. To sign out on a shared machine, use **Logout**; clearing site data also removes the token and the saved language choice.
- No analytics or third-party trackers are included.

## License

[MIT](LICENSE) © 2026 Abdullah Alaswad

## Links

- Author: [www.abdullah-alaswad.link](https://www.abdullah-alaswad.link)
- Source: [github.com/abdoun/family-tree-app](https://github.com/abdoun/family-tree-app)
- API: [github.com/abdoun/family-tree-api](https://github.com/abdoun/family-tree-api)
