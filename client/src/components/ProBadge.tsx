import { Crown, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useEntitlements } from "@/hooks/useEntitlements";
import { motion } from "framer-motion";

interface ProBadgeProps {
  className?: string;
  showFree?: boolean;
  onClick?: () => void;
}

export function ProBadge({ className = "", showFree = false, onClick }: ProBadgeProps) {
  const { isPro, isLoading } = useEntitlements();

  if (isLoading) {
    return (
      <Badge variant="secondary" className={` bg-gray-700/50 border-gray-600 ${className}`}>
        <motion.div
          animate={{ opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 1.5, repeat: Infinity }}
          className="flex items-center gap-1"
        >
          <Sparkles className="h-3 w-3" />
          Loading...
        </motion.div>
      </Badge>
    );
  }

  if (isPro) {
    return (
      <motion.div
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className={onClick ? "cursor-pointer" : ""}
        onClick={onClick}
      >
        <Badge className={`
          relative overflow-hidden border-0 text-white font-medium
          bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600
          shadow-lg shadow-emerald-500/25
          ${className}
        `}>
          <motion.div
            className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
            animate={{ x: ['-100%', '100%'] }}
            transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
          />
          <div className="relative flex items-center gap-1">
            <Crown className="h-3 w-3" />
            Pro
          </div>
        </Badge>
      </motion.div>
    );
  }

  if (showFree || !isPro) {
    return (
      <motion.div
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className={onClick ? "cursor-pointer" : ""}
        onClick={onClick}
      >
        <Badge className={`
          border border-orange-500/30 bg-orange-500/10 text-orange-300
          hover:bg-orange-500/20 hover:border-orange-500/50 transition-all
          backdrop-blur-sm font-medium
          ${className}
        `}>
          <div className="flex items-center gap-1">
            <Sparkles className="h-3 w-3" />
            {showFree ? "Free" : "Upgrade"}
          </div>
        </Badge>
      </motion.div>
    );
  }

  return null;
}