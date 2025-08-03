const mongoose = require('mongoose');

const cryptoWalletSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  currency: {
    type: String,
    required: true,
    enum: ['BTC', 'ETH', 'USDT', 'USDC', 'BNB', 'SOL']
  },
  address: {
    type: String,
    required: true,
    unique: true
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
  network: {
    type: String,
    required: true
  },
  isActive: {
    type: Boolean,
    default: true
  },
  lastTransaction: {
    hash: String,
    amount: Number,
    type: String,
    timestamp: Date
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

cryptoWalletSchema.index({ user: 1, currency: 1 });
cryptoWalletSchema.index({ address: 1 });

module.exports = mongoose.model('CryptoWallet', cryptoWalletSchema);