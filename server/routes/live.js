const express = require('express');
const router = express.Router();
const { auth } = require('../middleware/auth');
const LiveData = require('../models/LiveData');
const Market = require('../models/Market');

// Get live data for market
router.get('/market/:marketId', async (req, res) => {
  try {
    const liveData = await LiveData.findOne({ market: req.params.marketId })
      .populate('market', 'title status');

    if (!liveData) {
      return res.status(404).json({ error: 'No live data available' });
    }

    res.json(liveData);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch live data' });
  }
});

// Get all live markets
router.get('/markets', async (req, res) => {
  try {
    const { sport, status = 'live' } = req.query;
    
    const query = { 'matchData.status': status };
    if (sport) query.sport = sport;

    const liveMarkets = await LiveData.find(query)
      .populate('market', 'title status outcomes totalVolume')
      .sort({ 'matchData.currentMinute': -1 });

    res.json(liveMarkets);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch live markets' });
  }
});

// Subscribe to live updates
router.post('/subscribe/:marketId', auth, async (req, res) => {
  try {
    const marketId = req.params.marketId;
    const io = req.app.get('io');
    
    // Join live updates room
    const socketId = req.body.socketId;
    if (socketId) {
      io.sockets.sockets.get(socketId)?.join(`live-${marketId}`);
    }

    res.json({ 
      message: 'Subscribed to live updates',
      channel: `live-${marketId}`
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to subscribe' });
  }
});

// Get match statistics
router.get('/stats/:marketId', async (req, res) => {
  try {
    const liveData = await LiveData.findOne({ market: req.params.marketId });

    if (!liveData) {
      return res.status(404).json({ error: 'No statistics available' });
    }

    // Enhanced statistics with visualizations data
    const stats = {
      basic: liveData.statistics,
      momentum: calculateMomentum(liveData.events),
      heatmap: generateHeatmap(liveData.events),
      timeline: liveData.events.map(event => ({
        type: event.type,
        minute: event.minute,
        team: event.team,
        impact: getEventImpact(event.type)
      }))
    };

    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch statistics' });
  }
});

// Get live streams
router.get('/stream/:marketId', auth, async (req, res) => {
  try {
    const liveData = await LiveData.findOne({ market: req.params.marketId });

    if (!liveData || !liveData.streamUrl) {
      return res.status(404).json({ error: 'No stream available' });
    }

    // Check user's subscription level
    const user = await User.findById(req.user._id);
    if (user.vipLevel < 2) {
      return res.status(403).json({ 
        error: 'Premium subscription required for live streams' 
      });
    }

    res.json({
      streamUrl: liveData.streamUrl,
      quality: user.vipLevel >= 3 ? 'HD' : 'SD'
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch stream' });
  }
});

// Helper functions
function calculateMomentum(events) {
  const recentEvents = events.slice(-10);
  const homeEvents = recentEvents.filter(e => e.team === 'home').length;
  const awayEvents = recentEvents.filter(e => e.team === 'away').length;
  
  return {
    home: (homeEvents / recentEvents.length) * 100,
    away: (awayEvents / recentEvents.length) * 100
  };
}

function generateHeatmap(events) {
  // Simplified heatmap generation
  const periods = [0, 15, 30, 45, 60, 75, 90];
  return periods.map(period => ({
    period,
    homeActivity: events.filter(e => 
      e.team === 'home' && 
      e.minute >= period && 
      e.minute < period + 15
    ).length,
    awayActivity: events.filter(e => 
      e.team === 'away' && 
      e.minute >= period && 
      e.minute < period + 15
    ).length
  }));
}

function getEventImpact(type) {
  const impacts = {
    'goal': 10,
    'red-card': 8,
    'penalty': 7,
    'yellow-card': 3,
    'substitution': 2,
    'var': 5
  };
  return impacts[type] || 1;
}

// Admin route to update live data
router.post('/update/:marketId', auth, async (req, res) => {
  try {
    // Check admin role
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }

    const { matchData, statistics, event } = req.body;
    
    let liveData = await LiveData.findOne({ market: req.params.marketId });
    
    if (!liveData) {
      liveData = new LiveData({ 
        market: req.params.marketId,
        sport: req.body.sport || 'football'
      });
    }

    if (matchData) {
      Object.assign(liveData.matchData, matchData);
    }
    
    if (statistics) {
      Object.assign(liveData.statistics, statistics);
    }
    
    if (event) {
      liveData.events.push(event);
    }
    
    liveData.lastUpdate = new Date();
    await liveData.save();

    // Emit real-time update
    const io = req.app.get('io');
    io.to(`live-${req.params.marketId}`).emit('live-update', {
      matchData: liveData.matchData,
      statistics: liveData.statistics,
      latestEvent: event
    });

    res.json({ message: 'Live data updated' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update live data' });
  }
});

module.exports = router;