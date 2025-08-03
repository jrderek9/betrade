const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const path = require('path');

// Import User model
const User = require('../models/User');

// Configuration
const MAX_RETRIES = 10;
const RETRY_DELAY = 3000; // 3 seconds

// Enhanced connection with retry logic
async function connectWithRetry() {
  const mongoUri = process.env.MONGODB_URI || 'mongodb://mongodb-primary:27017/betrade';
  
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      console.log(`🔄 Attempting to connect to MongoDB (attempt ${attempt}/${MAX_RETRIES})...`);
      
      await mongoose.connect(mongoUri, {
        serverSelectionTimeoutMS: 5000,
        connectTimeoutMS: 5000,
        socketTimeoutMS: 5000
      });
      
      // Test the connection
      await mongoose.connection.db.admin().ping();
      console.log('✅ Successfully connected to MongoDB');
      return;
      
    } catch (error) {
      console.log(`❌ Connection attempt ${attempt} failed:`, error.message);
      
      if (attempt === MAX_RETRIES) {
        throw new Error(`Failed to connect to MongoDB after ${MAX_RETRIES} attempts: ${error.message}`);
      }
      
      console.log(`⏳ Waiting ${RETRY_DELAY/1000}s before retry...`);
      await new Promise(resolve => setTimeout(resolve, RETRY_DELAY));
    }
  }
}

// Function to check database readiness
async function checkDatabaseReadiness() {
  try {
    // Check if we can perform basic database operations
    const collections = await mongoose.connection.db.listCollections().toArray();
    console.log(`📊 Database has ${collections.length} collections`);
    
    // Ensure the users collection exists
    const usersCollection = collections.find(col => col.name === 'users');
    if (!usersCollection) {
      console.log('📁 Creating users collection...');
      await mongoose.connection.db.createCollection('users');
    }
    
    return true;
  } catch (error) {
    console.error('❌ Database readiness check failed:', error.message);
    return false;
  }
}

// Function to create admin user
async function createAdminUser() {
  try {
    console.log('👤 Checking for existing admin user...');
    
    // Check if admin already exists
    const existingAdmin = await User.findOne({ 
      $or: [
        { email: 'admin@betrade.com' },
        { username: 'admin' },
        { role: 'admin' }
      ]
    });

    if (existingAdmin) {
      console.log('ℹ️  Admin user already exists:');
      console.log(`   📧 Email: ${existingAdmin.email}`);
      console.log(`   👤 Username: ${existingAdmin.username}`);
      console.log(`   🎭 Role: ${existingAdmin.role}`);
      console.log(`   💰 Balance: $${existingAdmin.balance.toLocaleString()}`);
      return existingAdmin;
    }

    console.log('🔧 Creating new admin user...');
    
    // Create admin user
    const adminUser = new User({
      username: 'admin',
      email: 'admin@betrade.com',
      password: 'admin123', // Will be hashed by pre-save middleware
      role: 'admin',
      balance: 10000,
      balances: {
        USD: 10000,
        EUR: 8500,
        GBP: 7500
      },
      preferredCurrency: 'USD',
      isActive: true,
      isVerified: true,
      profile: {
        firstName: 'Admin',
        lastName: 'User',
        country: 'US',
        preferences: {
          notifications: {
            email: true,
            sms: false,
            push: true
          },
          betSlipSettings: {
            acceptOddsChange: true,
            oneClickBetting: false,
            defaultStake: 100
          },
          displaySettings: {
            oddsFormat: 'decimal',
            timezone: 'UTC',
            language: 'en'
          }
        }
      },
      kyc: {
        status: 'verified',
        level: 2
      },
      loyalty: {
        points: 1000,
        tier: 'platinum',
        totalWagered: 0,
        cashbackRate: 0.01
      },
      vipLevel: 5
    });

    await adminUser.save();
    
    console.log('✅ Admin user created successfully!');
    console.log('=======================================');
    console.log('📧 Email: admin@betrade.com');
    console.log('🔑 Password: admin123');
    console.log('👤 Username: admin');
    console.log('🎭 Role: admin');
    console.log('💰 Starting Balance: $10,000');
    console.log('🏆 VIP Level: 5');
    console.log('=======================================');
    
    return adminUser;
    
  } catch (error) {
    if (error.code === 11000) {
      console.log('⚠️  Admin user already exists (duplicate key)');
      // Try to find and return existing user
      return await User.findOne({ 
        $or: [
          { email: 'admin@betrade.com' },
          { username: 'admin' }
        ]
      });
    } else {
      throw error;
    }
  }
}

