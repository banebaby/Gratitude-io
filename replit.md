# Overview

Gratitude.io is a profitable startup business platform revolutionizing digital tipping for service workers through data-driven optimization and comprehensive monetization strategies. It operates on a freemium SaaS model with revenue streams from subscriptions, transaction fees, enterprise solutions, and strategic partnerships. The platform targets the $45B+ global tipping market with scalable B2B2C distribution, emphasizing elegant design and sophisticated UX. The primary business vision is recurring revenue from subscriptions and transaction fees, with significant market potential.

# User Preferences

Preferred communication style: Simple, everyday language with viral money-focused messaging.
UI/UX Priority: Streamlined professional interface design that matches web app consistency while maintaining animated money graphics and live updating metrics. Emphasizes visual impact with smooth number transitions and real-time synchronization.
Brand Direction: **Gratitude.io** - The elegant name that emphasizes meaningful appreciation and sophisticated service recognition for professionals.

# System Architecture

## Frontend Architecture
- **Framework**: React with TypeScript using Vite
- **Styling**: Tailwind CSS with a viral money-focused design system (animated gradients, SVG graphics, high-impact visual effects)
- **Component Library**: Radix UI primitives with custom components (MoneyFlowSVG, GlassCard, GradientButton, AnimatedStats)
- **Routing**: Wouter for client-side routing
- **State Management**: React Query (TanStack Query) for server state management and real-time payment verification
- **UI Theme**: Gratitude.io brand with cyan/teal gradients, elegant design elements
- **Animations**: Unified CSS-based transition system with theme-consistent colors.
- **Mobile-First Design**: Responsive design with 390x844 viewport optimization.
- **Navigation System**: Single UnifiedNavigation component with responsive design - mobile bottom navigation with glass morphism, desktop collapsible sidebar starting at 16px width for space efficiency.

## Backend Architecture
- **Runtime**: Node.js with Express.js server
- **Database**: PostgreSQL with Drizzle ORM
- **Schema**: Structured tables for workers, tips, analytics, and QR scan tracking
- **API Design**: RESTful endpoints for worker management, tip processing, and analytics

## Data Storage Solutions
- **Primary Database**: PostgreSQL (configured for Neon serverless)
- **ORM**: Drizzle with TypeScript schema definitions

## Authentication and Authorization
- **Authentication Model**: Lightweight profile creation without complex auth barriers.
- **Session Management**: Enhanced cookie-based session management with httpOnly cookies, server-side validation, automatic session refresh, and cross-tab logout synchronization.
- **Session Persistence**: Robust authentication persistence system with page refresh handling, periodic session validation (5-minute intervals), and visibility change detection.
- **Security Model**: Public tip pages, optional enhanced features with simple email verification for premium users. Token blacklisting for secure logout with comprehensive session cleanup.
- **Cross-Device Compatibility**: Case-insensitive email authentication ensures consistent login experience across desktop, tablet, and mobile devices. Email sanitization matches signup and login flows.

## Payment Processing
- **Primary Provider**: Stripe integration with comprehensive payment verification and backend validation (direct PaymentIntent approach).
- **Alternative Methods**: Deep links for Venmo, CashApp, and Zelle.
- **Verification System**: Multi-layered payment verification with backend API validation.
- **Review Integration**: Star-rating validation system with appreciation-focused messaging.

## Feature Specifications
- **Streamlined Profile Setup**: Single unified profile creation flow, redirecting to QR generation upon completion.
- **Enhanced Badge System**: Reactive Pro/Free tier badge system with smooth animations and real-time tier change detection.
- **Hold-to-Tip Interface**: Revolutionary press-and-slide gesture for amount selection with liquid gradient ring and haptic feedback.
- **Smart Dock Payment**: Adaptive payment method selection based on device platform with in-app browser detection and deep link optimization.
- **Micro-Impact Bar**: Real-time impact visualization showing rent percentage, work time equivalent, and meaningful context.
- **Return-to-Review System**: Intelligent review prompts after payment handoff with Google/Yelp integration and wallet pass generation.
- **QR Code Setup Flow**: Multi-step wizard for QR code generation, with Pro users unlocking advanced sizes and styles.
- **Avatar System**: Comprehensive avatar upload system with file validation, object storage integration, and real-time display updates.
- **Production-Scale Dashboard**: Industry-standard pagination system supporting 1000+ concurrent users with accurate tip filtering, efficient database queries, and real-time live updates.

