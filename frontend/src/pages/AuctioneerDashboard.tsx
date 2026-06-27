import { useState, useEffect } from 'react';
import { useAuction } from '../context/AuctionContext';
import { Play, SkipForward, Gift, RefreshCw, Key, Copy, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

export default function AuctioneerDashboard() {
  const { items, teams, socket } = useAuction();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<'dashboard' | 'teams' | 'items'>('dashboard');
  const [activeAuctionCode, setActiveAuctionCode] = useState('');
  const [generatingCode, setGeneratingCode] = useState(false);

  const activeItem = items.find(i => i.status === 'active');
  const upcomingItems = items.filter(i => i.status === 'pending');

  useEffect(() => {
    fetchActiveAuction();
  }, []);

  const fetchActiveAuction = () => {
    const apiUrl = import.meta.env.VITE_API_URL || '';
    fetch(`${apiUrl}/api/auctions/active`)
      .then(res => {
        if (!res.ok) throw new Error('No active auction');
        return res.json();
      })
      .then(data => {
        if (data && data.code) {
          setActiveAuctionCode(data.code);
        }
      })
      .catch(() => console.log('No active auction found initially.'));
  };

  const handleGenerateAuction = async () => {
    if (!window.confirm('Are you sure you want to generate a new auction code? This will end the current active auction, clear all bids, and reset all items.')) {
      return;
    }

    setGeneratingCode(true);
    try {
      const apiUrl = import.meta.env.VITE_API_URL || '';
      const response = await fetch(`${apiUrl}/api/auctions/generate`, {
        method: 'POST'
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to generate code.');
      
      setActiveAuctionCode(data.code);
      toast.success(`New Auction generated! Code: ${data.code}`);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setGeneratingCode(false);
    }
  };

  const copyCode = () => {
    if (activeAuctionCode) {
      navigator.clipboard.writeText(activeAuctionCode);
      toast.success('Auction code copied to clipboard!');
    }
  };

  const startNextItem = () => {
    socket?.emit('start-next-item');
  };

  const closeBidding = () => {
    socket?.emit('close-bidding', activeItem?.id);
  };

  return (
    <div className="flex h-screen bg-[#0b0f19] text-white">
      {/* Sidebar Navigation */}
      <aside className="w-64 border-r border-white/10 p-6 flex flex-col gap-4">
        <h2 className="text-2xl font-black mb-8 text-gradient">Auctioneer Control</h2>
        
        <button 
          onClick={() => setActiveTab('dashboard')}
          className={`text-left px-4 py-3 rounded-lg font-medium transition-all ${activeTab === 'dashboard' ? 'bg-white/10 text-white' : 'text-gray-400 hover:bg-white/5'}`}
        >
          Dashboard
        </button>
        <button 
          onClick={() => setActiveTab('teams')}
          className={`text-left px-4 py-3 rounded-lg font-medium transition-all ${activeTab === 'teams' ? 'bg-white/10 text-white' : 'text-gray-400 hover:bg-white/5'}`}
        >
          Teams List
        </button>
        <button 
          onClick={() => setActiveTab('items')}
          className={`text-left px-4 py-3 rounded-lg font-medium transition-all ${activeTab === 'items' ? 'bg-white/10 text-white' : 'text-gray-400 hover:bg-white/5'}`}
        >
          All Items
        </button>
        
        <button onClick={() => navigate('/projector')} className="text-left px-4 py-3 rounded-lg text-neon-blue hover:bg-white/5 font-medium mt-auto">Open Projector</button>
        <button 
          onClick={() => {
            toast.success('Admin logged out successfully.');
            navigate('/login');
          }}
          className="text-left px-4 py-3 rounded-lg text-red-400 border border-red-500/30 hover:bg-red-500/10 font-medium flex items-center gap-2 transition-all"
        >
          <LogOut className="w-4 h-4" /> Logout
        </button>
      </aside>

      <main className="flex-1 p-8 overflow-y-auto">
        {/* Header section with active auction code */}
        <div className="flex justify-between items-center mb-8 bg-white/5 border border-white/10 p-6 rounded-2xl">
          <div>
            <h1 className="text-3xl font-bold uppercase tracking-tight">
              {activeTab === 'dashboard' ? 'Auctioneer Console' : activeTab === 'teams' ? 'Registered Teams' : 'Technologies Catalog'}
            </h1>
            <p className="text-gray-400 text-sm">Control real-time bidding operations</p>
          </div>
          
          <div className="flex items-center gap-4">
            {activeAuctionCode ? (
              <div className="flex items-center gap-2 bg-black/40 border border-white/10 px-4 py-2 rounded-xl">
                <span className="text-xs text-gray-500 uppercase font-bold">Auction Code:</span>
                <span className="font-mono text-neon-blue font-black tracking-wider text-lg">{activeAuctionCode}</span>
                <button onClick={copyCode} className="text-gray-400 hover:text-white transition-colors" title="Copy Code">
                  <Copy className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <span className="text-gray-500 italic text-sm">No active auction</span>
            )}
            <button 
              onClick={handleGenerateAuction} 
              disabled={generatingCode}
              className="flex items-center gap-2 bg-neon-purple text-white px-4 py-2 rounded-xl font-semibold hover:bg-purple-600 transition-colors disabled:opacity-50"
            >
              <Key className="w-4 h-4" />
              {generatingCode ? 'Generating...' : 'New Auction'}
            </button>
          </div>
        </div>

        {activeTab === 'dashboard' && (
          <div>
            {/* Controls */}
            <div className="flex gap-4 mb-8">
              <button onClick={startNextItem} className="flex items-center gap-2 bg-neon-blue text-black px-6 py-3 rounded-xl font-bold hover:bg-cyan-400">
                <Play className="w-5 h-5" /> Start Next Item
              </button>
              <button onClick={closeBidding} className="flex items-center gap-2 bg-white text-black px-6 py-3 rounded-xl font-bold hover:bg-gray-200">
                <SkipForward className="w-5 h-5" /> Close Bidding
              </button>
              <button className="flex items-center gap-2 border border-neon-purple text-neon-purple px-6 py-3 rounded-xl font-bold hover:bg-neon-purple/10">
                <Gift className="w-5 h-5" /> Reveal Mystery Box
              </button>
              <button className="flex items-center gap-2 ml-auto text-gray-400 hover:text-white px-4 py-3 rounded-xl">
                <RefreshCw className="w-5 h-5" /> Reset Auction
              </button>
            </div>

            <div className="grid grid-cols-3 gap-8">
              {/* Active Item Status */}
              <div className="col-span-2 glass-panel p-8 rounded-3xl">
                <h3 className="text-xl font-bold mb-6 text-gray-400">Current Item</h3>
                {activeItem ? (
                  <div>
                    <h2 className="text-5xl font-black mb-4">{activeItem.title}</h2>
                    <div className="grid grid-cols-2 gap-8 mt-8">
                      <div>
                        <p className="text-sm text-gray-500 mb-1">Base Price</p>
                        <p className="text-2xl font-mono">{activeItem.basePrice.toLocaleString()}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500 mb-1">Current Highest Bid</p>
                        <p className="text-4xl font-black text-neon-blue font-mono">
                          {(activeItem.winningBid || activeItem.basePrice).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-gray-500 italic">No active item.</p>
                )}
              </div>

              {/* Upcoming Items */}
              <div className="glass-panel p-6 rounded-3xl h-full flex flex-col">
                <h3 className="text-lg font-bold mb-4">Upcoming Items</h3>
                <div className="flex-1 overflow-y-auto space-y-3">
                  {upcomingItems.slice(0, 5).map(item => (
                    <div key={item.id} className="p-4 rounded-xl bg-white/5 flex justify-between items-center">
                      <span className="font-medium">{item.title}</span>
                      <span className="text-gray-500 text-sm font-mono">{item.basePrice}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'teams' && (
          <div className="glass-panel rounded-3xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/10 bg-white/5">
                    <th className="p-6 font-bold text-gray-400">Group Name</th>
                    <th className="p-6 font-bold text-gray-400 text-center">Team Members</th>
                    <th className="p-6 font-bold text-gray-400">Remaining Budget</th>
                    <th className="p-6 font-bold text-gray-400">Technologies Won</th>
                    <th className="p-6 font-bold text-gray-400">Registration Time</th>
                  </tr>
                </thead>
                <tbody>
                  {teams.length > 0 ? (
                    teams.map((t) => {
                      const teamItems = items.filter(item => item.winnerId === t.id);
                      const regTime = (t as any).createdAt 
                        ? new Date((t as any).createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) 
                        : 'N/A';
                      
                      return (
                        <tr key={t.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                          <td className="p-6 font-bold text-lg text-neon-blue">{t.name}</td>
                          <td className="p-6 text-center font-semibold">{(t as any).membersCount || 0}</td>
                          <td className="p-6 font-mono font-bold text-[#00f3ff]">{t.budget.toLocaleString()} TC</td>
                          <td className="p-6">
                            {teamItems.length > 0 ? (
                              <div className="flex flex-wrap gap-2">
                                {teamItems.map((item) => (
                                  <span key={item.id} className="px-3 py-1 rounded-full bg-white/10 text-xs font-semibold">
                                    {item.title}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <span className="text-gray-500 italic text-sm">No tech won yet</span>
                            )}
                          </td>
                          <td className="p-6 text-gray-400 font-mono text-sm">{regTime}</td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={5} className="p-12 text-center text-gray-500 italic">
                        No teams registered for this auction yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'items' && (
          <div className="glass-panel p-8 rounded-3xl">
            <h3 className="text-xl font-bold mb-6">Auction Inventory</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {items.map((item) => {
                const winner = teams.find(t => t.id === item.winnerId);
                return (
                  <div key={item.id} className="p-5 rounded-2xl bg-white/5 border border-white/10 flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-start mb-2">
                        <span className="text-xs uppercase tracking-wider font-bold text-gray-500 px-2 py-1 rounded bg-white/5">
                          {item.category}
                        </span>
                        <span className={`text-xs px-2 py-1 rounded font-bold ${
                          item.status === 'active' ? 'bg-neon-blue/20 text-neon-blue border border-neon-blue/30' :
                          item.status === 'sold' ? 'bg-green-500/20 text-green-400 border border-green-500/30' :
                          'bg-white/5 text-gray-500'
                        }`}>
                          {item.status.toUpperCase()}
                        </span>
                      </div>
                      <h4 className="text-2xl font-black">{item.title}</h4>
                    </div>
                    <div className="mt-6 pt-4 border-t border-white/5 flex justify-between items-center">
                      <div>
                        <span className="text-xs text-gray-500 block">Base Price</span>
                        <span className="font-mono font-semibold">{item.basePrice.toLocaleString()} TC</span>
                      </div>
                      {item.status === 'sold' && winner && (
                        <div className="text-right">
                          <span className="text-xs text-green-400 block">Winner</span>
                          <span className="font-bold text-neon-blue">{winner.name}</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
