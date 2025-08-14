import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { CheckCircle, DollarSign } from 'lucide-react';
import { cn } from '@/lib/utils';

interface AmountSelectorProps {
  onAmountSelect: (amount: number) => void;
  predefinedAmounts?: number[];
}

export function AmountSelector({ 
  onAmountSelect, 
  predefinedAmounts = [5, 10, 15, 20, 25, 50] 
}: AmountSelectorProps) {
  const [selectedAmount, setSelectedAmount] = useState<number | null>(null);
  const [customAmount, setCustomAmount] = useState<string>('');

  const handlePresetSelect = (amount: number) => {
    setSelectedAmount(amount);
    setCustomAmount('');
    // Small delay for animation feedback
    setTimeout(() => onAmountSelect(amount), 300);
  };

  const handleCustomAmount = () => {
    const amount = parseFloat(customAmount);
    if (amount && amount > 0) {
      setSelectedAmount(amount);
      setTimeout(() => onAmountSelect(amount), 300);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 }}
      className="bg-slate-800/60 backdrop-blur-lg border border-slate-700/50 rounded-2xl p-6 shadow-xl"
    >
      <div className="text-center mb-6">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="flex items-center justify-center gap-2 mb-2"
        >
          <DollarSign className="w-5 h-5 text-emerald-400" />
          <h2 className="text-xl font-bold text-white">Show Your Appreciation</h2>
        </motion.div>
        <p className="text-slate-400 text-sm">Choose an amount that feels right</p>
      </div>
      
      {/* Interactive amount grid */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        {predefinedAmounts.map((amount, index) => (
          <motion.button
            key={amount}
            onClick={() => handlePresetSelect(amount)}
            whileHover={{ scale: 1.03, y: -2 }}
            whileTap={{ scale: 0.97 }}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 + index * 0.05 }}
            className={cn(
              "relative bg-slate-700/80 hover:bg-emerald-600/90 border border-slate-600 hover:border-emerald-500 rounded-xl p-4 transition-all duration-300 group overflow-hidden",
              selectedAmount === amount && "bg-emerald-600 border-emerald-500 ring-2 ring-emerald-400/50"
            )}
          >
            {/* Hover glow effect */}
            <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/20 to-teal-500/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
            
            <div className="relative text-center">
              <div className="text-xl font-bold text-white mb-1">
                ${amount}
              </div>
              {selectedAmount === amount && (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute top-0 right-0 -mt-1 -mr-1"
                >
                  <CheckCircle className="w-4 h-4 text-emerald-300" />
                </motion.div>
              )}
            </div>
          </motion.button>
        ))}
      </div>

      {/* Custom amount input with inline editing */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
        className="flex items-center gap-3"
      >
        <div className="flex-1">
          <Input
            type="number"
            placeholder="Custom amount (e.g., 7.50)"
            value={customAmount}
            onChange={(e) => {
              setCustomAmount(e.target.value);
              setSelectedAmount(null);
            }}
            onKeyPress={(e) => {
              if (e.key === 'Enter') {
                handleCustomAmount();
              }
            }}
            className="bg-slate-700/80 border-slate-600 text-white placeholder:text-slate-400 h-12 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all duration-200"
          />
        </div>
        <Button
          onClick={handleCustomAmount}
          disabled={!customAmount || parseFloat(customAmount) <= 0}
          className="bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-700 disabled:text-slate-500 h-12 px-6 font-medium transition-all duration-200"
        >
          Continue
        </Button>
      </motion.div>
    </motion.div>
  );
}