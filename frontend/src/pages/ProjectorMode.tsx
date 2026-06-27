import { useAuction } from '../context/AuctionContext';
import { motion, AnimatePresence } from 'framer-motion';
import { Trophy } from 'lucide-react';
import Confetti from 'react-confetti';
import { useEffect, useState } from 'react';

export default function ProjectorMode() {
  const { items, teams, timer } = useAuction();
  const [showConfetti, setShowConfetti] = useState(false);
  
  const [localActiveItem, setLocalActiveItem] = useState<any>(null);
  const [soldItemShow, setSoldItemShow] = useState<any>(null);
  const activeItem = items.find(i => i.status === 'active');

  useEffect(() => {
    const newActiveItem = items.find(i => i.status === 'active');
    
    if (localActiveItem) {
      const updatedItem = items.find(i => i.id === localActiveItem.id);
      if (updatedItem && updatedItem.status === 'sold' && localActiveItem.status === 'active') {
        setSoldItemShow(updatedItem);
        setShowConfetti(true);
        const timer = setTimeout(() => {
          setSoldItemShow(null);
          setShowConfetti(false);
        }, 6000);
        
        // Clear local active item so we don't trigger again
        setLocalActiveItem(null);
        return () => clearTimeout(timer);
      }
    }

    if (newActiveItem && (!localActiveItem || localActiveItem.id !== newActiveItem.id)) {
      setLocalActiveItem(newActiveItem);
      setSoldItemShow(null);
      setShowConfetti(false);
    }
  }, [items, localActiveItem]);

  const winningTeam = activeItem?.winnerId 
    ? teams.find(t => t.id === activeItem.winnerId)
    : null;

  return (
    <div className="h-screen w-screen bg-black overflow-hidden flex flex-col relative">
      {showConfetti && <Confetti width={window.innerWidth} height={window.innerHeight} />}
      
      {/* Header */}
      <header className="p-8 flex justify-between items-center bg-white/5 border-b border-white/10">
        <h1 className="text-4xl font-black text-gradient">CStar Tech Auction</h1>
        <div className="text-2xl font-bold text-gray-400">Live Event</div>
      </header>

      <main className="flex-1 p-12 flex gap-12">
        {/* Main Focus: The Item */}
        <div className="flex-[2] flex flex-col items-center justify-center">
          <AnimatePresence mode="wait">
            {activeItem ? (
              <motion.div
                key={activeItem.id}
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 1.2, opacity: 0 }}
                className="w-full h-full max-w-4xl glass-panel rounded-3xl p-16 flex flex-col items-center justify-center relative overflow-hidden"
              >
                <div className="absolute top-0 inset-x-0 h-2 bg-gradient-to-r from-neon-blue to-neon-purple" />
                <span className="px-6 py-2 rounded-full bg-white/10 text-xl font-bold mb-8 uppercase tracking-widest text-neon-blue">
                  {activeItem.category}
                </span>
                <h2 className="text-8xl font-black mb-12 text-center leading-tight">
                  {activeItem.title}
                </h2>
                
                {timer > 0 && (
                  <motion.div 
                    initial={{ scale: 0.8 }}
                    animate={{ scale: 1 }}
                    className="text-7xl font-mono font-black text-red-500 mb-8 drop-shadow-[0_0_20px_rgba(239,68,68,0.5)]"
                  >
                    00:{timer.toString().padStart(2, '0')}
                  </motion.div>
                )}

                <div className="mt-8 text-center">
                  <p className="text-3xl text-gray-400 mb-4 uppercase tracking-wider">Current Highest Bid</p>
                  <motion.div 
                    key={activeItem.winningBid}
                    initial={{ scale: 1.5, color: '#fff' }}
                    animate={{ scale: 1, color: '#00f3ff' }}
                    className="text-9xl font-mono font-black text-neon-blue drop-shadow-[0_0_30px_rgba(0,243,255,0.5)]"
                  >
                    {(activeItem.winningBid || activeItem.basePrice).toLocaleString()}
                  </motion.div>
                </div>

                {winningTeam && (
                  <motion.div 
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    className="mt-12 text-4xl font-bold bg-white/10 px-8 py-4 rounded-2xl flex items-center gap-4"
                  >
                    <Trophy className="w-10 h-10 text-yellow-400" />
                    Leading: {winningTeam.name}
                  </motion.div>
                )}
              </motion.div>
            ) : soldItemShow ? (
              <motion.div
                key={`sold-${soldItemShow.id}`}
                initial={{ scale: 0.5, rotate: -5, opacity: 0 }}
                animate={{ scale: 1, rotate: 0, opacity: 1 }}
                exit={{ scale: 1.5, opacity: 0 }}
                className="w-full h-full max-w-4xl glass-panel rounded-3xl p-16 flex flex-col items-center justify-center relative overflow-hidden border border-green-500/40 bg-green-500/5 shadow-[0_0_50px_rgba(34,197,94,0.15)] animate-pulse"
              >
                <div className="absolute top-0 inset-x-0 h-2 bg-gradient-to-r from-green-400 to-emerald-500" />
                <span className="px-8 py-3 rounded-full bg-green-500/20 text-2xl font-black mb-8 uppercase tracking-widest text-green-400">
                  SOLD!
                </span>
                <h2 className="text-8xl font-black mb-8 text-center text-white">
                  {soldItemShow.title}
                </h2>
                <div className="text-4xl text-gray-400 font-bold mb-4">
                  Acquired by
                </div>
                <div className="text-6xl font-black text-neon-blue uppercase tracking-wide mb-8 drop-shadow-[0_0_20px_rgba(0,243,255,0.3)]">
                  {teams.find(t => t.id === soldItemShow.winnerId)?.name || 'Unknown'}
                </div>
                <div className="text-5xl font-mono font-black text-green-400">
                  {soldItemShow.winningBid?.toLocaleString()} TC
                </div>
              </motion.div>
            ) : (
              <div className="text-5xl text-gray-500 font-light flex items-center justify-center h-full w-full">
                Waiting for next auction...
              </div>
            )}
          </AnimatePresence>
        </div>

        {/* Sidebar: Leaderboard & Feed */}
        <div className="flex-1 flex flex-col gap-8">
          <div className="glass-panel p-8 rounded-3xl flex-1 flex flex-col">
            <h3 className="text-3xl font-bold mb-6 text-neon-purple flex items-center gap-4">
              <Trophy className="w-8 h-8" /> Top Teams
            </h3>
            <div className="space-y-4 flex-1 overflow-y-auto">
              {[...teams].sort((a, b) => b.budget - a.budget).slice(0, 8).map((team, idx) => (
                <div key={team.id} className="flex justify-between items-center p-4 bg-white/5 rounded-xl">
                  <div className="flex items-center gap-4">
                    <span className="text-xl font-bold text-gray-500 w-8">#{idx + 1}</span>
                    <span className="text-2xl font-bold">{team.name}</span>
                  </div>
                  <span className="text-2xl font-mono text-neon-blue">{team.budget.toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
