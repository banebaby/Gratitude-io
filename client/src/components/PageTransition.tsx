import { motion, AnimatePresence, Variants } from 'framer-motion';
import { ReactNode } from 'react';

interface PageTransitionProps {
  children: ReactNode;
  transitionKey?: string;
  direction?: 'forward' | 'backward' | 'fade';
  className?: string;
}

const pageVariants: Variants = {
  initial: {
    opacity: 0,
  },
  in: {
    opacity: 1,
  },
  out: {
    opacity: 0,
    transition: { duration: 0.1 }
  }
};

const pageTransition = {
  type: "tween",
  ease: "easeOut",
  duration: 0.15 // Minimal transition duration
};

export function PageTransition({ 
  children, 
  transitionKey, 
  direction = 'fade',
  className = ""
}: PageTransitionProps) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={transitionKey}
        initial="initial"
        animate="in"
        exit="out"
        variants={pageVariants}
        transition={pageTransition}
        className={className}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}

// Simplified stagger animations for professional feel
export function StaggerContainer({ 
  children, 
  className = "",
  delay = 0 
}: { 
  children: ReactNode; 
  className?: string;
  delay?: number;
}) {
  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={{
        hidden: { opacity: 0 },
        visible: {
          opacity: 1,
          transition: {
            delay: Math.min(delay, 0.1), // Cap delay at 100ms
            staggerChildren: 0.04, // Reduced from 0.1 to 0.04
            delayChildren: 0.05 // Reduced from 0.2 to 0.05
          }
        }
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({ 
  children, 
  className = "",
  delay = 0 
}: { 
  children: ReactNode; 
  className?: string;
  delay?: number;
}) {
  return (
    <motion.div
      variants={{
        hidden: { 
          opacity: 0, 
          y: 6, // Reduced movement
        },
        visible: { 
          opacity: 1, 
          y: 0,
          transition: {
            delay: Math.min(delay, 0.05), // Cap individual delays
            duration: 0.25, // Reduced from 0.5
            ease: [0.23, 1, 0.32, 1] // Professional ease
          }
        }
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}