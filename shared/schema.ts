import { sql } from 'drizzle-orm';
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  text,
  integer,
  decimal,
  boolean,
  uuid,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

// Session storage table.
// (IMPORTANT) This table is mandatory for Replit Auth, don't drop it.
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// Users table (for auth and billing)
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email", { length: 255 }).unique().notNull(),
  passwordHash: varchar("password_hash", { length: 255 }).notNull(),
  firstName: varchar("first_name", { length: 100 }).notNull(),
  lastName: varchar("last_name", { length: 100 }).notNull(),
  profileImageUrl: varchar("profile_image_url", { length: 255 }),
  
  // Profile fields for tip page
  handle: varchar("handle", { length: 50 }).unique(),
  bio: text("bio"),
  workplace: varchar("workplace", { length: 100 }),
  jobTitle: varchar("job_title", { length: 100 }),
  venmoHandle: varchar("venmo_handle", { length: 50 }),
  cashappHandle: varchar("cashapp_handle", { length: 50 }),
  zelleEmail: varchar("zelle_email", { length: 100 }),
  profileCompleted: boolean("profile_completed").default(false),
  
  // Billing
  plan: varchar("plan", { length: 20 }).notNull().default("free"), // 'free' | 'pro'
  stripeCustomerId: varchar("stripe_customer_id", { length: 100 }),
  stripeSubscriptionId: varchar("stripe_subscription_id", { length: 100 }),
  subscriptionStatus: varchar("subscription_status", { length: 20 }), // 'active' | 'cancelled' | 'past_due'
  subscriptionExpiresAt: timestamp("subscription_expires_at"),
  isEmailVerified: boolean("is_email_verified").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Simplified profiles - one profile per user for easier management
export const profiles = pgTable("profiles", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }).unique(),
  displayName: varchar("display_name", { length: 100 }).notNull(),
  handle: varchar("handle", { length: 50 }).notNull().unique(),
  jobTitle: varchar("job_title", { length: 100 }),
  bio: text("bio"),
  avatarUrl: text("avatar_url"),
  // Payment methods - accessible to all users
  venmoHandle: varchar("venmo_handle", { length: 50 }),
  cashappHandle: varchar("cashapp_handle", { length: 50 }),
  zelleInfo: varchar("zelle_info", { length: 100 }),
  paypalEmail: varchar("paypal_email", { length: 100 }),
  // Google Places integration - ENHANCED SCHEMA
  googlePlaceId: varchar("google_place_id", { length: 255 }), // Official Google Place ID
  googlePlaceName: varchar("google_place_name", { length: 255 }), // Cached business name
  googlePlaceAddress: text("google_place_address"), // Cached formatted address
  // Legacy field (deprecated - will be auto-generated from googlePlaceId)
  googleReviewUrl: text("google_review_url"),
  yelpReviewUrl: text("yelp_review_url"),
  // Settings
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  userIdIdx: index("profiles_user_id_idx").on(table.userId),
  handleIdx: index("profiles_handle_idx").on(table.handle),
}));

