const mongoose = require('mongoose');

const tipsterSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  displayName: {
    type: String,
    required: true
  },
  bio: {
    type: String,
    maxlength: 500
  },
  avatar: String,
  specialties: [{
    type: String,
    enum: ['football', 'basketball', 'tennis', 'cricket', 'esports', 'politics', 'entertainment']
  }],
  stats: {
    totalTips: { type: Number, default: 0 },
    winningTips: { type: Number, default: 0 },
    winRate: { type: Number, default: 0 },
    averageOdds: { type: Number, default: 0 },
    roi: { type: Number, default: 0 }, // Return on Investment
    profit: { type: Number, default: 0 },
    followers: { type: Number, default: 0 },
    monthlyProfit: { type: Number, default: 0 }
  },
  pricing: {
    subscriptionFee: { type: Number, default: 0 }, // Monthly fee
    payPerTip: { type: Number, default: 0 }, // Per tip fee
    freeTrialDays: { type: Number, default: 0 }
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  level: {
    type: String,
    enum: ['bronze', 'silver', 'gold', 'platinum', 'diamond'],
    default: 'bronze'
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

tipsterSchema.methods.updateStats = async function() {
  const Tip = mongoose.model('Tip');
  const tips = await Tip.find({ tipster: this._id, status: { $in: ['won', 'lost'] } });
  
  this.stats.totalTips = tips.length;
  this.stats.winningTips = tips.filter(tip => tip.status === 'won').length;
  this.stats.winRate = this.stats.totalTips > 0 
    ? (this.stats.winningTips / this.stats.totalTips) * 100 
    : 0;
  
  // Calculate profit and ROI
  let totalStake = 0;
  let totalReturn = 0;
  
  tips.forEach(tip => {
    totalStake += tip.stake;
    if (tip.status === 'won') {
      totalReturn += tip.stake * tip.odds;
    }
  });
  
  this.stats.profit = totalReturn - totalStake;
  this.stats.roi = totalStake > 0 ? ((totalReturn - totalStake) / totalStake) * 100 : 0;
  
  await this.save();
};

module.exports = mongoose.model('Tipster', tipsterSchema);