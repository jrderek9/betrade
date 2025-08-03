const express = require('express');
const router = express.Router();
const { auth } = require('../middleware/auth');
const User = require('../models/User');
const Transaction = require('../models/Transaction');
const crypto = require('crypto');

// Deposit funds (mock implementation)
router.post('/deposit', auth, async (req, res) => {
  try {
    const { amount } = req.body;

    if (amount <= 0 || amount > 10000) {
      return res.status(400).json({ error: 'Invalid amount' });
    }

    const user = await User.findById(req.user._id);
    const balanceBefore = user.balance;
    
    user.balance += amount;
    await user.save();

    const transaction = new Transaction({
      user: user._id,
      type: 'deposit',
      amount,
      balanceBefore,
      balanceAfter: user.balance,
      reference: `DEP-${crypto.randomBytes(8).toString('hex')}`,
      status: 'completed',
      metadata: {
        method: 'mock',
        timestamp: new Date()
      }
    });

    await transaction.save();

    res.json({
      message: 'Deposit successful',
      transaction,
      newBalance: user.balance
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Withdraw funds (mock implementation)
router.post('/withdraw', auth, async (req, res) => {
  try {
    const { amount } = req.body;

    if (amount <= 0) {
      return res.status(400).json({ error: 'Invalid amount' });
    }

    const user = await User.findById(req.user._id);
    const availableBalance = user.balance - user.frozenBalance;

    if (amount > availableBalance) {
      return res.status(400).json({ error: 'Insufficient balance' });
    }

    const balanceBefore = user.balance;
    user.balance -= amount;
    await user.save();

    const transaction = new Transaction({
      user: user._id,
      type: 'withdrawal',
      amount: -amount,
      balanceBefore,
      balanceAfter: user.balance,
      reference: `WD-${crypto.randomBytes(8).toString('hex')}`,
      status: 'completed',
      metadata: {
        method: 'mock',
        timestamp: new Date()
      }
    });

    await transaction.save();

    res.json({
      message: 'Withdrawal successful',
      transaction,
      newBalance: user.balance
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get wallet summary
router.get('/summary', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    
    // Get recent transactions
    const recentTransactions = await Transaction.find({ user: user._id })
      .sort({ createdAt: -1 })
      .limit(5);

    // Calculate total deposits and withdrawals
    const stats = await Transaction.aggregate([
      { $match: { user: user._id, status: 'completed' } },
      {
        $group: {
          _id: null,
          totalDeposits: {
            $sum: {
              $cond: [{ $eq: ['$type', 'deposit'] }, '$amount', 0]
            }
          },
          totalWithdrawals: {
            $sum: {
              $cond: [{ $eq: ['$type', 'withdrawal'] }, { $abs: '$amount' }, 0]
            }
          }
        }
      }
    ]);

    res.json({
      balance: user.balance,
      frozenBalance: user.frozenBalance,
      availableBalance: user.balance - user.frozenBalance,
      recentTransactions,
      stats: stats[0] || { totalDeposits: 0, totalWithdrawals: 0 }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;