// Function to create test user
async function createTestUser() {
  try {
    console.log('👥 Checking for existing test user...');
    
    const existingTestUser = await User.findOne({ 
      $or: [
        { email: 'test@betrade.com' },
        { username: 'testuser' }
      ]
    });

    if (existingTestUser) {
      console.log('ℹ️  Test user already exists:');
      console.log(`   📧 Email: ${existingTestUser.email}`);
      console.log(`   👤 Username: ${existingTestUser.username}`);
      console.log(`   💰 Balance: $${existingTestUser.balance.toLocaleString()}`);
      return existingTestUser;
    }

    console.log('🔧 Creating test user...');
    
    const testUser = new User({
      username: 'testuser',
      email: 'test@betrade.com',
      password: 'test123',
      role: 'user',
      balance: 1000,
      balances: {
        USD: 1000,
        EUR: 850,
        GBP: 750
      },
      preferredCurrency: 'USD',
      isActive: true,
      isVerified: true,
      profile: {
        firstName: 'Test',
        lastName: 'User',
        country: 'US',
        preferences: {
          notifications: {
            email: true,
            sms: false,
            push: true
          },
          betSlipSettings: {
            acceptOddsChange: false,
            oneClickBetting: false,
            defaultStake: 10
          },
          displaySettings: {
            oddsFormat: 'decimal',
            timezone: 'UTC',
            language: 'en'
          }
        }
      },
      kyc: {
        status: 'verified',
        level: 1
      },
      loyalty: {
        points: 100,
        tier: 'bronze',
        totalWagered: 0,
        cashbackRate: 0.001
      }
    });

    await testUser.save();
    
    console.log('✅ Test user created successfully!');
    console.log('=======================================');
    console.log('📧 Email: test@betrade.com');
    console.log('🔑 Password: test123');
    console.log('👤 Username: testuser');
    console.log('🎭 Role: user');
    console.log('💰 Starting Balance: $1,000');
    console.log('=======================================');
    
    return testUser;
    
  } catch (error) {
    if (error.code === 11000) {
      console.log('⚠️  Test user already exists (duplicate key)');
      return await User.findOne({ 
        $or: [
          { email: 'test@betrade.com' },
          { username: 'testuser' }
        ]
      });
    } else {
      throw error;
    }
  }
}

// Function to verify user creation
async function verifyUsers() {
  try {
    const adminUser = await User.findOne({ email: 'admin@betrade.com' });
    const testUser = await User.findOne({ email: 'test@betrade.com' });
    
    const adminPasswordValid = adminUser ? await adminUser.comparePassword('admin123') : false;
    const testPasswordValid = testUser ? await testUser.comparePassword('test123') : false;
    
    console.log('🔍 User Verification Results:');
    console.log(`   Admin User: ${adminUser ? '✅ Found' : '❌ Not Found'}`);
    console.log(`   Admin Password: ${adminPasswordValid ? '✅ Valid' : '❌ Invalid'}`);
    console.log(`   Test User: ${testUser ? '✅ Found' : '❌ Not Found'}`);
    console.log(`   Test Password: ${testPasswordValid ? '✅ Valid' : '❌ Invalid'}`);
    
    return adminUser && testUser && adminPasswordValid && testPasswordValid;
  } catch (error) {
    console.error('❌ User verification failed:', error.message);
    return false;
  }
}

// Main seeding function
async function seedAdmin() {
  try {
    console.log('🚀 Starting admin user seeding process...');
    console.log('=============================================');
    
    // Connect to MongoDB with retry logic
    await connectWithRetry();
    
    // Check database readiness
    const isReady = await checkDatabaseReadiness();
    if (!isReady) {
      throw new Error('Database is not ready for operations');
    }
    
    // Create users
    const adminUser = await createAdminUser();
    const testUser = await createTestUser();
    
    // Verify users were created correctly
    const verification = await verifyUsers();
    if (!verification) {
      throw new Error('User verification failed');
    }
    
    console.log('=============================================');
    console.log('✅ Admin seeding completed successfully!');
    console.log('🌟 Both admin and test users are ready to use');
    
  } catch (error) {
    console.error('💥 Fatal error during admin seeding:', error);
    
    // Enhanced error reporting
    if (error.name === 'MongooseServerSelectionError') {
      console.error('🔗 MongoDB connection issue - replica set may not be ready');
    } else if (error.name === 'ValidationError') {
      console.error('📝 User data validation failed:', error.message);
    } else if (error.code === 11000) {
      console.error('🔐 Duplicate user detected - users may already exist');
    } else {
      console.error('❓ Unexpected error:', error.message);
    }
    
    process.exit(1);
  } finally {
    try {
      await mongoose.disconnect();
      console.log('🔌 Disconnected from MongoDB');
    } catch (disconnectError) {
      console.error('⚠️  Error during disconnect:', disconnectError.message);
    }
    
    process.exit(0);
  }
}

// Handle process termination gracefully
process.on('SIGINT', async () => {
  console.log('\n🛑 Received SIGINT - gracefully shutting down...');
  try {
    await mongoose.disconnect();
  } catch (error) {
    console.error('Error during shutdown:', error.message);
  }
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n🛑 Received SIGTERM - gracefully shutting down...');
  try {
    await mongoose.disconnect();
  } catch (error) {
    console.error('Error during shutdown:', error.message);
  }
  process.exit(0);
});

// Run the seed function
if (require.main === module) {
  seedAdmin();
}

module.exports = { seedAdmin };