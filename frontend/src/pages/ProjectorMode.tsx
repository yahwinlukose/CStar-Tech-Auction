import { useAuction } from '../context/AuctionContext';
import { Trophy, ArrowLeft, TrendingDown, Layers, Gift, AlertTriangle, ShieldAlert } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Confetti from 'react-confetti';
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export default function ProjectorMode() {
  const { items, teams, timer, activeMysteryBox } = useAuction();
  const navigate = useNavigate();
  const [windowSize, setWindowSize] = useState({ width: window.innerWidth, height: window.innerHeight });

  useEffect(() => {
    const handleResize = () => {
      setWindowSize({ width: window.innerWidth, height: window.innerHeight });
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // 1. Most Spending Teams (Sorted by budget spent: 100000 - budget)
  const spendingTeams = [...teams]
    .map(t => ({
      ...t,
      spent: 100000 - t.budget
    }))
    .sort((a, b) => b.spent - a.spent);

  // 2. Most Technology Acquired Teams (Sorted by count of won items)
  const acquiredTeams = [...teams]
    .map(t => {
      const teamItems = items.filter(i => i.winnerId === t.id);
      return {
        ...t,
        acquiredCount: teamItems.length,
        acquiredItems: teamItems
      };
    })
    .sort((a, b) => b.acquiredCount - a.acquiredCount);

  // Calculate mystery box winner
  const boxWinner = activeMysteryBox && activeMysteryBox.winnerId
    ? teams.find(t => t.id === activeMysteryBox.winnerId)
    : null;

  const activeItem = items.find(i => i.status === 'active');

  // Decide whether to show the cinematic Mystery Box Screen
  // Only take over screen if box is active, OR if sold-pending-reveal with no tech item running
  const showCinematicBox = activeMysteryBox && 
    (activeMysteryBox.status === 'active' || (activeMysteryBox.status === 'sold' && activeMysteryBox.claimStatus === 'none' && !activeItem));

  const showConfetti = activeMysteryBox && 
    activeMysteryBox.revealStatus === 'revealed' && 
    activeMysteryBox.rewardType === 'takeover';

  return (
    <div className="min-h-screen w-screen bg-[#111318] text-white flex flex-col relative overflow-hidden">
      {showConfetti && <Confetti width={windowSize.width} height={windowSize.height} />}

      {/* Header */}
      <header className="px-8 py-5 flex justify-between items-center bg-[#1A1D24] border-b border-[#2A2F3A] relative z-20">
        <div className="flex items-center gap-3">
          <button 
            onClick={() => navigate('/auctioneer')}
            className="p-1.5 hover:bg-[#20242D] rounded-lg text-[#A3AAB8] hover:text-white transition-colors"
            title="Back to Console"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <h1 className="text-xl font-bold text-[#22D3EE]">
            {showCinematicBox ? `Mystery Box #${activeMysteryBox.boxNumber}` : 'Top Teams Standings'}
          </h1>
        </div>
        <div className="text-sm font-medium text-[#A3AAB8]">Live Event Stats</div>
      </header>

      {/* Cinematic Mystery Box Overlay */}
      <AnimatePresence mode="wait">
        {showCinematicBox ? (
          <motion.div
            key={activeMysteryBox.id + '-' + activeMysteryBox.revealStatus}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="flex-1 flex flex-col items-center justify-center p-8 relative z-10"
          >
            {/* Background glowing gradients based on state */}
            {activeMysteryBox.revealStatus === 'revealed' ? (
              activeMysteryBox.rewardType === 'takeover' ? (
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(245,158,11,0.06)_0%,_transparent_60%)] pointer-events-none" />
              ) : (
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(239,68,68,0.06)_0%,_transparent_60%)] pointer-events-none" />
              )
            ) : (
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(167,139,250,0.06)_0%,_transparent_60%)] pointer-events-none" />
            )}

            <div className="max-w-2xl w-full text-center space-y-6">
              {activeMysteryBox.revealStatus === 'revealed' ? (
                /* REVEALED STATE */
                <motion.div 
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  className={`p-10 rounded-xl border flex flex-col items-center space-y-6 shadow-2xl ${
                    activeMysteryBox.rewardType === 'takeover'
                      ? 'bg-[#1D1A15] border-[#F59E0B]/30'
                      : 'bg-[#1D1717] border-[#EF4444]/30'
                  }`}
                >
                  {activeMysteryBox.rewardType === 'takeover' ? (
                    <>
                      <Trophy className="w-20 h-20 text-[#F59E0B] animate-bounce" />
                      <div className="space-y-2">
                        <span className="text-xs font-semibold text-[#F59E0B] uppercase tracking-widest bg-[#F59E0B]/10 px-3 py-1 rounded">Reward Revealed</span>
                        <h2 className="text-4xl font-extrabold text-[#F59E0B]">⭐ STRATEGIC TAKEOVER</h2>
                        <p className="text-sm text-[#A3AAB8] max-w-md mx-auto">
                          Winner <span className="text-white font-semibold">{boxWinner?.name}</span> secures the ability to steal ONE technology from any team!
                        </p>
                      </div>
                    </>
                  ) : activeMysteryBox.rewardType === 'penalty' ? (
                    <>
                      <AlertTriangle className="w-20 h-20 text-[#EF4444] animate-pulse" />
                      <div className="space-y-2">
                        <span className="text-xs font-semibold text-[#EF4444] uppercase tracking-widest bg-[#EF4444]/10 px-3 py-1 rounded">Penalty Applied</span>
                        <h2 className="text-4xl font-extrabold text-[#EF4444]">BUDGET PENALTY</h2>
                        <p className="text-2xl font-bold font-mono text-[#EF4444]/90 mt-1">−15,000 Tech Coins</p>
                        <p className="text-sm text-[#A3AAB8] max-w-md mx-auto mt-2">
                          Deducted from the budget of <span className="text-white font-semibold">{boxWinner?.name}</span>.
                        </p>
                      </div>
                    </>
                  ) : (
                    <>
                      <ShieldAlert className="w-20 h-20 text-[#EF4444] animate-pulse" />
                      <div className="space-y-2">
                        <span className="text-xs font-semibold text-[#EF4444] uppercase tracking-widest bg-[#EF4444]/10 px-3 py-1 rounded">Penalty Applied</span>
                        <h2 className="text-4xl font-extrabold text-[#EF4444]">CANNOT BID</h2>
                        <p className="text-2xl font-bold uppercase tracking-wider text-[#EF4444]/95 mt-1">Next Tech Auction</p>
                        <p className="text-sm text-[#A3AAB8] max-w-md mx-auto mt-2">
                          <span className="text-white font-semibold">{boxWinner?.name}</span> is banned from placing bids on the next tech item.
                        </p>
                      </div>
                    </>
                  )}
                </motion.div>
              ) : (
                /* UNREVEALED STATE (BIDDING OR SOLD WAITING REVEAL) */
                <div className="bg-[#1A1D24] border border-[#A78BFA]/20 p-10 rounded-xl flex flex-col items-center space-y-6 shadow-2xl relative">
                  <div className="absolute top-0 inset-x-0 h-0.5 bg-gradient-to-r from-[#A78BFA] to-[#22D3EE]" />
                  
                  <Gift className="w-24 h-24 text-[#A78BFA] animate-pulse" />
                  
                  <div className="space-y-2">
                    <h2 className="text-3xl font-extrabold tracking-tight text-white uppercase">🎁 Mystery Box</h2>
                    <p className="text-[#A3AAB8] text-sm max-w-md mx-auto leading-relaxed">
                      A hidden reward awaits... Bid now. Only the highest bidder will discover what's inside.
                    </p>
                  </div>

                  {timer > 0 && (
                    <div className="text-6xl font-bold font-mono text-[#EF4444]">
                      00:{timer.toString().padStart(2, '0')}
                    </div>
                  )}

                  <div className="pt-4 border-t border-[#2A2F3A] w-full flex justify-around">
                    <div>
                      <p className="text-[10px] text-[#A3AAB8] uppercase tracking-wider mb-1 font-medium">Current Bid</p>
                      <p className="text-3xl font-bold font-mono text-[#22D3EE]">
                        {(activeMysteryBox.winningBid || 0).toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-[#A3AAB8] uppercase tracking-wider mb-1 font-medium">Highest Bidder</p>
                      <p className="text-xl font-bold text-white mt-1">
                        {boxWinner ? boxWinner.name : <span className="italic text-[#A3AAB8]/50">No bids yet</span>}
                      </p>
                    </div>
                  </div>
                  
                  {activeMysteryBox.status === 'sold' && (
                    <div className="text-xs text-[#A78BFA] font-medium bg-[#A78BFA]/10 border border-[#A78BFA]/20 py-1.5 px-4 rounded-lg animate-pulse mt-2">
                      Mystery Box secured! Waiting for reveal...
                    </div>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        ) : (
          /* DEFAULT STANDINGS TABLES VIEW */
          <motion.main
            key="standings"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex-1 p-8 grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-7xl mx-auto w-full relative z-10"
          >
            {/* Most Spending Teams Card */}
            <div className="bg-[#1A1D24] border border-[#2A2F3A] p-6 rounded-xl flex flex-col h-full">
              <h3 className="text-sm font-semibold mb-4 text-[#22D3EE] flex items-center gap-2 uppercase tracking-wider">
                <TrendingDown className="w-4 h-4 text-[#EF4444]" /> Most Spending Teams
              </h3>
              <div className="overflow-x-auto flex-1">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#2A2F3A] bg-[#20242D]">
                      <th className="p-3 text-xs font-semibold text-[#A3AAB8] uppercase tracking-wider w-16">Rank</th>
                      <th className="p-3 text-xs font-semibold text-[#A3AAB8] uppercase tracking-wider">Team Name</th>
                      <th className="p-3 text-xs font-semibold text-[#A3AAB8] uppercase tracking-wider text-right">Total Spent</th>
                      <th className="p-3 text-xs font-semibold text-[#A3AAB8] uppercase tracking-wider text-right">Remaining</th>
                    </tr>
                  </thead>
                  <tbody>
                    {spendingTeams.length > 0 ? (
                      spendingTeams.map((team, idx) => (
                        <tr key={team.id} className="border-b border-[#2A2F3A]/50 hover:bg-[#20242D]/50 transition-colors">
                          <td className="p-3 text-sm font-semibold text-[#A3AAB8]">#{idx + 1}</td>
                          <td className="p-3 font-medium text-sm text-white">{team.name}</td>
                          <td className="p-3 text-sm font-mono font-medium text-right text-[#EF4444]">
                            {team.spent.toLocaleString()} TC
                          </td>
                          <td className="p-3 text-sm font-mono text-right text-[#A3AAB8]">
                            {team.budget.toLocaleString()} TC
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={4} className="p-8 text-center text-[#A3AAB8] italic text-sm">
                          No team data available.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Most Technology Acquired Teams Card */}
            <div className="bg-[#1A1D24] border border-[#2A2F3A] p-6 rounded-xl flex flex-col h-full">
              <h3 className="text-sm font-semibold mb-4 text-[#22D3EE] flex items-center gap-2 uppercase tracking-wider">
                <Layers className="w-4 h-4 text-[#A78BFA]" /> Most Technology Acquired
              </h3>
              <div className="overflow-x-auto flex-1">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#2A2F3A] bg-[#20242D]">
                      <th className="p-3 text-xs font-semibold text-[#A3AAB8] uppercase tracking-wider w-16">Rank</th>
                      <th className="p-3 text-xs font-semibold text-[#A3AAB8] uppercase tracking-wider">Team Name</th>
                      <th className="p-3 text-xs font-semibold text-[#A3AAB8] uppercase tracking-wider text-center">Tech Count</th>
                      <th className="p-3 text-xs font-semibold text-[#A3AAB8] uppercase tracking-wider">Acquired Stack</th>
                    </tr>
                  </thead>
                  <tbody>
                    {acquiredTeams.length > 0 ? (
                      acquiredTeams.map((team, idx) => (
                        <tr key={team.id} className="border-b border-[#2A2F3A]/50 hover:bg-[#20242D]/50 transition-colors">
                          <td className="p-3 text-sm font-semibold text-[#A3AAB8]">{idx === 0 ? <Trophy className="w-4 h-4 text-[#F59E0B]" /> : `#${idx + 1}`}</td>
                          <td className="p-3 font-medium text-sm text-white">{team.name}</td>
                          <td className="p-3 text-sm font-semibold text-center text-[#22D3EE]">
                            {team.acquiredCount}
                          </td>
                          <td className="p-3">
                            {team.acquiredItems.length > 0 ? (
                              <div className="flex flex-wrap gap-1">
                                {team.acquiredItems.map(item => (
                                  <span key={item.id} className="px-1.5 py-0.5 rounded bg-[#20242D] border border-[#2A2F3A] text-[10px] font-medium text-[#A3AAB8]">
                                    {item.title}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <span className="text-[#A3AAB8]/50 italic text-xs">None</span>
                            )}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={4} className="p-8 text-center text-[#A3AAB8] italic text-sm">
                          No team data available.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.main>
        )}
      </AnimatePresence>
    </div>
  );
}
