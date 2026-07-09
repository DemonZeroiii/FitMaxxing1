import { motion } from 'framer-motion';
import { Cpu, Shield, Sparkles } from 'lucide-react';

const pillars = [
  {
    title: 'Pose Intelligence',
    description: 'MediaPipe Pose runs locally in the browser to track your skeleton and estimate angles.',
    icon: Cpu,
  },
  {
    title: 'Coaching Accuracy',
    description: 'The app evaluates squat depth, back alignment, knee tracking, and standing form.',
    icon: Shield,
  },
  {
    title: 'Premium UX',
    description: 'Every interaction is designed to feel polished, responsive, and motivating.',
    icon: Sparkles,
  },
];

function AboutPage() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
      <motion.section initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="rounded-[2rem] border border-white/10 bg-white/10 p-8 shadow-glow backdrop-blur-2xl lg:p-10">
        <p className="text-sm font-semibold uppercase tracking-[0.35em] text-violet-300">About the platform</p>
        <h1 className="mt-3 text-3xl font-semibold text-white sm:text-4xl">A full browser-native coaching experience for serious lifters.</h1>
        <p className="mt-4 max-w-3xl text-lg text-slate-300">
          AI Fitness Coach combines computer vision and thoughtful product design to help you build better squat mechanics without a single external service or backend.
        </p>
      </motion.section>

      <section className="grid gap-4 md:grid-cols-3">
        {pillars.map((item, index) => {
          const Icon = item.icon;
          return (
            <motion.article key={item.title} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.08 }} className="rounded-[1.5rem] border border-white/10 bg-slate-900/70 p-6 backdrop-blur-xl">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500/20 to-fuchsia-500/20 text-violet-200">
                <Icon size={22} />
              </div>
              <h3 className="mt-4 text-xl font-semibold text-white">{item.title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-400">{item.description}</p>
            </motion.article>
          );
        })}
      </section>
    </div>
  );
}

export default AboutPage;
