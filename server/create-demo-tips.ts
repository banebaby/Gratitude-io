import { db } from './db';
import { tips, profiles } from '@shared/schema';
import { eq } from 'drizzle-orm';

// Create demo tips for testing verification system
export async function createDemoTips() {
  try {
    // Get the first available profile
    const existingProfiles = await db.select().from(profiles).limit(1);
    if (existingProfiles.length === 0) {
      console.log('No profiles found. Create a profile first.');
      return;
    }
    
    const profile = existingProfiles[0];
    console.log(`Creating demo tips for profile: ${profile.handle}`);
    
    // Create sample tips that need verification
    const demoTips = [
      {
        profileId: profile.id,
        amount: '15.50',
        message: 'Great service! Food was amazing.',
        paymentMethod: 'stripe',
        paymentIntentId: 'pi_demo_1234567890',
        status: 'completed',
        verificationStatus: 'pending',
        customerName: 'Sarah Johnson',
        customerEmail: 'sarah@example.com',
        rating: 5,
        reviewText: 'Excellent experience, will definitely come back!',
        createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
      },
      {
        profileId: profile.id,
        amount: '8.25',
        message: 'Quick and friendly service',
        paymentMethod: 'venmo',
        status: 'completed',
        verificationStatus: 'pending',
        customerName: 'Mike Chen',
        rating: 4,
        createdAt: new Date(Date.now() - 4 * 60 * 60 * 1000), // 4 hours ago
      },
      {
        profileId: profile.id,
        amount: '22.00',
        message: 'Outstanding hospitality',
        paymentMethod: 'cashapp',
        status: 'completed',
        verificationStatus: 'pending',
        customerName: 'Emily Davis',
        customerEmail: 'emily@example.com',
        rating: 5,
        reviewText: 'The best service I have experienced in a long time!',
        createdAt: new Date(Date.now() - 6 * 60 * 60 * 1000), // 6 hours ago
      },
      {
        profileId: profile.id,
        amount: '12.75',
        message: 'Thank you for the great experience',
        paymentMethod: 'zelle',
        status: 'completed',
        verificationStatus: 'pending',
        customerName: 'David Wilson',
        rating: 4,
        createdAt: new Date(Date.now() - 8 * 60 * 60 * 1000), // 8 hours ago
      },
      {
        profileId: profile.id,
        amount: '35.00',
        message: 'Exceptional service at our anniversary dinner',
        paymentMethod: 'stripe',
        paymentIntentId: 'pi_demo_0987654321',
        status: 'completed',
        verificationStatus: 'pending',
        customerName: 'Jennifer & Robert Smith',
        customerEmail: 'jennifer.smith@example.com',
        rating: 5,
        reviewText: 'Made our special night even more memorable. Thank you!',
        createdAt: new Date(Date.now() - 12 * 60 * 60 * 1000), // 12 hours ago
      }
    ];
    
    // Insert demo tips
    for (const tipData of demoTips) {
      await db.insert(tips).values(tipData);
      console.log(`Created tip: $${tipData.amount} from ${tipData.customerName}`);
    }
    
    console.log('Demo tips created successfully!');
  } catch (error) {
    console.error('Error creating demo tips:', error);
  }
}

// Run if called directly
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

if (process.argv[1] === __filename) {
  createDemoTips().then(() => {
    console.log('Demo setup completed');
    process.exit(0);
  }).catch(error => {
    console.error('Demo setup failed:', error);
    process.exit(1);
  });
}