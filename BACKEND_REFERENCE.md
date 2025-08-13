# Backend Technical Reference Guide

## 🏗️ Core Architecture Map

### **Database Schema (PostgreSQL)**
```typescript
// Primary Tables
users: { id, email, name, plan, stripeCustomerId, subscriptionStatus }
profiles: { id, userId, handle, firstName, lastName, workplace, paymentMethods }
tips: { id, profileId, amount, paymentMethod, status, verificationStatus, timestamps, analytics }
qrCodes: { id, userId, profileId, size, preset, url, isActive }
qrScans: { id, profileId, sessionId, convertedToTip, tipId }
```

### **Authentication Flow**
```typescript
// Session Management
req.user: User | undefined  // Populated by isAuthenticated middleware
sessionStore: MemoryStore   // express-session with cookie-based auth
tokenBlacklist: Set<string> // Secure logout with token invalidation

// Route Protection
isAuthenticated: (req, res, next) => middleware
getCurrentUser: (req, res, callback) => User | 401
```

### **Storage Interface (MemoryStorage)**
```typescript
// Core Operations
createUser(userData) → User
getProfile(userId) → Profile | undefined
createTip(tipData) → Tip  // Enhanced with analytics
getTipsByProfile(profileId) → Tip[]
updateTipVerification(tipId, status, notes) → void
recalculateProfileAnalytics(profileId) → void
```

---

## 🎯 Key API Endpoints

### **Authentication Routes**
```typescript
POST /api/auth/signup     // User registration
POST /api/auth/login      // Session login
POST /api/auth/logout     // Token blacklist + session destroy
GET  /api/auth/user       // Current user data
```

### **Testing Routes**
```typescript
POST /api/test/upgrade-pro    // Test Pro tier upgrade (password protected)
POST /api/test/downgrade-free // Test Free tier downgrade (password protected)
```

### **Profile Management**
```typescript
GET    /api/profile           // Get user profile
POST   /api/profile           // Create profile
PUT    /api/profile           // Update profile
POST   /api/profile/avatar    // Upload avatar (multipart)
```

### **Tip Processing**
```typescript
POST /api/tips                // Create new tip
GET  /api/tips/profile/:id    // Get tips for profile
PUT  /api/tips/:id/verify     // Update verification status
PUT  /api/tips/:id/approve    // Approve tip
DELETE /api/tips/:id          // Delete tip
```

### **Analytics & Insights**
```typescript
GET /api/analytics            // Comprehensive dashboard data
GET /api/tips/stats/:profileId // Tip statistics (verified+approved only)
```

---

## 📊 Analytics System Architecture

### **Timestamp Tracking**
```typescript
// Enhanced Tip Timestamps
createdAt: Date              // Tip record creation
tipReceivedAt: Date          // Customer submission time
sessionStartedAt: Date       // First page visit
paymentProcessedAt: Date     // Payment completion
approvedAt: Date             // Manual approval time
verifiedAt: Date             // Verification completion
```

### **Analytics Sharding Keys**
```typescript
// Smart Data Classification
analyticsShardKey: string    // "2025-08-12_abc123_venmo"
geolocation: string          // "SF-BAY" | "NYC" | "unknown"
deviceType: string           // "mobile" | "tablet" | "desktop"
referralSource: string       // "qr" | "link" | "direct" | "social"
customerSegment: string      // "new" | "returning" | "vip"
seasonalTag: string          // "weekend" | "rush_hour" | "holiday_season"
```

### **Verification & Approval Logic**
```typescript
// Tip Status Flow
status: "pending" → "completed" → "approved" | "deleted"
verificationStatus: "pending" → "verified" | "disputed" | "not_received"

// Earnings Calculation Rule
earningsFilter = tip.status === "approved" && tip.verificationStatus === "verified"
```

---

## 🔧 Critical Business Logic

### **Payment Method Handling**
```typescript
// Supported Methods
paymentMethods: ["venmo", "cashapp", "zelle", "stripe"]

// Profile Payment Setup (No Pro Restrictions)
venmoHandle: string | null
cashappHandle: string | null  
zelleEmail: string | null
// All accessible to free users
```

