# SmartCanteen 2.0 — MongoDB edition

Campus food and printing preorder system. The entire application is JavaScript/JSX with React + Vite, Express, MongoDB/Mongoose and Cloudinary authenticated media storage. It is a functional local MVP with three roles, not a production security certification.

## 1. Setup on your PC

You need Node.js 24 (or a compatible Node.js 22.13+ installation), npm, and one MongoDB database. No Docker or TypeScript.

1. **MongoDB Atlas (recommended if you already use it):** create a database user with access only to your SmartCanteen DB, allow your PC's IP in Network Access, and copy the driver connection URI. Use TLS and do not disable certificate verification. Or run a local MongoDB service on port 27017.
2. Extract the ZIP, open the SmartCanteen folder, and copy the example env file:
   ```bash
   cd SmartCanteen
   cp .env.example .env
   npm ci
   ```
3. Edit the root `.env`:
   ```dotenv
   MONGODB_URI=mongodb://127.0.0.1:27017/smartcanteen
   MONGODB_DB_NAME=smartcanteen
   DEMO_MODE=false
   ```
   For Atlas replace the URI with your own connection string. Don't share it or put credentials in frontend variables. The MongoDB database and collections are created and indexed automatically; there is no Prisma migration or SQLite file. This edition starts with a fresh MongoDB database; it does not transfer older SQLite accounts/orders.
4. For local development:
   ```bash
   npm run dev
   ```
   React frontend: http://127.0.0.1:5173. Express API: http://127.0.0.1:4000. Vite proxies `/api`.
   To run either service separately, use `npm run dev:api` and `npm run dev:web` in separate terminals.
5. For a local built app on your PC:
   ```bash
   npm run build
   npm run start:api
   ```
   In a second terminal run `npm run start:web` and open http://127.0.0.1:4173. The frontend preview proxies `/api` to the API at http://127.0.0.1:4000. Both services expect MongoDB to be reachable. Stop each with Ctrl+C.

### Local demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Admin | admin@smartcanteen.test | AdminDemo123! |
| Canteen staff | vendor@smartcanteen.test | CanteenDemo123! |

Students can sign up. Public signup never accepts a staff or admin role. Admin and vendor accounts seed only when missing. Before a real deployment, set your own **ADMIN_EMAIL, ADMIN_PASSWORD, VENDOR_EMAIL, VENDOR_PASSWORD** in `.env` before first startup on an empty database. Do not use demo passwords. Editing env after creation does not silently overwrite stored passwords. Existing Mongo accounts can change passwords in My Profile.

## 2. Print service setup (Cloudinary)

Students choose PDFs/JPGs/PNGs (up to 4 MB, PDFs up to 100 pages), paper A4/A3, copies (1–20), and compare both B&W and colour totals before submitting. PDF page count is calculated locally and verified by the backend; prices are always enforced server-side. Sample rates: A4 B&W ₹2/page and Colour ₹5/page; A3 B&W ₹4/page and Colour ₹10/page. Admin can edit the rates; submitted requests retain their amount.

To enable actual document uploads:
1. Create/use your Cloudinary product environment. In its Dashboard, copy the **API Environment variable** or the cloud name, API key and API secret. Set only in backend root `.env`:
   ```dotenv
   # Replace with your own real URL, never expose it in frontend or Git:
   CLOUDINARY_URL=cloudinary://YOUR_KEY:YOUR_SECRET@YOUR_CLOUD_NAME
   PRINT_UPLOADS_ENABLED=true
   DEMO_MODE=false
   ```
   Alternatively set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET separately.