// Tips table
export const tips = pgTable("tips", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  profileId: uuid("profile_id").notNull().references(() => profiles.id, { onDelete: "cascade" }),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  paymentMethod: varchar("payment_method", { length: 20 }).notNull(), // 'stripe', 'venmo', 'cashapp', 'zelle'
  paymentIntentId: varchar("payment_intent_id", { length: 100 }),
  customerName: varchar("customer_name", { length: 100 }),
  customerEmail: varchar("customer_email", { length: 255 }),
  customerPhone: varchar("customer_phone", { length: 50 }),
  customerContactType: varchar("customer_contact_type", { length: 10 }), // 'email' or 'phone'
  reminderSentAt: timestamp("reminder_sent_at"), // Track when reminder was sent
  reminderCount: integer("reminder_count").default(0), // Track number of reminders
  
  // TIPPER-CONTACT fields from playbook (B1)
  tipperName: text("tipper_name"),
  tipperContactMethod: varchar("tipper_contact_method", { length: 10 }), // 'email' | 'phone'
  tipperEmail: text("tipper_email"),
  tipperPhoneE164: text("tipper_phone_e164"), // E.164 format only
  tipperOptIn: boolean("tipper_opt_in").notNull().default(false),
  thankyouSentAt: timestamp("thankyou_sent_at"),
  note: text("note"),
  rating: integer("rating"), // 1-5 stars
  reviewText: text("review_text"),
  status: varchar("status", { length: 20 }).notNull().default("pending"), // 'pending', 'completed', 'failed', 'approved', 'deleted'
  approvedAt: timestamp("approved_at"),
  deletedAt: timestamp("deleted_at"),
  approvalSource: varchar("approval_source", { length: 50 }).default("manual"), // 'manual', 'auto_system'
  
  // Tip verification system - Production scale tracking
  verificationStatus: varchar("verification_status", { length: 20 }).notNull().default("pending"), // 'pending', 'verified', 'disputed', 'not_received'
  verifiedAt: timestamp("verified_at"),
  verificationNotes: text("verification_notes"),
  disputeReason: text("dispute_reason"),
  verificationSource: varchar("verification_source", { length: 50 }).default("manual"), // 'manual', 'auto_stripe', 'auto_webhook', 'payment_return'
  originalPaymentRef: varchar("original_payment_ref", { length: 100 }), // Reference to external payment (Venmo ID, etc.)
  verificationScore: decimal("verification_score", { precision: 5, scale: 2 }).default('0'), // Confidence score 0-100
  
  deviceInfo: jsonb("device_info"), // browser, OS, etc for analytics
  referrer: text("referrer"),
  ipHash: varchar("ip_hash", { length: 64 }), // hashed for privacy
  sessionId: varchar("session_id", { length: 100 }),
  createdAt: timestamp("created_at").defaultNow(),
  processedAt: timestamp("processed_at"),
  
  // Enhanced timestamp tracking for comprehensive analytics
  tipReceivedAt: timestamp("tip_received_at"), // when customer actually tipped
  paymentProcessedAt: timestamp("payment_processed_at"), // when payment was processed
  sessionStartedAt: timestamp("session_started_at"), // when customer first visited tip page
  
  // Analytics sharding keys for advanced data insights
  analyticsShardKey: varchar("analytics_shard_key", { length: 50 }), // for data partitioning
  geolocation: varchar("geolocation", { length: 100 }), // city, state for location analytics
  deviceType: varchar("device_type", { length: 20 }), // mobile, desktop, tablet
  referralSource: varchar("referral_source", { length: 50 }), // qr, link, direct, social
  customerSegment: varchar("customer_segment", { length: 30 }), // new, returning, vip, corporate
  seasonalTag: varchar("seasonal_tag", { length: 30 }), // holiday, weekend, special_event, rush_hour
}, (table) => ({
  profileIdIdx: index("tips_profile_id_idx").on(table.profileId),
  createdAtIdx: index("tips_created_at_idx").on(table.createdAt),
  statusIdx: index("tips_status_idx").on(table.status),
}));

// Analytics table
export const analytics = pgTable("analytics", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  profileId: uuid("profile_id").notNull().references(() => profiles.id, { onDelete: "cascade" }),
  date: timestamp("date").notNull(),
  totalTips: integer("total_tips").default(0),
  totalAmount: decimal("total_amount", { precision: 10, scale: 2 }).default('0'),
  avgTipAmount: decimal("avg_tip_amount", { precision: 10, scale: 2 }).default('0'),
  verifiedTips: integer("verified_tips").default(0),
  disputedTips: integer("disputed_tips").default(0),
  verificationRate: decimal("verification_rate", { precision: 5, scale: 2 }).default('0'), // percentage
  topPaymentMethod: varchar("top_payment_method", { length: 20 }),
  qrScans: integer("qr_scans").default(0),
  conversionRate: decimal("conversion_rate", { precision: 5, scale: 2 }).default('0'),
  repeatCustomers: integer("repeat_customers").default(0),
  deviceBreakdown: jsonb("device_breakdown"), // mobile/desktop stats
}, (table) => ({
  profileIdIdx: index("analytics_profile_id_idx").on(table.profileId),
  dateIdx: index("analytics_date_idx").on(table.date),
}));

