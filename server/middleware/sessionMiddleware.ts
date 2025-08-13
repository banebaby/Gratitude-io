import type { Request, Response, NextFunction } from 'express';

// Extend Express Request type
declare global {
  namespace Express {
    interface Request {
      user?: any;
    }
  }
}

// Enhanced session validation middleware
export function validateSession(req: any, res: Response, next: NextFunction) {
  // Check if user is in session
  if (req.session?.userId) {
    // Add user context for debugging
    console.log(`User ID from session: ${req.session.userId}`);
    next();
  } else {
    // Clear any invalid session data
    if (req.session) {
      req.session.destroy((err: any) => {
        if (err) {
          console.error('Session destruction error:', err);
        }
      });
    }
    res.status(401).json({ error: 'Not authenticated' });
  }
}

// Session cleanup middleware
export function cleanupExpiredSessions(req: any, res: Response, next: NextFunction) {
  // Auto-cleanup on each request
  if (req.session && req.session.cookie.expires && req.session.cookie.expires < new Date()) {
    req.session.destroy((err: any) => {
      if (err) {
        console.error('Expired session cleanup error:', err);
      }
    });
  }
  next();
}

// Enhanced authentication middleware with better error handling
export function requireAuth(req: any, res: Response, next: NextFunction) {
  if (!req.session?.userId) {
    return res.status(401).json({ 
      error: 'Authentication required',
      code: 'AUTH_REQUIRED'
    });
  }
  
  console.log(`User authenticated: ${req.session.email || req.session.userId}`);
  next();
}

// Session refresh middleware for long-lived sessions
export function refreshSession(req: any, res: Response, next: NextFunction) {
  if (req.session?.userId) {
    // Refresh session expiry on activity
    req.session.touch();
  }
  next();
}