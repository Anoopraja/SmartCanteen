# Verification — MongoDB edition

- Earlier SQLite edition: real database HTTP integrations and browser print workflow passed, including protected file mock adapter, price comparison, three roles and pickup. This is historical evidence, not proof of MongoDB behavior.
- Current MongoDB edition: Express HTTP integration suite with explicitly mocked repository/private-storage adapters and real Mongoose schema validation passed (six tests). The app's runtime always opens MongoDB, not an in-memory fallback.
- Real MongoDB integration: a disposable MongoDB server could not start in the sandbox (MongoDB 7.0.24 and 6.0.26 failed to open a protected runtime resource; 8.3.16 aborted on CPU topology). No real Atlas URI was supplied. Real database integration/persistence remains UNVERIFIED on this computer. Run `TEST_MONGODB_URI=... npm run test:mongo` on your PC with a disposable dedicated MongoDB server.
- Cloudinary is implemented with authenticated upload and private downloads, using synthetic test adapter for checks; real Cloudinary credentials and physical printing were not tested.
- No live deployment or remote Git push was made for this edition.
- Current MongoDB edition: both Chromium browser suites passed with the disposable mocked repository and file-storage adapters. This verifies mobile student/profile/food pickup, staff/admin screens, two-page PDF price comparison, private-print order flow, rate editing and cleanup UI. It does not verify real MongoDB persistence or Cloudinary delivery.
