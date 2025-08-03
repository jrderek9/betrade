const Bet = require('../models/Bet');
const User = require('../models/User');
const Transaction = require('../models/Transaction');

async function matchBets(newBet) {
  const matches = [];
  
  try {
    // Find opposite bets to match
    const oppositeType = newBet.type === 'back' ? 'lay' : 'back';
    
    const query = {
      market: newBet.market,
      outcomeId: newBet.outcomeId,
      type: oppositeType,
      status: { $in: ['pending', 'partially-matched'] },
      user: { $ne: newBet.user } // Can't match with own bets
    };

    // For back bets, find lay bets with odds <= back odds
    // For lay bets, find back bets with odds >= lay odds
    if (newBet.type === 'back') {
      query.odds = { $lte: newBet.odds };
    } else {
      query.odds = { $gte: newBet.odds };
    }

    const oppositeBets = await Bet.find(query)
      .sort({ odds: newBet.type === 'back' ? 1 : -1, placedAt: 1 })
      .limit(10);

    for (const oppositeBet of oppositeBets) {
      if (newBet.unmatchedAmount === 0) break;

      const matchAmount = Math.min(
        newBet.unmatchedAmount,
        oppositeBet.unmatchedAmount
      );

      if (matchAmount > 0) {
        // Update both bets
        newBet.matchedAmount += matchAmount;
        newBet.unmatchedAmount -= matchAmount;
        oppositeBet.matchedAmount += matchAmount;
        oppositeBet.unmatchedAmount -= matchAmount;

        // Add match details
        newBet.matchedBets.push({
          betId: oppositeBet._id,
          amount: matchAmount,
          odds: oppositeBet.odds
        });

        oppositeBet.matchedBets.push({
          betId: newBet._id,
          amount: matchAmount,
          odds: newBet.odds
        });

        // Update statuses
        if (newBet.unmatchedAmount === 0) {
          newBet.status = 'matched';
        } else {
          newBet.status = 'partially-matched';
        }

        if (oppositeBet.unmatchedAmount === 0) {
          oppositeBet.status = 'matched';
        } else {
          oppositeBet.status = 'partially-matched';
        }

        await oppositeBet.save();
        matches.push({
          betId: oppositeBet._id,
          amount: matchAmount,
          odds: oppositeBet.odds
        });

        // Update frozen balances
        await updateFrozenBalances(newBet, oppositeBet, matchAmount);
      }
    }

    await newBet.save();
  } catch (error) {
    console.error('Error matching bets:', error);
  }

  return matches;
}

async function updateFrozenBalances(bet1, bet2, matchAmount) {
  // Calculate how much to unfreeze for each user
  const backBet = bet1.type === 'back' ? bet1 : bet2;
  const layBet = bet1.type === 'lay' ? bet1 : bet2;

  const backUser = await User.findById(backBet.user);
  const layUser = await User.findById(layBet.user);

  // For partially matched bets, we need to calculate the unfrozen amount
  if (backBet.status === 'partially-matched') {
    const unfreezeBack = matchAmount * (1 - (matchAmount / backBet.stake));
    backUser.frozenBalance = Math.max(0, backUser.frozenBalance - unfreezeBack);
  }

  if (layBet.status === 'partially-matched') {
    const unfreezeLay = (matchAmount * layBet.odds - matchAmount) * (1 - (matchAmount / layBet.stake));
    layUser.frozenBalance = Math.max(0, layUser.frozenBalance - unfreezeLay);
  }

  await backUser.save();
  await layUser.save();
}

module.exports = { matchBets };