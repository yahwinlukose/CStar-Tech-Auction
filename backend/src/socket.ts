import { Server, Socket } from 'socket.io';
import { Database } from 'sqlite';

let timerInterval: NodeJS.Timeout | null = null;
let currentTimer = 0;

export function initializeSocket(io: Server, db: Database) {
  // ─────────────────────────────────────────────────────────────────
  // Broadcast helpers
  // ─────────────────────────────────────────────────────────────────

  /** Broadcast state where the mystery box IS relevant (box events) */
  const broadcastWithBox = async (auctionId: number) => {
    try {
      const teams = await db.all('SELECT * FROM Team WHERE auctionId = ?', auctionId);
      const items = await db.all('SELECT * FROM AuctionItem');
      const activeMysteryBox = await db.get(
        "SELECT * FROM MysteryBoxInstance WHERE auctionId = ? AND status IN ('active', 'sold') ORDER BY id DESC LIMIT 1",
        auctionId
      );
      io.emit('initial-state', { teams, items, activeMysteryBox: activeMysteryBox ?? null });
    } catch (e) {
      console.error('Error broadcasting state (with box):', e);
    }
  };

  /** Broadcast state where the mystery box is NOT relevant (tech item events).
   *  Always sends activeMysteryBox: null so clients clear any stale box UI. */
  const broadcastWithoutBox = async (auctionId: number) => {
    try {
      const teams = await db.all('SELECT * FROM Team WHERE auctionId = ?', auctionId);
      const items = await db.all('SELECT * FROM AuctionItem');
      io.emit('initial-state', { teams, items, activeMysteryBox: null });
    } catch (e) {
      console.error('Error broadcasting state (no box):', e);
    }
  };

  // ─────────────────────────────────────────────────────────────────
  io.on('connection', (socket: Socket) => {
    console.log('New client connected:', socket.id);

    // ── Initial state on connect ──────────────────────────────────
    socket.on('get-initial-state', async () => {
      try {
        const activeAuction = await db.get("SELECT id FROM Auction WHERE status IN ('active', 'registration') ORDER BY id DESC LIMIT 1");
        if (activeAuction) {
          // Smart initial state: only include box if it's active or sold-pending-reveal
          // and there is currently NO active tech item (tech item takes priority)
          const teams = await db.all('SELECT * FROM Team WHERE auctionId = ?', activeAuction.id);
          const items = await db.all('SELECT * FROM AuctionItem');
          const activeTechItem = items.find((i: any) => i.status === 'active');

          let activeMysteryBox = null;
          if (!activeTechItem) {
            // Only look for mystery box when no tech item is active
            const box = await db.get(
              "SELECT * FROM MysteryBoxInstance WHERE auctionId = ? AND status IN ('active', 'sold') ORDER BY id DESC LIMIT 1",
              activeAuction.id
            );
            if (box && (box.status === 'active' || (box.status === 'sold' && box.revealStatus === 'hidden'))) {
              activeMysteryBox = box;
            }
          } else {
            // Tech item is active — check if there's also an active mystery box (edge case)
            const box = await db.get(
              "SELECT * FROM MysteryBoxInstance WHERE auctionId = ? AND status = 'active' LIMIT 1",
              activeAuction.id
            );
            activeMysteryBox = box ?? null;
          }

          socket.emit('initial-state', { teams, items, activeMysteryBox });
        } else {
          socket.emit('initial-state', { teams: [], items: await db.all('SELECT * FROM AuctionItem'), activeMysteryBox: null });
        }
      } catch (error) {
        console.error('Error fetching initial state', error);
      }
    });

    // ── Place Bid ─────────────────────────────────────────────────
    socket.on('place-bid', async (data) => {
      const { teamId, itemId, amount } = data;
      try {
        const activeAuction = await db.get("SELECT id FROM Auction WHERE status IN ('active', 'registration') ORDER BY id DESC LIMIT 1");
        if (!activeAuction) return;

        const team = await db.get('SELECT budget, auctionId, skipPenaltyActive FROM Team WHERE id = ?', teamId);
        if (!team) return;

        // Check if there is an active mystery box
        const activeBox = await db.get(
          "SELECT * FROM MysteryBoxInstance WHERE auctionId = ? AND status = 'active' LIMIT 1",
          activeAuction.id
        );

        if (activeBox) {
          // ── Bidding on Mystery Box ──────────────────────────────
          const currentHighest = activeBox.winningBid || 0;
          if (amount > currentHighest && amount <= team.budget) {
            await db.run(
              'UPDATE MysteryBoxInstance SET winningBid = ?, winnerId = ? WHERE id = ?',
              amount, teamId, activeBox.id
            );

            io.emit('mysteryBoxBid', { teamId, amount });
            await broadcastWithBox(activeAuction.id);

            // Reset timer to 10 seconds on valid bid
            if (timerInterval) clearInterval(timerInterval);
            currentTimer = 10;
            io.emit('timer-update', currentTimer);

            timerInterval = setInterval(async () => {
              currentTimer--;
              io.emit('timer-update', currentTimer);
              if (currentTimer <= 0) {
                clearInterval(timerInterval!);
                io.emit('timer-ended', 'mystery');
                try {
                  // Verify box is still active before auto-closing
                  const boxCheck = await db.get('SELECT status FROM MysteryBoxInstance WHERE id = ?', activeBox.id);
                  if (!boxCheck || boxCheck.status !== 'active') return;

                  await db.run('UPDATE MysteryBoxInstance SET status = "sold" WHERE id = ?', activeBox.id);
                  await db.run('UPDATE Team SET budget = budget - ? WHERE id = ?', amount, teamId);
                  io.emit('mysteryBoxClosed', { winnerId: teamId, winningBid: amount });
                  // Broadcast WITH box — it's now sold and waiting for reveal
                  await broadcastWithBox(activeAuction.id);
                } catch(e) {
                  console.error(e);
                }
              }
            }, 1000);
          }
        } else {
          // ── Bidding on Standard Tech Item ──────────────────────
          if (team.skipPenaltyActive === 1) {
            socket.emit('bid-error', { error: 'Skip Penalty Active: You cannot bid on this item.' });
            return;
          }

          const item = await db.get('SELECT basePrice, winningBid, status FROM AuctionItem WHERE id = ?', itemId);
          if (!item || item.status !== 'active') return;

          const currentHighest = item.winningBid || item.basePrice;

          if (amount > currentHighest && amount <= team.budget) {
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
                  // Only auto-close if still active (not already closed manually)
                  const itemCheck = await db.get('SELECT status, winnerId, winningBid FROM AuctionItem WHERE id = ?', itemId);
                  if (!itemCheck || itemCheck.status !== 'active') return;

                  if (itemCheck.winnerId) {
                    await db.run('UPDATE AuctionItem SET status = "sold" WHERE id = ?', itemId);
                    await db.run('UPDATE Team SET budget = budget - ? WHERE id = ?', itemCheck.winningBid, itemCheck.winnerId);
                  } else {
                    await db.run('UPDATE AuctionItem SET status = "unsold" WHERE id = ?', itemId);
                  }

                  await db.run("UPDATE Team SET skipPenaltyActive = 0 WHERE auctionId = ?", activeAuction.id);

                  // ← Tech item ended → clear mystery box from all clients
                  await broadcastWithoutBox(activeAuction.id);
                } catch(e) { console.error(e); }
              }
            }, 1000);
          }
        }
      } catch (error) {
        console.error('Error placing bid', error);
      }
    });

    // ── Start Next Item ───────────────────────────────────────────
    socket.on('start-next-item', async () => {
      try {
        const activeAuction = await db.get("SELECT id FROM Auction WHERE status IN ('active', 'registration') ORDER BY id DESC LIMIT 1");
        if (!activeAuction) return;

        // Close any currently active tech item
        const currentActiveTech = await db.get('SELECT * FROM AuctionItem WHERE status = "active" LIMIT 1');
        if (currentActiveTech) {
          const newStatus = currentActiveTech.winnerId ? 'sold' : 'unsold';
          await db.run('UPDATE AuctionItem SET status = ? WHERE id = ?', newStatus, currentActiveTech.id);
          await db.run("UPDATE Team SET skipPenaltyActive = 0 WHERE auctionId = ?", activeAuction.id);
        }

        // Close any currently active mystery box
        const currentActiveBox = await db.get(
          'SELECT * FROM MysteryBoxInstance WHERE auctionId = ? AND status = "active" LIMIT 1',
          activeAuction.id
        );
        if (currentActiveBox) {
          await db.run('UPDATE MysteryBoxInstance SET status = "sold" WHERE id = ?', currentActiveBox.id);
          if (currentActiveBox.winnerId && currentActiveBox.winningBid) {
            await db.run('UPDATE Team SET budget = budget - ? WHERE id = ?', currentActiveBox.winningBid, currentActiveBox.winnerId);
          }
        }

        if (timerInterval) clearInterval(timerInterval);
        currentTimer = 0;
        io.emit('timer-update', currentTimer);

        // Count processed items to find mystery box position
        const soldCountRes = await db.get("SELECT COUNT(*) as count FROM AuctionItem WHERE status IN ('sold', 'unsold')");
        const soldTechCount = soldCountRes ? soldCountRes.count : 0;

        const pendingBox = await db.get(
          "SELECT * FROM MysteryBoxInstance WHERE auctionId = ? AND status = 'pending' AND positionIndex = ? LIMIT 1",
          activeAuction.id, soldTechCount
        );

        if (pendingBox) {
          // Launch Mystery Box → broadcast WITH box
          await db.run('UPDATE MysteryBoxInstance SET status = "active" WHERE id = ?', pendingBox.id);
          pendingBox.status = 'active';
          io.emit('mysteryBoxStarted', pendingBox);
          await broadcastWithBox(activeAuction.id);
        } else {
          // Launch next tech item → broadcast WITHOUT box (clear mystery box from all clients)
          const nextItem = await db.get('SELECT * FROM AuctionItem WHERE status = "pending" ORDER BY id ASC LIMIT 1');
          if (nextItem) {
            await db.run('UPDATE AuctionItem SET status = "active" WHERE id = ?', nextItem.id);
            await broadcastWithoutBox(activeAuction.id);
          }
        }
      } catch (error) {
        console.error('Error starting next item', error);
      }
    });

    // ── Close Bidding ─────────────────────────────────────────────
    socket.on('close-bidding', async (itemId) => {
      try {
        const activeAuction = await db.get("SELECT id FROM Auction WHERE status IN ('active', 'registration') ORDER BY id DESC LIMIT 1");
        if (!activeAuction) return;

        const activeBox = await db.get(
          'SELECT * FROM MysteryBoxInstance WHERE auctionId = ? AND status = "active" LIMIT 1',
          activeAuction.id
        );

        if (activeBox) {
          // Close mystery box bidding → broadcast WITH box (waiting for reveal)
          await db.run('UPDATE MysteryBoxInstance SET status = "sold" WHERE id = ?', activeBox.id);
          if (activeBox.winnerId && activeBox.winningBid) {
            await db.run('UPDATE Team SET budget = budget - ? WHERE id = ?', activeBox.winningBid, activeBox.winnerId);
          }
          io.emit('mysteryBoxClosed', { winnerId: activeBox.winnerId, winningBid: activeBox.winningBid });
          await broadcastWithBox(activeAuction.id);
        } else {
          // Close standard tech bidding → broadcast WITHOUT box
          const item = await db.get('SELECT winnerId, winningBid, status FROM AuctionItem WHERE id = ?', itemId);
          if (!item || item.status !== 'active') return;

          if (item.winnerId) {
            await db.run('UPDATE AuctionItem SET status = "sold" WHERE id = ?', itemId);
            await db.run('UPDATE Team SET budget = budget - ? WHERE id = ?', item.winningBid, item.winnerId);
          } else {
            await db.run('UPDATE AuctionItem SET status = "unsold" WHERE id = ?', itemId);
          }
          await db.run("UPDATE Team SET skipPenaltyActive = 0 WHERE auctionId = ?", activeAuction.id);

          // ← Tech item closed → clear mystery box from all clients
          await broadcastWithoutBox(activeAuction.id);
        }
      } catch (error) {
        console.error('Error closing bidding', error);
      }
    });

    // ── Reveal Mystery Box ────────────────────────────────────────
    socket.on('reveal-mystery-box', async () => {
      try {
        const activeAuction = await db.get("SELECT id FROM Auction WHERE status IN ('active', 'registration') ORDER BY id DESC LIMIT 1");
        if (!activeAuction) return;

        const box = await db.get(
          "SELECT * FROM MysteryBoxInstance WHERE auctionId = ? AND status = 'sold' AND revealStatus = 'hidden' ORDER BY id DESC LIMIT 1",
          activeAuction.id
        );

        if (box) {
          await db.run("UPDATE MysteryBoxInstance SET revealStatus = 'revealed' WHERE id = ?", box.id);

          if (box.rewardType === 'penalty') {
            await db.run("UPDATE Team SET budget = MAX(0, budget - 15000) WHERE id = ?", box.winnerId);
            io.emit('penaltyApplied', { winnerId: box.winnerId, amount: 15000 });
          } else if (box.rewardType === 'skip') {
            await db.run("UPDATE Team SET skipPenaltyActive = 1 WHERE id = ?", box.winnerId);
            io.emit('skipPenaltyApplied', { winnerId: box.winnerId });
          }

          io.emit('mysteryBoxRevealed', { boxId: box.id, rewardType: box.rewardType, winnerId: box.winnerId });
          // Broadcast WITH box — reward just revealed, teams need to see it
          await broadcastWithBox(activeAuction.id);
        }
      } catch (e) {
        console.error('Error revealing mystery box:', e);
      }
    });

    // ── Claim Takeover Reward ─────────────────────────────────────
    socket.on('claim-takeover-reward', async (data) => {
      const { winnerId, targetTeamId, techId } = data;
      try {
        const activeAuction = await db.get("SELECT id FROM Auction WHERE status IN ('active', 'registration') ORDER BY id DESC LIMIT 1");
        if (!activeAuction) return;

        const box = await db.get(
          "SELECT * FROM MysteryBoxInstance WHERE auctionId = ? AND status = 'sold' AND rewardType = 'takeover' AND claimStatus = 'none' LIMIT 1",
          activeAuction.id
        );

        if (box && box.winnerId === winnerId) {
          await db.run("UPDATE AuctionItem SET winnerId = ? WHERE id = ?", winnerId, techId);
          await db.run(
            "UPDATE MysteryBoxInstance SET claimStatus = 'claimed', transferredTechId = ?, targetTeamId = ? WHERE id = ?",
            techId, targetTeamId, box.id
          );

          io.emit('technologyTransferred', { winnerId, targetTeamId, techId });
          // After claiming takeover, broadcast WITHOUT box — the box is now fully resolved
          await broadcastWithoutBox(activeAuction.id);
        }
      } catch (e) {
        console.error('Error claiming takeover reward:', e);
      }
    });

    socket.on('disconnect', () => {
      console.log('Client disconnected:', socket.id);
    });
  });
}
