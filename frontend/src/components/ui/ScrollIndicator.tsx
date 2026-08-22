import { motion } from 'framer-motion';

/**
 * ScrollIndicator – animated bouncing arrow shown at the bottom of hero sections
 * to hint the user to scroll down.
 */
export const ScrollIndicator: React.FC = () => (
  <motion.div
    className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 z-10"
    initial={{ opacity: 0, y: -10 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay: 1.5, duration: 0.6 }}
  >
    <span className="text-[10px] uppercase tracking-widest text-white/40 font-medium">Scroll</span>
    <motion.div
      animate={{ y: [0, 8, 0] }}
      transition={{ repeat: Infinity, duration: 1.4, ease: 'easeInOut' }}
      className="w-5 h-5 flex items-center justify-center"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="w-4 h-4 text-white/40"
      >
        <polyline points="6 9 12 15 18 9" />
      </svg>
    </motion.div>
  </motion.div>
);

export default ScrollIndicator;
