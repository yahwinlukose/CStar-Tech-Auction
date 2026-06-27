import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import { setupDB } from './db';
import { initializeSocket } from './socket';
import dotenv from 'dotenv';
import path from 'path';

// Load environment variables dynamically
const envFile = process.env.NODE_ENV === 'production' ? '.env.production' : '.env.development';
dotenv.config({ path: path.resolve(process.cwd(), envFile) });
dotenv.config(); // fallback

const app = express();
const clientUrl = process.env.CLIENT_URL || '*';

app.use(cors({
  origin: clientUrl
}));
app.use(express.json());

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: clientUrl,
    methods: ['GET', 'POST']
  }
});

function generateCode(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

async function startServer() {
  const db = await setupDB();

  // Active Auction API
  app.get('/api/auctions/active', async (req, res) => {
    try {
      const activeAuction = await db.get("SELECT * FROM Auction WHERE status IN ('active', 'registration') ORDER BY id DESC LIMIT 1");
      if (!activeAuction) {
        return res.status(404).json({ error: 'No active auction found.' });
      }
      res.json(activeAuction);
    } catch (err) {
      res.status(500).json({ error: 'Database error.' });
    }
  });

  // Generate New Auction API (called by admin)
  app.post('/api/auctions/generate', async (req, res) => {
    try {
      // Set all previous active/registration auctions to ended
      await db.run("UPDATE Auction SET status = 'ended' WHERE status IN ('active', 'registration')");
      
      const newCode = generateCode();
      await db.run("INSERT INTO Auction (code, status) VALUES (?, 'registration')", newCode);
      
      const newAuction = await db.get("SELECT * FROM Auction WHERE code = ?", newCode);

      // Reset items won status and reset first item to active
      await db.run("UPDATE AuctionItem SET winnerId = NULL, winningBid = NULL, status = 'pending'");
      await db.run("UPDATE AuctionItem SET status = 'active' WHERE id = (SELECT id FROM AuctionItem ORDER BY id ASC LIMIT 1)");

      // Notify clients of updated items (cleared states) and empty teams list
      io.emit('initial-state', { teams: [], items: await db.all("SELECT * FROM AuctionItem") });
      
      res.json(newAuction);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to generate auction.' });
    }
  });

  // Validate Auction Code API
  app.get('/api/auctions/validate/:code', async (req, res) => {
    try {
      const { code } = req.params;
      const auction = await db.get("SELECT * FROM Auction WHERE code = ?", code.toUpperCase());
      
      if (!auction) {
        return res.status(400).json({ error: 'Invalid auction code.' });
      }
      if (auction.status === 'ended') {
        return res.status(400).json({ error: 'This auction has already ended.' });
      }
      
      res.json(auction);
    } catch (err) {
      res.status(500).json({ error: 'Database error.' });
    }
  });

  // Register Team API
  app.post('/api/teams/register', async (req, res) => {
    try {
      const { name, membersCount, code } = req.body;
      
      if (!name || !name.trim()) {
        return res.status(400).json({ error: 'Group Name is required.' });
      }
      if (!membersCount || parseInt(membersCount) <= 0) {
        return res.status(400).json({ error: 'Number of members must be greater than 0.' });
      }
      if (!code) {
        return res.status(400).json({ error: 'Auction code is required.' });
      }

      // Validate auction code
      const auction = await db.get("SELECT * FROM Auction WHERE code = ?", code.toUpperCase());
      if (!auction) {
        return res.status(400).json({ error: 'Invalid auction code.' });
      }
      if (auction.status === 'ended') {
        return res.status(400).json({ error: 'This auction is no longer accepting registrations.' });
      }

      // Check if group name unique within auction
      const existingTeam = await db.get("SELECT * FROM Team WHERE name = ? AND auctionId = ?", name.trim(), auction.id);
      if (existingTeam) {
        return res.status(400).json({ error: 'This group name is already taken. Please choose another name.' });
      }

      // Create new team
      const result = await db.run(
        "INSERT INTO Team (name, password, budget, membersCount, auctionId) VALUES (?, ?, ?, ?, ?)",
        name.trim(), 'pass123', 100000, parseInt(membersCount), auction.id
      );

      const newTeam = await db.get("SELECT * FROM Team WHERE id = ?", result.lastID);

      // Update state for all users real-time
      const teams = await db.all("SELECT * FROM Team WHERE auctionId = ?", auction.id);
      const items = await db.all("SELECT * FROM AuctionItem");
      io.emit('initial-state', { teams, items });

      res.status(201).json(newTeam);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Registration failed.' });
    }
  });

  // Serve static assets in production
  if (process.env.NODE_ENV === 'production') {
    const distPath = path.join(__dirname, '../../frontend/dist');
    app.use(express.static(distPath));
    // Hand over routing to React Router
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  initializeSocket(io, db);

  const PORT = process.env.PORT || 3001;
  httpServer.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
}

startServer().catch(console.error);
