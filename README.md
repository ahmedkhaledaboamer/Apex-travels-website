# Apex Aora Travels

| Folder | What it is | Run |
|---|---|---|
| `website/` | The public website (React + Vite, Arabic/English) | `cd website && npm install && npm run dev` → http://localhost:5173 |
| `dashboard/` | Content dashboard (English, front-end only) | `cd dashboard && npm install && npm run dev` → http://localhost:5174 |
| `erp/` | Back-office ERP: bookings, customers, leads, campaigns, trips, services, suppliers, accounts, reports (Arabic/English, front-end only). See `erp/README.md` | `cd erp && npm install && npm run dev` → http://localhost:5175 |

## What the dashboard manages

- **Trips:** UAE trips, international programs (Europe / Egypt / Saudi Arabia), Umrah packages
- **Pricing:** all prices in one table, bulk % changes, currency label, CSV export
- **Website:** hero slides, photo gallery, customer reviews, FAQs, stats bar
- **Settings:** phone, WhatsApp, email, address, opening hours, map, social links

Tools: global search (Ctrl+K, English or Arabic), per-page search (`/`), filters, sorting, list/grid views,
bulk show/hide/delete, undo/redo (Ctrl+Z / Ctrl+Shift+Z), "needs attention" checks, activity log,
change list before publishing, import/backup/reset, dark mode. Press `?` in the dashboard for all shortcuts.

## Publishing (no server needed)

The dashboard keeps edits in the browser (autosaved). To make them live:

1. **Publish → Export content.json** (or Ctrl+S) and save it as `website/public/content.json`.
2. Rebuild/upload the website (`cd website && npm run build`, upload `dist/`) — or upload just the new
   `content.json` next to `index.html` on the host.

The site loads `content.json` before it renders; without it, the built-in data in `website/src/data/` is used.
The shared format is `website/src/content/schema.ts` (the dashboard imports it directly).

> Edits live in one browser. To continue on another computer, use **Publish → Import a file** with the latest `content.json`.
> The dashboard has no login — run it locally rather than putting it online.
