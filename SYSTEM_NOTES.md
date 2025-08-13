# Gratitude.io System Architecture & Component Index

## Core System Overview
**Gratitude.io** - Professional tip management platform with freemium SaaS model, PostgreSQL data persistence, and sophisticated UI/UX design.

---

## 📁 Directory Structure & Key Files

### Frontend Architecture (`client/src/`)
```
├── components/
│   ├── Navigation.tsx          # Glass morphism sidebar with collapsible Pro upgrade section
│   ├── ui/                     # Radix UI primitives (form, button, card, etc.)
│   └── RecentActivity.tsx      # Dashboard recent tips display component
├── pages/
│   ├── landing.tsx             # Professional landing page with logo, gradients, CTA
│   ├── auth/                   # Login/signup with session management
│   ├── dashboard.tsx           # Main dashboard with stats, quick actions
│   ├── profile.tsx             # Unified profile creation/management (GoogleMaps/Yelp integration)
│   ├── tip-management.tsx      # Earnings center with approval workflow
│   ├── qr-links.tsx           # QR code generation and management
│   ├── account-settings.tsx    # Core account settings (notifications, security)
│   └── tip-collection.tsx      # Public tip collection page (/u/:handle)
├── lib/
│   ├── queryClient.ts         # TanStack Query setup with apiRequest function
│   └── utils.ts              # Utility functions and class merging
└── index.css                 # Tailwind CSS with glass morphism, responsive utilities
```

### Backend Architecture (`server/`)
```
├── index.ts                   # Express server with session middleware initialization
├── auth.ts                    # Authentication middleware with token blacklisting
├── routes.ts                  # RESTful API endpoints for all features
├── storage.ts                 # Database interface with Drizzle ORM
└── vite.ts                    # Vite development server integration
```

### Database Schema (`shared/schema.ts`)
```
├── users                      # User accounts with email/password
├── profiles                   # Worker profiles with business info, payment methods
├── tips                       # Tip transactions with status, ratings, verification
├── qr_codes                   # Generated QR codes with customization options
└── qr_scans                   # QR scan tracking for analytics
```

---

## 🔐 Authentication & Session Management

### Session Flow
1. **Login/Signup** → JWT token + httpOnly session cookie
2. **Authentication Check** → `authMiddleware` validates token + session
3. **Logout** → Token blacklisting + session destruction + cookie clearing
4. **Multi-user Support** → Isolated sessions per user account

### Security Features
- **Token Blacklisting**: Secure logout with token invalidation
- **Session Isolation**: Individual user data protection
- **HttpOnly Cookies**: XSS protection for session management
- **Express Session**: Proper session initialization and management

---

## 💳 Payment & Tip Processing

### Payment Methods
- **Primary**: Stripe integration with PaymentIntent verification
- **Alternative**: Deep links for Venmo, CashApp, Zelle
- **Verification**: Multi-layered payment validation with backend confirmation

### Tip Management Workflow
1. **Collection**: Public tip page with amount selection and payment
2. **Verification**: Backend payment confirmation and tip status update
3. **Approval**: Manual approval workflow in tip management dashboard
4. **Analytics**: Real-time earnings calculation and display

### Review Integration
- **Google Reviews**: Automatic Maps link conversion + post-tip review prompts
- **Yelp Integration**: URL conversion and review link processing
- **Rating System**: Star ratings with appreciation-focused messaging

---

## 🎨 UI/UX Design System

### Design Principles
- **Glass Morphism**: Elegant glass effects with backdrop blur
- **Professional Gradients**: Emerald/teal/cyan color scheme
- **Mobile-First**: Responsive design with unified mobile/desktop layouts
- **No Loading Animations**: Clean blur overlays instead of spinners

### Key Components
- **GlassCard**: Consistent glass morphism design pattern
- **AnimatedCurrency**: Smooth number transitions for earnings
- **GradientButton**: Professional gradient button styling
- **Navigation**: Collapsible sidebar with Pro upgrade section

