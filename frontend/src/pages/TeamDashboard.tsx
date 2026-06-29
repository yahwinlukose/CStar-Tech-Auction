import { useEffect, useState } from 'react';
import { useAuction } from '../context/AuctionContext';
import { motion, AnimatePresence } from 'framer-motion';
import { Wallet, Trophy, Clock, Activity, LogOut, ShieldAlert, Award, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

export default function TeamDashboard() {
  const { teams, items, timer, placeBid, activeMysteryBox, socket } = useAuction();
  const navigate = useNavigate();
  
  const teamIdStr = localStorage.getItem('teamId');
  const teamId = teamIdStr ? parseInt(teamIdStr) : null;
  const team = teams.find(t => t.id === teamId);
  
  const activeItem = items.find(i => i.status === 'active');
  const soldItems = items.filter(i => i.status === 'sold');
  const lastSoldItem = soldItems.length > 0 ? soldItems[soldItems.length - 1] : null;
  const mysteryBoxWinner = activeMysteryBox && activeMysteryBox.winnerId
    ? teams.find(t => t.id === activeMysteryBox.winnerId)
    : null;

  // Strategic Takeover Steal Modal States
  const [showStealModal, setShowStealModal] = useState(false);
  const [selectedStealTeamId, setSelectedStealTeamId] = useState<number | null>(null);
  const [selectedStealTechId, setSelectedStealTechId] = useState<number | null>(null);
  const [showConfirmSteal, setShowConfirmSteal] = useState(false);

  useEffect(() => {
    if (!teamIdStr) {
      toast.error('Access denied. Please enter a valid auction code and register/login first.');
      navigate('/login');
    }
  }, [teamIdStr, navigate]);

  // Handle local socket event listeners for notifications
  useEffect(() => {
    if (!socket) return;

    const handleTransferred = (data: { winnerId: number, targetTeamId: number, techId: number }) => {
      const wTeam = teams.find(t => t.id === data.winnerId);
      const tTeam = teams.find(t => t.id === data.targetTeamId);
      const tech = items.find(i => i.id === data.techId);
      if (wTeam && tTeam && tech) {
        toast.info(`${wTeam.name} stole "${tech.title}" from ${tTeam.name}!`);
      }
    };

    socket.on('technologyTransferred', handleTransferred);
    return () => {
      socket.off('technologyTransferred', handleTransferred);
    };
  }, [socket, teams, items]);
  
  // Decide whether bidding on tech or mystery box
  const isMysteryBoxActive = activeMysteryBox && activeMysteryBox.status === 'active';
  const currentHighest = isMysteryBoxActive
    ? (activeMysteryBox.winningBid || 0)
    : (activeItem?.winningBid || activeItem?.basePrice || 0);

  const biddingTeam = isMysteryBoxActive
    ? (activeMysteryBox.winnerId ? teams.find(t => t.id === activeMysteryBox.winnerId) : null)
    : (activeItem && activeItem.winnerId ? teams.find(t => t.id === activeItem.winnerId) : null);
  
  const handleBid = (amount: number) => {
    if (!team || !teamId) return;

    if (isMysteryBoxActive) {
      placeBid(teamId, activeMysteryBox.id, amount);
    } else if (activeItem) {
      // Check for skip penalty
      if (team.skipPenaltyActive === 1) {
        toast.error('Skip Penalty Active: You cannot bid on this item!');
        return;
      }
      placeBid(teamId, activeItem.id, amount);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('teamId');
    toast.success('Logged out successfully.');
    navigate('/login');
  };

  const handleStealConfirm = () => {
    if (!teamId || !selectedStealTeamId || !selectedStealTechId) return;
    
    socket?.emit('claim-takeover-reward', {
      winnerId: teamId,
      targetTeamId: selectedStealTeamId,
      techId: selectedStealTechId
    });

    setShowConfirmSteal(false);
    setShowStealModal(false);
    setSelectedStealTeamId(null);
    setSelectedStealTechId(null);
    toast.success('Strategic Takeover request submitted!');
  };

  if (!teamIdStr) return null;
  if (!team) return <div className="p-8 text-center text-sm text-[#22D3EE] animate-pulse">Loading team data...</div>;

  // Steal Target Options
  const opponentTeams = teams.filter(t => t.id !== team.id);
  const selectedOpponent = teams.find(t => t.id === selectedStealTeamId);
  const opponentTechs = selectedStealTeamId ? items.filter(i => i.winnerId === selectedStealTeamId) : [];
  const selectedTechToSteal = items.find(i => i.id === selectedStealTechId);

  // Check if we currently hold an unclaimed strategic takeover reward
  const hasUnclaimedTakeover = activeMysteryBox && 
    activeMysteryBox.winnerId === team.id && 
    activeMysteryBox.revealStatus === 'revealed' && 
    activeMysteryBox.rewardType === 'takeover' && 
    activeMysteryBox.claimStatus === 'none';

  return (
    <div className="flex h-screen overflow-hidden">
      <main className="flex-1 p-6 overflow-y-auto">
        <header className="flex justify-between items-center mb-6 bg-[#1A1D24] border border-[#2A2F3A] p-4 rounded-xl">
          <div>
            <h1 className="text-lg font-semibold">{team.name}</h1>
            <p className="text-[#A3AAB8] text-xs mt-0.5">Team Dashboard</p>
          </div>
          <div className="text-right">
            <p className="text-[10px] text-[#A3AAB8] uppercase tracking-wider font-medium">Remaining Budget</p>
            <div className="text-2xl font-bold text-[#22D3EE] flex items-center gap-1.5 justify-end font-mono">
              <Wallet className="w-5 h-5" />
              {team.budget.toLocaleString()} TC
            </div>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Active Auction Section */}
          <div className="lg:col-span-2 space-y-4">
            <h2 className="text-xs font-semibold flex items-center gap-1.5 uppercase tracking-wider text-[#A3AAB8]">
              <Activity className="w-3.5 h-3.5 text-[#A78BFA]" /> Live Auction
            </h2>
            
            {isMysteryBoxActive ? (
              <motion.div 
                key={activeMysteryBox.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-[#1A1D24] border border-[#A78BFA]/30 p-6 rounded-xl text-center relative overflow-hidden"
              >
                <div className="absolute top-0 inset-x-0 h-0.5 bg-gradient-to-r from-[#A78BFA] to-[#F59E0B]" />
                
                <span className="px-2.5 py-1 rounded bg-[#20242D] border border-[#2A2F3A] text-xs font-medium inline-block mb-4 text-[#A78BFA] uppercase tracking-wider">
                  🎁 Mystery Box #{activeMysteryBox.boxNumber}
                </span>
                
                <h3 className="text-2xl font-bold mb-2">Mystery Reward Bidding</h3>
                <p className="text-xs text-[#A3AAB8] max-w-sm mx-auto mb-4">A hidden reward awaits... Bid now. Only the highest bidder will discover what's inside.</p>
                
                {timer > 0 && (
                  <div className="absolute top-3 right-3 bg-[#EF4444]/10 text-[#EF4444] px-3 py-1.5 rounded-lg font-mono font-semibold text-sm border border-[#EF4444]/20 animate-pulse">
                    00:{timer.toString().padStart(2, '0')}
                  </div>
                )}

                <div className="my-8">
                  <p className="text-[#A3AAB8] mb-1 text-xs uppercase tracking-wider">Current Highest Bid</p>
                  <motion.div 
                    key={currentHighest}
                    initial={{ scale: 1.5, color: '#fff' }}
                    animate={{ scale: 1, color: '#A78BFA' }}
                    className="text-4xl font-bold font-mono"
                  >
                    {currentHighest.toLocaleString()}
                  </motion.div>
                  {activeMysteryBox.winnerId ? (
                    <span className="text-xs text-[#A3AAB8] mt-1 block">
                      by <span className="text-white font-medium">{biddingTeam?.name || 'Unknown Team'}</span>
                    </span>
                  ) : (
                    <span className="text-xs text-[#A3AAB8] mt-1 block italic">
                      No bids placed yet
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {[500, 1000, 5000, 10000, 25000].map(amount => (
                    <button
                      key={amount}
                      onClick={() => handleBid(currentHighest + amount)}
                      disabled={currentHighest + amount > team.budget}
                      className="py-2.5 rounded-lg font-medium text-sm bg-[#20242D] border border-[#2A2F3A] hover:bg-[#2A2F3A]/60 hover:border-[#A78BFA]/20 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      +{amount.toLocaleString()}
                    </button>
                  ))}
                  <button
                    onClick={() => handleBid(team.budget)}
                    disabled={currentHighest >= team.budget}
                    className="py-2.5 rounded-lg font-medium text-sm bg-[#A78BFA] text-[#111318] hover:bg-[#8B5CF6] transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    ALL IN
                  </button>
                </div>
              </motion.div>
            ) : activeItem ? (
              <motion.div 
                key={activeItem.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-[#1A1D24] border border-[#2A2F3A] p-6 rounded-xl text-center relative overflow-hidden"
              >
                <div className="absolute top-0 inset-x-0 h-0.5 bg-[#22D3EE]" />
                
                <span className="px-2.5 py-1 rounded bg-[#20242D] border border-[#2A2F3A] text-xs font-medium inline-block mb-4 text-[#A3AAB8]">
                  {activeItem.category}
                </span>
                
                <h3 className="text-3xl font-bold mb-2">{activeItem.title}</h3>
                
                {timer > 0 && (
                  <div className="absolute top-3 right-3 bg-[#EF4444]/10 text-[#EF4444] px-3 py-1.5 rounded-lg font-mono font-semibold text-sm border border-[#EF4444]/20 animate-pulse">
                    00:{timer.toString().padStart(2, '0')}
                  </div>
                )}

                <div className="my-8">
                  <p className="text-[#A3AAB8] mb-1 text-xs uppercase tracking-wider">Current Highest Bid</p>
                  <motion.div 
                    key={currentHighest}
                    initial={{ scale: 1.5, color: '#fff' }}
                    animate={{ scale: 1, color: '#22D3EE' }}
                    className="text-4xl font-bold font-mono"
                  >
                    {currentHighest.toLocaleString()}
                  </motion.div>
                  {activeItem.winnerId ? (
                    <span className="text-xs text-[#A3AAB8] mt-1 block">
                      by <span className="text-white font-medium">{biddingTeam?.name || 'Unknown Team'}</span>
                    </span>
                  ) : (
                    <span className="text-xs text-[#A3AAB8] mt-1 block italic">
                      No bids placed yet
                    </span>
                  )}
                </div>

                {team.skipPenaltyActive === 1 ? (
                  <div className="py-4 px-6 bg-[#EF4444]/10 border border-[#EF4444]/20 rounded-lg text-[#EF4444] font-medium text-sm flex items-center justify-center gap-2">
                    <ShieldAlert className="w-4 h-4" /> Skip Penalty Active: You cannot bid on this item!
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {[500, 1000, 5000, 10000, 25000].map(amount => (
                      <button
                        key={amount}
                        onClick={() => handleBid(currentHighest + amount)}
                        disabled={currentHighest + amount > team.budget}
                        className="py-2.5 rounded-lg font-medium text-sm bg-[#20242D] border border-[#2A2F3A] hover:bg-[#2A2F3A]/60 hover:border-[#22D3EE]/20 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        +{amount.toLocaleString()}
                      </button>
                    ))}
                    <button
                      onClick={() => handleBid(team.budget)}
                      disabled={currentHighest >= team.budget}
                      className="py-2.5 rounded-lg font-medium text-sm bg-[#22D3EE] text-[#111318] hover:bg-[#06B6D4] transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      ALL IN
                    </button>
                  </div>
                )}
              </motion.div>
            ) : activeMysteryBox && activeMysteryBox.status === 'sold' && activeMysteryBox.revealStatus === 'hidden' ? (
              <div className="bg-[#1A1D24] border border-[#A78BFA]/30 p-10 rounded-xl text-center text-[#A3AAB8]">
                <Clock className="w-10 h-10 mx-auto mb-3 text-[#A78BFA] opacity-60" />
                <h4 className="text-base font-semibold text-white mb-1">Mystery Box Secured!</h4>
                <p className="text-xs max-w-xs mx-auto mb-1">Winner: <span className="text-[#22D3EE] font-medium">{mysteryBoxWinner?.name}</span> for {activeMysteryBox.winningBid?.toLocaleString()} TC.</p>
                <p className="text-xs text-[#A3AAB8]/70">Waiting for Auctioneer to reveal the reward...</p>
              </div>
            ) : activeMysteryBox && activeMysteryBox.status === 'sold' && activeMysteryBox.revealStatus === 'revealed' && activeMysteryBox.winnerId === teamId ? (
              /* WINNER sees their revealed reward */
              <motion.div
                key={`reveal-${activeMysteryBox.id}`}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className={`p-8 rounded-xl border text-center relative overflow-hidden ${
                  activeMysteryBox.rewardType === 'takeover'
                    ? 'bg-[#1D1A15] border-[#F59E0B]/40'
                    : 'bg-[#1D1717] border-[#EF4444]/40'
                }`}
              >
                <div className={`absolute top-0 inset-x-0 h-0.5 ${
                  activeMysteryBox.rewardType === 'takeover' ? 'bg-[#F59E0B]' : 'bg-[#EF4444]'
                }`} />
                <span className={`px-2.5 py-1 rounded text-xs font-semibold uppercase tracking-wider inline-block mb-4 ${
                  activeMysteryBox.rewardType === 'takeover'
                    ? 'bg-[#F59E0B]/10 text-[#F59E0B] border border-[#F59E0B]/20'
                    : 'bg-[#EF4444]/10 text-[#EF4444] border border-[#EF4444]/20'
                }`}>
                  🎁 Mystery Box #{activeMysteryBox.boxNumber} — Your Reward
                </span>

                {activeMysteryBox.rewardType === 'takeover' ? (
                  <>
                    <div className="text-5xl mb-3">⭐</div>
                    <h3 className="text-2xl font-extrabold text-[#F59E0B] mb-2">STRATEGIC TAKEOVER</h3>
                    <p className="text-sm text-[#A3AAB8] max-w-sm mx-auto">
                      You can steal <span className="text-white font-semibold">ONE technology</span> from any other team! Use the button below to claim it.
                    </p>
                  </>
                ) : activeMysteryBox.rewardType === 'penalty' ? (
                  <>
                    <div className="text-5xl mb-3">❌</div>
                    <h3 className="text-2xl font-extrabold text-[#EF4444] mb-2">BUDGET PENALTY</h3>
                    <p className="text-2xl font-bold font-mono text-[#EF4444]/90 mb-2">−15,000 TC</p>
                    <p className="text-sm text-[#A3AAB8] max-w-sm mx-auto">
                      15,000 Tech Coins have been deducted from your budget.
                    </p>
                  </>
                ) : (
                  <>
                    <div className="text-5xl mb-3">🚫</div>
                    <h3 className="text-2xl font-extrabold text-[#EF4444] mb-2">SKIP PENALTY</h3>
                    <p className="text-sm text-[#A3AAB8] max-w-sm mx-auto">
                      You <span className="text-white font-semibold">cannot bid</span> on the next technology item.
                    </p>
                  </>
                )}
              </motion.div>
            ) : activeMysteryBox && activeMysteryBox.status === 'sold' && activeMysteryBox.revealStatus === 'revealed' && activeMysteryBox.winnerId !== teamId ? (
              /* Non-winner sees who won and what reward */
              <div className="bg-[#1A1D24] border border-[#2A2F3A] p-8 rounded-xl text-center text-[#A3AAB8]">
                <div className="text-4xl mb-3">🎁</div>
                <h4 className="text-base font-semibold text-white mb-1">Mystery Box Revealed!</h4>
                <p className="text-xs mb-1">
                  <span className="text-[#22D3EE] font-medium">{mysteryBoxWinner?.name || 'A team'}</span> won the Mystery Box
                </p>
                <p className={`text-sm font-bold mt-2 ${
                  activeMysteryBox.rewardType === 'takeover' ? 'text-[#F59E0B]' :
                  activeMysteryBox.rewardType === 'penalty' ? 'text-[#EF4444]' : 'text-[#EF4444]'
                }`}>
                  {activeMysteryBox.rewardType === 'takeover' ? '⭐ Strategic Takeover' :
                   activeMysteryBox.rewardType === 'penalty' ? '❌ Budget Penalty (−15k)' :
                   '🚫 Skip Next Item'}
                </p>
              </div>
            ) : (
              <div className="bg-[#1A1D24] border border-[#2A2F3A] p-10 rounded-xl text-center text-[#A3AAB8]">
                <Clock className="w-10 h-10 mx-auto mb-3 opacity-40" />
                <p className="text-sm">Waiting for auctioneer to start the next item...</p>
              </div>
            )}

            {/* Unclaimed Strategic Takeover Panel */}
            {hasUnclaimedTakeover && (
              <div className="bg-[#1A1D24] border border-[#F59E0B]/30 p-4 rounded-xl border-l-2 border-l-[#F59E0B] flex justify-between items-center gap-4">
                <div>
                  <h3 className="text-xs uppercase tracking-wider text-[#F59E0B] font-semibold flex items-center gap-1.5">
                    <Award className="w-4 h-4" /> ⭐ Strategic Takeover Available
                  </h3>
                  <p className="text-[#A3AAB8] text-xs mt-1">You won the Strategic Takeover! Steal one technology from any other team. Use it before the next item starts.</p>
                </div>
                <button
                  onClick={() => {
                    setSelectedStealTeamId(null);
                    setSelectedStealTechId(null);
                    setShowStealModal(true);
                  }}
                  className="bg-[#F59E0B] text-[#111318] px-4 py-2 rounded-lg text-xs font-semibold hover:bg-[#D97706] transition-colors shrink-0"
                >
                  ⭐ Claim Reward
                </button>
              </div>
            )}

            {/* Previous Sold Item Details */}
            {lastSoldItem && (
              <div className="bg-[#1A1D24] border border-[#2A2F3A] p-4 rounded-xl border-l-2 border-l-[#A78BFA]">
                <h3 className="text-[10px] uppercase tracking-wider text-[#A78BFA] font-semibold mb-2">Previous Bid Winner</h3>
                <div className="flex justify-between items-center">
                  <div>
                    <h4 className="text-base font-semibold">{lastSoldItem.title}</h4>
                    <p className="text-[#A3AAB8] text-xs">Acquired by <span className="text-[#22D3EE] font-medium">{teams.find(t => t.id === lastSoldItem.winnerId)?.name || 'Unknown'}</span></p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] text-[#A3AAB8] uppercase tracking-wider">Winning Bid</p>
                    <p className="text-base font-semibold font-mono text-[#22D3EE]">{lastSoldItem.winningBid?.toLocaleString()} TC</p>
                  </div>
                </div>
              </div>
            )}

            {/* Bidding History */}
            <div className="bg-[#1A1D24] border border-[#2A2F3A] p-5 rounded-xl">
              <h3 className="text-xs font-semibold mb-3 text-[#22D3EE] uppercase tracking-wider">Successful Bids History</h3>
              <div className="space-y-2 max-h-[200px] overflow-y-auto pr-1">
                {[...soldItems].reverse().map(item => {
                  const winner = teams.find(t => t.id === item.winnerId);
                  return (
                    <div key={item.id} className="flex justify-between items-center p-2.5 rounded-lg bg-[#20242D] border border-[#2A2F3A]/50 hover:border-[#2A2F3A] transition-all">
                      <div>
                        <span className="font-medium text-sm">{item.title}</span>
                        <span className="text-[10px] text-[#A3AAB8] block">{item.category}</span>
                      </div>
                      <div className="text-right">
                        <span className="font-medium text-sm text-[#22D3EE] block">{winner?.name || 'Unknown'}</span>
                        <span className="text-xs text-[#A3AAB8] font-mono">{item.winningBid?.toLocaleString()} TC</span>
                      </div>
                    </div>
                  );
                })}
                {soldItems.length === 0 && (
                  <p className="text-[#A3AAB8] text-xs text-center py-5 italic">No bids completed yet.</p>
                )}
              </div>
            </div>
          </div>

          {/* Sidebar / Stats */}
          <div className="space-y-4">
            {/* Penalties & Active Statuses */}
            {team.skipPenaltyActive === 1 && (
              <div className="bg-[#1D171A] border border-[#EF4444]/30 p-4 rounded-xl border-l-2 border-l-[#EF4444]">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#EF4444] flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4" /> Banned Next Bid
                </h3>
                <p className="text-[#A3AAB8] text-xs mt-1">Budget penalty active. You must skip the next tech auction item.</p>
              </div>
            )}

            <div className="bg-[#1A1D24] border border-[#2A2F3A] p-5 rounded-xl">
              <h3 className="text-xs font-semibold mb-3 flex items-center gap-1.5 uppercase tracking-wider text-[#A3AAB8]">
                <Trophy className="w-3.5 h-3.5 text-[#F59E0B]" /> Technologies Won
              </h3>
              <ul className="space-y-2">
                {items.filter(i => i.winnerId === team.id).map(item => (
                  <li key={item.id} className="flex justify-between items-center p-2.5 rounded-lg bg-[#20242D]">
                    <span className="text-sm">{item.title}</span>
                    <span className="text-[#A3AAB8] text-xs font-mono">{item.winningBid?.toLocaleString()}</span>
                  </li>
                ))}
                {items.filter(i => i.winnerId === team.id).length === 0 && (
                  <p className="text-[#A3AAB8] text-xs text-center py-3">No technologies won yet.</p>
                )}
              </ul>
            </div>
            
            <button 
              onClick={handleLogout}
              className="w-full py-2.5 rounded-lg border border-[#EF4444]/20 text-[#EF4444] hover:bg-[#EF4444]/5 transition-colors text-sm font-medium flex items-center justify-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" /> Logout
            </button>
          </div>
        </div>
      </main>

      {/* Strategic Takeover Modal */}
      <AnimatePresence>
        {showStealModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-xl bg-[#1A1D24] border border-[#2A2F3A] p-6 rounded-xl flex flex-col max-h-[85vh] relative shadow-2xl"
            >
              <button 
                onClick={() => {
                  setShowStealModal(false);
                  setSelectedStealTeamId(null);
                  setSelectedStealTechId(null);
                }}
                className="absolute top-4 right-4 p-1 hover:bg-[#20242D] rounded-lg text-[#A3AAB8]"
              >
                <X className="w-4 h-4" />
              </button>

              <h2 className="text-lg font-bold text-[#F59E0B] flex items-center gap-2 mb-2">
                <Award className="w-5 h-5" /> Strategic Takeover
              </h2>
              <p className="text-xs text-[#A3AAB8] mb-4">Choose an opponent team and select one technology to steal from them.</p>

              {/* Step 1: Select Opponent Team */}
              <div className="mb-4">
                <label className="block text-[10px] text-[#A3AAB8] uppercase tracking-wider font-semibold mb-2">Choose a Team</label>
                <div className="grid grid-cols-2 gap-2 max-h-[140px] overflow-y-auto pr-1">
                  {opponentTeams.length > 0 ? (
                    opponentTeams.map(opp => (
                      <button
                        key={opp.id}
                        onClick={() => {
                          setSelectedStealTeamId(opp.id);
                          setSelectedStealTechId(null);
                        }}
                        className={`p-2.5 rounded-lg border text-left text-xs font-semibold flex justify-between items-center transition-all ${
                          selectedStealTeamId === opp.id 
                            ? 'bg-[#F59E0B]/10 border-[#F59E0B] text-white' 
                            : 'bg-[#20242D] border-[#2A2F3A] text-[#A3AAB8] hover:border-[#2A2F3A] hover:bg-[#2A2F3A]/60'
                        }`}
                      >
                        <span>{opp.name}</span>
                        <span className="font-mono text-[10px] opacity-60">
                          {items.filter(i => i.winnerId === opp.id).length} Tech
                        </span>
                      </button>
                    ))
                  ) : (
                    <p className="text-xs text-[#A3AAB8]/50 italic col-span-2 py-4 text-center">
                      No opponent teams available in this auction.
                    </p>
                  )}
                </div>
              </div>

              {/* Step 2: Select Tech from Opponent */}
              {selectedStealTeamId && (
                <div className="mb-4">
                  <label className="block text-[10px] text-[#A3AAB8] uppercase tracking-wider font-semibold mb-2">
                    Choose ONE Technology owned by {selectedOpponent?.name}
                  </label>
                  <div className="grid grid-cols-3 gap-2 max-h-[180px] overflow-y-auto pr-1">
                    {opponentTechs.length > 0 ? (
                      opponentTechs.map(tech => (
                        <button
                          key={tech.id}
                          onClick={() => setSelectedStealTechId(tech.id)}
                          className={`p-3 rounded-lg border text-left flex flex-col justify-between h-20 transition-all ${
                            selectedStealTechId === tech.id 
                              ? 'bg-[#F59E0B]/10 border-[#F59E0B] text-white' 
                              : 'bg-[#20242D] border-[#2A2F3A] text-[#A3AAB8] hover:border-[#2A2F3A]'
                          }`}
                        >
                          <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-[#111318] text-[#A3AAB8] inline-block mb-1.5 max-w-fit">
                            {tech.category}
                          </span>
                          <span className="font-bold text-xs line-clamp-1">{tech.title}</span>
                        </button>
                      ))
                    ) : (
                      <p className="text-xs text-[#A3AAB8]/50 italic col-span-3 py-4 text-center">
                        This team has not acquired any technologies yet.
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Step 3: Trigger Confirmation Dialog */}
              {selectedStealTeamId && selectedStealTechId && selectedOpponent && selectedTechToSteal && (
                <div className="mt-4 pt-4 border-t border-[#2A2F3A] flex justify-between items-center">
                  <p className="text-xs text-[#A3AAB8]">
                    Steal <span className="text-white font-semibold">"{selectedTechToSteal.title}"</span> from <span className="text-white font-semibold">{selectedOpponent.name}</span>?
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        setSelectedStealTeamId(null);
                        setSelectedStealTechId(null);
                      }}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#20242D] text-[#A3AAB8]"
                    >
                      Reset
                    </button>
                    <button
                      onClick={() => setShowConfirmSteal(true)}
                      className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-[#F59E0B] text-[#111318] hover:bg-[#D97706] transition-colors"
                    >
                      Confirm
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Final Confirmation Dialog */}
      <AnimatePresence>
        {showConfirmSteal && selectedOpponent && selectedTechToSteal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-sm bg-[#1A1D24] border border-[#EF4444]/30 p-6 rounded-xl space-y-4 text-center shadow-2xl"
            >
              <ShieldAlert className="w-12 h-12 text-[#F59E0B] mx-auto" />
              <h3 className="text-lg font-bold text-white">Steal Technology?</h3>
              <p className="text-xs text-[#A3AAB8] leading-relaxed">
                Are you sure you want to transfer <span className="text-white font-semibold">"{selectedTechToSteal.title}"</span> from <span className="text-white font-semibold">{selectedOpponent.name}</span> to <span className="text-white font-semibold">{team.name}</span>? This action is permanent and cannot be undone.
              </p>
              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setShowConfirmSteal(false)}
                  className="flex-1 py-2 rounded-lg text-xs font-semibold bg-[#20242D] border border-[#2A2F3A] text-[#A3AAB8] hover:bg-[#2A2F3A]/60"
                >
                  Cancel
                </button>
                <button
                  onClick={handleStealConfirm}
                  className="flex-1 py-2 rounded-lg text-xs font-semibold bg-[#F59E0B] text-[#111318] hover:bg-[#D97706] transition-colors"
                >
                  Confirm Steal
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
