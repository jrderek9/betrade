const mongoose = require('mongoose');

const cashOutRequestSchema = new mongoose.Schema({
  bet: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Bet',
    required: true
  },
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
  requestedAmount: {
    type: Number,
    required: true,
    min: 0
  },
  currentOdds: {
    type: Number,
    required: true,
    min: 1.01
  },
  originalStake: {
    type: Number,
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'accepted', 'rejected', 'expired'],
    default: 'pending'
  },
  expiresAt: {
    type: Date,
    default: () => new Date(+new Date() + 10000) // 10 seconds
  },
  processedAt: Date,
  createdAt: {
    type: Date,
    default: Date.now
  }
});

cashOutRequestSchema.index({ bet: 1, status: 1 });
cashOutRequestSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model('CashOutRequest', cashOutRequestSchema);