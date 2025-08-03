const mongoose = require('mongoose');

const betSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  market: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Market',
    required: true
  },
  outcomeId: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: ['back', 'lay'],
    required: true
  },
  betType: {
    type: String,
    enum: ['single', 'multiple', 'accumulator', 'system', 'betbuilder'],
    default: 'single'
  },
  legs: [{
    market: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Market'
    },
    outcomeId: String,
    outcomeName: String,
    odds: Number,
    stake: Number
  }],
  systemType: {
    type: String, // e.g., "2/3", "3/4" for system bets
    default: null
  },
  totalOdds: {
    type: Number,
    default: null // For multiples/accumulators
  },
  odds: {
    type: Number,
    required: true,
    min: 1.01
  },
  stake: {
    type: Number,
    required: true,
    min: 0.01
  },
  potentialWin: {
    type: Number,
    required: true
  },
  potentialLiability: {
    type: Number,
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'matched', 'partially-matched', 'cancelled', 'won', 'lost', 'void'],
    default: 'pending'
  },
  matchedAmount: {
    type: Number,
    default: 0,
    min: 0
  },
  unmatchedAmount: {
    type: Number,
    default: function() {
      return this.stake;
    }
  },
  commission: {
    type: Number,
    default: 0
  },
  netWin: {
    type: Number,
    default: 0
  },
  matchedBets: [{
    betId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Bet'
    },
    amount: Number,
    odds: Number,
    matchedAt: {
      type: Date,
      default: Date.now
    }
  }],
  placedAt: {
    type: Date,
    default: Date.now
  },
  settledAt: Date,
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

betSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  
  if (this.type === 'back') {
    this.potentialWin = (this.stake * this.odds) - this.stake;
    this.potentialLiability = this.stake;
  } else {
    this.potentialWin = this.stake;
    this.potentialLiability = (this.stake * this.odds) - this.stake;
  }
  
  next();
});

betSchema.index({ user: 1, status: 1 });
betSchema.index({ market: 1, outcomeId: 1, type: 1, status: 1 });
betSchema.index({ placedAt: -1 });

module.exports = mongoose.model('Bet', betSchema);