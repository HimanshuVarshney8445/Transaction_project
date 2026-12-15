# Shop Transaction Summary

A MERN app for recording shop income and expenses as atomic monthly and lifetime aggregates. It does not create transaction documents during normal use. SMS messages are prepared in the device's SMS app; sending and delivery status are not tracked.

## Run locally

Requirements: Node.js and MongoDB configured as a replica set (MongoDB Atlas is supported). MongoDB transactions are required so summary totals, monthly history, and idempotency records are committed together.

1. Configure `server/.env`:

   ```env
   MONGODB_URI=mongodb://...
   JWT_SECRET=<a random secret of at least 32 characters>
   CLIENT_URL=http://localhost:5173
   ```

2. Install and start the backend:

   ```powershell
   cd server
   npm install
   npm run dev
   ```

3. In another terminal, install and start the frontend:

   ```powershell
   cd client
   npm install
   npm run dev
   ```

4. Open `http://localhost:5173` and create the initial owner account. Signup is disabled after the account is created. Sign in with that account on later visits.
5. If the database contains legacy `Transaction` documents, stop the backend before entering any new amounts and run the migration:

   ```powershell
   cd server
   npm run migrate:aggregates
   ```

   Then restart the backend. The migration is safe to rerun: after a successful run it reports that it was skipped. It does not delete legacy transactions.

## Aggregate storage and APIs

- Each owner/shop has three uniquely indexed `Summary` documents (`totalAmount`, `totalReceived`, and `totalPaid`) and at most one uniquely indexed `MonthlyHistory` document per calendar month.
- Amounts are stored as MongoDB Decimal128 values with two decimal places. Monthly periods use the `Asia/Kolkata` calendar.
- Transaction submission requires an `Idempotency-Key`. The client reuses a key for a retry, and duplicate submissions cannot increment totals twice.
- Older open monthly documents are closed transactionally when a later month receives its first entry. Closed documents are never eligible for transaction updates.
- The dashboard endpoint returns total amount and the current month's received and paid amounts. Monthly history returns the latest 12 calendar months, including zero-total months, newest first.
- The initial owner account is the only account supported by this deployment. All shop/settings, summary, idempotency, and monthly-history APIs require its signed-in session.
- Individual transaction read, delete, and SMS-status endpoints are removed. The legacy `Transaction` model is retained only as the migration source; normal application writes never create transaction documents.

## Legacy migration notes

Run the migration after creating the owner account and while the backend is stopped. It groups surviving legacy transaction documents by India calendar month, creates the three summary documents and monthly history, and records a migration marker in the same MongoDB transaction. If aggregate records already exist without the marker, it stops rather than overwrite data.

Previous versions could delete old transactions. Deleted records cannot be reconstructed: the retained `balanceCarryForward` is included in `totalAmount`, but it does not contain the historical received/paid split or deleted monthly totals. Those missing amounts cannot be recovered by this migration.
