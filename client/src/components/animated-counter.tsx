import React, { useEffect, useState } from 'react';
import { motion, useSpring, useTransform } from 'framer-motion';

interface AnimatedCounterProps {
  value: number;
  duration?: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  className?: string;
}

export function AnimatedCounter({ 
  value, 
  duration = 1, 
  prefix = '', 
  suffix = '', 
  decimals = 0,
  className = ''
}: AnimatedCounterProps) {
  // Ensure value is always a valid number
  const safeValue = typeof value === 'number' && isFinite(value) ? value : 0;
  
  const [displayValue, setDisplayValue] = useState(0);
  const spring = useSpring(0, { stiffness: 100, damping: 30 });
  const display = useTransform(spring, current => 
    decimals > 0 ? current.toFixed(decimals) : Math.round(current).toString()
  );

  useEffect(() => {
    spring.set(safeValue);
  }, [spring, safeValue]);

  useEffect(() => {
    return display.onChange(latest => {
      const safeLatest = parseFloat(latest);
      setDisplayValue(isFinite(safeLatest) ? safeLatest : 0);
    });
  }, [display]);

  // Ensure displayValue is safe before calling toFixed
  const safeDisplayValue = typeof displayValue === 'number' && isFinite(displayValue) ? displayValue : 0;

  return (
    <motion.span 
      className={className}
      initial={{ scale: 1 }}
      animate={{ scale: [1, 1.05, 1] }}
      transition={{ duration: 0.3 }}
      key={safeValue}
    >
      {prefix}{decimals > 0 ? safeDisplayValue.toFixed(decimals) : Math.round(safeDisplayValue)}{suffix}
    </motion.span>
  );
}

interface AnimatedCurrencyProps {
  amount: number;
  className?: string;
}

export function AnimatedCurrency({ amount, className = '' }: AnimatedCurrencyProps) {
  // Ensure amount is always a valid number
  const safeAmount = typeof amount === 'number' && isFinite(amount) ? amount : 0;
  
  return (
    <AnimatedCounter
      value={safeAmount}
      prefix="$"
      decimals={2}
      className={className}
      duration={1.2}
    />
  );
}