// QR scans tracking
export const qrScans = pgTable("qr_scans", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  profileId: uuid("profile_id").notNull().references(() => profiles.id, { onDelete: "cascade" }),
  ipHash: varchar("ip_hash", { length: 64 }), // hashed for privacy
  userAgent: text("user_agent"),
  referrer: text("referrer"),
  convertedToTip: boolean("converted_to_tip").default(false),
  tipId: uuid("tip_id").references(() => tips.id),
  sessionId: varchar("session_id", { length: 100 }),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  profileIdIdx: index("qr_scans_profile_id_idx").on(table.profileId),
  createdAtIdx: index("qr_scans_created_at_idx").on(table.createdAt),
}));

// QR Code configurations saved by users
export const qrCodes = pgTable("qr_codes", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  profileId: uuid("profile_id").notNull().references(() => profiles.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 100 }).notNull(), // User-defined name like "Coffee Shop QR" or "Main QR"
  size: integer("size").notNull().default(256), // 256, 512, 1024
  preset: varchar("preset", { length: 50 }).notNull().default('digitalShare'), // QR preset style
  customOptions: jsonb("custom_options").default(sql`'{}'::jsonb`), // Custom styling options
  url: text("url").notNull(), // The generated tip page URL
  isActive: boolean("is_active").notNull().default(true), // Whether this QR is active
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  userIdIdx: index("qr_codes_user_id_idx").on(table.userId),
  profileIdIdx: index("qr_codes_profile_id_idx").on(table.profileId),
}));

// Reviews table for the streamlined review system
export const reviews = pgTable("reviews", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  profileId: uuid("profile_id").notNull().references(() => profiles.id, { onDelete: "cascade" }),
  sessionId: varchar("session_id", { length: 100 }),
  tipId: uuid("tip_id").references(() => tips.id),
  rating: integer("rating").notNull(), // 1-5 stars (mandatory)
  textFinal: text("text_final"), // Final review text submitted
  textGenerated: text("text_generated"), // AI-generated suggestion
  templateId: varchar("template_id", { length: 50 }), // Template used for generation
  chipsSelected: jsonb("chips_selected"), // Array of selected chips
  customerName: varchar("customer_name", { length: 100 }),
  isPublic: boolean("is_public").default(true),
  usedGenerated: boolean("used_generated").default(false), // Whether user accepted AI suggestion
  timeToSubmitMs: integer("time_to_submit_ms"), // Time from stars to submit
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  profileIdIdx: index("reviews_profile_id_idx").on(table.profileId),
  ratingIdx: index("reviews_rating_idx").on(table.rating),
  createdAtIdx: index("reviews_created_at_idx").on(table.createdAt),
}));

// Review suggestion usage tracking for anti-redundancy
export const suggestionUsage = pgTable("suggestion_usage", {
  hash: varchar("hash", { length: 64 }).primaryKey(), // SHA-256 hash of suggestion
  templateId: varchar("template_id", { length: 50 }),
  slotsUsed: jsonb("slots_used"), // Object with template slots used
  timesUsed: integer("times_used").default(1),
  lastUsedAt: timestamp("last_used_at").defaultNow(),
}, (table) => ({
  templateIdIdx: index("suggestion_usage_template_idx").on(table.templateId),
  lastUsedIdx: index("suggestion_usage_last_used_idx").on(table.lastUsedAt),
}));

// Event tracking for analytics
export const events = pgTable("events", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  profileId: uuid("profile_id").references(() => profiles.id, { onDelete: "cascade" }),
  sessionId: varchar("session_id", { length: 100 }),
  eventType: varchar("event_type", { length: 50 }).notNull(), // 'page_view', 'payment_handoff', 'payment_return', 'review_submitted', 'review_rating_selected', 'review_suggestion_shown', 'review_chip_toggled'
  eventData: jsonb("event_data"), // additional event context
  userAgent: text("user_agent"),
  ipHash: varchar("ip_hash", { length: 64 }),
  referrer: text("referrer"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  profileIdIdx: index("events_profile_id_idx").on(table.profileId),
  sessionIdIdx: index("events_session_id_idx").on(table.sessionId),
  eventTypeIdx: index("events_event_type_idx").on(table.eventType),
  createdAtIdx: index("events_created_at_idx").on(table.createdAt),
}));

