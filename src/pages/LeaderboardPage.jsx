import { useEffect, useMemo, useState } from 'react';
import { Trophy, TimerReset, Sparkles } from 'lucide-react';
import { getLeaderboards } from '../utils/leaderboard';

const modes = [
  { id: 'sprint', title: 'Solo Sprint', description: 'Fast-paced timed squat challenge' },
  { id: 'endurance', title: 'Endurance Push', description: 'Steady squat goal under pressure' },
];

function LeaderboardPage() {
  const [activeMode, setActiveMode] = useState('sprint');
  const [leaderboards, setLeaderboards] = useState({ sprint: [], endurance: [] });

  useEffect(() => {
    let isMounted = true;

    async function loadLeaderboards() {
      const data = await getLeaderboards();
      if (isMounted) {
        setLeaderboards(data);
      }
    }

    loadLeaderboards();
    return () => {
      isMounted = false;
    };
  }, []);

  const entries = useMemo(() => leaderboards[activeMode] || [], [leaderboards, activeMode]);

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
      <section className="rounded-[2rem] border border-white/10 bg-white/10 p-8 shadow-glow backdrop-blur-2xl">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.35em] text-violet-300">Leaderboard</p>
            <h1 className="mt-3 text-3xl font-semibold text-white sm:text-4xl">One board per challenge.</h1>
            <p className="mt-3 max-w-2xl text-lg text-slate-300">Choose a mission and view the clearest ranking for that mode without mixing results together.</p>
          </div>
          <div className="rounded-[1.3rem] border border-violet-400/20 bg-violet-500/10 px-4 py-3 text-sm text-violet-100">
            <div className="flex items-center gap-2"><Trophy size={16} /> Clean rankings</div>
          </div>
        </div>
      </section>

      <section className="rounded-[2rem] border border-white/10 bg-slate-950/70 p-6 shadow-glow backdrop-blur-xl">
        <div className="flex flex-wrap gap-3">
          {modes.map((mode) => (
            <button
              key={mode.id}
              onClick={() => setActiveMode(mode.id)}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition ${activeMode === mode.id ? 'bg-violet-500 text-white' : 'bg-white/10 text-slate-300 hover:bg-white/15'}`}
            >
              {mode.title}
            </button>
          ))}
        </div>

        <div className="mt-6 rounded-[1.5rem] border border-white/10 bg-gradient-to-br from-violet-500/10 to-fuchsia-500/10 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.3em] text-violet-300">Active board</p>
              <h2 className="mt-2 text-2xl font-semibold text-white">{modes.find((mode) => mode.id === activeMode)?.title}</h2>
              <p className="mt-2 text-slate-300">{modes.find((mode) => mode.id === activeMode)?.description}</p>
            </div>
            <div className="rounded-[1.2rem] border border-white/10 bg-slate-950/60 px-4 py-3 text-sm text-slate-300">
              <div className="flex items-center gap-2"><Sparkles size={16} className="text-amber-300" /> Top 10 scores</div>
            </div>
          </div>

          <div className="mt-6 space-y-3">
            {entries.length === 0 ? (
              <div className="rounded-[1.2rem] border border-white/10 bg-slate-950/60 p-4 text-slate-400">No results yet. Finish a mission to claim the top spot.</div>
            ) : entries.map((entry, index) => (
              <div key={`${entry.name}-${entry.time}-${index}`} className="rounded-[1.2rem] border border-white/10 bg-slate-950/70 p-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-lg font-semibold text-white">#{index + 1} {entry.name}</p>
                    <p className="mt-1 text-sm text-slate-400">{entry.mode}</p>
                  </div>
                  <div className="flex flex-wrap justify-end gap-4 text-right">
                    <div>
                      <p className="text-sm uppercase tracking-[0.25em] text-slate-500">Reps</p>
                      <p className="mt-1 font-semibold text-white">{entry.reps}</p>
                    </div>
                    <div>
                      <p className="text-sm uppercase tracking-[0.25em] text-slate-500">Time</p>
                      <p className="mt-1 font-semibold text-white">{entry.time}s</p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

export default LeaderboardPage;