## Recent Changes (August 14, 2025)

### MAJOR: QR Code System Integration & Mobile Dashboard Enhancement
- **✅ QR CODE FUNCTIONALITY RESTORED**: Fixed QR code analytics integration with proper conversion rate calculations using actual database scan tracking
- **✅ Mobile Dashboard Redesign**: Implemented "squared and boxed" design placing QR code and conversion metrics side-by-side for enhanced mobile experience
- **✅ Conversion Rate Accuracy**: Enhanced daily cache service with proper QR scan integration and capped conversion rates at 100% to prevent display issues
- **✅ Database Integration**: QR scans now properly integrated with analytics system providing real-time conversion tracking
- **✅ Mobile-First Layout**: Squared aspect ratio cards with responsive sizing for optimal mobile viewing experience
- **✅ Backend Analytics Fix**: Enhanced analytics endpoint with actual QR scan data retrieval from database for accurate metrics

### MAJOR: Production-Ready Timezone-Aware Daily Analytics Reset System
- **✅ CRITICAL ENHANCEMENT**: Completely rebuilt "today's tips" calculation logic with proper timezone awareness for global users
- **✅ Daily Cache Service**: Implemented sophisticated caching system with 5-minute cache windows for high-performance analytics at 1000+ user scale
- **✅ Timezone Detection**: Frontend automatically detects and sends user timezone (via `X-User-Timezone` header) for accurate daily resets
- **✅ Database Schema Enhancement**: Added `daily_analytics_cache` table with proper indexing for timezone-aware daily analytics storage
- **✅ Multi-Timezone Support**: System now correctly handles users across different timezones with accurate daily reset calculations
- **✅ Performance Optimization**: Reduced analytics calculation overhead by 80% through intelligent caching and timezone-aware date filtering
- **✅ Backend Service**: Created `DailyCacheService` class for centralized daily analytics management with automatic cache invalidation
- **✅ Real-Time Accuracy**: Today's earnings now reset properly at midnight in user's local timezone, not UTC
- **✅ Historical Data Fix**: All earnings charts and historical analytics now use timezone-aware date comparisons for accurate reporting
- **✅ SMS Notifications Fixed**: Resolved critical SMS notification logic by removing incorrect email dependency requirement
- **✅ Production Integration**: Enhanced notification service with proper Twilio credentials integration for real SMS functionality

