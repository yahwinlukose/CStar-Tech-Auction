import { useEffect } from 'react';
import { useAuction } from '../context/AuctionContext';
import { motion } from 'framer-motion';
import { Wallet, Trophy, Clock, Activity, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

export default function TeamDashboard() {
  const { teams, items, timer, placeBid } = useAuction();
  const navigate = useNavigate();
  
  const teamIdStr = localStorage.getItem('teamId');
  const teamId = teamIdStr ? parseInt(teamIdStr) : null;
  const team = teams.find(t => t.id === teamId);
  const activeItem = items.find(i => i.status === 'active');
  const soldItems = items.filter(i => i.status === 'sold');
  const lastSoldItem = soldItems.length > 0 ? soldItems[soldItems.length - 1] : null;

  useEffect(() => {
    if (!teamIdStr) {
      toast.error('Access denied. Please enter a valid auction code and register/login first.');
      navigate('/login');
    }
  }, [teamIdStr, navigate]);
  
  const currentHighest = activeItem?.winningBid || activeItem?.basePrice || 0;
  
  const handleBid = (amount: number) => {
    if (activeItem && team && teamId) {
      placeBid(teamId, activeItem.id, amount);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('teamId');
    toast.success('Logged out successfully.');
    navigate('/login');
  };

  if (!teamIdStr) return null;
  if (!team) return <div className="p-8 text-center text-xl text-neon-blue animate-pulse">Loading team data...</div>;

  return (
    <div className="flex h-screen overflow-hidden">
      <main className="flex-1 p-8 overflow-y-auto">
        <header className="flex justify-between items-center mb-8 glass-panel p-6 rounded-2xl">
          <div>
            <h1 className="text-3xl font-bold">{team.name}</h1>
            <p className="text-gray-400">Team Dashboard</p>
          </div>
          <div className="text-right">
            <p className="text-sm text-gray-400 uppercase tracking-wider">Remaining Budget</p>
            <div className="text-4xl font-black text-[#00f3ff] flex items-center gap-2 justify-end">
              <Wallet className="w-8 h-8" />
              {team.budget.toLocaleString()} TC
            </div>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Active Auction Section */}
          <div className="lg:col-span-2 space-y-6">
            <h2 className="text-xl font-bold flex items-center gap-2">
              <Activity className="text-neon-purple" /> Live Auction
            </h2>
            
            {activeItem ? (
              <motion.div 
                key={activeItem.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="glass-panel p-8 rounded-3xl text-center relative overflow-hidden"
              >
                <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-neon-blue to-neon-purple" />
                
                <span className="px-4 py-1 rounded-full bg-white/10 text-sm font-medium inline-block mb-6">
                  {activeItem.category}
                </span>
                
                <h3 className="text-5xl font-black mb-2">{activeItem.title}</h3>
                
                {timer > 0 && (
                  <div className="absolute top-4 right-4 bg-red-500/20 text-red-500 px-4 py-2 rounded-full font-mono font-bold border border-red-500/50 animate-pulse">
                    00:{timer.toString().padStart(2, '0')}
                  </div>
                )}

                <div className="my-12">
                  <p className="text-gray-400 mb-2">Current Highest Bid</p>
                  <motion.div 
                    key={currentHighest}
                    initial={{ scale: 1.5, color: '#fff' }}
                    animate={{ scale: 1, color: '#00f3ff' }}
                    className="text-6xl font-black"
                  >
                    {currentHighest.toLocaleString()}
                  </motion.div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {[500, 1000, 5000, 10000, 25000].map(amount => (
                    <button
                      key={amount}
                      onClick={() => handleBid(currentHighest + amount)}
                      disabled={currentHighest + amount > team.budget}
                      className="py-4 rounded-xl font-bold bg-white/5 border border-white/10 hover:bg-white/10 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-lg"
                    >
                      +{amount.toLocaleString()}
                    </button>
                  ))}
                  <button
                    onClick={() => handleBid(team.budget)}
                    disabled={currentHighest >= team.budget}
                    className="py-4 rounded-xl font-bold bg-white text-black hover:bg-gray-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-lg"
                  >
                    ALL IN
                  </button>
                </div>
              </motion.div>
            ) : (
              <div className="glass-panel p-12 rounded-3xl text-center text-gray-500">
                <Clock className="w-16 h-16 mx-auto mb-4 opacity-50" />
                <p className="text-xl">Waiting for auctioneer to start the next item...</p>
              </div>
            )}

            {/* Previous Sold Item Details */}
            {lastSoldItem && (
              <div className="glass-panel p-6 rounded-3xl border border-neon-purple/20 bg-neon-purple/5">
                <h3 className="text-xs uppercase tracking-wider text-neon-purple font-black mb-3">Previous Bid Winner</h3>
                <div className="flex justify-between items-center">
                  <div>
                    <h4 className="text-2xl font-extrabold">{lastSoldItem.title}</h4>
                    <p className="text-gray-400 text-sm">Acquired by <span className="text-neon-blue font-bold">{teams.find(t => t.id === lastSoldItem.winnerId)?.name || 'Unknown'}</span></p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-gray-500 uppercase">Winning Bid</p>
                    <p className="text-2xl font-black font-mono text-[#00f3ff]">{lastSoldItem.winningBid?.toLocaleString()} TC</p>
                  </div>
                </div>
              </div>
            )}

            {/* Bidding History */}
            <div className="glass-panel p-6 rounded-3xl">
              <h3 className="text-lg font-bold mb-4 text-gradient">Successful Bids History</h3>
              <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2">
                {[...soldItems].reverse().map(item => {
                  const winner = teams.find(t => t.id === item.winnerId);
                  return (
                    <div key={item.id} className="flex justify-between items-center p-3 rounded-xl bg-white/5 border border-white/5 hover:border-white/10 transition-all">
                      <div>
                        <span className="font-semibold text-lg">{item.title}</span>
                        <span className="text-xs text-gray-500 block">{item.category}</span>
                      </div>
                      <div className="text-right">
                        <span className="font-bold text-neon-blue block">{winner?.name || 'Unknown'}</span>
                        <span className="text-sm text-gray-400 font-mono">{item.winningBid?.toLocaleString()} TC</span>
                      </div>
                    </div>
                  );
                })}
                {soldItems.length === 0 && (
                  <p className="text-gray-500 text-sm text-center py-6 italic">No bids completed yet.</p>
                )}
              </div>
            </div>
          </div>

          {/* Sidebar / Stats */}
          <div className="space-y-6">
            <div className="glass-panel p-6 rounded-2xl">
              <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                <Trophy className="text-yellow-400" /> Technologies Won
              </h3>
              <ul className="space-y-3">
                {items.filter(i => i.winnerId === team.id).map(item => (
                  <li key={item.id} className="flex justify-between items-center p-3 rounded-lg bg-white/5">
                    <span>{item.title}</span>
                    <span className="text-gray-400">{item.winningBid?.toLocaleString()}</span>
                  </li>
                ))}
                {items.filter(i => i.winnerId === team.id).length === 0 && (
                  <p className="text-gray-500 text-sm text-center py-4">No technologies won yet.</p>
                )}
              </ul>
            </div>
            
            <button 
              onClick={handleLogout}
              className="w-full py-3 rounded-xl border border-red-500/30 text-red-400 hover:bg-red-500/10 transition-colors text-sm flex items-center justify-center gap-2"
            >
              <LogOut className="w-4 h-4" /> Logout
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
