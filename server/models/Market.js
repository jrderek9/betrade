const mongoose = require('mongoose');

const marketSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true
  },
  category: {
    type: String,
    required: true,
    enum: ['sports', 'politics', 'entertainment', 'crypto', 'finance', 'weather', 'social', 'elections', 'development', 'health', 'other']
  },
  subcategory: {
    type: String,
    trim: true
  },
  region: {
    type: String,
    trim: true
  },
  tags: [{
    type: String,
    trim: true
  }],
  language: {
    type: String,
    default: 'en'
  },
  status: {
    type: String,
    enum: ['pending', 'active', 'suspended', 'closed', 'settled'],
    default: 'pending'
  },
  outcomes: [{
    id: {
      type: String,
      required: true
    },
    name: {
      type: String,
      required: true
    },
    odds: {
      back: {
        type: Number,
        min: 1.01,
        default: 2.0
      },
      lay: {
        type: Number,
        min: 1.01,
        default: 2.0
      }
    },
    volume: {
      type: Number,
      default: 0,
      min: 0
    },
    winner: {
      type: Boolean,
      default: false
    }
  }],
  startTime: {
    type: Date,
    required: true
  },
  endTime: Date,
  settledAt: Date,
  totalVolume: {
    type: Number,
    default: 0,
    min: 0
  },
  totalMatched: {
    type: Number,
    default: 0,
    min: 0
  },
  commission: {
    type: Number,
    default: 0.02,
    min: 0,
    max: 0.1
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

marketSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

marketSchema.index({ status: 1, category: 1 });
marketSchema.index({ startTime: 1 });
marketSchema.index({ createdBy: 1 });

module.exports = mongoose.model('Market', marketSchema);