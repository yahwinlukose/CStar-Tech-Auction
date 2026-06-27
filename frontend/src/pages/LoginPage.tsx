import { useState } from 'react';
import { ShieldAlert, Users, KeyRound, Eye, EyeOff } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

export default function LoginPage() {
  const [role, setRole] = useState<'auctioneer' | 'team' | null>(null);
  const [code, setCode] = useState('');
  const navigate = useNavigate();

  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleRoleSelect = (selectedRole: 'auctioneer' | 'team' | null) => {
    setRole(selectedRole);
    setShowPassword(false);
    setCode('');
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (role === 'auctioneer') {
      const adminPasscode = import.meta.env.VITE_ADMIN_PASSCODE || 'ADMIN123';
      if (code === adminPasscode) {
        navigate('/auctioneer');
        toast.success('Welcome Auctioneer');
      } else {
        toast.error('Invalid admin code');
      }
    } else {
      if (!code.trim()) {
        toast.error('Please enter the auction code');
        return;
      }
      
      setSubmitting(true);
      try {
        const apiUrl = import.meta.env.VITE_API_URL || '';
        const response = await fetch(`${apiUrl}/api/auctions/validate/${code.trim()}`);
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error || 'Invalid auction code.');
        }
        
        toast.success('Auction code validated!');
        navigate(`/register-team?code=${code.trim()}`);
      } catch (err: any) {
        toast.error(err.message || 'Invalid auction code.');
      } finally {
        setSubmitting(false);
      }
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 relative">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-blue-900/20 via-background to-background" />
      
      <div className="w-full max-w-md glass-panel p-8 rounded-3xl relative z-10">
        <h2 className="text-3xl font-bold mb-8 text-center text-gradient">Select Role</h2>
        
        {!role ? (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <button
                onClick={() => handleRoleSelect('auctioneer')}
                className="flex flex-col items-center gap-4 p-6 rounded-2xl bg-white/5 hover:bg-white/10 transition-colors border border-white/10"
              >
                <ShieldAlert className="w-12 h-12 text-neon-purple" />
                <span className="font-semibold">Auctioneer</span>
              </button>
              <button
                onClick={() => handleRoleSelect('team')}
                className="flex flex-col items-center gap-4 p-6 rounded-2xl bg-white/5 hover:bg-white/10 transition-colors border border-white/10"
              >
                <Users className="w-12 h-12 text-neon-blue" />
                <span className="font-semibold">Team</span>
              </button>
            </div>
            <button
              onClick={() => navigate('/')}
              className="w-full py-3 rounded-xl border border-white/10 hover:bg-white/5 transition-colors text-sm font-semibold flex items-center justify-center gap-2"
            >
              Back to Home
            </button>
          </div>
        ) : (
          <form onSubmit={handleLogin} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">
                {role === 'auctioneer' ? 'Admin Passcode' : 'Auction Code'}
              </label>
              <div className="relative">
                <KeyRound className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  className="w-full bg-black/50 border border-white/10 rounded-xl py-3 pl-12 pr-12 text-white focus:outline-none focus:border-neon-blue transition-colors"
                  placeholder={role === 'auctioneer' ? "Enter admin passcode..." : "Enter auction code..."}
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white transition-colors"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>
            
            <div className="flex gap-4">
              <button
                type="button"
                onClick={() => handleRoleSelect(null)}
                className="flex-1 py-3 px-4 rounded-xl font-medium bg-white/5 hover:bg-white/10 transition-colors"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 py-3 px-4 rounded-xl font-medium bg-white text-black hover:bg-gray-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? 'Verifying...' : 'Enter'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