// Ad impressions tracking
export const impressions = pgTable("impressions", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  profileId: uuid("profile_id").references(() => profiles.id, { onDelete: "cascade" }),
  slot: varchar("slot", { length: 50 }).notNull(), // 'return', 'dashboard_side'
  adId: varchar("ad_id", { length: 100 }),
  sessionId: varchar("session_id", { length: 100 }),
  clicked: boolean("clicked").default(false),
  ipHash: varchar("ip_hash", { length: 64 }),
  userAgent: text("user_agent"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  profileIdIdx: index("impressions_profile_id_idx").on(table.profileId),
  slotIdx: index("impressions_slot_idx").on(table.slot),
  createdAtIdx: index("impressions_created_at_idx").on(table.createdAt),
}));

// Purchases (for Pro subscriptions and add-ons)
export const purchases = pgTable("purchases", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  sku: varchar("sku", { length: 50 }).notNull(), // 'pro_monthly', 'pro_yearly', 'nfc_kit', 'custom_domain'
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  currency: varchar("currency", { length: 3 }).default("USD"),
  stripePaymentIntentId: varchar("stripe_payment_intent_id", { length: 100 }),
  status: varchar("status", { length: 20 }).notNull().default("pending"),
  createdAt: timestamp("created_at").defaultNow(),
  completedAt: timestamp("completed_at"),
}, (table) => ({
  userIdIdx: index("purchases_user_id_idx").on(table.userId),
  skuIdx: index("purchases_sku_idx").on(table.sku),
  createdAtIdx: index("purchases_created_at_idx").on(table.createdAt),
}));

// Wallet passes (for loyalty/return customers)
export const walletPasses = pgTable("wallet_passes", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  profileId: uuid("profile_id").notNull().references(() => profiles.id, { onDelete: "cascade" }),
  passId: varchar("pass_id", { length: 100 }).notNull(), // Apple/Google wallet pass ID
  customerIdentifier: varchar("customer_identifier", { length: 100 }), // email or phone hash
  passType: varchar("pass_type", { length: 20 }).default("loyalty"), // 'loyalty', 'coupon'
  isActive: boolean("is_active").default(true),
  timesUsed: integer("times_used").default(0),
  lastUsedAt: timestamp("last_used_at"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  profileIdIdx: index("wallet_passes_profile_id_idx").on(table.profileId),
  passIdIdx: index("wallet_passes_pass_id_idx").on(table.passId),
}));

// Monthly goals table for Pro users
export const monthlyGoals = pgTable("monthly_goals", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  profileId: uuid("profile_id").notNull().references(() => profiles.id, { onDelete: "cascade" }),
  goalAmount: decimal("goal_amount", { precision: 10, scale: 2 }).notNull(),
  currentAmount: decimal("current_amount", { precision: 10, scale: 2 }).notNull().default('0'),
  month: integer("month").notNull(), // 1-12
  year: integer("year").notNull(),
  isActive: boolean("is_active").default(true),
  achievedAt: timestamp("achieved_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  userIdIdx: index("monthly_goals_user_id_idx").on(table.userId),
  profileIdIdx: index("monthly_goals_profile_id_idx").on(table.profileId),
  monthYearIdx: index("monthly_goals_month_year_idx").on(table.month, table.year),
}));

