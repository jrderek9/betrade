const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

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
  vipLevel: {
    type: Number,
    default: 0,
    min: 0,
    max: 5
  },
  profile: {
    firstName: String,
    lastName: String,
    dateOfBirth: Date,
    country: String,
    phone: String,
    avatar: String,
    bio: String,
    preferences: {
      notifications: {
        email: { type: Boolean, default: true },
        sms: { type: Boolean, default: false },
        push: { type: Boolean, default: true }
      },
      betSlipSettings: {
        acceptOddsChange: { type: Boolean, default: false },
        oneClickBetting: { type: Boolean, default: false },
        defaultStake: { type: Number, default: 10 }
      },
      displaySettings: {
        oddsFormat: {
          type: String,
          enum: ['decimal', 'fractional', 'american'],
          default: 'decimal'
        },
        timezone: String,
        language: { type: String, default: 'en' }
      }
    }
  },
  kyc: {
    status: {
      type: String,
      enum: ['pending', 'submitted', 'verified', 'rejected'],
      default: 'pending'
    },
    documents: [{
      type: String,
      url: String,
      uploadedAt: Date,
      verifiedAt: Date
    }],
    level: {
      type: Number,
      default: 0
    }
  },
  referral: {
    code: String,
    referredBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    referralCount: { type: Number, default: 0 },
    earnings: { type: Number, default: 0 }
  },
  loyalty: {
    points: { type: Number, default: 0 },
    tier: {
      type: String,
      enum: ['bronze', 'silver', 'gold', 'platinum', 'diamond'],
      default: 'bronze'
    },
    totalWagered: { type: Number, default: 0 },
    cashbackRate: { type: Number, default: 0.001 }
  },
  stats: {
    totalBets: { type: Number, default: 0 },
    wonBets: { type: Number, default: 0 },
    totalWagered: { type: Number, default: 0 },
    totalWon: { type: Number, default: 0 },
    biggestWin: { type: Number, default: 0 },
    favoriteCategory: String,
    lastBetDate: Date
  },
  isActive: {
    type: Boolean,
    default: true
  },
  verificationToken: String,
  isVerified: {
    type: Boolean,
    default: false
  },
  twoFactorSecret: String,
  twoFactorEnabled: {
    type: Boolean,
    default: false
  },
  resetPasswordToken: String,
  resetPasswordExpires: Date,
  lastLogin: Date,
  loginHistory: [{
    ip: String,
    userAgent: String,
    timestamp: Date,
    location: String
  }],
  createdAt: {
    type: Date,
    default: Date.now
  }
});

userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  
  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.toJSON = function() {
  const obj = this.toObject();
  delete obj.password;
  delete obj.verificationToken;
  delete obj.resetPasswordToken;
  delete obj.resetPasswordExpires;
  return obj;
};

module.exports = mongoose.model('User', userSchema);