### **QR Code System**
```typescript
// Generation Logic
size: number                 // Free: max 256px, Pro: up to 1024px
preset: string               // "digitalShare" | "modern" | "classic"
url: string                  // "${host}/u/${handle}?from=qr"

// Tracking Integration
sessionId → qrScan → tip → conversion analytics
```

### **User Entitlements**
```typescript
// Plan-Based Features
free: { qrSize: 256, paymentMethods: "unlimited", customization: false }
pro: { qrSize: 1024, paymentMethods: "unlimited", customization: true }

// No Feature Restrictions on Core Functionality
// Pro only adds advanced QR customization + analytics dashboard
```

---

## 🛡️ Security & Validation

### **Input Sanitization**
```typescript
// Zod Validation Schemas
insertUser: email, name validation
insertProfile: handle uniqueness, required fields
insertTip: amount validation, payment method enum
```

### **Session Security**
```typescript
// Cookie Configuration
httpOnly: true              // XSS protection
secure: NODE_ENV === "production"
sameSite: "lax"            // CSRF protection
maxAge: 24 hours           // Session expiration
```

### **Data Privacy**
```typescript
// Sensitive Data Handling
ipHash: hashed IP addresses for analytics
sessionId: temporary tracking only
customerEmail: optional, never required
```

---

## ⚡ Performance Optimizations

### **Memory Storage Efficiency**
```typescript
// In-Memory Maps
users: Map<string, User>
profiles: Map<string, Profile>  
tips: Map<string, Tip>
qrCodes: Map<string, QrCode>
qrScans: Map<string, QrScan>
profileAnalytics: Map<string, AnalyticsData> // Cached calculations
```

### **Real-Time Updates**
```typescript
// Analytics Recalculation Triggers
createTip() → updateAnalyticsForTip() → recalculateProfileAnalytics()
approveTip() → recalculateProfileAnalytics()
updateTipVerification() → recalculateProfileAnalytics()
```

### **Database Migration Strategy**
```typescript
// Schema Updates
npm run db:push              // Push schema changes
drizzle-kit: automatic migrations
// Never manual SQL - always use ORM
```

---

## 🎨 Frontend Integration Points

### **React Query Cache Keys**
```typescript
// Standardized Query Keys
["/api/profile"]             // User profile data
["/api/analytics"]           // Dashboard analytics
["/api/tips", profileId]     // Profile-specific tips
["/api/qr/codes"]           // QR code list
```

### **Authentication State**
```typescript
// User Context
useQuery({ queryKey: ["/api/auth/user"] }) // Current user
isAuthenticated: boolean     // Login status
user: User | null           // User data or null
```

### **Real-Time Features**
```typescript
// Live Updates (Future Enhancement)
WebSocket: tip notifications
Server-Sent Events: analytics updates
Optimistic UI: instant feedback
```

---

## 🚨 Error Handling Patterns

### **Standard Error Responses**
```typescript
// Authentication Errors
401: { error: "Authentication required" }
401: { error: "Not authenticated" }

// Validation Errors  
400: { error: "Invalid input data" }
404: { error: "Resource not found" }
500: { error: "Internal server error" }
```

### **Graceful Degradation**
```typescript
// Analytics Failures
analytics.catch(() => emptyAnalytics()) // Never block UI
parseFloat(amount) || 0                 // Safe number conversion
tip.verificationStatus || "pending"     // Default fallbacks
```

---

## 📝 Development Guidelines

### **Code Organization**
```
server/
├── index.ts          // Express app setup
├── routes.ts         // All API endpoints  
├── storage.ts        // MemoryStorage implementation
└── middleware.ts     // Authentication & validation

shared/
└── schema.ts         // Drizzle schemas & types
```

### **Type Safety Rules**
```typescript
// Always Use Exact Types
InsertUser, InsertProfile, InsertTip    // For creation
User, Profile, Tip                     // For retrieval
Partial<Profile>                       // For updates

// Avoid 'any' - Use Proper Typing
(req as AuthenticatedRequest)          // Type assertions when needed
```

### **Testing Data Strategy**
```typescript
// Clean Development Environment
resetAllData()                         // Clear all test data
authenticateTestUser()                 // Fresh user session
createSampleTip()                     // Verified analytics flow
```

---

*Last Updated: August 12, 2025*  
*Purpose: Streamlined backend development without token overflow*