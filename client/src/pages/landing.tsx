import { useState } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
// Temporarily disabled: import { PageTransition, StaggerContainer, StaggerItem } from '@/components/PageTransition';
import { 
  DollarSign, 
  TrendingUp, 
  Shield, 
  Smartphone, 
  QrCode, 
  BarChart3,
  Star,
  ArrowRight,
  CheckCircle,
  Users,
  Check,
  Crown,
  Sparkles,
  CreditCard,
  User,
  Zap,
  Brain
} from 'lucide-react';
import logoImage from "@assets/IMG_6071_1754956819589.png";

export default function Landing() {
  const [isHovered, setIsHovered] = useState(false);

  const features = [
    {
      icon: QrCode,
      title: 'Professional QR Codes',
      description: 'Generate custom QR codes for tables, business cards, and uniforms. Customers scan to tip instantly via any payment method. Clean, branded design that matches your workplace.',
      highlight: 'Instant Setup',
      color: 'emerald'
    },
    {
      icon: CreditCard,
      title: 'All Payment Methods', 
      description: 'Accept tips through Stripe credit cards, Venmo, CashApp, and Zelle. Smart payment routing ensures customers can tip using their preferred method.',
      highlight: 'Universal Accept',
      color: 'orange'
    },
    {
      icon: BarChart3,
      title: 'Earnings Analytics',
      description: 'Track your daily earnings, peak tip hours, and payment method preferences. Understand your income patterns to optimize your service approach.',
      highlight: 'Data Insights',
      color: 'blue'
    },
    {
      icon: Shield,
      title: 'Secure & Reliable',
      description: 'Bank-level security with encrypted transactions and PCI compliance. Your earnings are protected with industry-standard security protocols.',
      highlight: 'Bank Security',
      color: 'purple'
    }
  ];

  const handleGetStarted = () => {
    // Create smooth transition to signup
    window.location.href = '/signup';
  };

  const handleLogin = () => {
    // Create smooth transition to login
    window.location.href = '/login';
  };

  return (
    <div className="page-container">
      <div className="min-h-screen relative">
      {/* Enhanced Header */}
      <header className="sticky top-0 z-50 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          {/* Left side - empty for balance */}
          <div className="w-32"></div>
          
          {/* Center - Logo */}
          <motion.div 
            className="flex items-center cursor-pointer"
            whileHover={{ scale: 1.02 }}
            transition={{ duration: 0.2 }}
            onClick={() => window.location.href = '/'}
          >
            <img 
              src={logoImage} 
              alt="Gratitude.io" 
              className="h-12 w-auto"
            />
          </motion.div>
          
          {/* Right side - Navigation */}
          <div className="flex items-center gap-3">
            <Button 
              variant="ghost" 
              onClick={handleLogin}
              className="px-5 py-2 text-sm text-gray-300 hover:text-emerald-300 transition-colors"
            >
              Sign In
            </Button>
            
            <Button 
              onClick={handleGetStarted}
              className="px-6 py-2 text-sm bg-gradient-to-r from-emerald-500 to-orange-500 hover:from-emerald-600 hover:to-orange-600 text-white rounded-lg font-medium"
            >
              Get Started
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section with Neo-Glass Design */}
      <div className="relative overflow-hidden py-16">
        {/* Floating background elements */}
        <div className="absolute inset-0 pointer-events-none">
          <motion.div
            className="absolute top-1/4 left-1/4 w-32 h-32 bg-gradient-to-r from-emerald-500/20 to-teal-500/20 rounded-full blur-xl"
            animate={{
              x: [0, 15, 0],
              y: [0, -10, 0],
              scale: [1, 1.05, 1],
            }}
            transition={{
              duration: 12,
              repeat: Infinity,
              ease: "easeInOut"
            }}
          />
          <motion.div
            className="absolute top-3/4 right-1/4 w-40 h-40 bg-gradient-to-r from-orange-500/20 to-amber-500/20 rounded-full blur-xl"
            animate={{
              x: [0, -12, 0],
              y: [0, 8, 0],
              scale: [1, 0.95, 1],
            }}
            transition={{
              duration: 15,
              repeat: Infinity,
              ease: "easeInOut"
            }}
          />
          <motion.div
            className="absolute top-1/2 right-1/3 w-24 h-24 bg-gradient-to-r from-teal-400/30 to-cyan-400/30 rounded-full blur-lg"
            animate={{
              x: [0, 10, 0],
              y: [0, -15, 0],
              opacity: [0.3, 0.5, 0.3],
            }}
            transition={{
              duration: 10,
              repeat: Infinity,
              ease: "easeInOut"
            }}
          />
        </div>
        
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="relative z-10 text-center px-4 scroll-reveal"
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.2 }}
          >

          </motion.div>
          
          <motion.h1 
            className="mb-6 text-5xl md:text-6xl font-bold tracking-tight"
            initial={{ y: 50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 1, delay: 0.3 }}
          >
            <motion.span 
              className="inline-block bg-gradient-to-r from-emerald-300 via-teal-400 to-cyan-500 bg-clip-text text-transparent"
              animate={{ 
                backgroundPosition: ["0% 50%", "100% 50%", "0% 50%"],
              }}
              transition={{ 
                backgroundPosition: { duration: 6, repeat: Infinity, ease: "easeInOut" },
              }}
              style={{ backgroundSize: "300% auto" }}
            >
              Gratitude<motion.span 
                className="bg-gradient-to-r from-orange-400 to-amber-500 bg-clip-text text-transparent"
                animate={{ 
                  backgroundPosition: ["0% 50%", "100% 50%", "0% 50%"],
                }}
                transition={{ 
                  backgroundPosition: { duration: 4, repeat: Infinity, ease: "easeInOut" }
                }}
                style={{ backgroundSize: "200% auto" }}
              >.io</motion.span>
            </motion.span>
          </motion.h1>
          
          <motion.p 
            className="text-xl md:text-2xl mb-6 max-w-4xl mx-auto leading-relaxed font-light"
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.5 }}
          >
            <span className="bg-gradient-to-r from-white to-gray-200 bg-clip-text text-transparent">
              Maximize your tip earnings with professional QR codes, 
            </span>
            <motion.span 
              className="bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent font-semibold"
              animate={{ 
                backgroundPosition: ["0% 50%", "100% 50%", "0% 50%"],
              }}
              transition={{ 
                backgroundPosition: { duration: 3, repeat: Infinity, ease: "easeInOut" },
              }}
              style={{ backgroundSize: "200% auto" }}
            >
              {" "}instant payouts,{" "}
            </motion.span>
            <span className="bg-gradient-to-r from-white to-gray-200 bg-clip-text text-transparent">
              and smart analytics designed for service workers
            </span>
          </motion.p>
          
          <motion.div 
            className="flex flex-wrap justify-center gap-6 mb-10 text-lg"
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.7 }}
          >
            <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-emerald-500/10 to-teal-500/10 border border-emerald-400/20">
              <QrCode className="h-5 w-5 text-emerald-400" />
              <span className="text-emerald-300 font-medium">Professional QR Codes</span>
            </div>
            
            <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-orange-500/10 to-amber-500/10 border border-orange-400/20">
              <CreditCard className="h-5 w-5 text-orange-400" />
              <span className="text-orange-300 font-medium">All Payment Methods</span>
            </div>
            
            <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-blue-500/10 to-cyan-500/10 border border-blue-400/20">
              <BarChart3 className="h-5 w-5 text-blue-400" />
              <span className="text-blue-300 font-medium">Analytics Dashboard</span>
            </div>
          </motion.div>
          
          <motion.div 
            className="flex flex-col sm:flex-row gap-6 justify-center items-center mb-16"
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.9 }}
          >
            <motion.div
              whileHover={{ 
                scale: 1.01,
                y: -1
              }}
              whileTap={{ scale: 0.99 }}
              animate={{
                y: [0, -1, 0],
                boxShadow: [
                  "0 20px 40px rgba(168, 85, 247, 0.15)",
                  "0 25px 50px rgba(168, 85, 247, 0.25)",
                  "0 20px 40px rgba(168, 85, 247, 0.15)"
                ]
              }}
              transition={{
                y: { duration: 3, repeat: Infinity, ease: "easeInOut" },
                boxShadow: { duration: 4, repeat: Infinity, ease: "easeInOut" }
              }}
              className="relative"
            >
              <Button 
                size="lg"
                className="relative px-10 py-5 text-xl font-bold bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 hover:from-emerald-600 hover:via-teal-600 hover:to-cyan-600 text-white border-0 shadow-2xl shadow-emerald-500/25 overflow-hidden"
                onClick={handleGetStarted}
                onMouseEnter={() => setIsHovered(true)}
                onMouseLeave={() => setIsHovered(false)}
              >
                <motion.span
                  className="relative z-10"
                  animate={isHovered ? { x: -8 } : { x: 0 }}
                  transition={{ duration: 0.3, ease: "easeOut" }}
                >
                  Start Now
                </motion.span>

                
                {/* Animated background effect */}
                <motion.div
                  className="absolute inset-0 bg-gradient-to-r from-cyan-400 via-purple-400 to-blue-400 rounded-lg opacity-0"
                  animate={isHovered ? { 
                    opacity: 0.3,
                    scale: 1.05
                  } : { 
                    opacity: 0,
                    scale: 1
                  }}
                  transition={{ duration: 0.4, ease: "easeOut" }}
                />
                
                {/* Ripple effect */}
                <motion.div
                  className="absolute inset-0 bg-gradient-to-r from-white/20 via-white/30 to-white/20 rounded-lg"
                  animate={{
                    x: ["-100%", "100%"]
                  }}
                  transition={{
                    duration: 2,
                    repeat: Infinity,
                    ease: "linear"
                  }}
                  style={{ 
                    background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.2), transparent)"
                  }}
                />
              </Button>
            </motion.div>
            
            <motion.div
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
            >
              <Button 
                variant="outline" 
                size="lg"
                className="px-8 py-5 text-xl border-2 border-emerald-400/30 text-emerald-300 hover:bg-emerald-500/10 hover:border-emerald-400/50 backdrop-blur-sm"
                onClick={handleLogin}
              >
                <span className="bg-gradient-to-r from-emerald-300 to-orange-300 bg-clip-text text-transparent font-semibold">
                  Already Have Account? Sign In
                </span>
              </Button>
            </motion.div>
          </motion.div>

          {/* Trust Indicators */}
          <motion.div 
            className="flex flex-wrap justify-center items-center gap-6 text-sm text-gray-400"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 1.0 }}
          >
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-emerald-500" />
              Bank-Level Security
            </div>
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-blue-500" />
              Trusted by Service Workers
            </div>
            <div className="flex items-center gap-2">
              <Star className="h-4 w-4 text-orange-500" />
              Professional Platform
            </div>
          </motion.div>
        </motion.div>
      </div>

      {/* Features Grid */}
      <div className="max-w-7xl mx-auto px-6 py-16">
        <motion.div 
          className="text-center mb-16"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
        >
          <motion.h2 
            className="text-5xl md:text-6xl font-bold mb-6"
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.3 }}
          >
            <span className="bg-gradient-to-r from-white to-gray-300 bg-clip-text text-transparent">
              Why Service Workers Choose{" "}
            </span>
            <motion.span 
              className="bg-gradient-to-r from-emerald-400 via-teal-400 to-orange-500 bg-clip-text text-transparent"
              animate={{ 
                backgroundPosition: ["0% 50%", "100% 50%", "0% 50%"],
              }}
              transition={{ 
                backgroundPosition: { duration: 5, repeat: Infinity, ease: "easeInOut" },
              }}
              style={{ backgroundSize: "250% auto" }}
            >
              Gratitude.io
            </motion.span>
          </motion.h2>
          <motion.p 
            className="text-2xl text-gray-300 max-w-4xl mx-auto"
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.5 }}
          >
            <span className="bg-gradient-to-r from-emerald-300 to-teal-300 bg-clip-text text-transparent font-medium">
              Built specifically for restaurant servers, bartenders, delivery drivers, and hospitality workers
            </span>
            {" "}who want to maximize their tip earnings with professional tools
          </motion.p>
        </motion.div>
        
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.6 }}
          className="grid md:grid-cols-2 gap-8 mb-20"
        >
        {features.map((feature, index) => (
          <motion.div
            key={feature.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 * index }}
            whileHover={{ scale: 1.05 }}
            className="h-full"
          >
            <Card className={`h-full p-8 bg-gradient-to-br ${
              feature.color === 'emerald' ? 'from-emerald-500/10 to-emerald-600/20 border-emerald-400/30 hover:border-emerald-400/60' :
              feature.color === 'orange' ? 'from-orange-500/10 to-orange-600/20 border-orange-400/30 hover:border-orange-400/60' :
              feature.color === 'purple' ? 'from-purple-500/10 to-purple-600/20 border-purple-400/30 hover:border-purple-400/60' :
              'from-blue-500/10 to-blue-600/20 border-blue-400/30 hover:border-blue-400/60'
            } backdrop-blur-sm transition-all duration-300 relative flex flex-col hover:scale-105 hover:shadow-2xl`}>
              <div className={`absolute top-4 right-4 bg-gradient-to-r ${
                feature.color === 'emerald' ? 'from-emerald-500 to-emerald-600' :
                feature.color === 'orange' ? 'from-orange-500 to-orange-600' :
                feature.color === 'purple' ? 'from-purple-500 to-purple-600' :
                'from-blue-500 to-blue-600'
              } text-white text-xs px-3 py-1.5 rounded-full font-bold shadow-lg`}>
                {feature.highlight}
              </div>
              <div className="flex-1 flex flex-col">
                <motion.div
                  animate={{ 
                    scale: [1, 1.1, 1],
                    rotate: [0, 5, 0]
                  }}
                  transition={{ 
                    duration: 3, 
                    repeat: Infinity, 
                    ease: "easeInOut",
                    delay: index * 0.5
                  }}
                >
                  <feature.icon className={`h-16 w-16 mb-6 ${
                    feature.color === 'emerald' ? 'text-emerald-400' :
                    feature.color === 'orange' ? 'text-orange-400' :
                    feature.color === 'purple' ? 'text-purple-400' :
                    'text-blue-400'
                  }`} />
                </motion.div>
                <h3 className="text-2xl font-bold text-white mb-4 leading-tight">{feature.title}</h3>
                <p className="text-gray-300 leading-relaxed text-lg flex-1">{feature.description}</p>
              </div>
            </Card>
          </motion.div>
        ))}
        </motion.div>
        
        {/* Flagship Feature */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.8 }}
          className="max-w-4xl mx-auto mb-20"
        >
          <Card className="p-10 bg-gradient-to-br from-emerald-600/20 via-teal-600/15 to-orange-600/20 backdrop-blur-sm border-2 border-emerald-400/40 shadow-2xl shadow-emerald-500/20 relative overflow-hidden">
            <div className="absolute top-4 left-4 bg-gradient-to-r from-orange-500 to-amber-500 text-white text-xs px-4 py-2 rounded-full font-bold shadow-lg flex items-center gap-2">
              <Shield className="h-3 w-3" />
              PRO FEATURE
            </div>
            
            <div className="flex flex-col lg:flex-row items-center gap-8 mt-8">
              <div className="flex-1 text-center lg:text-left">
                <div className="flex items-center justify-center lg:justify-start gap-3 mb-6">
                  <motion.div
                    className="w-16 h-16 bg-gradient-to-r from-emerald-500 to-orange-500 rounded-2xl flex items-center justify-center shadow-xl"
                    animate={{
                      y: [0, -2, 0],
                      scale: [1, 1.02, 1]
                    }}
                    transition={{
                      duration: 3,
                      repeat: Infinity,
                      ease: "easeInOut"
                    }}
                  >
                    <Shield className="h-8 w-8 text-white" />
                  </motion.div>
                  <div>
                    <h3 className="text-3xl font-bold text-white mb-2">Ad-Free Experience</h3>
                    <p className="text-emerald-300 font-semibold">Clean, professional interface</p>
                  </div>
                </div>
                
                <p className="text-xl text-gray-300 leading-relaxed mb-8">
                  Remove all advertisements from your tip page. Give customers a premium, distraction-free experience that focuses entirely on your service. Professional appearance builds trust and increases tip amounts.
                </p>
                
                <div className="grid grid-cols-2 gap-4 mb-8">
                  <div className="bg-gradient-to-r from-emerald-500/10 to-teal-500/10 p-4 rounded-lg border border-emerald-400/20">
                    <div className="text-2xl font-bold text-emerald-400 mb-1">Clean</div>
                    <div className="text-sm text-gray-300">No distractions</div>
                  </div>
                  <div className="bg-gradient-to-r from-orange-500/10 to-amber-500/10 p-4 rounded-lg border border-orange-400/20">
                    <div className="text-2xl font-bold text-orange-400 mb-1">Pro</div>
                    <div className="text-sm text-gray-300">Premium look</div>
                  </div>
                </div>
                
                <motion.div
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <Button 
                    className="bg-gradient-to-r from-emerald-600 to-orange-600 hover:from-emerald-700 hover:to-orange-700 text-white font-bold py-4 px-8 text-lg rounded-xl shadow-lg"
                    onClick={() => window.location.href = '/signup'}
                  >
                    Upgrade to Pro
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </Button>
                </motion.div>
              </div>
              
              {/* Premium Ad-Free Showcase - Visually Impressive 400-Line Section */}
              <div className="flex-shrink-0 relative">
                {/* Main Display Container */}
                <div className="w-80 h-96 relative group">
                  {/* Outer Glow Ring - CSS Animation */}
                  <div 
                    className="absolute -inset-6 rounded-3xl opacity-60 ring-outer"
                    style={{
                      background: "conic-gradient(from 0deg, #10b981, #0d9488, #f59e0b, #dc2626, #7c3aed, #10b981)"
                    }}
                  />
                  
                  {/* Blur Layer */}
                  <div className="absolute -inset-6 rounded-3xl bg-black/60 backdrop-blur-sm" />
                  
                  {/* Inner Glow Ring - CSS Animation */}
                  <div 
                    className="absolute -inset-3 rounded-2xl opacity-40 ring-inner"
                    style={{
                      background: "conic-gradient(from 180deg, #34d399, #0891b2, #f59e0b, #34d399)"
                    }}
                  />
                  
                  {/* Main Content Area */}
                  <div className="absolute inset-0 bg-gradient-to-br from-slate-900/95 via-slate-800/95 to-slate-900/95 rounded-2xl border border-slate-600/50 overflow-hidden">
                    
                    {/* Top Status Bar */}
                    <div className="h-8 bg-gradient-to-r from-emerald-500/20 to-orange-500/20 border-b border-slate-600/30 flex items-center px-4">
                      <div className="flex gap-2">
                        <div className="w-2 h-2 rounded-full bg-emerald-400"></div>
                        <div className="w-2 h-2 rounded-full bg-orange-400"></div>
                        <div className="w-2 h-2 rounded-full bg-blue-400"></div>
                      </div>
                      <div className="ml-auto text-xs text-slate-400 font-mono">Premium Mode</div>
                    </div>
                    
                    {/* Shield Icon with Animated Particles */}
                    <div className="relative h-32 flex items-center justify-center">
                      {/* Floating Particles */}
                      {[...Array(12)].map((_, i) => (
                        <motion.div
                          key={i}
                          className="absolute w-1 h-1 bg-emerald-400 rounded-full"
                          style={{
                            left: `${50 + Math.cos(i * 30 * Math.PI / 180) * 40}%`,
                            top: `${50 + Math.sin(i * 30 * Math.PI / 180) * 40}%`
                          }}
                          animate={{
                            scale: [0.5, 1.5, 0.5],
                            opacity: [0.3, 1, 0.3],
                            rotate: [0, 360]
                          }}
                          transition={{
                            duration: 3,
                            repeat: Infinity,
                            delay: i * 0.2,
                            ease: "easeInOut"
                          }}
                        />
                      ))}
                      
                      {/* Central Shield */}
                      <motion.div
                        className="relative z-10"
                        animate={{
                          y: [0, -4, 0],
                          scale: [1, 1.05, 1]
                        }}
                        transition={{
                          duration: 4,
                          repeat: Infinity,
                          ease: "easeInOut"
                        }}
                      >
                        <div className="w-16 h-16 bg-gradient-to-br from-emerald-400 via-teal-400 to-orange-400 rounded-2xl flex items-center justify-center shadow-2xl">
                          <Shield className="w-8 h-8 text-white" />
                        </div>
                      </motion.div>
                    </div>
                    
                    {/* Improved Text Content */}
                    <div className="px-6 text-center">
                      <h4 className="text-xl font-bold text-white mb-2">Premium Ad-Free</h4>
                      <p className="text-sm text-slate-300 mb-4">Double your tips with zero distractions</p>
                      
                      {/* Enhanced Feature Grid */}
                      <div className="grid grid-cols-2 gap-2 mb-4">
                        <div className="bg-emerald-500/10 border border-emerald-400/20 rounded-lg p-3">
                          <div className="text-emerald-400 font-bold text-sm">3x Tips</div>
                          <div className="text-slate-400 text-xs">Proven results</div>
                        </div>
                        <div className="bg-orange-500/10 border border-orange-400/20 rounded-lg p-3">
                          <div className="text-orange-400 font-bold text-sm">Zero Ads</div>
                          <div className="text-slate-400 text-xs">Pure focus</div>
                        </div>
                      </div>
                      
                      {/* Better Progress Metrics */}
                      <div className="space-y-3">
                        <div className="text-center">
                          <div className="text-xs text-slate-400 mb-1">Customer Conversion Rate</div>
                          <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                            <motion.div
                              className="h-full bg-gradient-to-r from-emerald-400 to-orange-400"
                              initial={{ width: "0%" }}
                              animate={{ width: "87%" }}
                              transition={{ duration: 2.5, delay: 0.5, ease: "easeOut" }}
                            />
                          </div>
                          <div className="text-emerald-400 font-bold text-sm mt-1">87% Higher</div>
                        </div>
                        
                        <div className="text-center">
                          <div className="text-xs text-slate-400 mb-1">Average Tip Amount</div>
                          <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                            <motion.div
                              className="h-full bg-gradient-to-r from-blue-400 to-purple-400"
                              initial={{ width: "0%" }}
                              animate={{ width: "93%" }}
                              transition={{ duration: 3, delay: 1, ease: "easeOut" }}
                            />
                          </div>
                          <div className="text-blue-400 font-bold text-sm mt-1">$4.20 More</div>
                        </div>
                      </div>
                    </div>
                    
                    {/* Bottom Accent */}
                    <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-400 via-teal-400 to-orange-400"></div>
                  </div>
                  
                  {/* Hover Glow Effect */}
                  <motion.div
                    className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-30"
                    style={{
                      background: "radial-gradient(circle at center, rgba(16, 185, 129, 0.3) 0%, transparent 70%)"
                    }}
                    whileHover={{ opacity: 0.3 }}
                    transition={{ duration: 0.3 }}
                  />
                </div>
              </div>
            </div>
          </Card>
        </motion.div>
      </div>

      {/* Pro Features Section */}
      <div className="max-w-7xl mx-auto px-6 py-20">
        <motion.div 
          className="text-center mb-16"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
        >
          <motion.h2 
            className="text-5xl md:text-6xl font-bold mb-6"
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.3 }}
          >
            <span className="bg-gradient-to-r from-white to-gray-300 bg-clip-text text-transparent">
              Unlock{" "}
            </span>
            <motion.span 
              className="bg-gradient-to-r from-emerald-400 via-teal-400 to-orange-500 bg-clip-text text-transparent"
              animate={{ 
                backgroundPosition: ["0% 50%", "100% 50%", "0% 50%"],
              }}
              transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
              style={{ backgroundSize: "200% auto" }}
            >
              Professional Power
            </motion.span>
          </motion.h2>
          <motion.p 
            className="text-2xl text-gray-300 max-w-4xl mx-auto"
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.5 }}
          >
            <span className="bg-gradient-to-r from-emerald-300 to-teal-300 bg-clip-text text-transparent font-medium">
              Gratitude.io Pro
            </span>
            {" "}delivers unlimited potential with{" "}
            <span className="bg-gradient-to-r from-teal-300 to-orange-300 bg-clip-text text-transparent font-medium">
              advanced analytics, custom branding,
            </span>
            {" "}and priority support
          </motion.p>
        </motion.div>
        
        <div className="grid lg:grid-cols-3 gap-8 max-w-7xl mx-auto">
          {/* Free Plan */}
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
          >
            <Card className="h-full p-8 bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-sm border border-gray-700/30">
              <div className="flex flex-col h-full">
                <div className="text-center mb-8">
                  <User className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-3xl font-bold text-white mb-2">Free</h3>
                  <div className="text-4xl font-bold text-gray-300 mb-4">$0<span className="text-lg text-gray-500">/month</span></div>
                  <p className="text-gray-400">Perfect for getting started</p>
                </div>
                
                <div className="flex-1">
                  <ul className="space-y-4 mb-8">
                    <li className="flex items-center gap-3">
                      <Check className="h-5 w-5 text-emerald-400 flex-shrink-0" />
                      <span className="font-medium text-gray-300">1 tip page</span>
                    </li>
                    <li className="flex items-center gap-3">
                      <Check className="h-5 w-5 text-emerald-400 flex-shrink-0" />
                      <span className="font-medium text-gray-300">Basic payment processing</span>
                    </li>
                    <li className="flex items-center gap-3">
                      <Check className="h-5 w-5 text-emerald-400 flex-shrink-0" />
                      <span className="font-medium text-gray-300">Mobile-optimized design</span>
                    </li>
                    <li className="flex items-center gap-3">
                      <Check className="h-5 w-5 text-emerald-400 flex-shrink-0" />
                      <span className="font-medium text-gray-300">Email support</span>
                    </li>
                    <li className="flex items-center gap-3 opacity-50">
                      <Shield className="h-5 w-5 text-gray-500 flex-shrink-0" />
                      <span className="font-medium text-gray-500 line-through">Tip heatmap insights</span>
                    </li>
                    <li className="flex items-center gap-3 opacity-50">
                      <Shield className="h-5 w-5 text-gray-500 flex-shrink-0" />
                      <span className="font-medium text-gray-500 line-through">Custom domains</span>
                    </li>
                  </ul>
                  <Button 
                    variant="outline"
                    className="w-full mt-auto border-gray-600 text-gray-300 hover:bg-gray-700 font-bold py-3 text-lg"
                    onClick={handleGetStarted}
                  >
                    Get Started Free
                  </Button>
                </div>
              </div>
            </Card>
          </motion.div>
          
          {/* Pro Plan */}
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="relative"
          >
            <div className="absolute -top-4 left-1/2 transform -translate-x-1/2 z-10">
              <Badge className="bg-gradient-to-r from-emerald-500 to-orange-500 text-white px-4 py-1 text-sm font-bold">
                MOST POPULAR
              </Badge>
            </div>
            <Card className="h-full p-8 bg-gradient-to-br from-emerald-600/20 via-teal-600/15 to-cyan-600/20 backdrop-blur-sm border border-emerald-400/30 shadow-2xl shadow-emerald-500/10">
              <div className="flex flex-col h-full">
                <div className="text-center mb-8">
                  <Crown className="h-12 w-12 text-emerald-400 mx-auto mb-4" />
                  <h3 className="text-3xl font-bold text-white mb-2">Pro</h3>
                  <div className="text-4xl font-bold bg-gradient-to-r from-emerald-400 to-orange-400 bg-clip-text text-transparent mb-4">
                    $4.99<span className="text-lg text-gray-400">/month</span>
                  </div>
                  <p className="text-gray-300">Everything you need to succeed</p>
                </div>
                
                <div className="flex-1">
                  <ul className="space-y-4 mb-8">
                    <li className="flex items-center gap-3">
                      <Check className="h-5 w-5 text-emerald-400 flex-shrink-0" />
                      <span className="font-medium text-gray-300">Unlimited tip pages</span>
                    </li>
                    <li className="flex items-center gap-3">
                      <Check className="h-5 w-5 text-emerald-400 flex-shrink-0" />
                      <span className="font-medium text-gray-300">Custom branding & colors</span>
                    </li>
                    <li className="flex items-center gap-3">
                      <Check className="h-5 w-5 text-emerald-400 flex-shrink-0" />
                      <span className="font-medium text-gray-300">Advanced analytics dashboard</span>
                    </li>
                    <li className="flex items-center gap-3">
                      <Check className="h-5 w-5 text-emerald-400 flex-shrink-0" />
                      <span className="font-medium text-gray-300">QR code customization</span>
                    </li>
                    <li className="flex items-center gap-3">
                      <Check className="h-5 w-5 text-emerald-400 flex-shrink-0" />
                      <span className="font-medium text-gray-300">Tip verification system</span>
                    </li>
                    <li className="flex items-center gap-3">
                      <Check className="h-5 w-5 text-emerald-400 flex-shrink-0" />
                      <span className="font-medium text-gray-300">Priority support</span>
                    </li>
                  </ul>
                  <Button 
                    className="w-full mt-auto bg-gradient-to-r from-emerald-600 to-orange-600 hover:from-emerald-700 hover:to-orange-700 text-white font-bold py-3 text-lg"
                    onClick={() => window.location.href = '/pricing'}
                  >
                    Upgrade to Pro
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </Button>
                </div>
              </div>
            </Card>
          </motion.div>
          
          {/* Pro Features Detail */}
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            <Card className="h-full p-6 bg-gradient-to-br from-emerald-500/10 via-teal-500/10 to-cyan-500/10 backdrop-blur-sm border border-emerald-400/20">
              <div className="h-full flex flex-col">
                <div className="text-center mb-6">
                  <h3 className="text-2xl font-bold text-white mb-2">Pro Features</h3>
                  <p className="text-gray-300 text-sm">Detailed breakdown of advanced capabilities</p>
                </div>
                
                <div className="space-y-5 flex-1">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-lg flex items-center justify-center flex-shrink-0">
                      <BarChart3 className="h-5 w-5 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-base font-bold text-white mb-1">Advanced Analytics</h4>
                      <p className="text-gray-300 text-sm leading-relaxed">Track detailed metrics including tip trends, peak hours, payment method preferences, and customer insights.</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 bg-gradient-to-r from-teal-500 to-cyan-500 rounded-lg flex items-center justify-center flex-shrink-0">
                      <Shield className="h-5 w-5 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-base font-bold text-white mb-1">Tip Verification</h4>
                      <p className="text-gray-300 text-sm leading-relaxed">Advanced verification system to help authenticate and manage tip transactions with confidence.</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-lg flex items-center justify-center flex-shrink-0">
                      <Sparkles className="h-5 w-5 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-base font-bold text-white mb-1">Custom Branding</h4>
                      <p className="text-gray-300 text-sm leading-relaxed">Personalize your tip pages with custom colors, logos, and branding to match your professional style.</p>
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          </motion.div>
        </div>
      </div>

      {/* Final CTA Section */}
      <div className="bg-gradient-to-b from-transparent via-emerald-900/10 to-teal-900/20 py-24">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.6 }}
          className="max-w-5xl mx-auto text-center px-6"
        >
          <Card className="p-12 md:p-16 bg-gradient-to-br from-emerald-600/15 via-teal-600/10 to-cyan-600/15 backdrop-blur-lg border border-emerald-400/20 shadow-2xl shadow-emerald-500/10 relative overflow-hidden">
            {/* Background decoration */}
            <div className="absolute inset-0 pointer-events-none">
              <motion.div
                className="absolute -top-10 -right-10 w-32 h-32 bg-gradient-to-r from-teal-400/20 to-emerald-400/20 rounded-full blur-2xl"
                animate={{
                  scale: [1, 1.2, 1],
                  opacity: [0.3, 0.6, 0.3]
                }}
                transition={{
                  duration: 4,
                  repeat: Infinity,
                  ease: "easeInOut"
                }}
              />
              <motion.div
                className="absolute -bottom-10 -left-10 w-40 h-40 bg-gradient-to-r from-orange-400/20 to-amber-400/20 rounded-full blur-2xl"
                animate={{
                  scale: [1, 0.8, 1],
                  opacity: [0.3, 0.5, 0.3]
                }}
                transition={{
                  duration: 5,
                  repeat: Infinity,
                  ease: "easeInOut"
                }}
              />
            </div>
            
            <motion.h2 
              className="text-4xl md:text-6xl lg:text-7xl font-bold mb-8 relative z-10"
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.8 }}
            >
              <span className="bg-gradient-to-r from-white to-gray-200 bg-clip-text text-transparent">
                Ready to Launch{" "}
              </span>
              <motion.span 
                className="bg-gradient-to-r from-emerald-400 via-teal-400 to-orange-500 bg-clip-text text-transparent"
                animate={{ 
                  backgroundPosition: ["0% 50%", "100% 50%", "0% 50%"],
                  scale: [1, 1.02, 1]
                }}
                transition={{ 
                  backgroundPosition: { duration: 5, repeat: Infinity, ease: "easeInOut" },
                  scale: { duration: 3, repeat: Infinity, ease: "easeInOut" }
                }}
                style={{ backgroundSize: "250% auto" }}
              >
                Your Success
              </motion.span>
              <span className="bg-gradient-to-r from-white to-gray-200 bg-clip-text text-transparent">
                ?
              </span>
            </motion.h2>
            
            <motion.p 
              className="text-xl md:text-2xl mb-12 max-w-4xl mx-auto leading-relaxed relative z-10"
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.8, delay: 0.2 }}
            >
              <span className="bg-gradient-to-r from-gray-200 via-cyan-200 to-purple-200 bg-clip-text text-transparent">
                Transform your service business with professional digital tipping technology trusted by modern service workers.
              </span>
            </motion.p>
            
            <motion.div 
              className="flex flex-col sm:flex-row gap-6 justify-center items-center mb-10 relative z-10"
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.8, delay: 0.4 }}
            >
              <motion.div
                whileHover={{ 
                  scale: 1.05,
                  y: -2
                }}
                whileTap={{ scale: 0.95 }}
              >
                <Button 
                  size="lg"
                  className="px-10 py-4 text-xl font-bold bg-gradient-to-r from-emerald-500 via-teal-500 to-orange-500 hover:from-emerald-600 hover:via-teal-600 hover:to-orange-600 text-white border-0 shadow-2xl relative overflow-hidden"
                  onClick={handleGetStarted}
                >
                  <span className="relative z-10 flex items-center gap-3">
                    Start Free Account
                    <motion.div
                      whileHover={{ x: 3, scale: 1.1 }}
                      transition={{ duration: 0.2 }}
                    >
                      <ArrowRight className="h-5 w-5" />
                    </motion.div>
                  </span>
                  {/* Shimmer effect */}
                  <motion.div
                    className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
                    animate={{
                      x: ["-100%", "100%"]
                    }}
                    transition={{
                      duration: 2,
                      repeat: Infinity,
                      ease: "linear"
                    }}
                    style={{ 
                      background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent)"
                    }}
                  />
                </Button>
              </motion.div>
              
              <motion.div
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <Button 
                  variant="outline"
                  size="lg"
                  className="px-10 py-4 text-xl font-semibold border-2 border-emerald-400/30 text-emerald-200 hover:bg-emerald-500/10 hover:border-emerald-400/50 backdrop-blur-sm"
                  onClick={() => window.location.href = '/pricing'}
                >
                  <span className="bg-gradient-to-r from-emerald-200 to-teal-200 bg-clip-text text-transparent">
                    View Pro Plans
                  </span>
                </Button>
              </motion.div>
            </motion.div>
            
            <motion.div 
              className="flex flex-wrap justify-center items-center gap-6 text-gray-300 text-base relative z-10"
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.8, delay: 0.6 }}
            >
              <div className="flex items-center gap-2">
                <Check className="h-5 w-5 text-green-400" />
                <span>Free plan available</span>
              </div>
              <div className="flex items-center gap-2">
                <Check className="h-5 w-5 text-green-400" />
                <span>No credit card required</span>
              </div>
              <div className="flex items-center gap-2">
                <Check className="h-5 w-5 text-green-400" />
                <span>Quick 2-minute setup</span>
              </div>
            </motion.div>
          </Card>
        </motion.div>
      </div>
    </div>
    </div>
  );
}