# SmartPOS backend

Django 5.2 + Django REST Framework + PostgreSQL. API foundation for the React/Vite SmartPOS internship project.

## Windows setup (PowerShell)

This ZIP contains a `backend/` folder, not your existing React project or virtual environment. Back up your existing backend before merging files. Keep the original `.venv` at its original location; do not move it to another path. If you already have working models or settings, compare before overwriting. No `.env`, credentials, database or installed packages are included.

From `F:\smartpos\backend`:

```powershell
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -m pip check
Copy-Item .env.example .env
python -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())"
```

If `.env` already exists, do not overwrite it; update its keys instead. Paste the generated secret into `.env`. Use real PostgreSQL connection settings, not the example password.

### PostgreSQL

Connect in pgAdmin as your PostgreSQL administrator (usually `postgres`) to the `postgres` database. Run these statements separately with autocommit enabled. Replace the example password first. Do not commit the password.

```sql
CREATE ROLE smartpos_user WITH LOGIN PASSWORD 'your-strong-local-password';
CREATE DATABASE smartpos_db OWNER smartpos_user;
```

If the role or database already exists, reuse it and make sure the role owns the database. Set DB_USER and DB_PASSWORD in `.env` accordingly. DB_ENGINE defaults to PostgreSQL. `DB_ENGINE=sqlite` is available only for local smoke tests; SQLite does not verify PostgreSQL row locking or concurrency.

### Migrations and run

This starter intentionally ships with empty migration packages; generate the initial migrations on your machine. Start with a fresh database because this project uses a custom User model. Do not reset or delete any existing database that contains important data.

```powershell
python manage.py check
python manage.py makemigrations accounts products suppliers customers inventory purchases sales payments
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

Health check: http://127.0.0.1:8000/api/v1/health/

Django admin: http://127.0.0.1:8000/admin/

Create manager and cashier users in Django admin; set their role and do not give ordinary cashiers staff/superuser privileges. Superusers are treated as managers by the API even if their stored role is CASHIER.

### Automated tests

```powershell
$env:DB_ENGINE = 'sqlite'
python manage.py test
Remove-Item Env:DB_ENGINE
```

These tests are included but were not executed in the artifact generation environment. Python syntax was checked. Run the tests locally. PostgreSQL concurrency tests are not included; a real deployment requires further testing. To run the same tests on PostgreSQL, use a separate local test configuration whose database role can create a test database (do not grant production app roles this permission).

Commit the generated migration files to Git. Never commit `.env` or `.venv`.

## React integration

Set `VITE_API_URL=http://127.0.0.1:8000/api/v1/` in the frontend environment. Allowed development origins are localhost:5173 and 127.0.0.1:5173. Use the JWT access token in the `Authorization: Bearer <access>` header. Refresh at `/api/v1/auth/refresh/`. Do not store long-lived tokens in localStorage; implement a deliberate token/session strategy before production. Never put secrets in Vite environment variables.

## API quick start

All paths below are under `/api/v1/`. Except health, login and refresh, endpoints require authentication. JSON examples assume IDs of 1; replace them with IDs returned by your database. Standard list responses are paginated (`results`).

| Method | Path | Use |
| --- | --- | --- |
| GET | health/ | API/database connectivity |
| POST | auth/login/ | Username/password -> access + refresh |
| POST | auth/refresh/ | Refresh access token |
| GET | auth/me/ | Current user |
| GET/POST | categories/ | List/create categories |
| GET/PATCH | categories/{id}/ | Read/update category |
| GET/POST | products/ | List/create products |
| GET/PATCH | products/{id}/ | Read/update/deactivate product |
| GET | inventory/ | Stock movement history |
| POST | inventory/adjust/ | Manual stock IN/OUT |
| GET | inventory/low-stock/ | Low stock products |
| GET/POST | suppliers/ | List/create suppliers |
| GET/PATCH | suppliers/{id}/ | Read/update/deactivate supplier |
| GET/POST | purchases/ | List/record received purchases |
| GET | purchases/{id}/ | Purchase details |
| GET/POST | customers/ | List/create customers |
| GET/PATCH | customers/{id}/ | Read/update/deactivate customer |
| POST | sales/checkout/ | Complete checkout atomically |
| GET | sales/ | Sales history |
| GET | sales/{id}/receipt/ | Receipt data |
| POST | sales/{id}/refund/ | Record returned item/refund |
| GET | refunds/ | Refund history |
| GET | payments/ | Payment records |
| GET | dashboard/ | Today's stats |
| GET | reports/sales/?start=2026-12-01&end=2026-12-31 | Sales/refunds/profit estimate |
| GET | reports/inventory/ | Inventory summary |

Manager/superuser accounts manage master data, adjustments, purchases, refunds and reports. Cashiers can browse active products, categories and customers, complete sales and view their own sales/payment history. User creation is through Django admin; there is no public signup or user-management API.

### Example requests (Postman, raw JSON)

Login: POST `auth/login/`
```json
{"username":"admin","password":"your-password"}
```

Create category: POST `categories/`
```json
{"name":"Drinks"}
```

Create product: POST `products/`
```json
{"category":1,"name":"Water","sku":"WATER-001","cost_price":"0.30","selling_price":"1.00","low_stock_threshold":5}
```

Create stock: POST `inventory/adjust/`
```json
{"product":1,"quantity":20,"kind":"IN","note":"Initial stock"}
```

Checkout: POST `sales/checkout/`
```json
{"checkout_key":"0997e7d5-9c77-4f6e-8d6c-c5189cd050e1","items":[{"product":1,"quantity":2}],"method":"CASH","received":"5.00","discount":"0.00"}
```

Generate a new UUID (e.g. `crypto.randomUUID()` in React) for each new checkout; reuse the same UUID and unchanged payload when retrying the same checkout. The backend reads actual prices, checks stock, records payment and reduces stock in a transaction. Discounts are manager-only in this starter. Money is USD and two decimal places.

Create supplier: POST `suppliers/` with `{"name":"Example Supplier"}`. Receive purchase: POST `purchases/` with `{"supplier":1,"items":[{"product":1,"quantity":10,"unit_cost":"0.30"}]}`. This records an already received purchase, not a multi-stage purchase order.

Refund: POST `sales/1/refund/` with `{"item":1,"quantity":1,"reason":"Customer returned item"}`. This records a refund and returns the item to saleable stock; it does not transfer money. The item ID is the sale item ID, not product ID. Non-resellable returns and refund retry protection are not implemented.

## Scope and limitations

This is an MVP backend starter for development, not a certified or production-ready POS. All 11 proposed apps are present. Implemented source covers authentication, basic role checks, categories/products, suppliers/customers, stock movements, received purchases, cash/simulated QR/card checkout, payment records, receipt JSON, refund records, and basic reports. Reports estimate gross profit using last recorded product cost at time of sale, not FIFO or weighted-average accounting. No tax engine, real payment gateway, real money transfer, PDF/thermal printing, multi-branch, cash reconciliation, inventory valuation accounting, public registration, purchase approval workflow, or multi-currency. Admin access and secrets must be configured securely; production security, audit and load testing remain necessary. No React UI included. Django and DRF could not be installed in the generation environment, so runtime behavior is unverified until you execute the setup and tests.
