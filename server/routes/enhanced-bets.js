const express = require('express');
const router = express.Router();
const { auth } = require('../middleware/auth');
const Bet = require('../models/Bet');
const Market = require('../models/Market');
const User = require('../models/User');
const Transaction = require('../models/Transaction');

// Place multiple/accumulator/system/betbuilder bet
router.post('/multiple', auth, async (req, res) => {
  try {
    const { betType, legs, systemType, totalStake, totalOdds } = req.body;
    const user = await User.findById(req.user._id);

    // Validate bet type
    const validBetTypes = ['multiple', 'accumulator', 'system', 'betbuilder'];
    if (!validBetTypes.includes(betType)) {
      return res.status(400).json({ error: 'Invalid bet type' });
    }

    // Validate minimum legs
    if (legs.length < 2) {
      return res.status(400).json({ error: 'Multiple bets require at least 2 selections' });
    }

    // Check user balance
    if (user.balance < totalStake) {
      return res.status(400).json({ error: 'Insufficient balance' });
    }

    // Validate markets exist and are active
    const marketIds = legs.map(leg => leg.market);
    const markets = await Market.find({ 
      _id: { $in: marketIds }, 
      status: 'active' 
    });

    if (markets.length !== marketIds.length) {
      return res.status(400).json({ error: 'One or more markets are not available' });
    }

    // For bet builder, check all legs are from same market
    if (betType === 'betbuilder') {
      const uniqueMarkets = [...new Set(marketIds.map(id => id.toString()))];
      if (uniqueMarkets.length > 1) {
        return res.status(400).json({ error: 'Bet builder selections must be from the same market' });
      }
    }

    // Calculate potential win based on bet type
    let potentialWin = 0;
    let potentialLiability = totalStake;

    if (betType === 'multiple' || betType === 'accumulator') {
      potentialWin = totalStake * totalOdds - totalStake;
    } else if (betType === 'system') {
      // Simplified system bet calculation
      const [min, total] = systemType.split('/').map(Number);
      const avgOdds = legs.reduce((sum, leg) => sum + leg.odds, 0) / legs.length;
      potentialWin = totalStake * avgOdds * 0.8; // Reduced for system bet risk
    } else if (betType === 'betbuilder') {
      // Bet builder with correlation reduction
      const combinedOdds = legs.reduce((acc, leg) => acc * leg.odds, 1) * 0.9;
      potentialWin = totalStake * combinedOdds - totalStake;
    }

    // Create the bet
    const bet = new Bet({
      user: req.user._id,
      market: legs[0].market, // Primary market for single market bets
      outcomeId: legs[0].outcomeId,
      type: 'back',
      betType,
      legs,
      systemType: betType === 'system' ? systemType : undefined,
      totalOdds: betType !== 'single' ? totalOdds : undefined,
      odds: totalOdds,
      stake: totalStake,
      potentialWin,
      potentialLiability,
      status: 'pending'
    });

    await bet.save();

    // Deduct stake from user balance
    user.balance -= totalStake;
    await user.save();

    // Create transaction
    await Transaction.create({
      user: req.user._id,
      type: 'bet-placed',
      amount: -totalStake,
      balanceBefore: user.balance + totalStake,
      balanceAfter: user.balance,
      reference: `BET-${bet._id}`,
      relatedBet: bet._id,
      status: 'completed',
      metadata: {
        betType,
        legsCount: legs.length,
        totalOdds
      }
    });

    res.status(201).json({
      message: `${betType} bet placed successfully`,
      bet: bet.toObject(),
      newBalance: user.balance
    });

  } catch (error) {
    console.error('Error placing multiple bet:', error);
    res.status(500).json({ error: 'Failed to place bet' });
  }
});

// Get bet history with enhanced filtering
router.get('/history', auth, async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 20, 
      betType, 
      status, 
      startDate, 
      endDate 
    } = req.query;

    const query = { user: req.user._id };
    
    if (betType) query.betType = betType;
    if (status) query.status = status;
    if (startDate || endDate) {
      query.placedAt = {};
      if (startDate) query.placedAt.$gte = new Date(startDate);
      if (endDate) query.placedAt.$lte = new Date(endDate);
    }

    const bets = await Bet.find(query)
      .populate('market', 'title category')
      .populate('legs.market', 'title category')
      .sort({ placedAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const totalBets = await Bet.countDocuments(query);

    // Calculate statistics
    const stats = await Bet.aggregate([
      { $match: { user: req.user._id } },
      {
        $group: {
          _id: '$betType',
          count: { $sum: 1 },
          totalStaked: { $sum: '$stake' },
          totalWon: { 
            $sum: { 
              $cond: [
                { $eq: ['$status', 'won'] }, 
                '$netWin', 
                0 
              ] 
            } 
          },
          winRate: {
            $avg: {
              $cond: [
                { $eq: ['$status', 'won'] },
                1,
                0
              ]
            }
          }
        }
      }
    ]);

    res.json({
      bets,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(totalBets / limit),
        totalBets,
        hasMore: page * limit < totalBets
      },
      stats
    });

  } catch (error) {
    console.error('Error fetching bet history:', error);
    res.status(500).json({ error: 'Failed to fetch bet history' });
  }
});

