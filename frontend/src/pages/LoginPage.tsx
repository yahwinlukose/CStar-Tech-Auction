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
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_rgba(34,211,238,0.03)_0%,_transparent_70%)]" />
      
      <div className="w-full max-w-md bg-[#1A1D24] border border-[#2A2F3A] p-8 rounded-xl relative z-10">
        <h2 className="text-xl font-semibold mb-8 text-center text-[#22D3EE]">Select Role</h2>
        
        {!role ? (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => handleRoleSelect('auctioneer')}
                className="flex flex-col items-center gap-3 p-5 rounded-lg bg-[#20242D] hover:bg-[#2A2F3A]/60 transition-colors border border-[#2A2F3A]"
              >
                <ShieldAlert className="w-10 h-10 text-[#A78BFA]" />
                <span className="font-medium text-sm">Auctioneer</span>
              </button>
              <button
                onClick={() => handleRoleSelect('team')}
                className="flex flex-col items-center gap-3 p-5 rounded-lg bg-[#20242D] hover:bg-[#2A2F3A]/60 transition-colors border border-[#2A2F3A]"
              >
                <Users className="w-10 h-10 text-[#22D3EE]" />
                <span className="font-medium text-sm">Team</span>
              </button>
            </div>
            <button
              onClick={() => navigate('/')}
              className="w-full py-2.5 rounded-lg border border-[#2A2F3A] hover:bg-[#20242D] transition-colors text-sm font-medium text-[#A3AAB8] flex items-center justify-center gap-2"
            >
              Back to Home
            </button>
          </div>
        ) : (
          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="block text-xs font-medium text-[#A3AAB8] mb-1.5 uppercase tracking-wider">
                {role === 'auctioneer' ? 'Admin Passcode' : 'Auction Code'}
              </label>
              <div className="relative">
                <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A3AAB8]/50" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  className="w-full bg-[#111318] border border-[#2A2F3A] rounded-lg py-2.5 pl-10 pr-10 text-white text-sm focus:outline-none focus:border-[#22D3EE]/50 transition-colors placeholder:text-[#A3AAB8]/40"
                  placeholder={role === 'auctioneer' ? "Enter admin passcode..." : "Enter auction code..."}
                  autoFocus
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
            
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => handleRoleSelect(null)}
                className="flex-1 py-2.5 px-4 rounded-lg font-medium text-sm bg-[#20242D] border border-[#2A2F3A] hover:bg-[#2A2F3A]/60 transition-colors text-[#A3AAB8]"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 py-2.5 px-4 rounded-lg font-medium text-sm bg-[#22D3EE] text-[#111318] hover:bg-[#06B6D4] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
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
