import React, { createContext, useContext, useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';

interface Team {
  id: number;
  name: string;
  budget: number;
}

interface AuctionItem {
  id: number;
  title: string;
  category: string;
  basePrice: number;
  status: string;
  winnerId: number | null;
  winningBid: number | null;
}

interface Bid {
  teamId: number;
  itemId: number;
  amount: number;
}

interface AuctionContextType {
  socket: Socket | null;
  teams: Team[];
  items: AuctionItem[];
  currentBid: Bid | null;
  timer: number;
  placeBid: (teamId: number, itemId: number, amount: number) => void;
}

const AuctionContext = createContext<AuctionContextType | null>(null);

export const AuctionProvider = ({ children }: { children: React.ReactNode }) => {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [teams, setTeams] = useState<Team[]>([]);
  const [items, setItems] = useState<AuctionItem[]>([]);
  const [currentBid, setCurrentBid] = useState<Bid | null>(null);
  const [timer, setTimer] = useState(0);

  useEffect(() => {
    const socketUrl = import.meta.env.VITE_SOCKET_URL || window.location.origin;
    const newSocket = io(socketUrl);
    setSocket(newSocket);

    newSocket.on('connect', () => {
      console.log('Connected to auction server');
      newSocket.emit('get-initial-state');
    });

    newSocket.on('initial-state', (data: { teams: Team[], items: AuctionItem[] }) => {
      setTeams(data.teams);
      setItems(data.items);
    });

    newSocket.on('new-bid', (bid: Bid) => {
      setCurrentBid(bid);
      // Update item winning bid locally
      setItems(prevItems => 
        prevItems.map(item => 
          item.id === bid.itemId 
            ? { ...item, winningBid: bid.amount, winnerId: bid.teamId }
            : item
        )
      );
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
    <AuctionContext.Provider value={{ socket, teams, items, currentBid, timer, placeBid }}>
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
