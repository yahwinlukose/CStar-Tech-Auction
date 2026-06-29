import React, { createContext, useContext, useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';

export interface Team {
  id: number;
  name: string;
  membersCount?: number;
  password?: string;
  budget: number;
  skipPenaltyActive?: number;
  auctionId: number;
  createdAt?: string;
}

export interface AuctionItem {
  id: number;
  title: string;
  category: string;
  basePrice: number;
  status: string;
  winnerId: number | null;
  winningBid: number | null;
}

export interface Bid {
  teamId: number;
  itemId: number;
  amount: number;
}

export interface MysteryBoxInstance {
  id: number;
  auctionId: number;
  positionIndex: number;
  boxNumber: number;
  rewardType: string;
  status: string;
  winnerId: number | null;
  winningBid: number | null;
  revealStatus: string;
  claimStatus: string;
  transferredTechId: number | null;
  targetTeamId: number | null;
}

interface AuctionContextType {
  socket: Socket | null;
  teams: Team[];
  items: AuctionItem[];
  currentBid: Bid | null;
  timer: number;
  activeMysteryBox: MysteryBoxInstance | null;
  placeBid: (teamId: number, itemId: number, amount: number) => void;
}

const AuctionContext = createContext<AuctionContextType | null>(null);

export const AuctionProvider = ({ children }: { children: React.ReactNode }) => {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [teams, setTeams] = useState<Team[]>([]);
  const [items, setItems] = useState<AuctionItem[]>([]);
  const [currentBid, setCurrentBid] = useState<Bid | null>(null);
  const [timer, setTimer] = useState(0);
  const [activeMysteryBox, setActiveMysteryBox] = useState<MysteryBoxInstance | null>(null);

  useEffect(() => {
    const socketUrl = import.meta.env.VITE_SOCKET_URL || window.location.origin;
    const newSocket = io(socketUrl);
    setSocket(newSocket);

    newSocket.on('connect', () => {
      console.log('Connected to auction server');
      newSocket.emit('get-initial-state');
    });

    newSocket.on('initial-state', (data: { teams: Team[], items: AuctionItem[], activeMysteryBox?: MysteryBoxInstance | null }) => {
      setTeams(data.teams);
      setItems(data.items);
      // Always sync activeMysteryBox — including null — so the UI clears when we move to a tech item
      setActiveMysteryBox(data.activeMysteryBox ?? null);
    });

    newSocket.on('new-bid', (bid: Bid) => {
      setCurrentBid(bid);
      setItems(prevItems => 
        prevItems.map(item => 
          item.id === bid.itemId 
            ? { ...item, winningBid: bid.amount, winnerId: bid.teamId }
            : item
        )
      );
    });

    newSocket.on('mysteryBoxStarted', (box: MysteryBoxInstance) => {
      setActiveMysteryBox(box);
    });

    newSocket.on('mysteryBoxBid', (data: { teamId: number, amount: number }) => {
      setActiveMysteryBox(prev => prev ? { ...prev, winnerId: data.teamId, winningBid: data.amount } : null);
    });

    newSocket.on('mysteryBoxClosed', (data: { winnerId: number, winningBid: number }) => {
      setActiveMysteryBox(prev => prev ? { ...prev, status: 'sold', winnerId: data.winnerId, winningBid: data.winningBid } : null);
    });

    newSocket.on('mysteryBoxRevealed', (data: { boxId: number, rewardType: string, winnerId: number }) => {
      setActiveMysteryBox(prev => prev && prev.id === data.boxId ? { ...prev, revealStatus: 'revealed', rewardType: data.rewardType, winnerId: data.winnerId } : prev);
    });

    newSocket.on('timer-update', (time: number) => {
      setTimer(time);
    });

    return () => {
      newSocket.close();
    };
  }, []);

  const placeBid = (teamId: number, itemId: number, amount: number) => {
    if (socket) {
      socket.emit('place-bid', { teamId, itemId, amount });
    }
  };

  return (
    <AuctionContext.Provider value={{ socket, teams, items, currentBid, timer, activeMysteryBox, placeBid }}>
      {children}
    </AuctionContext.Provider>
  );
};

export const useAuction = () => {
  const context = useContext(AuctionContext);
  if (!context) {
    throw new Error('useAuction must be used within an AuctionProvider');
  }
  return context;
};
