import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';

interface SpiralLoaderProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  color?: 'emerald' | 'teal' | 'purple' | 'orange' | 'white';
  transparent?: boolean;
  className?: string;
}

const sizeMap = {
  sm: 24,
  md: 48, 
  lg: 72,
  xl: 96
};

const colorMap = {
  emerald: {
    primary: 'rgba(16, 185, 129, 0.8)',
    secondary: 'rgba(16, 185, 129, 0.4)',
    accent: 'rgba(16, 185, 129, 0.2)'
  },
  teal: {
    primary: 'rgba(20, 184, 166, 0.8)',
    secondary: 'rgba(20, 184, 166, 0.4)',
    accent: 'rgba(20, 184, 166, 0.2)'
  },
  purple: {
    primary: 'rgba(139, 92, 246, 0.8)',
    secondary: 'rgba(139, 92, 246, 0.4)',
    accent: 'rgba(139, 92, 246, 0.2)'
  },
  orange: {
    primary: 'rgba(251, 146, 60, 0.8)',
    secondary: 'rgba(251, 146, 60, 0.4)',
    accent: 'rgba(251, 146, 60, 0.2)'
  },
  white: {
    primary: 'rgba(255, 255, 255, 0.8)',
    secondary: 'rgba(255, 255, 255, 0.4)', 
    accent: 'rgba(255, 255, 255, 0.2)'
  }
};

export const SpiralLoader: React.FC<SpiralLoaderProps> = ({
  size = 'md',
  color = 'emerald',
  transparent = true,
  className = ''
}) => {
  const [mounted, setMounted] = useState(false);
  const dimension = sizeMap[size];
  const colors = colorMap[color];

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  // Generate spiral path points
  const generateSpiralPoints = () => {
    const points = [];
    const turns = 4;
    const pointsPerTurn = 24;
    const totalPoints = turns * pointsPerTurn;
    const centerX = dimension / 2;
    const centerY = dimension / 2;
    const maxRadius = (dimension * 0.85) / 2;

    for (let i = 0; i < totalPoints; i++) {
      const angle = (i / pointsPerTurn) * 2 * Math.PI;
      const radius = (i / totalPoints) * maxRadius;
      const x = centerX + radius * Math.cos(angle);
      const y = centerY + radius * Math.sin(angle);
      points.push({ x, y, radius: Math.max(0.8, radius / maxRadius * 4) });
    }
    return points;
  };

  const spiralPoints = generateSpiralPoints();

  return (
    <div className={`relative inline-block ${className}`} style={{ width: dimension, height: dimension }}>
      <svg 
        width={dimension} 
        height={dimension} 
        viewBox={`0 0 ${dimension} ${dimension}`}
        className="absolute inset-0"
        style={{ filter: 'drop-shadow(0 0 8px rgba(16, 185, 129, 0.3))' }}
      >
        {/* Outer spiral - rotating clockwise */}
        <motion.g
          animate={{ 
            rotate: [0, 360]
          }}
          transition={{ 
            rotate: { duration: 2, repeat: Infinity, ease: "linear" }
          }}
          style={{ transformOrigin: `${dimension/2}px ${dimension/2}px` }}
        >
          {spiralPoints.map((point, index) => (
            <motion.circle
              key={`outer-${index}`}
              cx={point.x}
              cy={point.y}
              r={point.radius}
              fill={colors.primary}
              initial={{ opacity: 0 }}
              animate={{ 
                opacity: [0.4, 0.9, 0.4]
              }}
              transition={{ 
                duration: 1,
                repeat: Infinity,
                delay: index * 0.02,
                ease: "easeInOut"
              }}
              style={{
                filter: `blur(${0.5}px)`,
              }}
            />
          ))}
        </motion.g>

        {/* Inner spiral - rotating counter-clockwise */}
        <motion.g
          animate={{ 
            rotate: [360, 0]
          }}
          transition={{ 
            rotate: { duration: 1.5, repeat: Infinity, ease: "linear" }
          }}
          style={{ transformOrigin: `${dimension/2}px ${dimension/2}px` }}
        >
          {spiralPoints.slice(0, spiralPoints.length * 0.6).map((point, index) => (
            <motion.circle
              key={`inner-${index}`}
              cx={point.x}
              cy={point.y}
              r={point.radius * 0.8}
              fill={colors.secondary}
              initial={{ opacity: 0 }}
              animate={{ 
                opacity: [0.3, 0.7, 0.3]
              }}
              transition={{ 
                duration: 1.2,
                repeat: Infinity,
                delay: index * 0.025,
                ease: "easeInOut"
              }}
              style={{
                filter: `blur(${0.3}px)`,
              }}
            />
          ))}
        </motion.g>

        {/* Center pulse */}
        <motion.circle
          cx={dimension / 2}
          cy={dimension / 2}
          r={4}
          fill={colors.accent}
          animate={{
            scale: [1, 1.5, 1],
            opacity: [0.6, 1, 0.6]
          }}
          transition={{
            duration: 1,
            repeat: Infinity,
            ease: "easeInOut"
          }}
          style={{
            filter: `blur(1px) drop-shadow(0 0 6px ${colors.primary})`,
          }}
        />

        {/* Multiple rotating rings for enhanced movement */}
        <motion.circle
          cx={dimension / 2}
          cy={dimension / 2}
          r={dimension * 0.35}
          fill="none"
          stroke={colors.accent}
          strokeWidth="0.8"
          strokeDasharray="6,3"
          animate={{
            rotate: [0, 360]
          }}
          transition={{
            rotate: { duration: 4, repeat: Infinity, ease: "linear" }
          }}
          style={{ transformOrigin: `${dimension/2}px ${dimension/2}px` }}
        />
        
        <motion.circle
          cx={dimension / 2}
          cy={dimension / 2}
          r={dimension * 0.25}
          fill="none"
          stroke={colors.secondary}
          strokeWidth="0.6"
          strokeDasharray="4,6"
          animate={{
            rotate: [360, 0]
          }}
          transition={{
            rotate: { duration: 3, repeat: Infinity, ease: "linear" }
          }}
          style={{ transformOrigin: `${dimension/2}px ${dimension/2}px` }}
        />
      </svg>

      {/* Transparent backdrop blur effect */}
      {transparent && (
        <div 
          className="absolute inset-0 rounded-full"
          style={{
            background: `radial-gradient(circle, ${colors.accent} 0%, transparent 70%)`,
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
          }}
        />
      )}
    </div>
  );
};

export default SpiralLoader;