const express = require('express');
const router = express.Router();
const { auth } = require('../middleware/auth');
const ResponsibleGambling = require('../models/ResponsibleGambling');
const User = require('../models/User');
const Bet = require('../models/Bet');

// Get responsible gambling settings
router.get('/settings', auth, async (req, res) => {
  try {
    let settings = await ResponsibleGambling.findOne({ user: req.user._id });
    
    if (!settings) {
      settings = new ResponsibleGambling({ user: req.user._id });
      await settings.save();
    }

    res.json(settings);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch settings' });
  }
});

// Set limits
router.post('/limits', auth, async (req, res) => {
  try {
    const { period, type, value } = req.body;

    const validPeriods = ['daily', 'weekly', 'monthly'];
    const validTypes = ['deposit', 'loss', 'wagering'];

    if (!validPeriods.includes(period) || !validTypes.includes(type)) {
      return res.status(400).json({ error: 'Invalid period or type' });
    }

    let settings = await ResponsibleGambling.findOne({ user: req.user._id });
    
    if (!settings) {
      settings = new ResponsibleGambling({ user: req.user._id });
    }

    settings.limits[period][type] = value;
    await settings.save();

    res.json({
      message: 'Limit set successfully',
      limits: settings.limits
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to set limit' });
  }
});

// Set time restrictions
router.post('/time-restrictions', auth, async (req, res) => {
  try {
    const { sessionLimit, coolOffPeriod } = req.body;

    let settings = await ResponsibleGambling.findOne({ user: req.user._id });
    
    if (!settings) {
      settings = new ResponsibleGambling({ user: req.user._id });
    }

    if (sessionLimit) {
      settings.timeRestrictions.sessionLimit = sessionLimit;
    }
    if (coolOffPeriod) {
      settings.timeRestrictions.coolOffPeriod = coolOffPeriod;
    }

    await settings.save();

    res.json({
      message: 'Time restrictions updated',
      timeRestrictions: settings.timeRestrictions
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update time restrictions' });
  }
});

// Request timeout
router.post('/timeout', auth, async (req, res) => {
  try {
    const { duration } = req.body; // Duration in hours

    if (duration < 24 || duration > 720) { // 1 day to 30 days
      return res.status(400).json({ 
        error: 'Timeout duration must be between 24 hours and 30 days' 
      });
    }

    let settings = await ResponsibleGambling.findOne({ user: req.user._id });
    
    if (!settings) {
      settings = new ResponsibleGambling({ user: req.user._id });
    }

    const timeoutUntil = new Date();
    timeoutUntil.setHours(timeoutUntil.getHours() + duration);
    
    settings.timeRestrictions.timeOutUntil = timeoutUntil;
    await settings.save();

    // Update user account
    await User.findByIdAndUpdate(req.user._id, { isActive: false });

    res.json({
      message: 'Timeout activated',
      until: timeoutUntil
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to activate timeout' });
  }
});

// Self-exclusion
router.post('/self-exclude', auth, async (req, res) => {
  try {
    const { duration, reason } = req.body; // Duration in months

    if (duration < 6) {
      return res.status(400).json({ 
        error: 'Minimum self-exclusion period is 6 months' 
      });
    }

    let settings = await ResponsibleGambling.findOne({ user: req.user._id });
    
    if (!settings) {
      settings = new ResponsibleGambling({ user: req.user._id });
    }

    const exclusionUntil = new Date();
    exclusionUntil.setMonth(exclusionUntil.getMonth() + duration);
    
    settings.timeRestrictions.selfExclusionUntil = exclusionUntil;
    await settings.save();

    // Update user account
    await User.findByIdAndUpdate(req.user._id, { 
      isActive: false,
      'profile.selfExclusionReason': reason
    });

    res.json({
      message: 'Self-exclusion activated',
      until: exclusionUntil
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to activate self-exclusion' });
  }
});

// Reality check
router.post('/reality-check', auth, async (req, res) => {
  try {
    const { enabled, intervalMinutes } = req.body;

    let settings = await ResponsibleGambling.findOne({ user: req.user._id });
    
    if (!settings) {
      settings = new ResponsibleGambling({ user: req.user._id });
    }

    settings.realityCheck.enabled = enabled;
    if (intervalMinutes) {
      settings.realityCheck.intervalMinutes = intervalMinutes;
    }
    settings.realityCheck.lastCheck = new Date();

    await settings.save();

    res.json({
      message: 'Reality check settings updated',
      realityCheck: settings.realityCheck
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update reality check' });
  }
});

// Get gambling activity report
router.get('/activity-report', auth, async (req, res) => {
  try {
    const { period = 'month' } = req.query;
    
    const startDate = new Date();
    if (period === 'week') {
      startDate.setDate(startDate.getDate() - 7);
    } else if (period === 'month') {
      startDate.setMonth(startDate.getMonth() - 1);
    } else if (period === 'year') {
      startDate.setFullYear(startDate.getFullYear() - 1);
    }

    // Get betting activity
    const bets = await Bet.find({
      user: req.user._id,
      placedAt: { $gte: startDate }
    });

    const stats = {
      totalBets: bets.length,
      totalWagered: bets.reduce((sum, bet) => sum + bet.stake, 0),
      totalWon: 0,
      totalLost: 0,
      netPosition: 0,
      biggestWin: 0,
      biggestLoss: 0,
      longestWinStreak: 0,
      longestLossStreak: 0,
      bettingDays: new Set()
    };

    let currentWinStreak = 0;
    let currentLossStreak = 0;

    bets.forEach(bet => {
      stats.bettingDays.add(bet.placedAt.toDateString());
      
      if (bet.status === 'won') {
        stats.totalWon += bet.netWin;
        stats.netPosition += bet.netWin;
        currentWinStreak++;
        currentLossStreak = 0;
        
        if (bet.netWin > stats.biggestWin) {
          stats.biggestWin = bet.netWin;
        }
        if (currentWinStreak > stats.longestWinStreak) {
          stats.longestWinStreak = currentWinStreak;
        }
      } else if (bet.status === 'lost') {
        stats.totalLost += bet.stake;
        stats.netPosition -= bet.stake;
        currentLossStreak++;
        currentWinStreak = 0;
        
        if (bet.stake > stats.biggestLoss) {
          stats.biggestLoss = bet.stake;
        }
        if (currentLossStreak > stats.longestLossStreak) {
          stats.longestLossStreak = currentLossStreak;
        }
      }
    });

    stats.bettingDays = stats.bettingDays.size;

    res.json({
      period,
      startDate,
      stats
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to generate activity report' });
  }
});

// Take assessment
router.post('/assessment', auth, async (req, res) => {
  try {
    const { answers } = req.body;
    
    // Simple scoring system (in production, use validated questionnaire)
    let score = 0;
    answers.forEach(answer => {
      score += answer.value;
    });

    const riskLevel = score < 5 ? 'low' : score < 10 ? 'medium' : 'high';

    let settings = await ResponsibleGambling.findOne({ user: req.user._id });
    
    if (!settings) {
      settings = new ResponsibleGambling({ user: req.user._id });
    }

    settings.assessmentScore = {
      score,
      assessedAt: new Date(),
      riskLevel
    };

    await settings.save();

    // Provide recommendations based on risk level
    const recommendations = {
      low: [
        'Continue to gamble responsibly',
        'Set deposit limits to maintain control'
      ],
      medium: [
        'Consider setting stricter limits',
        'Enable reality checks',
        'Take regular breaks from gambling'
      ],
      high: [
        'We recommend taking a break from gambling',
        'Consider self-exclusion options',
        'Seek support from gambling help services'
      ]
    };

    res.json({
      score,
      riskLevel,
      recommendations: recommendations[riskLevel]
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to process assessment' });
  }
});

module.exports = router;