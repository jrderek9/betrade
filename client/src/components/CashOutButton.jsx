import React, { useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { BanknotesIcon } from '@heroicons/react/24/outline';

const CashOutButton = ({ bet, onCashOut }) => {
  const [cashOutValue, setCashOutValue] = useState(null);
  const [loading, setLoading] = useState(false);
  const [timeLeft, setTimeLeft] = useState(10);
  const [calculating, setCalculating] = useState(false);

  useEffect(() => {
    if (bet.status === 'matched' || bet.status === 'partially-matched') {
      calculateCashOut();
    }
  }, [bet]);

  useEffect(() => {
    if (cashOutValue && timeLeft > 0) {
      const timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
      return () => clearTimeout(timer);
    } else if (timeLeft === 0) {
      setCashOutValue(null);
      setTimeLeft(10);
    }
  }, [timeLeft, cashOutValue]);

  const calculateCashOut = async () => {
    setCalculating(true);
    try {
      const response = await axios.post('/api/cashout/calculate', {
        betId: bet._id
      });
      
      setCashOutValue(response.data.cashOutValue);
      setTimeLeft(response.data.expiresIn);
    } catch (error) {
      console.error('Failed to calculate cash out:', error);
    } finally {
      setCalculating(false);
    }
  };

  const handleCashOut = async () => {
    if (!cashOutValue || cashOutValue <= 0) return;

    setLoading(true);
    try {
      const response = await axios.post('/api/cashout/request', {
        betId: bet._id,
        amount: cashOutValue
      });

      toast.success(`Cash out successful! $${cashOutValue.toFixed(2)} added to your balance`);
      if (onCashOut) onCashOut();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Cash out failed');
      calculateCashOut(); // Recalculate
    } finally {
      setLoading(false);
    }
  };

  if (bet.status !== 'matched' && bet.status !== 'partially-matched') {
    return null;
  }

  const profitLoss = cashOutValue ? cashOutValue - bet.stake : 0;
  const profitLossPercentage = bet.stake > 0 ? (profitLoss / bet.stake) * 100 : 0;

  return (
    <div className="border-t pt-4 mt-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-medium text-gray-700">Cash Out</span>
        {cashOutValue !== null && (
          <span className="text-xs text-gray-500">
            Expires in {timeLeft}s
          </span>
        )}
      </div>

      {calculating ? (
        <div className="flex justify-center py-2">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-600"></div>
        </div>
      ) : cashOutValue !== null ? (
        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-2xl font-bold text-gray-900">
              ${cashOutValue.toFixed(2)}
            </span>
            <span className={`text-sm font-medium ${
              profitLoss >= 0 ? 'text-green-600' : 'text-red-600'
            }`}>
              {profitLoss >= 0 ? '+' : ''}{profitLoss.toFixed(2)} ({profitLossPercentage.toFixed(1)}%)
            </span>
          </div>

          <button
            onClick={handleCashOut}
            disabled={loading || cashOutValue <= 0}
            className="w-full btn btn-primary flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <BanknotesIcon className="h-5 w-5" />
            <span>{loading ? 'Processing...' : 'Cash Out Now'}</span>
          </button>

          <div className="grid grid-cols-2 gap-2 text-xs text-gray-500">
            <div>
              <span className="block">Original Stake</span>
              <span className="font-medium text-gray-700">${bet.stake.toFixed(2)}</span>
            </div>
            <div>
              <span className="block">Potential Win</span>
              <span className="font-medium text-gray-700">${bet.potentialWin.toFixed(2)}</span>
            </div>
          </div>
        </div>
      ) : (
        <button
          onClick={calculateCashOut}
          className="w-full btn btn-secondary text-sm"
        >
          Calculate Cash Out Value
        </button>
      )}
    </div>
  );
};

export default CashOutButton;