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

      // Generate 3 random distinct positions for mystery boxes (e.g. after item indices 5, 12, 25, etc.)
      const totalItems = 40;
      const positions: number[] = [];
      while (positions.length < 3) {
        const pos = Math.floor(Math.random() * (totalItems - 4)) + 3; // positions from index 3 to 38
        if (!positions.includes(pos)) {
          positions.push(pos);
        }
      }
      positions.sort((a, b) => a - b);

      const rewards = ['takeover', 'penalty', 'skip'];
      for (let i = rewards.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const temp = rewards[i];
        rewards[i] = rewards[j];
        rewards[j] = temp;
      }

      for (let i = 0; i < 3; i++) {
        await db.run(
          "INSERT INTO MysteryBoxInstance (auctionId, positionIndex, boxNumber, rewardType, status, revealStatus, claimStatus) VALUES (?, ?, ?, ?, 'pending', 'hidden', 'none')",
          newAuction.id, positions[i], i + 1, rewards[i]
        );
      }

      // Notify clients of updated items (cleared states) and empty teams list
      io.emit('initial-state', { teams: [], items: await db.all("SELECT * FROM AuctionItem"), activeMysteryBox: null });
      
      res.json(newAuction);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to generate auction.' });
    }
  });

  // Reset Auction API (called by admin)
  app.post('/api/auctions/reset', async (req, res) => {
    try {
      const activeAuction = await db.get("SELECT id FROM Auction WHERE status IN ('active', 'registration') ORDER BY id DESC LIMIT 1");
      if (!activeAuction) {
        return res.status(400).json({ error: 'No active auction found to reset.' });
      }

      // Reset team budgets back to 100,000 and clear penalties
      await db.run("UPDATE Team SET budget = 100000, skipPenaltyActive = 0 WHERE auctionId = ?", activeAuction.id);

      // Reset ALL items: clear winner, clear bids, set all to pending, then activate first
      await db.run("UPDATE AuctionItem SET winnerId = NULL, winningBid = NULL, status = 'pending'");
      await db.run("UPDATE AuctionItem SET status = 'active' WHERE id = (SELECT id FROM AuctionItem ORDER BY id ASC LIMIT 1)");

      // Delete old mystery boxes and regenerate 3 fresh ones with new random positions
      await db.run("DELETE FROM MysteryBoxInstance WHERE auctionId = ?", activeAuction.id);

      const totalItems = 40;
      const positions: number[] = [];
      while (positions.length < 3) {
        const pos = Math.floor(Math.random() * (totalItems - 4)) + 3;
        if (!positions.includes(pos)) {
          positions.push(pos);
        }
      }
      positions.sort((a: number, b: number) => a - b);

      const rewards = ['takeover', 'penalty', 'skip'];
      for (let i = rewards.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const temp = rewards[i];
        rewards[i] = rewards[j];
        rewards[j] = temp;
      }

      for (let i = 0; i < 3; i++) {
        await db.run(
          "INSERT INTO MysteryBoxInstance (auctionId, positionIndex, boxNumber, rewardType, status, revealStatus, claimStatus) VALUES (?, ?, ?, ?, 'pending', 'hidden', 'none')",
          activeAuction.id, positions[i], i + 1, rewards[i]
        );
      }

      // Notify all clients: fresh items, teams with reset budgets, no active mystery box, timer cleared
      const teams = await db.all("SELECT * FROM Team WHERE auctionId = ?", activeAuction.id);
      const items = await db.all("SELECT * FROM AuctionItem");
      io.emit('timer-update', 0);
      io.emit('initial-state', { teams, items, activeMysteryBox: null });

      res.json({ success: true });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to reset auction.' });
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
      const { name, membersCount, code, password } = req.body;
      
      if (!name || !name.trim()) {
        return res.status(400).json({ error: 'Group Name is required.' });
      }
      if (!password || !password.trim()) {
        return res.status(400).json({ error: 'Password is required.' });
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
        name.trim(), password.trim(), 100000, parseInt(membersCount), auction.id
      );

      const newTeam = await db.get("SELECT * FROM Team WHERE id = ?", result.lastID);

      // Update state for all users real-time without clearing mystery box
      const teams = await db.all("SELECT * FROM Team WHERE auctionId = ?", auction.id);
      const items = await db.all("SELECT * FROM AuctionItem");
      const activeMysteryBox = await db.get(
        "SELECT * FROM MysteryBoxInstance WHERE auctionId = ? AND status IN ('active', 'sold') ORDER BY id DESC LIMIT 1",
        auction.id
      );
      io.emit('initial-state', { teams, items, activeMysteryBox: activeMysteryBox ?? null });

      res.status(201).json(newTeam);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Registration failed.' });
    }
  });

  // Verify Team Password API
  app.post('/api/teams/verify-password', async (req, res) => {
    try {
      const { teamId, password } = req.body;
      if (!teamId) {
        return res.status(400).json({ error: 'Team ID is required.' });
      }
      if (!password || !password.trim()) {
        return res.status(400).json({ error: 'Password is required.' });
      }

      const team = await db.get("SELECT * FROM Team WHERE id = ?", teamId);
      if (!team) {
        return res.status(404).json({ error: 'Team not found.' });
      }

      if (team.password !== password.trim()) {
        return res.status(401).json({ error: 'Incorrect password.' });
      }

      res.json({ success: true, team });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Verification failed.' });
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