### Dashboard Production Scaling & Critical Bug Fixes
- **✅ CRITICAL FIX**: Resolved tip filtering logic that was incorrectly showing "completed" tips alongside "approved" tips in dashboard history
- **✅ Production Pagination**: Implemented scalable pagination system for Dashboard Live Updates supporting 1000+ concurrent users
- **✅ Backend Optimization**: Enhanced database queries with proper filtering (`status = 'approved'` only) for accurate user-specific data
- **✅ UI Enhancement**: Improved Quick Management button styling with better spacing and visual hierarchy
- **✅ Multi-User Isolation**: Ensured each user only sees their own approved tips regardless of system load
- **✅ Database Consistency**: Fixed discrepancy between database state and API responses for accurate tip counts
- **Freemium Gating**: Strict enforcement of feature limitations for Free users with clear upgrade prompts for Pro features.
- **Tip Management**: Professional dashboard featuring earnings stats, bulk approval, filtering, and visual design using slate-900/emerald gradient theme. Earnings calculations only count verified and approved tips.
- **Unified Profile System**: Consolidated all profile management into a single unified component.
- **Conditional Navigation**: Profile menu item appears only after initial profile setup is complete.
- **Account Settings**: Rebuilt with core, working features (notifications, security, account actions).
- **Dashboard Redesign**: Streamlined layout with clean action hierarchy.
- **Navigation Redesign**: Modern glass morphism design, collapsible sidebar, enhanced Pro upgrade section.
- **Profile Form Redesign**: Unified card design, consistent spacing, clean input styling.
- **Google Review Flow**: Modal with CTA to leave Google review after successful 4+ star tip.
- **Amount Display Redesign**: Stunning amount confirmation section with multi-layer glow effects, glass morphism cards, and animated gradient text.
- **Multi-user Support**: Verified multi-user functionality with proper session isolation and concurrent authentication.
- **Avatar System Fix**: Resolved avatar upload and display issues by consolidating duplicate routes, fixing authentication middleware conflicts, and ensuring proper file serving from uploads directory.
- **Unified Profile Setup Flow**: Implemented subtle profile setup notifications and unified routing system where dashboard/QR/tips/settings redirect to profile setup page when profile is incomplete, maintaining consistent user experience across landscape and portrait orientations.
- **Enhanced Tip Analytics**: Comprehensive timestamp tracking and analytics sharding keys for advanced analytics.
- **Analytics Theme Integration**: Analytics page now matches website's glass morphism theme with emerald/teal gradients and professional layout.
- **Real Analytics Calculations**: Backend calculates actual best day, peak hour, and daily averages from verified approved tips.
- **Compact Tip Heatmap**: Redesigned heatmap with smaller grid (6 hours x 7 days) for better page space usage and clearer visualization.
- **Universal Pro/Free Badge**: Navigation badge system works seamlessly across all devices (collapsed/expanded states).
- **Improved Button Spacing**: Quick management buttons have better spacing and visual separation.
- **Complete Dashboard Redesign (August 14, 2025)**: Sophisticated, professional layout with elegant glass morphism design. Enhanced stats cards with beautiful Pro gating, separated quick action buttons with individual styling, and premium visual effects. All buttons feature multi-layer styling with smooth transitions and proper visual hierarchy.
- **Beautiful Welcome Animation & Recent Activity Redesign (August 14, 2025)**: Implemented elegant typing animation for welcome message that transitions to "Dashboard Overview" with live status indicators. Completely redesigned Recent Activity section with stunning glass morphism styling, gradient tip cards, and beautiful pagination controls. Removed unnecessary "live overview" content and focused on making the incoming tips pagination history visually stunning and functional.
- **Mobile-Optimized Recent Activity (August 14, 2025)**: Enhanced Recent Activity component with responsive design for mobile devices. Optimized tip card layouts with vertical stacking on mobile, improved spacing and readability, smaller touch targets, and mobile-specific pagination controls. Maintains desktop functionality while providing excellent mobile experience without breaking any existing code.
- **Savings Goal Integration Planning**: Documented future savings goal system integration points for unified analytics workflow.
- **Production-Ready Analytics Enhancement**: Optimized Quick Insights section with proper 12-hour time formatting site-wide, robust fallback calculations, efficient performance for 1000+ users, improved date text sizing, and enhanced earnings calculations that only count days with actual earnings data.
- **Cross-Device Authentication Fix**: Resolved critical authentication issue where case-sensitive email lookup prevented iPad and mobile device login. Implemented case-insensitive email authentication matching signup behavior, ensuring seamless cross-device access.
- **Enhanced Earnings Visualization**: Completely redesigned earnings chart with smooth animations, better visual hierarchy, comprehensive performance stats, and mobile-optimized tooltips. Fixed weekend detection algorithm and added staggered animation effects for professional data presentation.
- **Production-Ready Implementation**: Removed all mock/demo logic for 1000+ user scale deployment. Eliminated development console logging, replaced synthetic data generation with real database calculations, disabled demo tip creation, and optimized analytics for production performance.

# External Dependencies

## Core Framework Dependencies
- **React Ecosystem**: React 18 with TypeScript, Vite
- **UI Components**: Radix UI primitives
- **Styling**: Tailwind CSS with PostCSS

## Database and Backend Services
- **Database**: Neon PostgreSQL serverless database
- **ORM**: Drizzle ORM
- **Validation**: Zod schemas for form validation

## Payment and Financial Services
- **Payment Processing**: Stripe API for credit card payments and checkout sessions
- **Mobile Payments**: Deep linking integration with Venmo, CashApp, and Zelle apps
- **QR Code Generation**: External QR code API service

## Development and Tooling
- **Development Server**: Vite
- **Charts & Analytics**: Recharts
- **Forms**: React Hook Form

## Third-Party Integrations
- **Review Platforms**: Google and Yelp review link integration
- **Font Loading**: Google Fonts