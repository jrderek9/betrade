const express = require('express');
const router = express.Router();
const { auth, adminAuth } = require('../middleware/auth');
const Market = require('../models/Market');
const Bet = require('../models/Bet');

// Get market statistics
router.get('/stats', async (req, res) => {
  try {
    // Get total volume
    const volumeResult = await Market.aggregate([
      { $group: { _id: null, totalVolume: { $sum: '$totalVolume' } } }
    ]);

    // Get active markets count
    const activeMarkets = await Market.countDocuments({ status: 'active' });

    // Get total bets count
    const totalBets = await Bet.countDocuments();

    // Get top category by volume
    const topCategoryResult = await Market.aggregate([
      { $group: { 
        _id: '$category', 
        totalVolume: { $sum: '$totalVolume' },
        count: { $sum: 1 }
      }},
      { $sort: { totalVolume: -1 } },
      { $limit: 1 }
    ]);

    res.json({
      totalVolume: volumeResult[0]?.totalVolume || 0,
      activeMarkets,
      totalBets,
      topCategory: topCategoryResult[0]?._id || 'sports'
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get all markets
router.get('/', async (req, res) => {
  try {
    const { status, category, page = 1, limit = 20, sortBy = 'startTime' } = req.query;
    const query = {};

    if (status) query.status = status;
    if (category) query.category = category;

    // Define sort options
    const sortOptions = {
      'volume': { totalVolume: -1 },
      'startTime': { startTime: 1 },
      'totalMatched': { totalMatched: -1 },
      'createdAt': { createdAt: -1 }
    };

    const sortOption = sortOptions[sortBy] || { startTime: 1 };

    const markets = await Market.find(query)
      .sort(sortOption)
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .populate('createdBy', 'username');

    const count = await Market.countDocuments(query);

    res.json({
      markets,
      totalPages: Math.ceil(count / limit),
      currentPage: parseInt(page),
      totalCount: count
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get single market
router.get('/:id', async (req, res) => {
  try {
    const market = await Market.findById(req.params.id)
      .populate('createdBy', 'username');

    if (!market) {
      return res.status(404).json({ error: 'Market not found' });
    }

    res.json(market);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Create market (admin only)
router.post('/', adminAuth, async (req, res) => {
  try {
    const { title, description, category, outcomes, startTime } = req.body;

    const market = new Market({
      title,
      description,
      category,
      outcomes: outcomes.map(outcome => ({
        id: outcome.id || Math.random().toString(36).substr(2, 9),
        name: outcome.name,
        odds: {
          back: outcome.initialBackOdds || 2.0,
          lay: outcome.initialLayOdds || 2.0
        }
      })),
      startTime,
      createdBy: req.user._id
    });

    await market.save();

    res.status(201).json(market);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Update market status (admin only)
router.patch('/:id/status', adminAuth, async (req, res) => {
  try {
    const { status } = req.body;
    const market = await Market.findById(req.params.id);

    if (!market) {
      return res.status(404).json({ error: 'Market not found' });
    }

    market.status = status;
    await market.save();

    // Emit real-time update
    const io = req.app.get('io');
    io.to(`market-${market._id}`).emit('market-update', {
      marketId: market._id,
      status: market.status
    });

    res.json(market);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get market statistics
router.get('/:id/stats', async (req, res) => {
  try {
    const marketId = req.params.id;
    
    // Get active bets count
    const activeBets = await Bet.countDocuments({
      market: marketId,
      status: { $in: ['pending', 'matched'] }
    });
    
    // Get recent volume (last hour)
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const recentBets = await Bet.find({
      market: marketId,
      placedAt: { $gte: oneHourAgo }
    });
    
    const recentVolume = recentBets.reduce((sum, bet) => sum + bet.stake, 0);
    
    res.json({
      activeBets,
      recentVolume,
      priceMovement: 'stable' // This could be calculated based on odds history
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get market order book
router.get('/:id/orderbook', async (req, res) => {
  try {
    const { outcomeId } = req.query;
    
    const backBets = await Bet.find({
      market: req.params.id,
      outcomeId,
      type: 'back',
      status: 'pending'
    })
    .sort({ odds: -1, placedAt: 1 })
    .limit(10)
    .select('odds unmatchedAmount');

    const layBets = await Bet.find({
      market: req.params.id,
      outcomeId,
      type: 'lay',
      status: 'pending'
    })
    .sort({ odds: 1, placedAt: 1 })
    .limit(10)
    .select('odds unmatchedAmount');

    res.json({
      back: backBets,
      lay: layBets
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Settle market (admin only)
router.post('/:id/settle', adminAuth, async (req, res) => {
  try {
    const { winningOutcomeId } = req.body;
    const market = await Market.findById(req.params.id);

    if (!market) {
      return res.status(404).json({ error: 'Market not found' });
    }

    if (market.status !== 'closed') {
      return res.status(400).json({ error: 'Market must be closed before settling' });
    }

    // Mark winning outcome
    market.outcomes = market.outcomes.map(outcome => ({
      ...outcome.toObject(),
      winner: outcome.id === winningOutcomeId
    }));
    market.status = 'settled';
    market.settledAt = new Date();
    await market.save();

    // Process all bets for this market
    const bets = await Bet.find({ 
      market: market._id, 
      status: { $in: ['matched', 'partially-matched'] }
    });

    for (const bet of bets) {
      if (bet.outcomeId === winningOutcomeId) {
        bet.status = 'won';
        // Calculate winnings based on matched amount
        const winAmount = bet.type === 'back' 
          ? (bet.matchedAmount * bet.odds) - bet.matchedAmount
          : bet.matchedAmount;
        bet.netWin = winAmount * (1 - market.commission);
      } else {
        bet.status = 'lost';
        bet.netWin = -bet.matchedAmount;
      }
      await bet.save();
    }

    res.json({ message: 'Market settled successfully', market });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;