import { useAuction } from '../context/AuctionContext';
import { Trophy } from 'lucide-react';
import { motion } from 'framer-motion';

export default function Leaderboard() {
  const { teams, items } = useAuction();

  // Sort teams by budget or score
  const sortedTeams = [...teams].sort((a, b) => b.budget - a.budget);

  return (
    <div className="min-h-screen p-6 max-w-4xl mx-auto">
      <header className="mb-8 text-center">
        <h1 className="text-3xl font-bold text-[#22D3EE] mb-2">Auction Leaderboard</h1>
        <p className="text-sm text-[#A3AAB8]">Current standings based on remaining budget and acquired tech</p>
      </header>

      <div className="space-y-2">
        {sortedTeams.map((team, idx) => {
          const teamItems = items.filter(i => i.winnerId === team.id);
          
          return (
            <motion.div 
              key={team.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.1 }}
              className={`bg-[#1A1D24] border border-[#2A2F3A] p-4 rounded-xl flex items-center justify-between ${idx === 0 ? 'border-l-2 border-l-[#F59E0B]' : ''}`}
            >
              <div className="flex items-center gap-4">
                <div className="w-10 text-center">
                  {idx === 0 ? <Trophy className="w-5 h-5 text-[#F59E0B] mx-auto" /> : <span className="text-sm font-semibold text-[#A3AAB8]">#{idx + 1}</span>}
                </div>
                <div>
                  <h3 className="text-base font-semibold">{team.name}</h3>
                  <p className="text-xs text-[#A3AAB8]">{teamItems.length} Technologies Acquired</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-[10px] text-[#A3AAB8] mb-0.5 uppercase tracking-wider">Remaining Budget</p>
                <div className="text-xl font-mono font-semibold text-[#22D3EE]">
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
