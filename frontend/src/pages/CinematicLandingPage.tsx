import React from 'react';
import { motion } from 'framer-motion';
import { ThreeBackground } from '../components/ui/ThreeBackground';
import { GlassCard } from '../components/GlassCard';
import { ScrollIndicator } from '../components/ui/ScrollIndicator';

// Split text animation variants
const container = {
  hidden: { opacity: 0 },
  visible: (i = 1) => ({
    opacity: 1,
    transition: { staggerChildren: 0.08, delayChildren: 0.2 * i },
  }),
};

const child = {
  hidden: { y: `0.25em`, opacity: 0 },
  visible: {
    y: `0em`,
    opacity: 1,
    transition: { type: 'spring', damping: 12, stiffness: 100 },
  },
};

const stats = [
  { label: 'AI Evaluations', value: 1240 },
  { label: 'Teachers', value: 87 },
  { label: 'Students', value: 3120 },
];

const CinematicLandingPage: React.FC = () => {
  return (
    <section className="relative flex min-h-screen flex-col items-center justify-center bg-background text-white py-16 px-4">
      {/* 3D background */}
      <ThreeBackground />

      {/* Hero content */}
      <motion.div
        className="z-10 flex flex-col items-center space-y-8 px-4 text-center"
        initial="hidden"
        animate="visible"
        variants={container}
      >
        <motion.h1 className="text-5xl font-extrabold leading-tight sm:text-6xl md:text-7xl lg:text-8xl max-w-5xl" variants={container}>
          {"AI Powered Answer Sheet Evaluation".split(' ').map((word, i) => (
            <motion.span key={i} className="inline-block mr-2" variants={child}>
              {word}
            </motion.span>
          ))}
        </motion.h1>
        <motion.p className="max-w-2xl text-lg md:text-2xl" variants={child}>
          Transform grading with cutting‑edge AI, real‑time analytics, and seamless teacher workflows.
        </motion.p>
        <motion.div className="flex space-x-4" variants={child}>
          <button
            className="rounded-xl bg-accentBlue px-8 py-4 text-sm font-medium text-black shadow-glow transition duration-300 hover:scale-105"
            onClick={() => (window.location.href = '/teacher')}
          >
            Explore Teacher Dashboard
          </button>
          <button
            className="rounded-xl border border-white/20 px-8 py-4 text-sm font-medium text-white transition duration-300 hover:border-accentPurple hover:text-accentPurple"
            onClick={() => (window.location.href = '/admin')}
          >
            Admin Console
          </button>
        </motion.div>
        <motion.div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-3" variants={child}>
          {stats.map((stat, idx) => (
            <GlassCard key={idx} className="flex flex-col items-center py-6">
              <motion.span
                id={`stat-${idx}`}
                className="text-4xl font-extrabold text-accentCyan"
                initial={{ count: 0 }}
                animate={{ count: stat.value }}
                transition={{ duration: 2, ease: 'easeOut' }}
                // @ts-ignore – framer-motion supports custom numbers via .toString()
                onUpdate={(latest: any) => {
                  const el = document.getElementById(`stat-${idx}`);
                  if (el) el.innerText = Math.floor(latest.count).toLocaleString();
                }}
              >
                0
              </motion.span>
              <span className="mt-2 text-sm text-gray-400">
                {stat.label}
              </span>
            </GlassCard>
          ))}
        </motion.div>
      </motion.div>

      {/* Scroll indicator at bottom */}
      <ScrollIndicator />
    </section>
  );
};

export default CinematicLandingPage;




