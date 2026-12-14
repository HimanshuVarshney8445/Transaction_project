# Shop Transaction SMS Notifier

A MERN MVP for recording shop transactions and opening the native SMS app with a prefilled message. It does not send SMS automatically or use any SMS provider.

## Run locally

Requirements: Node.js and MongoDB.

1. Start MongoDB.
2. Configure `server/.env` as needed.
3. Install and start the backend:

   ```bash
   cd server
   npm install
   npm run dev
   ```

4. In another terminal, install and start the frontend:

   ```bash
   cd client
   npm install
   npm run dev
   ```

Open `http://localhost:5173`.
