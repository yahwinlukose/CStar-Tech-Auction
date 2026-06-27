import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { UserPlus, LogIn, ShieldAlert, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { useAuction } from '../context/AuctionContext';

export default function RegisterTeam() {
  const [searchParams] = useSearchParams();
  const code = searchParams.get('code') || '';
  const navigate = useNavigate();
  const { teams } = useAuction();

  const [auctionValid, setAuctionValid] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [groupName, setGroupName] = useState('');
  const [membersCount, setMembersCount] = useState('3');

  useEffect(() => {
    if (!code) {
      setAuctionValid(false);
      setLoading(false);
      toast.error('No auction code provided.');
      return;
    }

    const apiUrl = import.meta.env.VITE_API_URL || '';
    fetch(`${apiUrl}/api/auctions/validate/${code}`)
      .then((res) => {
        if (!res.ok) {
          throw new Error('Invalid auction code.');
        }
        return res.json();
      })
      .then(() => {
        setAuctionValid(true);
        setLoading(false);
      })
      .catch((err) => {
        setAuctionValid(false);
        setLoading(false);
        toast.error(err.message || 'Invalid auction code.');
      });
  }, [code]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupName.trim()) {
      toast.error('Group Name is required.');
      return;
    }
    const count = parseInt(membersCount);
    if (isNaN(count) || count <= 0) {
      toast.error('Number of team members must be at least 1.');
      return;
    }

    setSubmitting(true);
    try {
      const apiUrl = import.meta.env.VITE_API_URL || '';
      const response = await fetch(`${apiUrl}/api/teams/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: groupName,
          membersCount: count,
          code: code
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Registration failed.');
      }

      toast.success(`Successfully registered group "${data.name}"!`);
      localStorage.setItem('teamId', data.id.toString());
      navigate('/team');
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickLogin = (teamId: number, teamName: string) => {
    localStorage.setItem('teamId', teamId.toString());
    toast.success(`Welcome back, ${teamName}!`);
    navigate('/team');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-2xl font-semibold animate-pulse text-neon-blue">Validating Auction Code...</div>
      </div>
    );
  }

  if (auctionValid === false) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="w-full max-w-md glass-panel p-8 rounded-3xl text-center space-y-6">
          <ShieldAlert className="w-16 h-16 text-red-500 mx-auto" />
          <h2 className="text-3xl font-bold">Invalid Auction Code</h2>
          <p className="text-gray-400">The auction code you entered is invalid or has already ended.</p>
          <button
            onClick={() => navigate('/login')}
            className="w-full py-3 rounded-xl bg-white text-black font-semibold hover:bg-gray-200 transition-colors"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 relative">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-blue-900/10 via-background to-background pointer-events-none" />

      <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 gap-8 relative z-10">
        
        {/* Left Card: Registration Form */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="glass-panel p-8 rounded-3xl flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center gap-2 mb-6">
              <button 
                onClick={() => navigate('/login')}
                className="p-2 hover:bg-white/5 rounded-lg text-gray-400 hover:text-white transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <h2 className="text-2xl font-bold text-gradient">Register New Group</h2>
            </div>
            
            <form onSubmit={handleRegister} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">Group Name</label>
                <input
                  type="text"
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  className="w-full bg-black/50 border border-white/10 rounded-xl py-3 px-4 text-white focus:outline-none focus:border-neon-blue transition-colors"
                  placeholder="Enter unique group name..."
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">Number of Team Members</label>
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={membersCount}
                  onChange={(e) => setMembersCount(e.target.value)}
                  className="w-full bg-black/50 border border-white/10 rounded-xl py-3 px-4 text-white focus:outline-none focus:border-neon-blue transition-colors"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-4 rounded-xl font-bold bg-white text-black hover:bg-gray-200 transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <UserPlus className="w-5 h-5" />
                {submitting ? 'Registering...' : 'Register and Join'}
              </button>
            </form>
          </div>
          
          <div className="mt-8 text-center text-xs text-gray-500">
            Joining Auction: <span className="font-mono text-neon-blue font-bold">{code.toUpperCase()}</span>
          </div>
        </motion.div>

        {/* Right Card: Quick Login / Already Registered List */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="glass-panel p-8 rounded-3xl flex flex-col"
        >
          <h2 className="text-2xl font-bold mb-6 text-gradient flex items-center gap-2">
            <LogIn className="w-6 h-6 text-neon-blue" />
            Already Registered?
          </h2>
          <p className="text-gray-400 text-sm mb-6">
            If your team is already registered for this auction, select your team name below to log in directly.
          </p>

          <div className="flex-1 overflow-y-auto max-h-[300px] space-y-3 pr-2">
            {teams.length > 0 ? (
              teams.map((t) => (
                <button
                  key={t.id}
                  onClick={() => handleQuickLogin(t.id, t.name)}
                  className="w-full text-left p-4 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 hover:border-neon-blue transition-all flex items-center justify-between group"
                >
                  <span className="font-semibold text-lg group-hover:text-neon-blue transition-colors">{t.name}</span>
                  <span className="text-sm text-gray-500">{t.budget.toLocaleString()} TC</span>
                </button>
              ))
            ) : (
              <div className="text-center py-12 text-gray-500 italic">
                No teams registered yet. Be the first!
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
