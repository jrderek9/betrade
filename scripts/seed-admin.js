const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

// Import User model
const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    minlength: 3,
    maxlength: 30
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: true,
    minlength: 6
  },
  balance: {
    type: Number,
    default: 0,
    min: 0
  },
  frozenBalance: {
    type: Number,
    default: 0,
    min: 0
  },
  balances: {
    USD: { type: Number, default: 0 },
    EUR: { type: Number, default: 0 },
    GBP: { type: Number, default: 0 }
  },
  preferredCurrency: {
    type: String,
    enum: ['USD', 'EUR', 'GBP', 'BTC', 'ETH'],
    default: 'USD'
  },
  role: {
    type: String,
    enum: ['user', 'admin', 'tipster', 'vip'],
    default: 'user'
  },
  isActive: {
    type: Boolean,
    default: true
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  emailVerified: {
    type: Boolean,
    default: false
  },
  phoneVerified: {
    type: Boolean,
    default: false
  },
  twoFactorEnabled: {
    type: Boolean,
    default: false
  },
  twoFactorSecret: String,
  lastLogin: Date,
  registrationDate: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Pre-save middleware to hash password
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

const User = mongoose.model('User', userSchema);

async function seedAdmin() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://admin:betrade123@mongodb-primary:27017/betrade?authSource=admin&replicaSet=rs0');
    console.log('Connected to MongoDB');

    // Check if admin already exists
    const existingAdmin = await User.findOne({ 
      $or: [
        { email: 'admin@betrade.com' },
        { username: 'admin' },
        { role: 'admin' }
      ]
    });

    if (existingAdmin) {
      console.log('Admin user already exists:', existingAdmin.username);
      console.log('Email:', existingAdmin.email);
      process.exit(0);
    }

    // Create admin user
    const adminUser = new User({
      username: 'admin',
      email: 'admin@betrade.com',
      password: 'admin123!', // Will be hashed by pre-save middleware
      role: 'admin',
      balance: 10000, // Starting balance for testing
      balances: {
        USD: 10000,
        EUR: 8500,
        GBP: 7500
      },
      isActive: true,
      isVerified: true,
      emailVerified: true,
      phoneVerified: true
    });

    await adminUser.save();
    console.log('✅ Admin user created successfully!');
    console.log('📧 Email: admin@betrade.com');
    console.log('🔑 Password: admin123!');
    console.log('👤 Username: admin');
    console.log('💰 Starting Balance: $10,000');

    // Create a test regular user
    const testUser = new User({
      username: 'testuser',
      email: 'test@betrade.com',
      password: 'test123!',
      role: 'user',
      balance: 1000,
      balances: {
        USD: 1000,
        EUR: 850,
        GBP: 750
      },
      isActive: true,
      isVerified: true,
      emailVerified: true
    });

    await testUser.save();
    console.log('✅ Test user created successfully!');
    console.log('📧 Email: test@betrade.com');
    console.log('🔑 Password: test123!');
    console.log('👤 Username: testuser');
    console.log('💰 Starting Balance: $1,000');

  } catch (error) {
    console.error('❌ Error seeding admin user:', error);
    if (error.code === 11000) {
      console.log('User with this email or username already exists');
    }
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
    process.exit(0);
  }
}

// Run the seed function
seedAdmin();