### Responsive Layout
- **Desktop**: max-w-4xl containers, p-4 md:p-5 card padding, 64-unit sidebar
- **Mobile**: Floating glass navigation, optimized touch targets
- **Unified Spacing**: gap-3 md:gap-4 pattern throughout interface

---

## 📊 Data Management & State

### Database Operations
- **ORM**: Drizzle with TypeScript schema definitions
- **Migrations**: `npm run db:push` for schema updates
- **Multi-user**: Proper session isolation and concurrent support

### State Management
- **React Query**: Server state management with cache invalidation
- **Form Handling**: React Hook Form with Zod validation
- **Real-time Updates**: Query invalidation after mutations

---

## 🚀 Deployment & Configuration

### Environment Setup
- **Database**: PostgreSQL with Neon serverless configuration
- **Secrets**: Stripe keys, database credentials, JWT secrets
- **Development**: Vite dev server with Express backend integration

### Workflow Management
- **Start Command**: `npm run dev` (Express + Vite)
- **Port Configuration**: Single port serving both frontend/backend
- **Hot Reload**: Automatic restart on file changes

---

## 🔧 Feature Specifications

### Core Features
1. **Profile Management**: Unified creation flow with business info, avatar upload
2. **QR Code Generation**: Multi-step wizard with size/style customization
3. **Tip Collection**: Public pages with payment processing and verification
4. **Earnings Dashboard**: Real-time stats with approval workflow
5. **Review Integration**: Google/Yelp integration with automatic prompts

### Pro Features (Freemium Gating)
- **Advanced QR Sizes**: Multiple size options for Pro users
- **Analytics Access**: Detailed conversion and scan tracking
- **Multiple Payment Methods**: Unlimited payment options for Pro users
- **Premium Support**: Enhanced customer support access

---

## 🐛 Common Issues & Solutions

### Authentication Problems
- **Session Issues**: Check express-session middleware initialization
- **Token Blacklisting**: Verify logout token invalidation
- **Cookie Management**: Ensure httpOnly cookie configuration

### Database Errors
- **Foreign Key Constraints**: Handle deletion order (qr_scans → tips → profiles → users)
- **Type Conversion**: Use parseFloat() with null safety for calculations
- **Migration Issues**: Use `npm run db:push` instead of manual SQL

### UI/UX Issues
- **Layout Consistency**: Maintain p-4 md:p-5 padding pattern
- **Responsive Design**: Use max-w-4xl for consistent content width
- **Glass Effects**: Ensure backdrop-blur-xl for proper glass morphism

---

## 📝 Development Guidelines

### Code Standards
- **TypeScript**: Strict typing throughout codebase
- **Component Structure**: Single file for related components
- **CSS Classes**: Tailwind utility-first with custom glass effects
- **API Design**: RESTful endpoints with proper error handling

### Performance Optimizations
- **Query Caching**: Aggressive React Query caching with proper invalidation
- **Image Optimization**: Compressed avatars and optimized asset loading
- **Bundle Size**: Tree-shaking and code splitting for optimal loading

---

## 🔄 Recent Changes (August 12, 2025)
- **Mobile/Desktop Consistency**: Unified responsive design with smaller desktop layout
- **Authentication Overhaul**: Fixed session management with token blacklisting
- **Multi-user Support**: Enhanced concurrent user authentication
- **Tip Calculation Fix**: Robust number conversion with null safety
- **Layout Optimization**: Consistent card padding and responsive spacing
- **Data Reset**: Cleared all test data for clean end-to-end testing
- **Tip Verification Logic**: Fixed earnings calculations to only count verified+approved tips in dashboard stats
- **System Documentation**: Created comprehensive component index and architecture notes
- **Backend Reference Guide**: Created BACKEND_REFERENCE.md with streamlined technical specifications, API endpoints, analytics architecture, and development guidelines for efficient code navigation

---

*Last Updated: August 12, 2025*
*System Status: Fully operational with multi-user database support*