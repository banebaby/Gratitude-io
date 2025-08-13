import { db } from './db';
import { sql } from 'drizzle-orm';

interface HealthCheck {
  status: 'healthy' | 'unhealthy';
  timestamp: string;
  services: {
    database: 'connected' | 'disconnected';
    server: 'running';
  };
  uptime: number;
  version: string;
}

export async function performHealthCheck(): Promise<HealthCheck> {
  const startTime = Date.now();
  let dbStatus: 'connected' | 'disconnected' = 'disconnected';

  try {
    // Test database connection
    await db.execute(sql`SELECT 1`);
    dbStatus = 'connected';
  } catch (error) {
    // Database connection failed
  }

  const isHealthy = dbStatus === 'connected';

  return {
    status: isHealthy ? 'healthy' : 'unhealthy',
    timestamp: new Date().toISOString(),
    services: {
      database: dbStatus,
      server: 'running'
    },
    uptime: process.uptime(),
    version: process.env.npm_package_version || '1.0.0'
  };
}