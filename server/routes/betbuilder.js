const express = require('express');
const router = express.Router();
const { auth } = require('../middleware/auth');
const BetBuilder = require('../models/BetBuilder');
const Market = require('../models/Market');
const User = require('../models/User');
const Transaction = require('../models/Transaction');

// Create bet builder
router.post('/', auth, async (req, res) => {
  try {
    const { title, selections, stake } = req.body;

    if (!selections || selections.length < 2) {
      return res.status(400).json({ error: 'Minimum 2 selections required' });
    }

    // Validate selections and calculate combined odds
    let combinedOdds = 1;
    const validatedSelections = [];

    for (const selection of selections) {
      const market = await Market.findById(selection.marketId);
      
      if (!market || market.status !== 'active') {
        return res.status(400).json({ 
          error: `Market ${selection.marketId} is not available` 
        });
      }

      const outcome = market.outcomes.find(o => o.id === selection.outcomeId);
      if (!outcome) {
        return res.status(400).json({ 
          error: `Invalid outcome for market ${market.title}` 
        });
      }

      validatedSelections.push({
        market: market._id,
        outcomeId: outcome.id,
        outcomeName: outcome.name,
        odds: outcome.odds.back
      });

      combinedOdds *= outcome.odds.back;
    }

    // Check user balance
    const user = await User.findById(req.user._id);
    if (user.balance - user.frozenBalance < stake) {
      return res.status(400).json({ error: 'Insufficient balance' });
    }

    // Create bet builder
    const betBuilder = new BetBuilder({
      user: user._id,
      title: title || 'Custom Accumulator',
      selections: validatedSelections,
      stake,
      combinedOdds,
      potentialWin: (stake * combinedOdds) - stake
    });

    await betBuilder.save();

    // Freeze user balance
    user.frozenBalance += stake;
    await user.save();

    // Create transaction
    const transaction = new Transaction({
      user: user._id,
      type: 'bet-placed',
      amount: -stake,
      balanceBefore: user.balance,
      balanceAfter: user.balance,
      reference: `BETBUILDER-${betBuilder._id}`,
      status: 'completed'
    });
    await transaction.save();

    res.status(201).json({
      betBuilder,
      message: 'Bet builder created successfully'
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to create bet builder' });
  }
});

// Get user's bet builders
router.get('/my-betbuilders', auth, async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const query = { user: req.user._id };

    if (status) query.status = status;

    const betBuilders = await BetBuilder.find(query)
      .populate('selections.market', 'title status')
      .sort({ placedAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const count = await BetBuilder.countDocuments(query);

    res.json({
      betBuilders,
      totalPages: Math.ceil(count / limit),
      currentPage: page,
      totalCount: count
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch bet builders' });
  }
});

// Get popular accumulators
router.get('/popular', async (req, res) => {
  try {
    const { category, minOdds = 2, limit = 10 } = req.query;

    // Get frequently combined markets
    const popularCombos = await BetBuilder.aggregate([
      {
        $match: {
          status: 'won',
          combinedOdds: { $gte: parseFloat(minOdds) }
        }
      },
      {
        $unwind: '$selections'
      },
      {
        $group: {
          _id: '$selections.market',
          count: { $sum: 1 },
          avgOdds: { $avg: '$selections.odds' }
        }
      },
      {
        $sort: { count: -1 }
      },
      {
        $limit: parseInt(limit)
      }
    ]);

    // Get market details
    const marketIds = popularCombos.map(combo => combo._id);
    const markets = await Market.find({
      _id: { $in: marketIds },
      status: 'active'
    });

    const suggestions = markets.map(market => {
      const combo = popularCombos.find(c => c._id.equals(market._id));
      return {
        market,
        popularity: combo.count,
        avgOdds: combo.avgOdds
      };
    });

    res.json(suggestions);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch popular accumulators' });
  }
});

// Cash out bet builder
router.post('/:id/cashout', auth, async (req, res) => {
  try {
    const betBuilder = await BetBuilder.findOne({
      _id: req.params.id,
      user: req.user._id,
      status: 'pending'
    }).populate('selections.market');

    if (!betBuilder) {
      return res.status(404).json({ error: 'Bet builder not found' });
    }

    // Calculate cash out value based on settled selections
    let cashOutValue = 0;
    if (betBuilder.settledSelections > 0) {
      const remainingOdds = betBuilder.combinedOdds / 
        betBuilder.selections.slice(0, betBuilder.settledSelections)
          .reduce((acc, sel) => acc * sel.odds, 1);
      
      cashOutValue = betBuilder.stake * 
        (betBuilder.winningSelections / betBuilder.settledSelections) * 
        0.9; // 10% cash out fee
    }

    if (cashOutValue <= 0) {
      return res.status(400).json({ error: 'No cash out value available' });
    }

    // Process cash out
    betBuilder.status = 'cashed-out';
    betBuilder.cashOutAmount = cashOutValue;
    await betBuilder.save();

    // Update user balance
    const user = await User.findById(req.user._id);
    user.balance += cashOutValue;
    user.frozenBalance = Math.max(0, user.frozenBalance - betBuilder.stake);
    await user.save();

    res.json({
      message: 'Cash out successful',
      amount: cashOutValue
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to process cash out' });
  }
});

module.exports = router;