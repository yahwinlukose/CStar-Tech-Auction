import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import path from 'path';

export async function setupDB() {
  const dbPath = process.env.DATABASE_URL
    ? (path.isAbsolute(process.env.DATABASE_URL) ? process.env.DATABASE_URL : path.resolve(process.cwd(), process.env.DATABASE_URL))
    : path.join(__dirname, '../../database.sqlite');

  const db = await open({
    filename: dbPath,
    driver: sqlite3.Database
  });

  // Check if migration is needed
  let needsMigration = false;
  try {
    await db.get('SELECT skipPenaltyActive FROM Team LIMIT 1');
  } catch (err) {
    needsMigration = true;
  }

  if (needsMigration) {
    console.log('Migrating database schema (dropping old tables)...');
    await db.exec(`
      DROP TABLE IF EXISTS MysteryBoxInstance;
      DROP TABLE IF EXISTS Bid;
      DROP TABLE IF EXISTS Team;
      DROP TABLE IF EXISTS AuctionItem;
      DROP TABLE IF EXISTS MysteryBox;
      DROP TABLE IF EXISTS Auction;
    `);
  }

  await db.exec(`
    CREATE TABLE IF NOT EXISTS Auction (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT UNIQUE,
      status TEXT DEFAULT 'registration', -- 'registration', 'active', 'ended'
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS Team (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT,
      membersCount INTEGER DEFAULT 0,
      password TEXT,
      budget INTEGER DEFAULT 100000,
      skipPenaltyActive INTEGER DEFAULT 0,
      auctionId INTEGER,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (auctionId) REFERENCES Auction(id),
      UNIQUE(name, auctionId)
    );
    CREATE TABLE IF NOT EXISTS AuctionItem (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT,
      category TEXT,
      basePrice INTEGER,
      status TEXT,
      winnerId INTEGER,
      winningBid INTEGER,
      FOREIGN KEY (winnerId) REFERENCES Team(id)
    );
    CREATE TABLE IF NOT EXISTS Bid (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      teamId INTEGER,
      itemId INTEGER,
      amount INTEGER,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (teamId) REFERENCES Team(id),
      FOREIGN KEY (itemId) REFERENCES AuctionItem(id)
    );
    CREATE TABLE IF NOT EXISTS MysteryBox (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT,
      description TEXT,
      type TEXT
    );
    CREATE TABLE IF NOT EXISTS MysteryBoxInstance (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      auctionId INTEGER,
      positionIndex INTEGER,
      boxNumber INTEGER,
      rewardType TEXT,
      status TEXT DEFAULT 'pending',
      winnerId INTEGER,
      winningBid INTEGER,
      revealStatus TEXT DEFAULT 'hidden',
      claimStatus TEXT DEFAULT 'none',
      transferredTechId INTEGER,
      targetTeamId INTEGER,
      FOREIGN KEY (auctionId) REFERENCES Auction(id),
      FOREIGN KEY (winnerId) REFERENCES Team(id),
      FOREIGN KEY (transferredTechId) REFERENCES AuctionItem(id),
      FOREIGN KEY (targetTeamId) REFERENCES Team(id)
    );
  `);

  // Seed default active auction
  let activeAuction = await db.get("SELECT * FROM Auction WHERE status IN ('active', 'registration') LIMIT 1");
  if (!activeAuction) {
    console.log("Seeding default active auction 'CSTAR2026'...");
    await db.run("INSERT INTO Auction (code, status) VALUES ('CSTAR2026', 'active')");
    activeAuction = await db.get("SELECT * FROM Auction WHERE code = 'CSTAR2026'");
  }

  // Seed Data if empty
  const itemCount = await db.get('SELECT COUNT(*) as count FROM AuctionItem');
  if (itemCount.count === 0) {
    console.log('Seeding database with sample items...');
    const items = [
      // Frontend
      { t: 'React', c: 'Frontend', p: 10000 }, { t: 'Vue', c: 'Frontend', p: 8000 },
      { t: 'Angular', c: 'Frontend', p: 9000 }, { t: 'Next.js', c: 'Frontend', p: 12000 },
      { t: 'Svelte', c: 'Frontend', p: 7000 }, { t: 'Ember.js', c: 'Frontend', p: 3000 },
      { t: 'Preact', c: 'Frontend', p: 4000 }, { t: 'Lit', c: 'Frontend', p: 4500 },
      // Backend
      { t: 'Node.js', c: 'Backend', p: 10000 }, { t: 'Express', c: 'Backend', p: 8000 },
      { t: 'Django', c: 'Backend', p: 9000 }, { t: 'Spring Boot', c: 'Backend', p: 11000 },
      { t: 'Laravel', c: 'Backend', p: 8500 }, { t: 'Flask', c: 'Backend', p: 6000 },
      { t: 'Ruby on Rails', c: 'Backend', p: 7000 }, { t: 'FastAPI', c: 'Backend', p: 8000 },
      // Database
      { t: 'SQLite', c: 'Database', p: 5000 }, { t: 'PostgreSQL', c: 'Database', p: 10000 },
      { t: 'MongoDB', c: 'Database', p: 9000 }, { t: 'Redis', c: 'Database', p: 7500 },
      { t: 'Firebase', c: 'Database', p: 8000 }, { t: 'Supabase', c: 'Database', p: 8500 },
      { t: 'Cassandra', c: 'Database', p: 6500 }, { t: 'DynamoDB', c: 'Database', p: 9500 },
      // Mobile & Desktop
      { t: 'Flutter', c: 'Mobile', p: 10000 }, { t: 'React Native', c: 'Mobile', p: 11000 },
      { t: 'Swift', c: 'Mobile', p: 9000 }, { t: 'Kotlin', c: 'Mobile', p: 9000 },
      { t: 'Electron', c: 'Desktop', p: 7000 }, { t: 'Tauri', c: 'Desktop', p: 8000 },
      // UI & CSS
      { t: 'Tailwind CSS', c: 'UI', p: 6000 }, { t: 'Bootstrap', c: 'UI', p: 4000 },
      { t: 'Material UI', c: 'UI', p: 5500 }, { t: 'Framer Motion', c: 'UI', p: 5000 },
      // DevOps & Tools
      { t: 'Docker', c: 'DevOps', p: 12000 }, { t: 'Kubernetes', c: 'DevOps', p: 15000 },
      { t: 'GitHub Actions', c: 'DevOps', p: 8000 }, { t: 'AWS', c: 'Cloud', p: 18000 },
      { t: 'Vercel', c: 'Cloud', p: 9000 }, { t: 'Netlify', c: 'Cloud', p: 7000 },
    ];
    for (let i = 0; i < items.length; i++) {
      const status = i === 0 ? 'active' : 'pending';
      await db.run('INSERT INTO AuctionItem (title, category, basePrice, status) VALUES (?, ?, ?, ?)', items[i].t, items[i].c, items[i].p, status);
    }

    // Seed Mystery Boxes
    const boxes = [
      { t: 'Jackpot', d: 'Bonus 50000 Coins!', y: 'bonus' },
      { t: 'Tax Audit', d: 'Lose 20000 Coins!', y: 'penalty' },
      { t: 'Tech Swap', d: 'Swap technology with another team.', y: 'wildcard' },
    ];
    for (const box of boxes) {
      await db.run('INSERT INTO MysteryBox (title, description, type) VALUES (?, ?, ?)', box.t, box.d, box.y);
    }
  }

  return db;
}
