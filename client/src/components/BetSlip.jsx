import React, { useState } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { useAuth } from '../contexts/AuthContext';

const BetSlip = ({ market, outcome, betType, onBetPlaced }) => {
  const { user } = useAuth();
  const [stake, setStake] = useState('');
  const [odds, setOdds] = useState(
    betType === 'back' ? outcome.odds.back : outcome.odds.lay
  );
  const [loading, setLoading] = useState(false);

  const potentialWin = betType === 'back'
    ? (parseFloat(stake) * odds) - parseFloat(stake)
    : parseFloat(stake);

  const liability = betType === 'back'
    ? parseFloat(stake)
    : (parseFloat(stake) * odds) - parseFloat(stake);

  const handlePlaceBet = async () => {
    if (!stake || parseFloat(stake) <= 0) {
      toast.error('Please enter a valid stake');
      return;
    }

    if (liability > user.balance) {
      toast.error('Insufficient balance');
      return;
    }

    setLoading(true);

    try {
      const response = await axios.post('/api/bets', {
        marketId: market._id,
        outcomeId: outcome.id,
        type: betType,
        odds,
        stake: parseFloat(stake)
      });

      onBetPlaced(response.data.bet);
      setStake('');
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to place bet');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card">
      <h3 className="text-lg font-medium text-gray-900 mb-4">Bet Slip</h3>
      
      <div className="space-y-3">
        <div className="p-3 bg-gray-50 rounded">
          <p className="text-sm font-medium text-gray-900">{market.title}</p>
          <p className="text-sm text-gray-600">{outcome.name}</p>
          <p className="text-sm mt-1">
            <span className={`font-medium ${
              betType === 'back' ? 'text-blue-600' : 'text-pink-600'
            }`}>
              {betType.toUpperCase()}
            </span>
            {' @ '}
            <span className="font-medium">{odds.toFixed(2)}</span>
          </p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Stake
          </label>
          <input
            type="number"
            className="input"
            placeholder="0.00"
            value={stake}
            onChange={(e) => setStake(e.target.value)}
            step="0.01"
            min="0.01"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Odds
          </label>
          <input
            type="number"
            className="input"
            value={odds}
            onChange={(e) => setOdds(parseFloat(e.target.value) || 1.01)}
            step="0.01"
            min="1.01"
          />
        </div>

        {stake && parseFloat(stake) > 0 && (
          <div className="space-y-2 p-3 bg-gray-50 rounded text-sm">
            <div className="flex justify-between">
              <span className="text-gray-600">Potential Win:</span>
              <span className="font-medium text-green-600">
                ${potentialWin.toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Liability:</span>
              <span className="font-medium text-red-600">
                ${liability.toFixed(2)}
              </span>
            </div>
          </div>
        )}

        <div className="text-sm text-gray-600">
          Available Balance: <span className="font-medium">${user?.balance?.toFixed(2) || '0.00'}</span>
        </div>

        <button
          onClick={handlePlaceBet}
          disabled={loading || !stake || parseFloat(stake) <= 0}
          className="w-full btn btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? 'Placing Bet...' : 'Place Bet'}
        </button>
      </div>
    </div>
  );
};

export default BetSlip;