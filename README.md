# Konnach · كنّاش

An order notebook for Tunisian wholesalers: clients, orders, part payments and who still owes what, in French and Arabic. A public landing page opens onto a full admin dashboard with two roles.

Demo portfolio project by **Mohamed Aziz Masri**. Konnach is a fictional product; every client, phone number and amount is made up.

**Live demo:** https://konnach-tn.vercel.app

## Demo accounts

| Role | E-mail | Password |
| --- | --- | --- |
| Manager (admin) | `admin@konnach.example` | `konnach-2026` |
| Employee | `employe@konnach.example` | `konnach-2026` |

The login page also opens either account in one click while `DEMO_MODE=true`. Visitors share the same data; `npm run seed -- --force` puts it back to its starting point.

## Screenshots

_Add here: landing page, dashboard, order page, Arabic dark mode, mobile._

## Features

- **Dashboard**: 30-day sales, orders and new clients compared with the 30 days before, money still owed, billed against collected by month (Recharts, with a table view), orders by status, sales by city, biggest debts.
- **Orders**: create, edit, follow from new to delivered, record part payments, cancel, reopen, delete. Search, filters, sorting and pagination live in the address bar, so a view can be shared or reloaded.
- **CSV export** of exactly what the filters show, ready for Excel in French (semicolons, decimal commas, accents).
- **Clients**: contact details, balance and order history.
- **Activity log** (manager): who did what, and when.
- **Team** (manager): create accounts, change roles, disable access at once.
- French and Arabic with real RTL, light and dark themes, reduced motion respected and adjustable, loading, empty and error states on every screen.

| | Manager | Employee |
| --- | --- | --- |
| Orders, clients, payments, CSV | ✓ | ✓ |
| Delete an order or a client | ✓ | |
| Activity log, team accounts | ✓ | |

Roles are enforced by the API, not only hidden in the interface.

## Stack

- **Front**: React 19, Vite 6, TypeScript strict, Tailwind CSS 4, Framer Motion, React Router 7, Recharts, Radix Dialog
- **API**: Express 5 in one Vercel function, Mongoose 9, Zod 4, helmet, CORS, rate limiting, JWT in an httpOnly cookie, bcrypt
- **Data**: MongoDB Atlas online; a real MongoDB in memory for local work and tests

## Run it locally

```bash
npm install
npm run dev     # web on http://127.0.0.1:5177, API on http://127.0.0.1:3004
```

No configuration needed. The first start downloads MongoDB once (several hundred MB, a few minutes), fills it with the demo data and keeps it in memory: changes last until the API restarts. To use Atlas instead, copy `.env.example` to `.env` and set `MONGODB_URI`.

| Command | What it does |
| --- | --- |
| `npm run build` | Type checks, then the production build |
| `npm run lint` | ESLint |
| `npm test` | API tests on a real MongoDB: roles, payments made at the same moment, status steps, CSV |
| `npm run seed` | Fills the database in `MONGODB_URI` with the demo data. Refuses if it already holds orders, unless you add `-- --force` |

## Environment variables

| Name | Needed online | Purpose |
| --- | --- | --- |
| `MONGODB_URI` | yes | Atlas connection string |
| `JWT_SECRET` | yes | Signs the session cookie, 32 characters or more. The API refuses to start without it |
| `DEMO_MODE` | demo only | `true` opens the one-click accounts |
| `CORS_ORIGINS` | optional | Other front-end origins allowed to call the API |
| `PORT` | no | Local API port |

> `DEMO_MODE=true` lets anyone in as manager. Never set it for a real business.

## Deploy to Vercel

1. In MongoDB Atlas, create a free cluster and a database user. Under Network Access, allow `0.0.0.0/0`: Vercel has no fixed address, so use a long random database password.
2. Import the repository in Vercel (preset: Vite) and add `MONGODB_URI`, `JWT_SECRET` and `DEMO_MODE=true`.
3. Fill the database once from your computer: put the same `MONGODB_URI` in `.env`, then `npm run seed`.
4. If the address is not `konnach-tn.vercel.app`, replace it in `index.html`, `src/lib/seo.ts`, `public/robots.txt` and `public/sitemap.xml`.

`vercel.json` sends `/api/*` to the single function in `api/index.ts` and every other path to the React app.

## Structure

```
api/index.ts     Vercel entry point
server/          Express app: routes, models, seed data, local server
shared/          Types used on both sides, Zod schemas
src/             React app: pages, components, FR and AR dictionaries
tests/           API tests
```

Amounts are stored as whole millimes (1 DT = 1000), so totals are always exact.

## Copyright

© 2026 Mohamed Aziz Masri. All rights reserved.
