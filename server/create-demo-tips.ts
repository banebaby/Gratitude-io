// PRODUCTION DEPLOYMENT: Demo tip creation disabled for scale deployment
// This file has been deactivated to prevent synthetic data in production environment

export function createDemoTips() {
  console.warn('Demo tip creation is disabled in production deployment mode');
  return Promise.resolve();
}