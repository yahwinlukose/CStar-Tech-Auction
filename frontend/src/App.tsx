import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuctionProvider } from './context/AuctionContext';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import AuctioneerDashboard from './pages/AuctioneerDashboard';
import TeamDashboard from './pages/TeamDashboard';
import ProjectorMode from './pages/ProjectorMode';
import Leaderboard from './pages/Leaderboard';
import RegisterTeam from './pages/RegisterTeam';
import { Toaster } from 'sonner';

function App() {
  return (
    <AuctionProvider>
      <Router>
        <div className="min-h-screen bg-[#0b0f19] text-white">
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register-team" element={<RegisterTeam />} />
            <Route path="/auctioneer" element={<AuctioneerDashboard />} />
            <Route path="/team" element={<TeamDashboard />} />
            <Route path="/projector" element={<ProjectorMode />} />
            <Route path="/leaderboard" element={<Leaderboard />} />
          </Routes>
          <Toaster theme="dark" position="top-right" />
        </div>
      </Router>
    </AuctionProvider>
  );
}

export default App;
