import bcrypt from 'bcrypt';
import session from 'express-session';
import MemoryStore from 'memorystore';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import type { Express, RequestHandler } from 'express';
import { storage } from './storage';

// Session configuration with proper multi-user isolation
export function getSession() {
  const sessionTtl = 7 * 24 * 60 * 60 * 1000; // 1 week
  const memoryStore = MemoryStore(session);
  
  return session({
    secret: process.env.SESSION_SECRET || 'gratitude-dev-secret-key-change-in-production',
    store: new memoryStore({
      checkPeriod: sessionTtl,
    }),
    resave: false,
    saveUninitialized: false,
    rolling: true, // Refresh session on each request
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: sessionTtl,
      sameSite: 'lax',
      domain: undefined, // Don't set domain for localhost
    },
    name: 'gratitude.session', // Unique session name
    genid: () => {
      // Generate unique session IDs for proper isolation
      return crypto.randomBytes(16).toString('hex');
    },
  });
}

// Setup authentication middleware
export function setupAuth(app: Express) {
  app.set('trust proxy', 1);
  app.use(getSession());
  
  // Enable CORS for session cookies with enhanced origin handling
  app.use((req, res, next) => {
    res.header('Access-Control-Allow-Credentials', 'true');
    // Always allow localhost for development
    const origin = req.headers.origin || req.headers.host || 'http://localhost:5000';
    if (origin.includes('localhost') || origin.includes('127.0.0.1')) {
      res.header('Access-Control-Allow-Origin', origin);
    } else {
      res.header('Access-Control-Allow-Origin', 'http://localhost:5000');
    }
    res.header('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Content-Type,Authorization,Cookie');
    if (req.method === 'OPTIONS') {
      res.sendStatus(200);
    } else {
      next();
    }
  });
  
  // Apply getCurrentUser middleware globally for proper session isolation
  app.use(getCurrentUser);
}

// Hash password
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

// Verify password
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

// JWT token management
const JWT_SECRET = process.env.JWT_SECRET || 'tipvault-jwt-secret';

export function generateToken(userId: string): string {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: '7d' });
}

export function verifyToken(token: string): { userId: string } | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { userId: string };
    return decoded;
  } catch (error) {
    return null;
  }
}

// Authentication middleware with token fallback
export const isAuthenticated: RequestHandler = (req, res, next) => {
  // First try session-based auth
  if (req.session && req.session.userId) {
    return next();
  }
  
  // Try token from cookie
  const tokenFromCookie = req.cookies['gratitude-token'];
  if (tokenFromCookie) {
    const decoded = verifyToken(tokenFromCookie);
    if (decoded) {
      (req as any).userId = decoded.userId;
      return next();
    }
  }
  
  // Fall back to token-based auth from header
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7);
    const decoded = verifyToken(token);
    if (decoded) {
      (req as any).userId = decoded.userId;
      return next();
    }
  }
  
  res.status(401).json({ error: 'Authentication required' });
};

// Get current user with proper multi-user session isolation
export const getCurrentUser: RequestHandler = async (req, res, next) => {
  try {
    // Skip auth middleware for public tip attempt endpoints
    if (req.path === '/api/tips/attempt') {
      return next();
    }

    let userId: string | undefined;
    let token: string | null = null;
    
    // Try session first (better for multi-user support)
    if (req.session && req.session.userId) {
      userId = req.session.userId;
      console.log('User ID from session:', userId);
    } else {
      // Try token from Authorization header first
      const authHeader = req.headers.authorization;
      if (authHeader && authHeader.startsWith('Bearer ')) {
        token = authHeader.substring(7);
      }
      
      // Fallback to cookie token
      if (!token && req.cookies && req.cookies['gratitude-token']) {
        token = req.cookies['gratitude-token'];
        
        // Validate token format
        if (!token || token === '' || token === 'null' || token === 'undefined') {
          return next();
        }
      }

      if (token) {
        const decoded = verifyToken(token);
        if (decoded) {
          userId = decoded.userId;
          console.log('User ID from token:', userId);
        }
      }
    }
    
    if (userId) {
      try {
        const { storage } = await import('./storage');
        const user = await storage.getUser(userId);
        if (user) {
          req.user = user;
          req.userId = userId;
          console.log('User authenticated:', user.email);
        }
      } catch (error) {
        console.error('Error loading user:', error);
      }
    }
  } catch (error) {
    console.error('Auth middleware error:', error);
  }
  
  next();
};

// Types for session
declare module 'express-session' {
  interface SessionData {
    userId: string;
    email?: string;
  }
}

declare global {
  namespace Express {
    interface Request {
      user?: any;
      userId?: string;
    }
  }
}