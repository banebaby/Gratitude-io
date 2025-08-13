// Unified API types and patterns for consistent client-server communication
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// Standard API error responses
export interface ApiError {
  error: string;
  message?: string;
  code?: string;
  details?: string[];
}

// Authentication responses
export interface AuthResponse extends ApiResponse {
  token?: string;
  user?: any;
  needsProfileSetup?: boolean;
}

// Payment processing responses
export interface PaymentResponse extends ApiResponse {
  clientSecret?: string;
  paymentIntentId?: string;
  subscriptionId?: string;
}

// File upload responses
export interface UploadResponse extends ApiResponse {
  uploadURL?: string;
  objectPath?: string;
}

// Standard HTTP status codes for consistent API responses
export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  INTERNAL_SERVER_ERROR: 500,
  SERVICE_UNAVAILABLE: 503,
} as const;

// Common API endpoints for consistent URL patterns
export const API_ENDPOINTS = {
  // Auth
  AUTH_SIGNUP: '/api/auth/signup',
  AUTH_LOGIN: '/api/auth/login',
  AUTH_USER: '/api/auth/user',
  AUTH_LOGOUT: '/api/auth/logout',
  
  // User Management
  ENTITLEMENTS: '/api/entitlements',
  PROFILES_ME: '/api/profiles/me',
  
  // QR Codes
  QR_CODES: '/api/qr/codes',
  QR_GENERATE: '/api/qr/generate',
  
  // Tips & Analytics
  TIPS: '/api/tips',
  ANALYTICS: '/api/analytics',
  
  // Payment Processing
  PAYMENT_INTENT: '/api/create-payment-intent',
  PAYMENT_SUCCESS: '/api/payment-success',
  
  // Object Storage
  OBJECTS_UPLOAD: '/api/objects/upload',
  AVATAR_UPLOAD: '/api/avatar/upload',
  
  // Health
  HEALTH: '/api/health',
} as const;