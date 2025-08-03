const mongoose = require('mongoose');

const tipSchema = new mongoose.Schema({
  tipster: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Tipster',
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
  outcomeName: String,
  type: {
    type: String,
    enum: ['back', 'lay'],
    default: 'back'
  },
  odds: {
    type: Number,
    required: true,
    min: 1.01
  },
  stake: {
    type: Number,
    required: true,
    default: 10 // Recommended stake units
  },
  confidence: {
    type: Number,
    min: 1,
    max: 5,
    required: true
  },
  analysis: {
    type: String,
    required: true,
    minlength: 50
  },
  visibility: {
    type: String,
    enum: ['public', 'followers', 'premium'],
    default: 'followers'
  },
  tags: [String],
  status: {
    type: String,
    enum: ['pending', 'won', 'lost', 'void', 'partial'],
    default: 'pending'
  },
  result: {
    profit: Number,
    settledAt: Date
  },
  engagement: {
    likes: { type: Number, default: 0 },
    views: { type: Number, default: 0 },
    copies: { type: Number, default: 0 }
  },
  sharedBets: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    betId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Bet'
    },
    stake: Number,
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

tipSchema.index({ tipster: 1, status: 1 });
tipSchema.index({ market: 1 });
tipSchema.index({ visibility: 1, createdAt: -1 });

module.exports = mongoose.model('Tip', tipSchema);