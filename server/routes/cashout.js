const express = require('express');
const router = express.Router();
const { auth } = require('../middleware/auth');
const Bet = require('../models/Bet');
const Market = require('../models/Market');
const CashOutRequest = require('../models/CashOutRequest');
const User = require('../models/User');
const Transaction = require('../models/Transaction');

// Calculate cash out value
router.post('/calculate', auth, async (req, res) => {
  try {
    const { betId } = req.body;
    
    const bet = await Bet.findOne({
      _id: betId,
      user: req.user._id,
      status: { $in: ['matched', 'partially-matched'] }
    }).populate('market');

    if (!bet) {
      return res.status(404).json({ error: 'Bet not found or not eligible for cash out' });
    }

    if (bet.market.status !== 'active') {
      return res.status(400).json({ error: 'Market is not active' });
    }

    // Get current odds for the outcome
    const outcome = bet.market.outcomes.find(o => o.id === bet.outcomeId);
    const currentOdds = bet.type === 'back' ? outcome.odds.lay : outcome.odds.back;

    // Calculate cash out value
    let cashOutValue;
    if (bet.type === 'back') {
      const potentialProfit = (bet.matchedAmount * bet.odds) - bet.matchedAmount;
      const currentLiability = (bet.matchedAmount * currentOdds) - bet.matchedAmount;
      cashOutValue = potentialProfit - currentLiability;
    } else {
      const originalLiability = (bet.matchedAmount * bet.odds) - bet.matchedAmount;
      const currentProfit = bet.matchedAmount;
      cashOutValue = originalLiability - (currentProfit * currentOdds - currentProfit);
    }

    // Apply cash out margin (e.g., 5%)
    cashOutValue = cashOutValue * 0.95;

    res.json({
      betId: bet._id,
      originalStake: bet.matchedAmount,
      originalOdds: bet.odds,
      currentOdds,
      cashOutValue: Math.max(0, cashOutValue),
      potentialWin: bet.potentialWin,
      expiresIn: 10 // seconds
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to calculate cash out value' });
  }
});

// Request cash out
router.post('/request', auth, async (req, res) => {
  try {
    const { betId, amount } = req.body;

    const bet = await Bet.findOne({
      _id: betId,
      user: req.user._id,
      status: { $in: ['matched', 'partially-matched'] }
    }).populate('market');

    if (!bet) {
      return res.status(404).json({ error: 'Bet not found' });
    }

    // Check for existing pending request
    const existingRequest = await CashOutRequest.findOne({
      bet: betId,
      status: 'pending'
    });

    if (existingRequest) {
      return res.status(400).json({ error: 'Cash out request already pending' });
    }

    const outcome = bet.market.outcomes.find(o => o.id === bet.outcomeId);
    const currentOdds = bet.type === 'back' ? outcome.odds.lay : outcome.odds.back;

    const cashOutRequest = new CashOutRequest({
      bet: bet._id,
      user: req.user._id,
      market: bet.market._id,
      requestedAmount: amount,
      currentOdds,
      originalStake: bet.matchedAmount
    });

    await cashOutRequest.save();

    // Process cash out immediately (in production, this might be queued)
    processCashOut(cashOutRequest._id);

    res.json({
      message: 'Cash out requested',
      requestId: cashOutRequest._id
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to request cash out' });
  }
});

// Get cash out history
router.get('/history', auth, async (req, res) => {
  try {
    const requests = await CashOutRequest.find({ user: req.user._id })
      .populate('bet market')
      .sort({ createdAt: -1 })
      .limit(50);

    res.json(requests);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch cash out history' });
  }
});

// Process cash out (internal function)
async function processCashOut(requestId) {
  try {
    const request = await CashOutRequest.findById(requestId)
      .populate('bet market');

    if (request.status !== 'pending' || new Date() > request.expiresAt) {
      request.status = 'expired';
      await request.save();
      return;
    }

    const user = await User.findById(request.user);
    const bet = request.bet;

    // Update bet status
    bet.status = 'cashed-out';
    bet.cashOutAmount = request.requestedAmount;
    await bet.save();

    // Update user balance
    user.balance += request.requestedAmount;
    
    // Unfreeze remaining liability
    const remainingLiability = bet.type === 'back' 
      ? bet.matchedAmount 
      : (bet.matchedAmount * bet.odds) - bet.matchedAmount;
    
    user.frozenBalance = Math.max(0, user.frozenBalance - remainingLiability);
    await user.save();

    // Create transaction
    const transaction = new Transaction({
      user: user._id,
      type: 'cash-out',
      amount: request.requestedAmount,
      balanceBefore: user.balance - request.requestedAmount,
      balanceAfter: user.balance,
      reference: `CASHOUT-${bet._id}`,
      relatedBet: bet._id,
      relatedMarket: bet.market,
      status: 'completed'
    });
    await transaction.save();

    // Update request
    request.status = 'accepted';
    request.processedAt = new Date();
    await request.save();

    // Emit socket event
    const io = req.app.get('io');
    io.to(`user-${user._id}`).emit('cash-out-processed', {
      requestId: request._id,
      amount: request.requestedAmount,
      status: 'accepted'
    });
  } catch (error) {
    console.error('Cash out processing error:', error);
  }
}

module.exports = router;