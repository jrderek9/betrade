const express = require('express');
const router = express.Router();
const { auth } = require('../middleware/auth');
const Tipster = require('../models/Tipster');
const Tip = require('../models/Tip');
const User = require('../models/User');
const Bet = require('../models/Bet');

// Get all tipsters
router.get('/', async (req, res) => {
  try {
    const { 
      specialty, 
      minWinRate = 0, 
      sortBy = 'followers',
      page = 1,
      limit = 20 
    } = req.query;

    const query = {};
    if (specialty) query.specialties = specialty;
    if (minWinRate) query['stats.winRate'] = { $gte: parseFloat(minWinRate) };

    const tipsters = await Tipster.find(query)
      .populate('user', 'username')
      .sort({ [`stats.${sortBy}`]: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const count = await Tipster.countDocuments(query);

    res.json({
      tipsters,
      totalPages: Math.ceil(count / limit),
      currentPage: page,
      totalCount: count
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch tipsters' });
  }
});

// Become a tipster
router.post('/register', auth, async (req, res) => {
  try {
    const { displayName, bio, specialties, pricing } = req.body;

    const existingTipster = await Tipster.findOne({ user: req.user._id });
    if (existingTipster) {
      return res.status(400).json({ error: 'Already registered as tipster' });
    }

    const tipster = new Tipster({
      user: req.user._id,
      displayName,
      bio,
      specialties,
      pricing: pricing || {}
    });

    await tipster.save();

    // Update user role
    await User.findByIdAndUpdate(req.user._id, { role: 'tipster' });

    res.status(201).json({
      tipster,
      message: 'Successfully registered as tipster'
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to register as tipster' });
  }
});

// Get tipster profile
router.get('/:id', async (req, res) => {
  try {
    const tipster = await Tipster.findById(req.params.id)
      .populate('user', 'username');

    if (!tipster) {
      return res.status(404).json({ error: 'Tipster not found' });
    }

    // Get recent tips
    const recentTips = await Tip.find({ 
      tipster: tipster._id,
      visibility: 'public'
    })
    .populate('market', 'title')
    .sort({ createdAt: -1 })
    .limit(5);

    res.json({
      tipster,
      recentTips
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch tipster profile' });
  }
});

// Follow/unfollow tipster
router.post('/:id/follow', auth, async (req, res) => {
  try {
    const tipster = await Tipster.findById(req.params.id);
    
    if (!tipster) {
      return res.status(404).json({ error: 'Tipster not found' });
    }

    // Toggle follow status (simplified - in production, use separate collection)
    const isFollowing = req.user.following?.includes(tipster._id);
    
    if (isFollowing) {
      tipster.stats.followers -= 1;
    } else {
      tipster.stats.followers += 1;
    }
    
    await tipster.save();

    res.json({
      following: !isFollowing,
      followers: tipster.stats.followers
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update follow status' });
  }
});

// Create a tip
router.post('/tips', auth, async (req, res) => {
  try {
    const tipster = await Tipster.findOne({ user: req.user._id });
    
    if (!tipster) {
      return res.status(403).json({ error: 'Not registered as tipster' });
    }

    const {
      marketId,
      outcomeId,
      outcomeName,
      type,
      odds,
      stake,
      confidence,
      analysis,
      visibility,
      tags
    } = req.body;

    // Validate market
    const market = await Market.findById(marketId);
    if (!market || market.status !== 'active') {
      return res.status(400).json({ error: 'Market not available' });
    }

    const tip = new Tip({
      tipster: tipster._id,
      market: marketId,
      outcomeId,
      outcomeName,
      type,
      odds,
      stake,
      confidence,
      analysis,
      visibility,
      tags
    });

    await tip.save();

    // Update tipster stats
    tipster.stats.totalTips += 1;
    await tipster.save();

    res.status(201).json({
      tip,
      message: 'Tip created successfully'
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create tip' });
  }
});

// Get tips
router.get('/tips/all', async (req, res) => {
  try {
    const { 
      tipsterId,
      visibility = 'public',
      status,
      minConfidence,
      page = 1,
      limit = 20
    } = req.query;

    const query = { visibility };
    if (tipsterId) query.tipster = tipsterId;
    if (status) query.status = status;
    if (minConfidence) query.confidence = { $gte: parseInt(minConfidence) };

    const tips = await Tip.find(query)
      .populate('tipster', 'displayName stats')
      .populate('market', 'title status')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const count = await Tip.countDocuments(query);

    res.json({
      tips,
      totalPages: Math.ceil(count / limit),
      currentPage: page,
      totalCount: count
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch tips' });
  }
});

// Copy a tip (place same bet)
router.post('/tips/:id/copy', auth, async (req, res) => {
  try {
    const tip = await Tip.findById(req.params.id)
      .populate('market');

    if (!tip) {
      return res.status(404).json({ error: 'Tip not found' });
    }

    if (tip.market.status !== 'active') {
      return res.status(400).json({ error: 'Market no longer active' });
    }

    const { stake = tip.stake } = req.body;

    // Place the bet
    const bet = new Bet({
      user: req.user._id,
      market: tip.market._id,
      outcomeId: tip.outcomeId,
      type: tip.type,
      odds: tip.odds,
      stake
    });

    await bet.save();

    // Record the copy
    tip.sharedBets.push({
      user: req.user._id,
      betId: bet._id,
      stake
    });
    tip.engagement.copies += 1;
    await tip.save();

    res.json({
      bet,
      message: 'Tip copied successfully'
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to copy tip' });
  }
});

// Get leaderboard
router.get('/leaderboard', async (req, res) => {
  try {
    const { period = 'month', limit = 10 } = req.query;

    // Calculate date range
    const startDate = new Date();
    if (period === 'week') {
      startDate.setDate(startDate.getDate() - 7);
    } else if (period === 'month') {
      startDate.setMonth(startDate.getMonth() - 1);
    } else if (period === 'all-time') {
      startDate.setFullYear(2020);
    }

    const leaderboard = await Tipster.aggregate([
      {
        $lookup: {
          from: 'tips',
          localField: '_id',
          foreignField: 'tipster',
          as: 'recentTips'
        }
      },
      {
        $project: {
          displayName: 1,
          'stats.winRate': 1,
          'stats.roi': 1,
          'stats.profit': 1,
          'stats.followers': 1,
          level: 1,
          recentProfit: {
            $sum: {
              $map: {
                input: {
                  $filter: {
                    input: '$recentTips',
                    cond: {
                      $and: [
                        { $gte: ['$$this.createdAt', startDate] },
                        { $in: ['$$this.status', ['won', 'lost']] }
                      ]
                    }
                  }
                },
                as: 'tip',
                in: { $ifNull: ['$$tip.result.profit', 0] }
              }
            }
          }
        }
      },
      {
        $sort: { recentProfit: -1 }
      },
      {
        $limit: parseInt(limit)
      }
    ]);

    res.json(leaderboard);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch leaderboard' });
  }
});

module.exports = router;