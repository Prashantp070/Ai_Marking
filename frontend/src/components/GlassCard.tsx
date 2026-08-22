import { motion } from 'framer-motion';
import React from 'react';

interface GlassCardProps {
  children: React.ReactNode;
  className?: string;
}

export const GlassCard: React.FC<GlassCardProps> = ({ children, className }) => {
  return (
    <motion.div
      className={`backdrop-blur-xs bg-card/60 bg-opacity-30 border border-white/[0.08] rounded-xl shadow-glass ${className}`}
      whileHover={{ scale: 1.02, boxShadow: '0 0 20px rgba(0,240,255,0.4)' }}
      transition={{ type: 'spring', stiffness: 300 }}
    >
      {children}
    </motion.div>
  );
};




