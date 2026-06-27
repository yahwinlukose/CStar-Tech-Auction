import { Server, Socket } from 'socket.io';
import { Database } from 'sqlite';

let timerInterval: NodeJS.Timeout | null = null;
let currentTimer = 0;

export function initializeSocket(io: Server, db: Database) {
  io.on('connection', (socket: Socket) => {
    console.log('New client connected:', socket.id);

    // Initial load events
    socket.on('get-initial-state', async () => {
      try {
        const activeAuction = await db.get("SELECT id FROM Auction WHERE status IN ('active', 'registration') ORDER BY id DESC LIMIT 1");
        const teams = activeAuction 
          ? await db.all('SELECT * FROM Team WHERE auctionId = ?', activeAuction.id)
          : [];
        const items = await db.all('SELECT * FROM AuctionItem');
        socket.emit('initial-state', { teams, items });
      } catch (error) {
        console.error('Error fetching initial state', error);
      }
    });

    socket.on('place-bid', async (data) => {
      const { teamId, itemId, amount } = data;
      try {
        const team = await db.get('SELECT budget, auctionId FROM Team WHERE id = ?', teamId);
        if (!team) return;

        const item = await db.get('SELECT basePrice, winningBid FROM AuctionItem WHERE id = ?', itemId);
        if (!item) return;

        const currentHighest = item.winningBid || item.basePrice;
        
        if (amount > currentHighest && amount <= team.budget) {
          // insert bid
          await db.run('INSERT INTO Bid (teamId, itemId, amount) VALUES (?, ?, ?)', teamId, itemId, amount);
          await db.run('UPDATE AuctionItem SET winningBid = ?, winnerId = ? WHERE id = ?', amount, teamId, itemId);
          
          io.emit('new-bid', { teamId, itemId, amount });

          // Reset timer to 10 seconds on valid bid
          if (timerInterval) clearInterval(timerInterval);
          currentTimer = 10;
          io.emit('timer-update', currentTimer);
          timerInterval = setInterval(async () => {
            currentTimer--;
            io.emit('timer-update', currentTimer);
            if (currentTimer <= 0) {
              clearInterval(timerInterval!);
              io.emit('timer-ended', itemId);
              try {
                await db.run('UPDATE AuctionItem SET status = "sold" WHERE id = ?', itemId);
                const updatedItem = await db.get('SELECT winnerId, winningBid FROM AuctionItem WHERE id = ?', itemId);
                if (updatedItem && updatedItem.winnerId) {
                  await db.run('UPDATE Team SET budget = budget - ? WHERE id = ?', updatedItem.winningBid, updatedItem.winnerId);
                }
                const teams = await db.all('SELECT * FROM Team WHERE auctionId = ?', team.auctionId);
                const items = await db.all('SELECT * FROM AuctionItem');
                io.emit('initial-state', { teams, items });
              } catch(e) { console.error(e); }
            }
          }, 1000);
        }
      } catch (error) {
        console.error('Error placing bid', error);
      }
    });

    socket.on('start-next-item', async () => {
      try {
        const nextItem = await db.get('SELECT * FROM AuctionItem WHERE status = "pending" ORDER BY id ASC LIMIT 1');
        if (nextItem) {
          await db.run('UPDATE AuctionItem SET status = "sold" WHERE status = "active"');
          await db.run('UPDATE AuctionItem SET status = "active" WHERE id = ?', nextItem.id);
          
          const activeAuction = await db.get("SELECT id FROM Auction WHERE status IN ('active', 'registration') ORDER BY id DESC LIMIT 1");
          const teams = activeAuction 
            ? await db.all('SELECT * FROM Team WHERE auctionId = ?', activeAuction.id)
            : [];
          const items = await db.all('SELECT * FROM AuctionItem');
          io.emit('initial-state', { teams, items });
          
          if (timerInterval) clearInterval(timerInterval);
          currentTimer = 0;
          io.emit('timer-update', currentTimer);
        }
      } catch (error) {
        console.error('Error starting next item', error);
      }
    });

    socket.on('close-bidding', async (itemId) => {
      try {
        await db.run('UPDATE AuctionItem SET status = "sold" WHERE id = ?', itemId);
        
        const item = await db.get('SELECT winnerId, winningBid FROM AuctionItem WHERE id = ?', itemId);
        let teamAuctionId = null;
        if (item && item.winnerId) {
          await db.run('UPDATE Team SET budget = budget - ? WHERE id = ?', item.winningBid, item.winnerId);
          const team = await db.get('SELECT auctionId FROM Team WHERE id = ?', item.winnerId);
          teamAuctionId = team?.auctionId;
        }

        if (!teamAuctionId) {
          const activeAuction = await db.get("SELECT id FROM Auction WHERE status IN ('active', 'registration') ORDER BY id DESC LIMIT 1");
          teamAuctionId = activeAuction?.id;
        }

        const teams = teamAuctionId 
          ? await db.all('SELECT * FROM Team WHERE auctionId = ?', teamAuctionId)
          : [];
        const items = await db.all('SELECT * FROM AuctionItem');
        io.emit('initial-state', { teams, items });
      } catch (error) {
        console.error('Error closing bidding', error);
      }
    });

    socket.on('disconnect', () => {
      console.log('Client disconnected:', socket.id);
    });
  });
}
