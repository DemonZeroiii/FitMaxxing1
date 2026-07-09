import { motion } from 'framer-motion';
import { ArrowRight, Camera, Sparkles, ShieldCheck, Zap } from 'lucide-react';
import { Link } from 'react-router-dom';

const features = [
  {
    title: 'Real-time posture AI',
    description: 'MediaPipe pose tracking guides your squat mechanics instantly.',
    icon: Camera,
  },
  {
    title: 'Smart coaching cues',
    description: 'Get actionable corrections for depth, alignment, and posture.',
    icon: Sparkles,
  },
  {
    title: 'Performance insights',
    description: 'Track reps, time, calories, and confidence from every set.',
    icon: ShieldCheck,
  },
];

function HomePage() {
  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-10 px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
      <section className="grid items-center gap-8 overflow-hidden rounded-[2rem] border border-white/10 bg-white/10 p-8 shadow-glow backdrop-blur-2xl lg:grid-cols-[1.1fr_0.9fr] lg:p-12">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-violet-400/20 bg-violet-500/10 px-3 py-1 text-sm text-violet-200">
            <Zap size={14} /> New: browser-based AI coaching
          </div>
          <h1 className="max-w-2xl text-4xl font-semibold tracking-tight text-white sm:text-5xl lg:text-6xl">
            Train smarter with an AI coach in your browser.
          </h1>
          <p className="mt-5 max-w-xl text-lg text-slate-300">
            Analyze squat form live, improve posture in real time, and keep your movement quality high with a premium fitness experience built for modern training.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/workout" className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500 px-5 py-3 font-medium text-white shadow-lg shadow-violet-900/30 transition hover:scale-[1.02]">
              Start Workout <ArrowRight size={18} />
            </Link>
            <Link to="/about" className="rounded-full border border-white/10 bg-white/10 px-5 py-3 font-medium text-slate-200 transition hover:bg-white/15">
              Learn More
            </Link>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.55 }} className="relative flex min-h-[320px] items-center justify-center">
          <div className="absolute inset-6 rounded-[2rem] bg-gradient-to-br from-violet-500/30 via-fuchsia-500/20 to-amber-400/20 blur-3xl" />
          <div className="relative rounded-[2rem] border border-white/10 bg-slate-950/70 p-6 shadow-2xl shadow-black/30 backdrop-blur-xl">
            <div className="flex items-center justify-between text-sm text-slate-400">
              <span>Live posture assessment</span>
              <span className="rounded-full bg-emerald-500/15 px-2 py-1 text-emerald-300">Active</span>
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/10 bg-white/10 p-4">
                <p className="text-3xl font-semibold text-white">92%</p>
                <p className="mt-1 text-sm text-slate-400">Pose confidence</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/10 p-4">
                <p className="text-3xl font-semibold text-white">12</p>
                <p className="mt-1 text-sm text-slate-400">Reps tracked</p>
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {features.map((feature, index) => {
          const Icon = feature.icon;
          return (
            <motion.article
              key={feature.title}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: index * 0.1 }}
              className="rounded-[1.5rem] border border-white/10 bg-slate-900/70 p-6 shadow-glow backdrop-blur-xl"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500/20 to-fuchsia-500/20 text-violet-200">
                <Icon size={22} />
              </div>
              <h3 className="mt-4 text-xl font-semibold text-white">{feature.title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-400">{feature.description}</p>
            </motion.article>
          );
        })}
      </section>

      <footer className="flex flex-col items-center justify-between gap-3 rounded-[1.5rem] border border-white/10 bg-white/5 px-6 py-5 text-sm text-slate-400 sm:flex-row">
        <span>Built for athletes who want sharper movement and better coaching.</span>
        <span className="text-slate-300">© 2026 AI Fitness Coach</span>
      </footer>
    </div>
  );
}

export default HomePage;
