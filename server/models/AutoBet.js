const mongoose = require('mongoose');

const autoBetSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  name: {
    type: String,
    required: true
  },
  strategy: {
    type: {
      type: String,
      enum: ['martingale', 'fibonacci', 'flat', 'kelly', 'custom'],
      required: true
    },
    parameters: {
      initialStake: { type: Number, required: true },
      maxStake: { type: Number, required: true },
      stopLoss: { type: Number, required: true },
      takeProfit: { type: Number, required: true },
      multiplier: { type: Number, default: 2 } // For martingale
    }
  },
  marketFilters: {
    categories: [String],
    minOdds: { type: Number, default: 1.01 },
    maxOdds: { type: Number, default: 100 },
    keywords: [String],
    excludeKeywords: [String]
  },
  betPreferences: {
    type: {
      type: String,
      enum: ['back', 'lay', 'both'],
      default: 'back'
    },
    maxBetsPerDay: { type: Number, default: 10 },
    minMarketLiquidity: { type: Number, default: 1000 }
  },
  status: {
    type: String,
    enum: ['active', 'paused', 'stopped', 'completed'],
    default: 'paused'
  },
  performance: {
    totalBets: { type: Number, default: 0 },
    wonBets: { type: Number, default: 0 },
    totalStaked: { type: Number, default: 0 },
    totalReturns: { type: Number, default: 0 },
    currentStreak: { type: Number, default: 0 },
    maxDrawdown: { type: Number, default: 0 }
  },
  executionLog: [{
    betId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Bet'
    },
    market: String,
    stake: Number,
    odds: Number,
    result: String,
    profit: Number,
    timestamp: {
      type: Date,
      default: Date.now
    }
  }],
  createdAt: {
    type: Date,
    default: Date.now
  }
});

autoBetSchema.index({ user: 1, status: 1 });

module.exports = mongoose.model('AutoBet', autoBetSchema);