2. Free Cloudinary accounts may block PDF delivery by default. Review [Cloudinary PDF documentation](https://cloudinary.com/documentation/ts_how_to_upload_manage_and_deliver_pdf_files) and the Security setting for PDF/ZIP delivery. SmartCanteen accepts only PDF, JPG, PNG; Office documents must be exported to PDF first.
3. Restart the backend and sign in as a student. Select Print service, upload a synthetic test document and verify the file can be downloaded from the staff Print queue.
4. Staff accepts and prints manually, marks Ready, then checks pickup code after payment. No automatic printer driver integration or payment gateway is included.
5. Admin → Print queue → Edit rates for actual per-page prices.

Uploads use authenticated Cloudinary assets; only the owner/student and authorized staff/admin can access an active request's file through the API. The backend streams a short-lived signed download and never exposes the Cloudinary signing secret in frontend code. Collected/cancelled requests attempt private asset deletion; staff/admin can retry failures. No public asset URL is stored or returned. The app intentionally disables actual uploads in the hosted demo. Before enabling real production uploads, configure file safety scanning, Cloudinary backup/retention policy, orphan cleanup, persistent metadata storage, TLS, and appropriate access rules. Set PRINT_PERSISTENCE_CONFIRMED=true in production only after that storage/retention review.

## 3. Roles and main workflow

| Access | Student | Canteen staff | Admin |
| --- | --- | --- | --- |
| Sign up, sign in/out, own profile/password | Student signup | Login/profile | Login/profile |
| Browse food and place/track own orders | Yes | No | Management |
| Create own print requests and tracking | Yes | No | Management |
| Accept/prepare/ready/collect food orders | No | Yes | Yes |
| Download and manage print requests | Own active files | Yes | Yes |
| Add/edit food and availability | No | Yes | Yes |
| Set print rates | No | Read only | Yes |
| View users, add staff, role change or activate/deactivate | No | No | Yes |

Admin accounts are separately seeded and protected from accidental promotion/deactivation. Role changes and account deactivation revoke sessions. Password changes revoke other sessions. All permissions enforced on server; clients cannot choose their role at signup or submit a different price.

## 4. Code structure

```
backend/
  server.js
  src/
    app.js
    config/              environment and session config
    database/            MongoDB connection and starter seed
    models/              Mongoose schemas / repository queries
    controllers/         validation, auth, food and print business rules
    routes/              Express routing
    middleware/          role guard, cookie session, secure multipart uploads
    services/            Cloudinary private storage
    utils/               security and HTTP helpers
frontend/src/
  App.jsx / main.jsx
  api/                   API client
  pages/                 StudentPage, VendorPage, PrintPage
  components/            common, student, vendor, admin and prints
  styles/                modular CSS
  utils/
tests/                   API, model and browser checks
scripts/                 Netlify build and real Mongo tests
```

Mongo collections: `users`, `sessions`, `menu`, `orders`, `print_jobs`, `print_rates`. Sessions use a hashed opaque token in HttpOnly cookies and expiry checks/TTL index. Orders store item price snapshots and guarded status transitions; Mongo IDs are stable UUID strings. Print jobs store protected asset IDs, not public URLs.

### API

- `/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`
- `GET/PATCH /api/profile`, `POST /api/profile/password`
- `GET /api/menu`, `GET/POST /api/orders`, `POST /api/orders/:id/cancel`
- `GET/PATCH /api/vendor/orders[/id]`, `POST/PUT/PATCH /api/vendor/menu[/id]`
- `GET /api/admin/users`, `POST /api/admin/staff`, `PATCH /api/admin/users/:id`
- `GET /api/prints/config`, `GET/POST /api/prints` (POST multipart)
- `GET /api/prints/queue`, `GET /api/prints/:id/file`, `POST /api/prints/:id/cancel`
- `PATCH /api/prints/:id/status`, `POST /api/prints/:id/cleanup`, `PATCH /api/prints/rates`

## 5. Testing and production considerations

```bash
npm test
npm run build
```
The default test suite runs real HTTP through Express with a disposable in-memory repository adapter, Mongoose schema validations, and a fake protected-file adapter. To run the same tests against **real MongoDB**:
```bash
# Requires a working MongoDB service; use a dedicated TEST database/server.
TEST_MONGODB_URI="mongodb://127.0.0.1:27017" npm run test:mongo
```
This uses randomly named test-only databases and deletes those specific test databases; it never uses your application MONGODB_URI. Without TEST_MONGODB_URI, the command attempts a disposable MongoMemoryServer (downloads the Mongo binary). The cloud execution environment blocked actual mongod startup; these real DB tests are supplied but not claimed passed there. See TEST-RESULTS.md. Optional browser tests require Playwright/Chromium, after build: `node tests/browser.cjs` and `node tests/print-browser.cjs`; set TEST_MONGODB_URI for real database coverage.

For a live multi-user canteen, durable MongoDB/Atlas, HTTPS, strict origin configuration, strong credentials, storage backups, file scanning and review, throttling, monitoring and a tested recovery/retention process are required. Local services bind only to localhost.

### Deploy the frontend and API separately

The frontend and backend have independent `package.json` and lockfiles. Deploy the frontend to Vercel with the project Root Directory set to `frontend`, Build Command `npm run build`, and Output Directory `dist`. Deploy the API to Render using the included `render.yaml` Blueprint, which sets its Root Directory to `backend` and installs only the backend dependencies.

The Vercel rewrite in `frontend/vercel.json` proxies `/api/*` to `https://smartcanteen2-api.onrender.com`. If Render gives your service a different URL, update that destination to the exact Render origin before deploying the frontend. The browser stays on the Vercel origin for API calls, preserving the app's same-origin session cookie and request protections.

Configure these values in the Render service environment: `MONGODB_URI`, `ADMIN_PASSWORD`, `VENDOR_PASSWORD`, `ALLOWED_ORIGINS`, and `CLOUDINARY_URL` if uploads are enabled. Set `ALLOWED_ORIGINS` to the exact HTTPS origin of your Vercel site, without a trailing slash. Keep `HOST=0.0.0.0`. Deploy the API first, then deploy the frontend; after that, either project can be deployed independently. Do not put database, admin, vendor, or Cloudinary secrets in Vercel or any `VITE_*` variable.

The root `package.json` remains for combined local development and tests. This ZIP is a new MongoDB edition and does not change the already deployed SQLite demo until you explicitly deploy it.