// User settings table
export const userSettings = pgTable("user_settings", {
  userId: varchar("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  // Notification settings
  emailNotifications: boolean("email_notifications").default(true),
  smsNotifications: boolean("sms_notifications").default(false),
  phoneNumber: varchar("phone_number", { length: 20 }), // User's phone number for SMS
  // Account settings
  autoApproveEnabled: boolean("auto_approve_enabled").default(false), // Auto-approve tips instead of manual review
  // 2FA settings (Pro only)
  twoFactorEnabled: boolean("two_factor_enabled").default(false),
  twoFactorSecret: varchar("two_factor_secret", { length: 32 }), // Base32 secret for TOTP
  twoFactorBackupCodes: text("two_factor_backup_codes"), // JSON array of backup codes
  twoFactorLastUsed: timestamp("two_factor_last_used"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Daily analytics cache for improved performance and proper timezone-aware daily resets
export const dailyAnalyticsCache = pgTable("daily_analytics_cache", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  analyticsDate: varchar("analytics_date", { length: 10 }).notNull(), // YYYY-MM-DD format
  timezone: varchar("timezone", { length: 50 }).notNull().default('America/New_York'),
  totalEarnings: decimal("total_earnings", { precision: 10, scale: 2 }).default('0.00'),
  todayEarnings: decimal("today_earnings", { precision: 10, scale: 2 }).default('0.00'),
  totalTips: integer("total_tips").default(0),
  todayTips: integer("today_tips").default(0),
  avgTip: decimal("avg_tip", { precision: 10, scale: 2 }).default('0.00'),
  conversionRate: decimal("conversion_rate", { precision: 5, scale: 2 }).default('0.00'),
  topHour: varchar("top_hour", { length: 10 }),
  topDay: varchar("top_day", { length: 10 }),
  isCurrentDay: boolean("is_current_day").default(true),
  lastUpdated: timestamp("last_updated").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  userDateIdx: index("daily_cache_user_date_idx").on(table.userId, table.analyticsDate),
  timezoneIdx: index("daily_cache_timezone_idx").on(table.timezone),
  isCurrentDayIdx: index("daily_cache_current_day_idx").on(table.isCurrentDay),
}));

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  profiles: many(profiles),
  qrCodes: many(qrCodes),
  purchases: many(purchases),
}));

export const profilesRelations = relations(profiles, ({ one, many }) => ({
  user: one(users, {
    fields: [profiles.userId],
    references: [users.id],
  }),
  tips: many(tips),
  analytics: many(analytics),
  qrScans: many(qrScans),
  qrCodes: many(qrCodes),
  events: many(events),
  impressions: many(impressions),
  walletPasses: many(walletPasses),
  monthlyGoals: many(monthlyGoals),
  reviews: many(reviews),
}));

export const tipsRelations = relations(tips, ({ one }) => ({
  profile: one(profiles, {
    fields: [tips.profileId],
    references: [profiles.id],
  }),
}));

export const analyticsRelations = relations(analytics, ({ one }) => ({
  profile: one(profiles, {
    fields: [analytics.profileId],
    references: [profiles.id],
  }),
}));

export const qrScansRelations = relations(qrScans, ({ one }) => ({
  profile: one(profiles, {
    fields: [qrScans.profileId],
    references: [profiles.id],
  }),
  tip: one(tips, {
    fields: [qrScans.tipId],
    references: [tips.id],
  }),
}));

export const eventsRelations = relations(events, ({ one }) => ({
  profile: one(profiles, {
    fields: [events.profileId],
    references: [profiles.id],
  }),
}));

export const impressionsRelations = relations(impressions, ({ one }) => ({
  profile: one(profiles, {
    fields: [impressions.profileId],
    references: [profiles.id],
  }),
}));

export const purchasesRelations = relations(purchases, ({ one }) => ({
  user: one(users, {
    fields: [purchases.userId],
    references: [users.id],
  }),
}));

export const walletPassesRelations = relations(walletPasses, ({ one }) => ({
  profile: one(profiles, {
    fields: [walletPasses.profileId],
    references: [profiles.id],
  }),
}));

export const reviewsRelations = relations(reviews, ({ one }) => ({
  profile: one(profiles, {
    fields: [reviews.profileId],
    references: [profiles.id],
  }),
  tip: one(tips, {
    fields: [reviews.tipId],
    references: [tips.id],
  }),
}));

