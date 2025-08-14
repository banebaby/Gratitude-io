import React from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

interface ProgressIndicatorProps {
  currentStep: 'select' | 'info' | 'payment' | 'rating' | 'success';
}

const steps = [
  { key: 'select', label: 'Amount', index: 0 },
  { key: 'info', label: 'Details', index: 1 },
  { key: 'payment', label: 'Payment', index: 2 },
  { key: 'rating', label: 'Rating', index: 3 },
  { key: 'success', label: 'Success', index: 4 }
];

export function ProgressIndicator({ currentStep }: ProgressIndicatorProps) {
  const currentIndex = steps.find(step => step.key === currentStep)?.index ?? 0;

  return (
    <div className="flex items-center justify-center mb-8 px-4">
      <div className="flex items-center gap-1 sm:gap-2">
        {steps.map((step, index) => (
          <React.Fragment key={step.key}>
            <div className="flex flex-col items-center min-w-0">
              <motion.div
                className={cn(
                  "w-6 h-6 sm:w-8 sm:h-8 rounded-full border-2 flex items-center justify-center text-xs font-bold transition-all duration-300",
                  index <= currentIndex
                    ? "bg-emerald-500 border-emerald-400 text-white"
                    : "bg-slate-700 border-slate-600 text-slate-400"
                )}
                animate={{
                  scale: index === currentIndex ? 1.1 : 1,
                  boxShadow: index === currentIndex ? "0 0 20px rgba(16, 185, 129, 0.4)" : "none"
                }}
                transition={{ duration: 0.3 }}
              >
                {index + 1}
              </motion.div>
              <span className={cn(
                "text-xs mt-1 transition-colors duration-300 truncate max-w-12 sm:max-w-none text-center",
                index <= currentIndex ? "text-emerald-300" : "text-slate-500"
              )}>
                {step.label}
              </span>
            </div>
            {index < steps.length - 1 && (
              <div className="w-4 sm:w-8 h-px bg-gradient-to-r from-slate-600 to-slate-700 mx-1 sm:mx-2 flex-shrink-0" />
            )}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}