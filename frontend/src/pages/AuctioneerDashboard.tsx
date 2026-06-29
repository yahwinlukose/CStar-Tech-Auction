import { useState, useEffect } from 'react';
import { useAuction } from '../context/AuctionContext';
import { Play, SkipForward, Gift, RefreshCw, Key, Copy, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

export default function AuctioneerDashboard() {
  const { items, teams, socket, activeMysteryBox } = useAuction();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<'dashboard' | 'teams' | 'items'>('dashboard');
  const [activeAuctionCode, setActiveAuctionCode] = useState('');
  const [generatingCode, setGeneratingCode] = useState(false);

  const activeItem = items.find(i => i.status === 'active');
  const upcomingItems = items.filter(i => i.status === 'pending');
  const biddingTeam = activeItem && activeItem.winnerId 
    ? teams.find(t => t.id === activeItem.winnerId)
    : null;

  const mysteryBoxWinner = activeMysteryBox && activeMysteryBox.winnerId
    ? teams.find(t => t.id === activeMysteryBox.winnerId)
    : null;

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

  const handleResetAuction = async () => {
    if (!window.confirm('Are you sure you want to reset the current auction? This will clear all bids, won items, mystery boxes, and reset team budgets back to 100,000 Tech Coins.')) {
      return;
    }

    try {
      const apiUrl = import.meta.env.VITE_API_URL || '';
      const response = await fetch(`${apiUrl}/api/auctions/reset`, {
        method: 'POST'
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to reset auction.');
      
      toast.success('Auction has been reset successfully!');
    } catch (err: any) {
      toast.error(err.message);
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
    if (activeMysteryBox && activeMysteryBox.status === 'active') {
      socket?.emit('close-bidding', activeMysteryBox.id);
    } else {
      socket?.emit('close-bidding', activeItem?.id);
    }
  };

  const revealMysteryBox = () => {
    socket?.emit('reveal-mystery-box');
  };

  return (
    <div className="flex h-screen bg-[#111318] text-white">
      {/* Sidebar Navigation */}
      <aside className="w-60 bg-[#1A1D24] border-r border-[#2A2F3A] p-5 flex flex-col gap-1">
        <h2 className="text-sm font-semibold mb-6 text-[#22D3EE] uppercase tracking-wider px-3">Auctioneer Control</h2>
        
        <button 
          onClick={() => setActiveTab('dashboard')}
          className={`text-left px-3 py-2 rounded-lg text-sm font-medium transition-all ${activeTab === 'dashboard' ? 'bg-[#20242D] text-white' : 'text-[#A3AAB8] hover:bg-[#20242D]/50 hover:text-white'}`}
        >
          Dashboard
        </button>
        <button 
          onClick={() => setActiveTab('teams')}
          className={`text-left px-3 py-2 rounded-lg text-sm font-medium transition-all ${activeTab === 'teams' ? 'bg-[#20242D] text-white' : 'text-[#A3AAB8] hover:bg-[#20242D]/50 hover:text-white'}`}
        >
          Teams List
        </button>
        <button 
          onClick={() => setActiveTab('items')}
          className={`text-left px-3 py-2 rounded-lg text-sm font-medium transition-all ${activeTab === 'items' ? 'bg-[#20242D] text-white' : 'text-[#A3AAB8] hover:bg-[#20242D]/50 hover:text-white'}`}
        >
          All Items
        </button>
        
        <button onClick={() => navigate('/projector')} className="text-left px-3 py-2 rounded-lg text-[#22D3EE] hover:bg-[#20242D]/50 text-sm font-medium mt-auto">Top Teams</button>
        <button 
          onClick={() => {
            toast.success('Admin logged out successfully.');
            navigate('/login');
          }}
          className="text-left px-3 py-2 rounded-lg text-[#EF4444] border border-[#EF4444]/20 hover:bg-[#EF4444]/5 text-sm font-medium flex items-center gap-2 transition-all"
        >
          <LogOut className="w-3.5 h-3.5" /> Logout
        </button>
      </aside>

      <main className="flex-1 p-6 overflow-y-auto">
        {/* Header section with active auction code */}
        <div className="flex justify-between items-center mb-6 bg-[#1A1D24] border border-[#2A2F3A] p-4 rounded-xl">
          <div>
            <h1 className="text-lg font-semibold tracking-tight">
              {activeTab === 'dashboard' ? 'Auctioneer Console' : activeTab === 'teams' ? 'Registered Teams' : 'Technologies Catalog'}
            </h1>
            <p className="text-[#A3AAB8] text-xs mt-0.5">Control real-time bidding operations</p>
          </div>
          
          <div className="flex items-center gap-3">
            {activeAuctionCode ? (
              <div className="flex items-center gap-2 bg-[#111318] border border-[#2A2F3A] px-3 py-1.5 rounded-lg">
                <span className="text-[10px] text-[#A3AAB8] uppercase font-semibold tracking-wider">Auction Code:</span>
                <span className="font-mono text-[#22D3EE] font-semibold tracking-wider text-sm">{activeAuctionCode}</span>
                <button onClick={copyCode} className="text-[#A3AAB8] hover:text-white transition-colors" title="Copy Code">
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <span className="text-[#A3AAB8] italic text-xs">No active auction</span>
            )}
            <button 
              onClick={handleGenerateAuction} 
              disabled={generatingCode}
              className="flex items-center gap-1.5 bg-[#A78BFA] text-[#111318] px-3 py-1.5 rounded-lg text-sm font-medium hover:bg-[#8B5CF6] transition-colors disabled:opacity-50"
            >
              <Key className="w-3.5 h-3.5" />
              {generatingCode ? 'Generating...' : 'New Auction'}
            </button>
          </div>
        </div>

        {activeTab === 'dashboard' && (
          <div>
            {/* Controls */}
            <div className="flex gap-3 mb-6">
              <button onClick={startNextItem} className="flex items-center gap-1.5 bg-[#22D3EE] text-[#111318] px-4 py-2 rounded-lg text-sm font-medium hover:bg-[#06B6D4] transition-colors">
                <Play className="w-4 h-4" /> Start Next Item
              </button>
              <button onClick={closeBidding} className="flex items-center gap-1.5 bg-[#20242D] border border-[#2A2F3A] text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-[#2A2F3A]/60 transition-colors">
                <SkipForward className="w-4 h-4" /> Close Bidding
              </button>
              <button 
                onClick={revealMysteryBox}
                disabled={!(activeMysteryBox && activeMysteryBox.status === 'sold' && activeMysteryBox.revealStatus === 'hidden')}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  (activeMysteryBox && activeMysteryBox.status === 'sold' && activeMysteryBox.revealStatus === 'hidden')
                    ? 'bg-[#A78BFA] text-[#111318] hover:bg-[#8B5CF6]' 
                    : 'border border-[#A78BFA]/20 text-[#A78BFA]/40 cursor-not-allowed'
                }`}
              >
                <Gift className="w-4 h-4" /> Reveal Mystery Box
              </button>
              <button 
                onClick={handleResetAuction}
                className="flex items-center gap-1.5 ml-auto text-[#A3AAB8] hover:text-white px-3 py-2 rounded-lg text-sm transition-colors"
              >
                <RefreshCw className="w-4 h-4" /> Reset Auction
              </button>
            </div>

            <div className="grid grid-cols-3 gap-6">
              {/* Active Item Status */}
              <div className="col-span-2 bg-[#1A1D24] border border-[#2A2F3A] p-6 rounded-xl">
                <h3 className="text-xs font-semibold mb-5 text-[#A3AAB8] uppercase tracking-wider">Current Item</h3>
                {activeMysteryBox && (activeMysteryBox.status === 'active' || (activeMysteryBox.status === 'sold' && !activeItem)) ? (
                  <div>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#A78BFA]/10 text-[#A78BFA] border border-[#A78BFA]/20 mb-2 inline-block">
                      Mystery Box #{activeMysteryBox.boxNumber} Active
                    </span>
                    <h2 className="text-3xl font-bold mb-4">🎁 Mystery Box</h2>
                    <div className="grid grid-cols-2 gap-6 mt-6">
                      <div>
                        <p className="text-[10px] text-[#A3AAB8] mb-1 uppercase tracking-wider font-medium">Status / Reward</p>
                        {activeMysteryBox.revealStatus === 'revealed' ? (
                          <span className="text-sm font-semibold text-[#A78BFA] uppercase tracking-wider">
                            {activeMysteryBox.rewardType === 'takeover' ? '⭐ Strategic Takeover' :
                             activeMysteryBox.rewardType === 'penalty' ? '❌ Budget Penalty (-15k)' :
                             '❌ Skip Next Auction'}
                          </span>
                        ) : (
                          <span className="text-sm text-[#A3AAB8] italic">
                            {activeMysteryBox.status === 'sold' ? 'Sold (Waiting for reveal)' : 'Bidding in progress'}
                          </span>
                        )}
                      </div>
                      <div>
                        <p className="text-[10px] text-[#A3AAB8] mb-1 uppercase tracking-wider font-medium">Current Highest Bid</p>
                        <p className="text-2xl font-bold text-[#22D3EE] font-mono">
                          {(activeMysteryBox.winningBid || 0).toLocaleString()}
                        </p>
                        {activeMysteryBox.winnerId ? (
                          <span className="text-xs text-[#A3AAB8] mt-1 block">
                            by <span className="text-white font-medium">{mysteryBoxWinner?.name || 'Unknown Team'}</span>
                          </span>
                        ) : (
                          <span className="text-xs text-[#A3AAB8] mt-1 block italic">
                            No bids placed yet
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ) : activeItem ? (
                  <div>
                    <h2 className="text-3xl font-bold mb-4">{activeItem.title}</h2>
                    <div className="grid grid-cols-2 gap-6 mt-6">
                      <div>
                        <p className="text-[10px] text-[#A3AAB8] mb-1 uppercase tracking-wider font-medium">Base Price</p>
                        <p className="text-lg font-mono font-semibold">{activeItem.basePrice.toLocaleString()}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-[#A3AAB8] mb-1 uppercase tracking-wider font-medium">Current Highest Bid</p>
                        <p className="text-2xl font-bold text-[#22D3EE] font-mono">
                          {(activeItem.winningBid || activeItem.basePrice).toLocaleString()}
                        </p>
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
                    </div>
                  </div>
                ) : (
                  <p className="text-[#A3AAB8] italic text-sm">No active item.</p>
                )}
              </div>

              {/* Upcoming Items */}
              <div className="bg-[#1A1D24] border border-[#2A2F3A] p-5 rounded-xl h-full flex flex-col">
                <h3 className="text-xs font-semibold mb-4 uppercase tracking-wider text-[#A3AAB8]">Upcoming Items</h3>
                <div className="flex-1 overflow-y-auto space-y-2">
                  {upcomingItems.slice(0, 5).map(item => (
                    <div key={item.id} className="p-3 rounded-lg bg-[#20242D] flex justify-between items-center">
                      <span className="font-medium text-sm">{item.title}</span>
                      <span className="text-[#A3AAB8] text-xs font-mono">{item.basePrice}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'teams' && (
          <div className="bg-[#1A1D24] border border-[#2A2F3A] rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#2A2F3A] bg-[#20242D]">
                    <th className="p-4 text-xs font-semibold text-[#A3AAB8] uppercase tracking-wider">Group Name</th>
                    <th className="p-4 text-xs font-semibold text-[#A3AAB8] text-center uppercase tracking-wider">Team Members</th>
                    <th className="p-4 text-xs font-semibold text-[#A3AAB8] uppercase tracking-wider">Remaining Budget</th>
                    <th className="p-4 text-xs font-semibold text-[#A3AAB8] uppercase tracking-wider">Technologies Won</th>
                    <th className="p-4 text-xs font-semibold text-[#A3AAB8] uppercase tracking-wider">Registration Time</th>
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
                        <tr key={t.id} className="border-b border-[#2A2F3A]/50 hover:bg-[#20242D]/50 transition-colors">
                          <td className="p-4 font-medium text-sm text-[#22D3EE]">{t.name}</td>
                          <td className="p-4 text-center text-sm">{(t as any).membersCount || 0}</td>
                          <td className="p-4 font-mono font-medium text-sm text-[#22D3EE]">{t.budget.toLocaleString()} TC</td>
                          <td className="p-4">
                            {teamItems.length > 0 ? (
                              <div className="flex flex-wrap gap-1.5">
                                {teamItems.map((item) => (
                                  <span key={item.id} className="px-2 py-0.5 rounded bg-[#20242D] border border-[#2A2F3A] text-xs font-medium">
                                    {item.title}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <span className="text-[#A3AAB8] italic text-xs">No tech won yet</span>
                            )}
                          </td>
                          <td className="p-4 text-[#A3AAB8] font-mono text-xs">{regTime}</td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={5} className="p-10 text-center text-[#A3AAB8] italic text-sm">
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
          <div className="bg-[#1A1D24] border border-[#2A2F3A] p-6 rounded-xl">
            <h3 className="text-xs font-semibold mb-5 uppercase tracking-wider text-[#A3AAB8]">Auction Inventory</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {items.map((item) => {
                const winner = teams.find(t => t.id === item.winnerId);
                return (
                  <div key={item.id} className="p-4 rounded-lg bg-[#20242D] border border-[#2A2F3A] flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-start mb-2">
                        <span className="text-[10px] uppercase tracking-wider font-semibold text-[#A3AAB8] px-1.5 py-0.5 rounded bg-[#111318]">
                          {item.category}
                        </span>
                        <span className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${
                          item.status === 'active' ? 'bg-[#22D3EE]/10 text-[#22D3EE] border border-[#22D3EE]/20' :
                          item.status === 'sold' ? 'bg-[#22C55E]/10 text-[#22C55E] border border-[#22C55E]/20' :
                          item.status === 'unsold' ? 'bg-[#EF4444]/10 text-[#EF4444] border border-[#EF4444]/20' :
                          'bg-[#20242D] text-[#A3AAB8] border border-[#2A2F3A]'
                        }`}>
                          {item.status.toUpperCase()}
                        </span>
                      </div>
                      <h4 className="text-base font-semibold">{item.title}</h4>
                    </div>
                    <div className="mt-4 pt-3 border-t border-[#2A2F3A] flex justify-between items-center">
                      <div>
                        <span className="text-[10px] text-[#A3AAB8] block uppercase tracking-wider">Base Price</span>
                        <span className="font-mono text-sm font-medium">{item.basePrice.toLocaleString()} TC</span>
                      </div>
                      {item.status === 'sold' && winner && (
                        <div className="text-right">
                          <span className="text-[10px] text-[#22C55E] block uppercase tracking-wider">Winner</span>
                          <span className="font-medium text-sm text-[#22D3EE]">{winner.name}</span>
                        </div>
                      )}
                      {item.status === 'unsold' && (
                        <div className="text-right">
                          <span className="text-[10px] text-[#EF4444] block uppercase tracking-wider">No bids placed</span>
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
