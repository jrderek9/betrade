const mongoose = require('mongoose');

const betBuilderSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  title: {
    type: String,
    required: true
  },
  selections: [{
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
    odds: {
      type: Number,
      required: true,
      min: 1.01
    }
  }],
  combinedOdds: {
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
  status: {
    type: String,
    enum: ['pending', 'won', 'lost', 'partially-won', 'void', 'cashed-out'],
    default: 'pending'
  },
  winningSelections: {
    type: Number,
    default: 0
  },
  settledSelections: {
    type: Number,
    default: 0
  },
  cashOutAmount: Number,
  placedAt: {
    type: Date,
    default: Date.now
  },
  settledAt: Date
});

betBuilderSchema.pre('save', function(next) {
  if (this.isNew) {
    this.combinedOdds = this.selections.reduce((acc, sel) => acc * sel.odds, 1);
    this.potentialWin = (this.stake * this.combinedOdds) - this.stake;
  }
  next();
});

betBuilderSchema.index({ user: 1, status: 1 });
betBuilderSchema.index({ placedAt: -1 });

module.exports = mongoose.model('BetBuilder', betBuilderSchema);