import React, { useState, useEffect } from 'react';
import { 
  XMarkIcon, 
  PlusIcon, 
  MinusIcon,
  TrashIcon,
  CalculatorIcon,
  DocumentTextIcon,
  Squares2X2Icon
} from '@heroicons/react/24/outline';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';

const BetSlipEnhanced = ({ isOpen, onClose, bets, onRemoveBet, onClearBets }) => {
  const { user } = useAuth();
  const [betType, setBetType] = useState('single');
  const [stakes, setStakes] = useState({});
  const [systemType, setSystemType] = useState('2/3');
  const [loading, setLoading] = useState(false);
  const [totalOdds, setTotalOdds] = useState(1);
  const [potentialWin, setPotentialWin] = useState(0);

  useEffect(() => {
    if (bets.length > 1) {
      setBetType('multiple');
    } else if (bets.length === 1) {
      setBetType('single');
    }
  }, [bets]);

  useEffect(() => {
    calculateTotals();
  }, [stakes, bets, betType, systemType]);

  const calculateTotals = () => {
    if (betType === 'single' && bets.length === 1) {
      const stake = stakes[bets[0].id] || 0;
      const odds = bets[0].odds;
      setTotalOdds(odds);
      setPotentialWin(stake * odds);
    } else if (betType === 'multiple' || betType === 'accumulator') {
      const totalOddsCalc = bets.reduce((acc, bet) => acc * bet.odds, 1);
      setTotalOdds(totalOddsCalc);
      const totalStake = Object.values(stakes).reduce((sum, stake) => sum + (stake || 0), 0);
      setPotentialWin(totalStake * totalOddsCalc);
    } else if (betType === 'system') {
      // Simplified system bet calculation
      const [min, total] = systemType.split('/').map(Number);
      const avgOdds = bets.reduce((acc, bet) => acc + bet.odds, 0) / bets.length;
      const totalStake = Object.values(stakes).reduce((sum, stake) => sum + (stake || 0), 0);
      setTotalOdds(avgOdds);
      setPotentialWin(totalStake * avgOdds * 0.8); // Reduced for system bet
    } else if (betType === 'betbuilder') {
      // Bet builder combines selections from same market
      const combinedOdds = bets.reduce((acc, bet) => acc * bet.odds, 1) * 0.9; // Slight reduction for correlation
      setTotalOdds(combinedOdds);
      const totalStake = Object.values(stakes).reduce((sum, stake) => sum + (stake || 0), 0);
      setPotentialWin(totalStake * combinedOdds);
    }
  };

  const updateStake = (betId, value) => {
    setStakes(prev => ({
      ...prev,
      [betId]: parseFloat(value) || 0
    }));
  };

  const placeBets = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      const betData = {
        betType,
        systemType: betType === 'system' ? systemType : null,
        legs: bets.map(bet => ({
          market: bet.marketId,
          outcomeId: bet.outcomeId,
          outcomeName: bet.outcomeName,
          odds: bet.odds,
          stake: stakes[bet.id] || 0
        })),
        totalOdds: betType !== 'single' ? totalOdds : null,
        totalStake: Object.values(stakes).reduce((sum, stake) => sum + (stake || 0), 0)
      };

      if (betType === 'single') {
        // Place individual single bets
        for (const bet of bets) {
          await axios.post('/api/bets', {
            market: bet.marketId,
            outcomeId: bet.outcomeId,
            type: 'back',
            betType: 'single',
            odds: bet.odds,
            stake: stakes[bet.id] || 0
          });
        }
      } else {
        // Place multiple/accumulator/system/betbuilder bet
        await axios.post('/api/bets/multiple', betData);
      }

      onClearBets();
      onClose();
      // Show success message
    } catch (error) {
      console.error('Failed to place bet:', error);
      // Show error message
    } finally {
      setLoading(false);
    }
  };

  const betTypeOptions = [
    { value: 'single', label: 'Single', description: 'Individual bets on each selection', minSelections: 1 },
    { value: 'multiple', label: 'Multiple', description: 'All selections must win', minSelections: 2 },
    { value: 'accumulator', label: 'Accumulator', description: 'All selections combined', minSelections: 2 },
    { value: 'system', label: 'System', description: 'Combinations of selections', minSelections: 3 },
    { value: 'betbuilder', label: 'Bet Builder', description: 'Build custom bet from same market', minSelections: 2 }
  ];

  const systemOptions = ['2/3', '2/4', '3/4', '3/5', '4/5', '4/6'];

  const getValidBetTypes = () => {
    return betTypeOptions.filter(option => bets.length >= option.minSelections);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      <div className="absolute inset-0 bg-black bg-opacity-50" onClick={onClose} />
      
      <div className="absolute right-0 top-0 h-full w-full max-w-md bg-white dark:bg-gray-800 shadow-xl">
        <div className="flex h-full flex-col">
          {/* Header */}
          <div className="border-b border-gray-200 dark:border-gray-700 p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                Bet Slip ({bets.length})
              </h2>
              <button
                onClick={onClose}
                className="rounded-md p-1 text-gray-400 hover:text-gray-500"
              >
                <XMarkIcon className="h-6 w-6" />
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-4">
            {bets.length === 0 ? (
              <div className="text-center py-8">
                <DocumentTextIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">Your bet slip is empty</p>
                <p className="text-sm text-gray-400">Add selections to get started</p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Bet Type Selection */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Bet Type
                  </label>
                  <select
                    value={betType}
                    onChange={(e) => setBetType(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  >
                    {getValidBetTypes().map(option => (
                      <option key={option.value} value={option.value}>
                        {option.label} - {option.description}
                      </option>
                    ))}
                  </select>
                </div>

                {/* System Type Selection */}
                {betType === 'system' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      System Type
                    </label>
                    <select
                      value={systemType}
                      onChange={(e) => setSystemType(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    >
                      {systemOptions.map(option => (
                        <option key={option} value={option}>
                          {option} System
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Bet Selections */}
                <div className="space-y-3">
                  {bets.map((bet, index) => (
                    <div key={bet.id} className="border border-gray-200 dark:border-gray-600 rounded-lg p-3">
                      <div className="flex justify-between items-start mb-2">
                        <div className="flex-1">
                          <h4 className="text-sm font-medium text-gray-900 dark:text-white">
                            {bet.marketTitle}
                          </h4>
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            {bet.outcomeName}
                          </p>
                          <div className="flex items-center mt-1">
                            <span className="text-xs text-gray-500">Odds:</span>
                            <span className="text-sm font-medium text-blue-600 ml-1">
                              {bet.odds.toFixed(2)}
                            </span>
                          </div>
                        </div>
                        <button
                          onClick={() => onRemoveBet(bet.id)}
                          className="text-red-500 hover:text-red-700"
                        >
                          <TrashIcon className="h-4 w-4" />
                        </button>
                      </div>
                      
                      {(betType === 'single' || betType === 'system') && (
                        <div>
                          <label className="block text-xs text-gray-500 mb-1">
                            Stake (GH₵)
                          </label>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            placeholder="0.00"
                            value={stakes[bet.id] || ''}
                            onChange={(e) => updateStake(bet.id, e.target.value)}
                            className="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded focus:ring-1 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                          />
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Combined Stake for Multiple/Accumulator/BetBuilder */}
                {(betType === 'multiple' || betType === 'accumulator' || betType === 'betbuilder') && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Total Stake (GH₵)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="0.00"
                      value={stakes.total || ''}
                      onChange={(e) => setStakes(prev => ({ ...prev, total: parseFloat(e.target.value) || 0 }))}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    />
                  </div>
                )}

                {/* Summary */}
                <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm text-gray-600 dark:text-gray-400">Total Odds:</span>
                    <span className="text-sm font-medium text-gray-900 dark:text-white">
                      {totalOdds.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm text-gray-600 dark:text-gray-400">Total Stake:</span>
                    <span className="text-sm font-medium text-gray-900 dark:text-white">
                      GH₵{Object.values(stakes).reduce((sum, stake) => sum + (stake || 0), 0).toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center border-t border-gray-200 dark:border-gray-600 pt-2">
                    <span className="font-medium text-gray-900 dark:text-white">Potential Win:</span>
                    <span className="font-bold text-green-600 dark:text-green-400">
                      GH₵{potentialWin.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          {bets.length > 0 && (
            <div className="border-t border-gray-200 dark:border-gray-700 p-4 space-y-2">
              <button
                onClick={placeBets}
                disabled={loading || Object.values(stakes).every(stake => !stake || stake === 0)}
                className="w-full btn btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <div className="flex items-center justify-center">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Placing Bet...
                  </div>
                ) : (
                  `Place ${betType} Bet`
                )}
              </button>
              
              <button
                onClick={onClearBets}
                className="w-full btn btn-secondary"
              >
                Clear All
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BetSlipEnhanced;