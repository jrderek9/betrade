const express = require('express');
const router = express.Router();
const { auth } = require('../middleware/auth');
const Bet = require('../models/Bet');
const Market = require('../models/Market');
const User = require('../models/User');
const Transaction = require('../models/Transaction');
const { matchBets } = require('../utils/matching');

// Place a bet
router.post('/', auth, async (req, res) => {
  try {
    const { marketId, outcomeId, type, odds, stake } = req.body;

    // Validate market
    const market = await Market.findById(marketId);
    if (!market || market.status !== 'active') {
      return res.status(400).json({ error: 'Market is not available for betting' });
    }

    // Check if outcome exists
    const outcome = market.outcomes.find(o => o.id === outcomeId);
    if (!outcome) {
      return res.status(400).json({ error: 'Invalid outcome' });
    }

    // Check user balance
    const user = await User.findById(req.user._id);
    const requiredBalance = type === 'back' ? stake : (stake * odds) - stake;
    
    if (user.balance - user.frozenBalance < requiredBalance) {
      return res.status(400).json({ error: 'Insufficient balance' });
    }

    // Create bet
    const bet = new Bet({
      user: user._id,
      market: marketId,
      outcomeId,
      type,
      odds,
      stake
    });

    await bet.save();

    // Freeze user balance
    user.frozenBalance += requiredBalance;
    await user.save();

    // Try to match the bet
    const matches = await matchBets(bet);

    // Emit real-time update
    const io = req.app.get('io');
    io.to(`market-${marketId}`).emit('new-bet', {
      marketId,
      outcomeId,
      type,
      odds,
      amount: bet.unmatchedAmount
    });

    res.status(201).json({
      bet,
      matches: matches.length,
      message: matches.length > 0 ? 'Bet placed and matched' : 'Bet placed'
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

// Get user's bets
router.get('/my-bets', auth, async (req, res) => {
  try {
    const { status, marketId, page = 1, limit = 20 } = req.query;
    const query = { user: req.user._id };

    if (status) query.status = status;
    if (marketId) query.market = marketId;

    const bets = await Bet.find(query)
      .sort({ placedAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .populate('market', 'title status');

    const count = await Bet.countDocuments(query);

    res.json({
      bets,
      totalPages: Math.ceil(count / limit),
      currentPage: page,
      totalCount: count
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get single bet
router.get('/:id', auth, async (req, res) => {
  try {
    const bet = await Bet.findOne({
      _id: req.params.id,
      user: req.user._id
    }).populate('market', 'title status outcomes');

    if (!bet) {
      return res.status(404).json({ error: 'Bet not found' });
    }

    res.json(bet);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Cancel unmatched bet
router.post('/:id/cancel', auth, async (req, res) => {
  try {
    const bet = await Bet.findOne({
      _id: req.params.id,
      user: req.user._id,
      status: { $in: ['pending', 'partially-matched'] }
    });

    if (!bet) {
      return res.status(404).json({ error: 'Bet not found or cannot be cancelled' });
    }

    // Calculate refund amount
    const refundAmount = bet.type === 'back' 
      ? bet.unmatchedAmount 
      : (bet.unmatchedAmount * bet.odds) - bet.unmatchedAmount;

    // Update bet status
    if (bet.matchedAmount === 0) {
      bet.status = 'cancelled';
    } else {
      bet.stake = bet.matchedAmount;
      bet.unmatchedAmount = 0;
      bet.status = 'matched';
    }
    await bet.save();

    // Unfreeze user balance
    const user = await User.findById(req.user._id);
    user.frozenBalance -= refundAmount;
    await user.save();

    // Create refund transaction
    const transaction = new Transaction({
      user: user._id,
      type: 'bet-refund',
      amount: refundAmount,
      balanceBefore: user.balance,
      balanceAfter: user.balance,
      reference: `REFUND-${bet._id}`,
      relatedBet: bet._id,
      relatedMarket: bet.market,
      status: 'completed'
    });
    await transaction.save();

    res.json({
      message: 'Bet cancelled successfully',
      bet,
      refundAmount
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;