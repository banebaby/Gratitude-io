import React from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

interface ProgressIndicatorProps {
  currentStep: 'select' | 'payment' | 'review' | 'success';
}

const steps = [
  { key: 'select', label: 'Amount', index: 0 },
  { key: 'payment', label: 'Payment', index: 1 },
  { key: 'review', label: 'Review', index: 2 },
  { key: 'success', label: 'Success', index: 3 }
];

export function ProgressIndicator({ currentStep }: ProgressIndicatorProps) {
  const currentIndex = steps.find(step => step.key === currentStep)?.index ?? 0;

  return (
    <div className="flex items-center justify-center mb-8">
      <div className="flex items-center gap-2">
        {steps.map((step, index) => (
          <React.Fragment key={step.key}>
            <div className="flex flex-col items-center">
              <motion.div
                className={cn(
                  "w-8 h-8 rounded-full border-2 flex items-center justify-center text-xs font-bold transition-all duration-300",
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
                "text-xs mt-1 transition-colors duration-300",
                index <= currentIndex ? "text-emerald-300" : "text-slate-500"
              )}>
                {step.label}
              </span>
            </div>
            {index < steps.length - 1 && (
              <div className="w-12 h-px bg-gradient-to-r from-slate-600 to-slate-700 mx-2" />
            )}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}