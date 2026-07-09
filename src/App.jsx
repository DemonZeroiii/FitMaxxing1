import { Route, Routes, NavLink } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Home, Dumbbell, Sparkles, MoonStar, SunMedium, Trophy } from 'lucide-react';
import { useMemo, useState } from 'react';
import HomePage from './pages/HomePage';
import WorkoutPage from './pages/WorkoutPage';
import AboutPage from './pages/AboutPage';
import MissionPage from './pages/MissionPage';
import LeaderboardPage from './pages/LeaderboardPage';

function App() {
  const [darkMode, setDarkMode] = useState(true);

  const navItems = useMemo(
    () => [
      { name: 'Home', path: '/', icon: Home },
      { name: 'Workout', path: '/workout', icon: Dumbbell },
      { name: 'Missions', path: '/missions', icon: Trophy },
      { name: 'Leaderboard', path: '/leaderboard', icon: Trophy },
      { name: 'About', path: '/about', icon: Sparkles },
    ],
    []
  );

  return (
    <div className={darkMode ? 'dark' : ''}>
      <div className={`min-h-screen transition-colors duration-300 ${darkMode ? 'bg-[radial-gradient(circle_at_top_left,_rgba(124,58,237,0.22),_transparent_30%),linear-gradient(135deg,_#020617,_#0f172a)] text-slate-100' : 'bg-[radial-gradient(circle_at_top_left,_rgba(124,58,237,0.2),_transparent_30%),linear-gradient(135deg,_#f8fafc,_#e2e8f0)] text-slate-900'}`}>
        <header className={`sticky top-0 z-30 border-b backdrop-blur-xl ${darkMode ? 'border-white/10 bg-slate-950/70' : 'border-slate-200/80 bg-white/80'}`}>
          <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
            <NavLink to="/" className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-amber-400 shadow-lg shadow-violet-900/30">
                <Dumbbell size={20} />
              </div>
              <div>
                <p className="text-sm font-semibold tracking-[0.3em] text-violet-300">AI FITNESS COACH</p>
                <p className="text-xs text-slate-400">Real-time posture intelligence</p>
              </div>
            </NavLink>
            <div className="flex items-center gap-2">
              {navItems.map(({ name, path, icon: Icon }) => (
                <NavLink
                  key={path}
                  to={path}
                  className={({ isActive }) =>
                    `rounded-full px-3 py-2 text-sm transition ${
                      isActive
                        ? darkMode
                          ? 'bg-white/15 text-white shadow-lg shadow-violet-900/30'
                          : 'bg-violet-500/10 text-violet-700 shadow-sm'
                        : darkMode
                          ? 'text-slate-400 hover:bg-white/10 hover:text-white'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`
                  }
                >
                  <span className="flex items-center gap-2">
                    <Icon size={16} /> {name}
                  </span>
                </NavLink>
              ))}
              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={() => setDarkMode((value) => !value)}
                className={`ml-2 rounded-full border p-2.5 backdrop-blur ${darkMode ? 'border-white/10 bg-white/10 text-slate-200' : 'border-slate-300 bg-white/80 text-slate-700'}`}
                aria-label="Toggle theme"
              >
                {darkMode ? <SunMedium size={18} /> : <MoonStar size={18} />}
              </motion.button>
            </div>
          </div>
        </header>

        <main>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/workout" element={<WorkoutPage />} />
            <Route path="/missions" element={<MissionPage />} />
            <Route path="/leaderboard" element={<LeaderboardPage />} />
            <Route path="/about" element={<AboutPage />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

export default App;