// Get bet details with legs
router.get('/:id/details', auth, async (req, res) => {
  try {
    const bet = await Bet.findOne({
      _id: req.params.id,
      user: req.user._id
    })
      .populate('market', 'title category outcomes')
      .populate('legs.market', 'title category outcomes');

    if (!bet) {
      return res.status(404).json({ error: 'Bet not found' });
    }

    // Add outcome details for each leg
    const betWithDetails = bet.toObject();
    if (bet.legs && bet.legs.length > 0) {
      betWithDetails.legs = bet.legs.map(leg => {
        const market = leg.market;
        const outcome = market.outcomes.find(o => o.id === leg.outcomeId);
        return {
          ...leg,
          outcomeName: outcome ? outcome.name : leg.outcomeName,
          currentOdds: outcome ? outcome.odds.back : null,
          marketTitle: market.title,
          marketCategory: market.category
        };
      });
    }

    res.json(betWithDetails);

  } catch (error) {
    console.error('Error fetching bet details:', error);
    res.status(500).json({ error: 'Failed to fetch bet details' });
  }
});

// Cash out bet (if applicable)
router.post('/:id/cashout', auth, async (req, res) => {
  try {
    const bet = await Bet.findOne({
      _id: req.params.id,
      user: req.user._id,
      status: { $in: ['pending', 'matched'] }
    });

    if (!bet) {
      return res.status(404).json({ error: 'Bet not found or cannot be cashed out' });
    }

    // Calculate cash out value (simplified)
    let cashOutValue = 0;
    if (bet.betType === 'single') {
      cashOutValue = bet.stake * 0.85; // 85% of stake
    } else {
      // For multiples, calculate based on current market odds
      cashOutValue = bet.stake * 0.7; // 70% for multiples (more risk)
    }

    // Update bet status
    bet.status = 'cancelled';
    bet.netWin = cashOutValue - bet.stake;
    bet.settledAt = new Date();
    await bet.save();

    // Refund user
    const user = await User.findById(req.user._id);
    user.balance += cashOutValue;
    await user.save();

    // Create transaction
    await Transaction.create({
      user: req.user._id,
      type: 'cashout',
      amount: cashOutValue,
      balanceBefore: user.balance - cashOutValue,
      balanceAfter: user.balance,
      reference: `CASHOUT-${bet._id}`,
      relatedBet: bet._id,
      status: 'completed'
    });

    res.json({
      message: 'Bet cashed out successfully',
      cashOutValue,
      newBalance: user.balance
    });

  } catch (error) {
    console.error('Error cashing out bet:', error);
    res.status(500).json({ error: 'Failed to cash out bet' });
  }
});

// Get bet statistics
router.get('/statistics', auth, async (req, res) => {
  try {
    const userId = req.user._id;

    const stats = await Bet.aggregate([
      { $match: { user: userId } },
      {
        $group: {
          _id: null,
          totalBets: { $sum: 1 },
          totalStaked: { $sum: '$stake' },
          totalWon: { 
            $sum: { 
              $cond: [
                { $eq: ['$status', 'won'] }, 
                { $add: ['$stake', '$netWin'] }, 
                0 
              ] 
            } 
          },
          wonBets: {
            $sum: {
              $cond: [{ $eq: ['$status', 'won'] }, 1, 0]
            }
          },
          lostBets: {
            $sum: {
              $cond: [{ $eq: ['$status', 'lost'] }, 1, 0]
            }
          },
          pendingBets: {
            $sum: {
              $cond: [{ $in: ['$status', ['pending', 'matched']] }, 1, 0]
            }
          }
        }
      }
    ]);

    const betTypeStats = await Bet.aggregate([
      { $match: { user: userId } },
      {
        $group: {
          _id: '$betType',
          count: { $sum: 1 },
          totalStaked: { $sum: '$stake' },
          winRate: {
            $avg: {
              $cond: [
                { $eq: ['$status', 'won'] },
                1,
                0
              ]
            }
          }
        }
      }
    ]);

    const result = stats[0] || {
      totalBets: 0,
      totalStaked: 0,
      totalWon: 0,
      wonBets: 0,
      lostBets: 0,
      pendingBets: 0
    };

    result.profit = result.totalWon - result.totalStaked;
    result.winRate = result.totalBets > 0 ? (result.wonBets / result.totalBets) * 100 : 0;
    result.roi = result.totalStaked > 0 ? (result.profit / result.totalStaked) * 100 : 0;
    result.betTypeStats = betTypeStats;

    res.json(result);

  } catch (error) {
    console.error('Error fetching bet statistics:', error);
    res.status(500).json({ error: 'Failed to fetch statistics' });
  }
});

module.exports = router;