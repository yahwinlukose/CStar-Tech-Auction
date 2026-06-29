import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { UserPlus, LogIn, ShieldAlert, ArrowLeft, Eye, EyeOff } from 'lucide-react';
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
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [membersCount, setMembersCount] = useState('3');

  // Modal Login States
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [selectedTeam, setSelectedTeam] = useState<{ id: number; name: string } | null>(null);
  const [modalPassword, setModalPassword] = useState('');
  const [showModalPassword, setShowModalPassword] = useState(false);
  const [verifyingPassword, setVerifyingPassword] = useState(false);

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
    if (!password.trim()) {
      toast.error('Password is required.');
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
          password: password,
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
    setSelectedTeam({ id: teamId, name: teamName });
    setModalPassword('');
    setShowModalPassword(false);
    setShowPasswordModal(true);
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTeam) return;
    if (!modalPassword.trim()) {
      toast.error('Password is required.');
      return;
    }

    setVerifyingPassword(true);
    try {
      const apiUrl = import.meta.env.VITE_API_URL || '';
      const response = await fetch(`${apiUrl}/api/teams/verify-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          teamId: selectedTeam.id,
          password: modalPassword
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Incorrect password.');
      }

      toast.success(`Welcome back, ${selectedTeam.name}!`);
      localStorage.setItem('teamId', selectedTeam.id.toString());
      setShowPasswordModal(false);
      navigate('/team');
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setVerifyingPassword(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-base font-medium animate-pulse text-[#22D3EE]">Validating Auction Code...</div>
      </div>
    );
  }

  if (auctionValid === false) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-[#1A1D24] border border-[#2A2F3A] p-8 rounded-xl text-center space-y-5">
          <ShieldAlert className="w-12 h-12 text-[#EF4444] mx-auto" />
          <h2 className="text-xl font-semibold">Invalid Auction Code</h2>
          <p className="text-[#A3AAB8] text-sm">The auction code you entered is invalid or has already ended.</p>
          <button
            onClick={() => navigate('/login')}
            className="w-full py-2.5 rounded-lg bg-[#22D3EE] text-[#111318] font-medium text-sm hover:bg-[#06B6D4] transition-colors"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 relative">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_rgba(34,211,238,0.03)_0%,_transparent_70%)] pointer-events-none" />

      <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 gap-6 relative z-10">
        
        {/* Left Card: Registration Form */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-[#1A1D24] border border-[#2A2F3A] p-6 rounded-xl flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center gap-2 mb-6">
              <button 
                onClick={() => navigate('/login')}
                className="p-1.5 hover:bg-[#20242D] rounded-lg text-[#A3AAB8] hover:text-white transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <h2 className="text-lg font-semibold text-[#22D3EE]">Register New Group</h2>
            </div>
            
            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#A3AAB8] mb-1.5 uppercase tracking-wider">Group Name</label>
                <input
                  type="text"
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  className="w-full bg-[#111318] border border-[#2A2F3A] rounded-lg py-2.5 px-3 text-white text-sm focus:outline-none focus:border-[#22D3EE]/50 transition-colors placeholder:text-[#A3AAB8]/40"
                  placeholder="Enter unique group name..."
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#A3AAB8] mb-1.5 uppercase tracking-wider">Group Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-[#111318] border border-[#2A2F3A] rounded-lg py-2.5 px-3 text-white text-sm focus:outline-none focus:border-[#22D3EE]/50 transition-colors pr-10 placeholder:text-[#A3AAB8]/40"
                    placeholder="Enter group password..."
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A3AAB8]/50 hover:text-[#A3AAB8] transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#A3AAB8] mb-1.5 uppercase tracking-wider">Number of Team Members</label>
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={membersCount}
                  onChange={(e) => setMembersCount(e.target.value)}
                  className="w-full bg-[#111318] border border-[#2A2F3A] rounded-lg py-2.5 px-3 text-white text-sm focus:outline-none focus:border-[#22D3EE]/50 transition-colors placeholder:text-[#A3AAB8]/40"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-lg font-medium text-sm bg-[#22D3EE] text-[#111318] hover:bg-[#06B6D4] transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <UserPlus className="w-4 h-4" />
                {submitting ? 'Registering...' : 'Register and Join'}
              </button>
            </form>
          </div>
          
          <div className="mt-6 text-center text-xs text-[#A3AAB8]/60">
            Joining Auction: <span className="font-mono text-[#22D3EE] font-semibold">{code.toUpperCase()}</span>
          </div>
        </motion.div>

        {/* Right Card: Quick Login / Already Registered List */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-[#1A1D24] border border-[#2A2F3A] p-6 rounded-xl flex flex-col"
        >
          <h2 className="text-lg font-semibold mb-4 text-[#22D3EE] flex items-center gap-2">
            <LogIn className="w-5 h-5" />
            Already Registered?
          </h2>
          <p className="text-[#A3AAB8] text-xs mb-4">
            If your team is already registered for this auction, select your team name below to log in.
          </p>

          <div className="flex-1 overflow-y-auto max-h-[300px] space-y-2 pr-1">
            {teams.length > 0 ? (
              teams.map((t) => (
                <button
                  key={t.id}
                  onClick={() => handleQuickLogin(t.id, t.name)}
                  className="w-full text-left p-3 rounded-lg bg-[#20242D] border border-[#2A2F3A] hover:bg-[#2A2F3A]/60 hover:border-[#22D3EE]/30 transition-all flex items-center justify-between group"
                >
                  <span className="font-medium text-sm group-hover:text-[#22D3EE] transition-colors">{t.name}</span>
                  <span className="text-xs text-[#A3AAB8]/60 font-mono">{t.budget.toLocaleString()} TC</span>
                </button>
              ))
            ) : (
              <div className="text-center py-10 text-[#A3AAB8]/50 italic text-sm">
                No teams registered yet. Be the first!
              </div>
            )}
          </div>
        </motion.div>
      </div>

      {/* Password Prompt Modal */}
      <AnimatePresence>
        {showPasswordModal && selectedTeam && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-sm bg-[#1A1D24] border border-[#2A2F3A] p-6 rounded-xl space-y-5 relative shadow-2xl"
            >
              <h3 className="text-lg font-semibold text-[#22D3EE]">Enter Team Password</h3>
              <p className="text-[#A3AAB8] text-xs">
                Please enter the password for team <span className="text-white font-medium">{selectedTeam.name}</span>.
              </p>

              <form onSubmit={handlePasswordSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#A3AAB8] mb-1.5 uppercase tracking-wider">Password</label>
                  <div className="relative">
                    <input
                      type={showModalPassword ? "text" : "password"}
                      value={modalPassword}
                      onChange={(e) => setModalPassword(e.target.value)}
                      className="w-full bg-[#111318] border border-[#2A2F3A] rounded-lg py-2.5 px-3 text-white text-sm focus:outline-none focus:border-[#22D3EE]/50 transition-colors pr-10 placeholder:text-[#A3AAB8]/40"
                      placeholder="Enter password..."
                      required
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={() => setShowModalPassword(!showModalPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A3AAB8]/50 hover:text-[#A3AAB8] transition-colors"
                    >
                      {showModalPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setShowPasswordModal(false);
                      setSelectedTeam(null);
                      setModalPassword('');
                    }}
                    className="flex-1 py-2.5 px-4 rounded-lg font-medium text-sm bg-[#20242D] border border-[#2A2F3A] hover:bg-[#2A2F3A]/60 transition-colors text-[#A3AAB8]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={verifyingPassword}
                    className="flex-1 py-2.5 px-4 rounded-lg font-medium text-sm bg-[#22D3EE] text-[#111318] hover:bg-[#06B6D4] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {verifyingPassword ? 'Verifying...' : 'Log In'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
