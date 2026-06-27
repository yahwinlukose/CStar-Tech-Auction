import { useAuction } from '../context/AuctionContext';
import { Trophy } from 'lucide-react';
import { motion } from 'framer-motion';

export default function Leaderboard() {
  const { teams, items } = useAuction();

  // Sort teams by budget or score
  const sortedTeams = [...teams].sort((a, b) => b.budget - a.budget);

  return (
    <div className="min-h-screen p-8 max-w-6xl mx-auto">
      <header className="mb-12 text-center">
        <h1 className="text-5xl font-black text-gradient mb-4">Auction Leaderboard</h1>
        <p className="text-xl text-gray-400">Current standings based on remaining budget and acquired tech</p>
      </header>

      <div className="space-y-4">
        {sortedTeams.map((team, idx) => {
          const teamItems = items.filter(i => i.winnerId === team.id);
          
          return (
            <motion.div 
              key={team.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.1 }}
              className={`glass-panel p-6 rounded-2xl flex items-center justify-between ${idx === 0 ? 'border-yellow-400/50 bg-yellow-400/5' : ''}`}
            >
              <div className="flex items-center gap-6">
                <div className="w-12 text-center">
                  {idx === 0 ? <Trophy className="w-8 h-8 text-yellow-400 mx-auto" /> : <span className="text-2xl font-bold text-gray-500">#{idx + 1}</span>}
                </div>
                <div>
                  <h3 className="text-2xl font-bold">{team.name}</h3>
                  <p className="text-sm text-gray-400">{teamItems.length} Technologies Acquired</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm text-gray-400 mb-1">Remaining Budget</p>
                <div className="text-3xl font-mono font-black text-neon-blue">
                  {team.budget.toLocaleString()}
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
