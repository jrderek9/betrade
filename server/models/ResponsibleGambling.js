const mongoose = require('mongoose');

const responsibleGamblingSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  limits: {
    daily: {
      deposit: { type: Number, default: null },
      loss: { type: Number, default: null },
      wagering: { type: Number, default: null }
    },
    weekly: {
      deposit: { type: Number, default: null },
      loss: { type: Number, default: null },
      wagering: { type: Number, default: null }
    },
    monthly: {
      deposit: { type: Number, default: null },
      loss: { type: Number, default: null },
      wagering: { type: Number, default: null }
    }
  },
  timeRestrictions: {
    sessionLimit: { type: Number, default: null }, // Minutes per session
    coolOffPeriod: { type: Number, default: null }, // Minutes between sessions
    timeOutUntil: Date,
    selfExclusionUntil: Date
  },
  realityCheck: {
    enabled: { type: Boolean, default: false },
    intervalMinutes: { type: Number, default: 60 },
    lastCheck: Date
  },
  activityAlerts: {
    enabled: { type: Boolean, default: true },
    thresholds: {
      consecutiveLosses: { type: Number, default: 5 },
      sessionDuration: { type: Number, default: 120 }, // Minutes
      totalSpent: { type: Number, default: 100 }
    }
  },
  currentSession: {
    startTime: Date,
    deposits: { type: Number, default: 0 },
    wagered: { type: Number, default: 0 },
    netPosition: { type: Number, default: 0 }
  },
  history: [{
    date: Date,
    deposits: Number,
    withdrawals: Number,
    wagered: Number,
    won: Number,
    lost: Number,
    sessionMinutes: Number
  }],
  assessmentScore: {
    score: Number,
    assessedAt: Date,
    riskLevel: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'low'
    }
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

responsibleGamblingSchema.methods.checkLimits = function(type, amount) {
  const today = new Date();
  const limits = this.limits;
  
  // Check daily limits
  if (limits.daily[type] && this.currentSession[type] + amount > limits.daily[type]) {
    return { allowed: false, reason: `Daily ${type} limit exceeded` };
  }
  
  // Additional weekly/monthly checks would go here
  
  return { allowed: true };
};

module.exports = mongoose.model('ResponsibleGambling', responsibleGamblingSchema);