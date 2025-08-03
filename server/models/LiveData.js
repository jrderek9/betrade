const mongoose = require('mongoose');

const liveDataSchema = new mongoose.Schema({
  market: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Market',
    required: true,
    unique: true
  },
  sport: {
    type: String,
    required: true
  },
  matchData: {
    homeTeam: String,
    awayTeam: String,
    homeScore: { type: Number, default: 0 },
    awayScore: { type: Number, default: 0 },
    currentMinute: Number,
    period: String,
    status: {
      type: String,
      enum: ['pre-match', 'live', 'half-time', 'finished', 'postponed', 'cancelled'],
      default: 'pre-match'
    }
  },
  statistics: {
    possession: {
      home: Number,
      away: Number
    },
    shots: {
      home: Number,
      away: Number
    },
    shotsOnTarget: {
      home: Number,
      away: Number
    },
    corners: {
      home: Number,
      away: Number
    },
    fouls: {
      home: Number,
      away: Number
    },
    yellowCards: {
      home: Number,
      away: Number
    },
    redCards: {
      home: Number,
      away: Number
    }
  },
  events: [{
    type: {
      type: String,
      enum: ['goal', 'yellow-card', 'red-card', 'substitution', 'penalty', 'var']
    },
    minute: Number,
    team: String,
    player: String,
    details: String,
    timestamp: {
      type: Date,
      default: Date.now
    }
  }],
  streamUrl: String,
  lastUpdate: {
    type: Date,
    default: Date.now
  }
});

liveDataSchema.index({ market: 1 });
liveDataSchema.index({ 'matchData.status': 1 });

module.exports = mongoose.model('LiveData', liveDataSchema);