export const qrCodesRelations = relations(qrCodes, ({ one }) => ({
  user: one(users, {
    fields: [qrCodes.userId],
    references: [users.id],
  }),
  profile: one(profiles, {
    fields: [qrCodes.profileId],
    references: [profiles.id],
  }),
}));

export const monthlyGoalsRelations = relations(monthlyGoals, ({ one }) => ({
  user: one(users, {
    fields: [monthlyGoals.userId],
    references: [users.id],
  }),
  profile: one(profiles, {
    fields: [monthlyGoals.profileId],
    references: [profiles.id],
  }),
}));

// Zod schemas for type safety
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export const insertProfileSchema = createInsertSchema(profiles).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export const insertTipSchema = createInsertSchema(tips).omit({
  id: true,
  createdAt: true,
  processedAt: true,
  approvedAt: true,
  deletedAt: true,
  verifiedAt: true,
  thankyouSentAt: true,
  reminderSentAt: true,
}).extend({
  amount: z.union([z.number(), z.string().transform(val => parseFloat(val))]),
});
export const insertAnalyticsSchema = createInsertSchema(analytics);
export const insertQrScanSchema = createInsertSchema(qrScans);
export const insertQrCodeSchema = createInsertSchema(qrCodes).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export const insertEventSchema = createInsertSchema(events);
export const insertImpressionSchema = createInsertSchema(impressions);
export const insertReviewSchema = createInsertSchema(reviews).omit({
  id: true,
  createdAt: true,
});
export const insertSuggestionUsageSchema = createInsertSchema(suggestionUsage).omit({
  lastUsedAt: true,
});
export const insertUserSettingsSchema = createInsertSchema(userSettings).omit({
  createdAt: true,
  updatedAt: true,
});
export const insertMonthlyGoalSchema = createInsertSchema(monthlyGoals).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  goalAmount: z.union([z.number(), z.string().transform(val => parseFloat(val))]),
  currentAmount: z.union([z.number(), z.string().transform(val => parseFloat(val))]).optional(),
});

// Type exports
export type User = typeof users.$inferSelect;
export type Profile = typeof profiles.$inferSelect;
export type Tip = typeof tips.$inferSelect;
export type QrScan = typeof qrScans.$inferSelect;
export type QrCode = typeof qrCodes.$inferSelect;
export type Analytics = typeof analytics.$inferSelect;
export type Event = typeof events.$inferSelect;
export type Impression = typeof impressions.$inferSelect;
export type Purchase = typeof purchases.$inferSelect;
export type WalletPass = typeof walletPasses.$inferSelect;
export type Review = typeof reviews.$inferSelect;
export type SuggestionUsage = typeof suggestionUsage.$inferSelect;
export type UserSettings = typeof userSettings.$inferSelect;
export type MonthlyGoal = typeof monthlyGoals.$inferSelect;

export type InsertUser = z.infer<typeof insertUserSchema>;
export type InsertProfile = z.infer<typeof insertProfileSchema>;
export type InsertTip = z.infer<typeof insertTipSchema>;
export type InsertQrScan = z.infer<typeof insertQrScanSchema>;
export type InsertQrCode = z.infer<typeof insertQrCodeSchema>;
export type InsertAnalytics = z.infer<typeof insertAnalyticsSchema>;
export type InsertEvent = z.infer<typeof insertEventSchema>;
export type InsertImpression = z.infer<typeof insertImpressionSchema>;
export type InsertReview = z.infer<typeof insertReviewSchema>;
export type InsertSuggestionUsage = z.infer<typeof insertSuggestionUsageSchema>;
export type InsertMonthlyGoal = z.infer<typeof insertMonthlyGoalSchema>;
export const insertPurchaseSchema = createInsertSchema(purchases);
export const insertWalletPassSchema = createInsertSchema(walletPasses);

// Additional insert types
export type InsertPurchase = z.infer<typeof insertPurchaseSchema>;
export type InsertWalletPass = z.infer<typeof insertWalletPassSchema>;

// Additional utility types
export type UpsertUser = typeof users.$inferInsert;