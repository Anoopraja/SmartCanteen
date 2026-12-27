# SmartCanteen backend

`npm install` → copy `.env.example` to `.env` → `npm run seed` → `npm run dev` (Node 20.6+)

Every non-GET request needs header `X-Requested-With: SmartCanteen`; send cookies (`credentials: 'include'`).

Flow: admin adds hostel and canteen account → canteen adds menu → student registers and orders.

Uploads: `/api/prints` (form-data: file, copies, color) and `/api/reviews` (orderId, rating, comment, media).
