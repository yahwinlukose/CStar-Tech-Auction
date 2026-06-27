# CStar Tech Auction

A modern, real-time web application for live technical event auctions. 

## Environment Configuration

This project is configured to read all sensitive and environment-specific values from `.env` files. In development mode, standard defaults are automatically loaded, so no additional configuration is required.

To customize the settings:
1. Copy the `.env.example` in the root (or in the respective `frontend` and `backend` directories) to `.env.development` (for dev) or `.env.production` (for production).
2. Update the variables as needed:
   - `PORT`: Port on which the backend server runs (default: `3001`).
   - `CLIENT_URL`: CORS origin mapping for frontend connections.
   - `DATABASE_URL`: Location/path to the SQLite database file.
   - `VITE_API_URL`: The URL of your API server (leave blank to use the browser's dynamic relative url - recommended for tunnels/LAN).
   - `VITE_SOCKET_URL`: The URL of your Socket.io server.
   - `VITE_ADMIN_PASSCODE`: Passcode for the Auctioneer login (default: `ADMIN123`).

## Success Criteria & Running Locally

1. Install dependencies in the root:
   ```bash
   npm install
   ```
2. Start the local development servers (Vite frontend on `5173` and Express backend on `3001` with Socket.io):
   ```bash
   npm run dev
   ```

No additional configuration should be required. The UI will be exposed on your local network (e.g. `http://192.168.x.x:5173`) and is ready for secure routing over Cloudflare Tunnels or ngrok.

## Production Deployment

To build and run the application in a production environment:

1. Build the frontend and transpile the backend:
   ```bash
   # Build frontend bundle and backend TS
   npm run build
   ```
2. Start the production backend server:
   ```bash
   # Run the production transpiled code
   npm start
   ```

*(Ensure to set `NODE_ENV=production` in your environment variables to load `.env.production` configuration values).*

The UI should feel polished, modern, and suitable for a live technical event. Every feature is complete, production-ready, and ready to be demonstrated.
