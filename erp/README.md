# Apex Aora ERP

Back-office system for the travel agency: sales, customers, marketing, group trips, services, suppliers and accounts.
Arabic (RTL) by default, with an English switch. Light and dark mode.

```bash
cd erp
npm install
npm run dev      # http://localhost:5175
npm run build    # static files in dist/
```

## Sign in

The ERP opens on a login page. Demo accounts:

| User | Password | Role |
|---|---|---|
| `admin` | `admin123` | Admin: everything |
| `sara` | `sara123` | Staff: no expenses, treasury, reports, HR or settings |

While `admin` still has the default password, the login page shows it as a hint. Change it from the account menu (top bar → Change password).
Admins add users, set roles and reset passwords in **Settings → Users**. The activity log records who did each action.

Language and light/dark mode are in the top bar (and on the login page).

## Modules

The sidebar has nine groups, each with its own sections. **Ctrl K** (or `/`) searches customers, bookings, visas, tickets, leads, trips and suppliers. **Quick add** creates any record from anywhere.

| Group | Sections |
|---|---|
| **Main** | **Overview**: month-to-date sales, profit and cash vs. the same days last month, receivables, 12-month chart, departures, unpaid balances, follow-ups, passports. **Calendar**: departures and returns, travel dates, flights, visa dates, tasks, follow-ups and leave in one month view. **Tasks** |
| **Sales** | **Bookings**: customer + items (service list, group trip or free text) with price, cost and supplier per item; discount or promo code; VAT; payments; tax invoice; duplicate. **Quotations**: draft bookings, one click to confirm. **Invoices**: due date (booking date + payment terms), open / overdue / paid, print, record payment, WhatsApp reminder |
| **Customer relations** | **Customers** (file with bookings, payments, statement), **Company accounts**, **Passports & documents** (expired, expiring, and customers travelling on a passport that is not valid for 6 months after travel), **Complaints & ratings** (cases, resolution time, average rating) |
| **Marketing** | **Leads** (pipeline board, convert to customer), **Campaigns** (spend, cost per lead, ROI), **Promotions** (discount codes: % or fixed, dates, minimum, use limit; uses and revenue per code) |
| **Operations** | **Group trips** (seats, manifest), **Visas** (documents → submitted → in process → decision → delivered; late files), **Air tickets** (PNR, route, upcoming flights, refunds), **Services & prices**, **Suppliers** (what we owe, pay supplier) |
| **Finance** | **Receipts**, **Expenses**, **Treasury & banks**: one account per payment method (opening balance + receipts − expenses) and a ledger with a running balance |
| **Reports** | **Profit & loss** (or cash flow) by month, **Sales analysis** (by service type, customer, employee, source, trip), **Receivables aging** (current, 1–30, 31–60, 61–90, 90+ days overdue), **VAT** by quarter. CSV export and print |
| **Human resources** | **Team**, **Payroll** (draft = salary + commission − unpaid leave; edit allowances and deductions; posting creates one salaries expense, and can be undone), **Leave** (requests, approve / reject, who is off today, annual leave used of 30 days) |
| **Settings** | Company details, payment terms, numbering, opening balances; backup / import; activity log |

## How the numbers are calculated

- **Sales** count confirmed and completed bookings by booking date, excluding VAT.
- **Direct cost** = the cost of the items in those bookings. **Gross profit** = sales − direct cost.
- **Operating expenses** = all expenses except supplier payments, because supplier payments settle the direct cost already counted.
- **Customer balance** = invoiced total (including VAT) − payments received.
- **Supplier balance** = cost of their items in active bookings − expenses paid to them.
- **Account balance** (treasury) = opening balance + receipts by that method − expenses paid by that method. Transfers between accounts are not recorded.
- **Overdue** = unpaid balance after the due date (booking date + payment terms in Settings).
- **Promo code** discount is recalculated whenever the booking total or date changes; a code outside its dates, under its minimum or past its use limit gives no discount.

## Data

This version is **front-end only**. All data is saved in the browser (localStorage) on the computer where it is used.
That means:

- Each browser has its own copy: employees do not share data.
- Use **Settings → Download backup** regularly, and **Import backup** to move to another computer.
- Clearing the browser's site data deletes it.
- The login only protects the screen. Passwords are hashed, but the data itself sits unencrypted in the browser, and anyone with access to that browser can read it. Do not put it on a public URL with real customer data until it has a server with real accounts.

The first time it opens, the ERP loads demo data. **Settings → Delete all data** starts clean (company settings are kept).

To make it a multi-user system later, the store in `src/store.tsx` is the only place that reads and writes data:
replace it with an API or a database (e.g. Supabase), and move sign-in (`src/lib/auth.tsx`) to the server. The rest of the app does not need to change.

## Code map

- `src/types.ts`: data model
- `src/store.tsx`: database in localStorage (save, delete, backup)
- `src/lib/calc.ts`: totals, balances, reports
- `src/i18n.tsx`: Arabic/English text and number/date formats
- `src/seed.ts`: demo data
- `src/components/`: table, forms, dialogs, charts, UI parts
- `src/pages/`: one file per section
