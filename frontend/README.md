# SmartPOS frontend

React + Vite + Tailwind CSS + Axios + Zustand + React Router + Lucide + Recharts.
Designed against the original SmartPOS Django backend archive and the confirmed checkout serializer and sale response in your conversation. No backend replacement is included. The UI uses actual APIs; no demo data is injected into your database.

## Install on Windows (VS Code / PowerShell)

1. Stop any Vite server with Ctrl+C. Back up your existing `F:\smartpos\frontend` folder (for example, rename it to `frontend_backup`). Do not delete or replace `backend`.
2. Extract `SmartPOS_frontend_final.zip` into `F:\smartpos`. The ZIP contains a top-level `frontend` folder. You should have `F:\smartpos\frontend\package.json` and `F:\smartpos\backend\manage.py`.
3. Use Node.js 22 LTS (22.12 or newer; package versions may also support newer LTS releases). In a new PowerShell terminal:

```powershell
cd F:\smartpos\frontend
node -v
npm -v
npm install
npm run build
npm run dev
```

4. In a separate terminal, keep Django running:

```powershell
cd F:\smartpos\backend
.\.venv\Scripts\Activate.ps1
python manage.py runserver
```

5. Visit http://localhost:5173/ and sign in as `admin` with your existing Django superuser password. No new account, database or migrations are needed for the frontend.

The included `.env` contains only public local configuration. If it is missing, run `Copy-Item .env.example .env` in the frontend folder. Never put passwords, access tokens, database credentials or Django secret keys in Vite environment variables.

## Configuration

- `VITE_API_URL=http://127.0.0.1:8000/api/v1/`
- `VITE_CURRENCY=USD` (display only; amounts are not converted). Dates display in Asia/Phnom_Penh.
- Django's `CORS_ALLOWED_ORIGINS` must include `http://localhost:5173` (the original settings already include this and `http://127.0.0.1:5173`). Restart Django after modifying its environment. Vite uses port 5173 with strictPort to avoid a surprise CORS mismatch.
- The backend API remains authoritative for permissions, stock, prices, discounts, refund amounts and sales totals. The frontend never mutates the stock_quantity field directly.

## Pages and API mapping

| Screen | API |
| --- | --- |
| Login / profile | POST auth/login/, POST auth/refresh/, GET auth/me/ |
| Dashboard | GET dashboard/, GET sales/ |
| Products | GET/POST products/, PATCH products/{id}/; optional multipart product image |
| Categories | GET/POST categories/, PATCH categories/{id}/ |
| Customers | GET/POST customers/, PATCH customers/{id}/ |
| Suppliers | GET/POST suppliers/, PATCH suppliers/{id}/ |
| Purchases | GET/POST purchases/ |
| Inventory | GET inventory/, GET inventory/low-stock/, GET products/, POST inventory/adjust/ |
| POS | GET products/, customers/, categories/; POST sales/checkout/ |
| Sales and receipts | GET sales/, GET sales/{id}/receipt/ |
| Refunds | POST sales/{id}/refund/, GET refunds/ |
| Payments | GET payments/ |
| Reports | GET reports/sales/?start=YYYY-MM-DD&end=YYYY-MM-DD, GET reports/inventory/ |

All paths are relative to `/api/v1/`. Lists support Django pagination; pickers and the POS load all pages. The POS uses a per-checkout UUID and stores the exact pending payload in sessionStorage for retry after ambiguous network failures; use the same browser tab to retry. Purchases, adjustments and refunds do not have backend idempotency keys. If a request times out or has an uncertain result, check the history before repeating it. Do not repeatedly submit a transaction.

Manager access: Django `is_superuser` or role ADMIN/MANAGER. Cashiers can browse the active catalog and customers, sell, and see their own sales and payments. Discounts, refunds, stock operations, reports and most record edits are manager-only. The current backend has no user CRUD API; use Django Admin for user creation and role assignment. Its catalog/customer/supplier viewsets do not expose DELETE. Use the active flag to retire records where supported. Payments are read-only; QR and card are simulations, not actual bank integrations. Refund records do not issue electronic money transfers. The dashboard chart compares today's aggregate values, not invented time-series history. Reports export the actual API summary to CSV.

## Source structure

```text
frontend/
  src/
    components/  common/ Sidebar and Navbar; ui/ controls; Receipt.jsx
    layouts/     AuthLayout and AdminLayout
    routes/      AppRoutes and authentication/role guards
    pages/       auth/Login, Dashboard, Products, Categories, Suppliers, Customers,
                 MasterData (shared), Purchases, Inventory, POS, Sales,
                 Payments, Refunds, Ledgers (shared), Reports, Profile
    services/    Axios, automatic token refresh, authentication
    store/       Zustand auth and cart state
    utils/       Money, dates, CSV export
    App.jsx      Session restoration and AppRoutes
    main.jsx     React entry point
    index.css    Tailwind and custom responsive styles
  .env / .env.example
  package.json
  vite.config.js
  tailwind.config.js
  postcss.config.js
```

## Integration smoke test

1. Open `http://127.0.0.1:8000/api/v1/health/` and check database connected.
2. Sign in with your existing admin account. Dashboard should show your earlier transactions, refunds and inventory from the actual database.
3. Browse Products, Categories, Suppliers, Customers. Add or edit a disposable test record; verify Django Admin sees the change. Do not create duplicate SKUs or barcodes.
4. Receive a small purchase and verify the stock movement. Then adjust stock and verify low-stock status.
5. Open POS. Add an in-stock item, optionally select a customer, enter sufficient cash, complete the sale. Verify receipt total, cash and change, and check inventory decreases. Print receipt via your browser.
6. Open Sales history and refund one eligible item with a reason. Verify refund ledger and inventory restock. This writes real test records to your local database.
7. View Payments and Reports; set the report dates to the date of your transactions and export CSV.
8. Create a test CASHIER through Django Admin and verify its sidebar, restricted routes and own sales history. Log out after testing.
9. Let the access token expire and open another protected page; the Axios interceptor should refresh and retry. If the refresh token expires, sign in again.

## Verification and limitations

Final consolidated version: all JavaScript/JSX source and config files were checked for syntax, local imports, named/default exports and duplicate barrel exports. CSS was parsed with PostCSS. The npm registry could not be reached (DNS EAI_AGAIN); a dependency-resolved Vite build and browser test could not be performed here. Run `npm install` and `npm run build` on your computer. Live integration with your local PostgreSQL/Django database is not accessible from this environment. The original backend archive was inspected, but if you changed endpoints or serializers after extraction, adapt the corresponding page or service. No package lock was generated because dependency installation failed; commit the lockfile created locally after a successful install. Tokens are stored in sessionStorage for local development, and are accessible to JavaScript; before production, review XSS/CSP, HTTPS, authentication strategy, deployment, monitoring and payment security. This is an internship starter, not certified production retail software.

## Modular page update

Each master-data page now defines its own form configuration and uses the shared MasterData component. Payments and Refunds have separate route components over Ledgers. The previous components/ui.jsx is replaced by components/ui/index.js and individual named-export modules. Remove the old ui.jsx when upgrading to avoid ambiguous imports. Back up the frontend first. No backend changes are needed.

## Final consolidated layout and import repair

This version includes the previous modular pages, the common navigation components, AuthLayout, AdminLayout, four route modules, and the Login moved into pages/auth. Receipt stays in components. The UI barrel contains exactly one export for Pill. Extract to a fresh frontend directory rather than merging over the older copies. Empty public/ and src/assets/ directories are included for future assets.
