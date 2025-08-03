import React, { useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { PlusIcon, XMarkIcon } from '@heroicons/react/24/outline';

const BetBuilder = ({ onClose }) => {
  const [selections, setSelections] = useState([]);
  const [availableMarkets, setAvailableMarkets] = useState([]);
  const [stake, setStake] = useState('');
  const [title, setTitle] = useState('');
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchAvailableMarkets();
  }, []);

  const fetchAvailableMarkets = async () => {
    try {
      const response = await axios.get('/api/markets?status=active&limit=50');
      setAvailableMarkets(response.data.markets);
    } catch (error) {
      toast.error('Failed to load markets');
    }
  };

  const addSelection = (market, outcome) => {
    const exists = selections.find(s => 
      s.marketId === market._id && s.outcomeId === outcome.id
    );

    if (exists) {
      toast.error('Already added to bet builder');
      return;
    }

    if (selections.find(s => s.marketId === market._id)) {
      toast.error('Only one selection per market allowed');
      return;
    }

    setSelections([...selections, {
      marketId: market._id,
      marketTitle: market.title,
      outcomeId: outcome.id,
      outcomeName: outcome.name,
      odds: outcome.odds.back
    }]);
  };

  const removeSelection = (index) => {
    setSelections(selections.filter((_, i) => i !== index));
  };

  const calculateCombinedOdds = () => {
    return selections.reduce((acc, sel) => acc * sel.odds, 1);
  };

  const calculatePotentialWin = () => {
    const combinedOdds = calculateCombinedOdds();
    const stakeAmount = parseFloat(stake) || 0;
    return (stakeAmount * combinedOdds) - stakeAmount;
  };

  const handleSubmit = async () => {
    if (selections.length < 2) {
      toast.error('Minimum 2 selections required');
      return;
    }

    if (!stake || parseFloat(stake) <= 0) {
      toast.error('Please enter a valid stake');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post('/api/betbuilder', {
        title: title || `${selections.length}-fold Accumulator`,
        selections: selections.map(s => ({
          marketId: s.marketId,
          outcomeId: s.outcomeId
        })),
        stake: parseFloat(stake)
      });

      toast.success('Bet builder placed successfully!');
      onClose();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to place bet');
    } finally {
      setLoading(false);
    }
  };

  const filteredMarkets = availableMarkets.filter(market =>
    market.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    market.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-hidden">
        <div className="p-6 border-b">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-bold text-gray-900">Bet Builder</h2>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-500">
              <XMarkIcon className="h-6 w-6" />
            </button>
          </div>
        </div>

        <div className="flex h-[60vh]">
          {/* Market Selection */}
          <div className="w-2/3 p-6 overflow-y-auto border-r">
            <input
              type="text"
              placeholder="Search markets..."
              className="input mb-4"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />

            <div className="space-y-4">
              {filteredMarkets.map(market => (
                <div key={market._id} className="card">
                  <h4 className="font-medium text-gray-900 mb-2">{market.title}</h4>
                  <div className="grid grid-cols-2 gap-2">
                    {market.outcomes.map(outcome => (
                      <button
                        key={outcome.id}
                        onClick={() => addSelection(market, outcome)}
                        className="p-3 border rounded-lg hover:bg-gray-50 text-left"
                        disabled={selections.find(s => s.marketId === market._id)}
                      >
                        <div className="text-sm font-medium">{outcome.name}</div>
                        <div className="text-lg font-bold text-primary-600">
                          {outcome.odds.back.toFixed(2)}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Bet Slip */}
          <div className="w-1/3 p-6 bg-gray-50">
            <h3 className="font-medium text-gray-900 mb-4">
              Your Selections ({selections.length})
            </h3>

            {selections.length === 0 ? (
              <p className="text-gray-500 text-center py-8">
                Add at least 2 selections to create an accumulator
              </p>
            ) : (
              <div className="space-y-2 mb-4">
                {selections.map((selection, index) => (
                  <div key={index} className="bg-white p-3 rounded border">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <p className="text-xs text-gray-500">{selection.marketTitle}</p>
                        <p className="text-sm font-medium">{selection.outcomeName}</p>
                        <p className="text-sm font-bold text-primary-600">
                          @ {selection.odds.toFixed(2)}
                        </p>
                      </div>
                      <button
                        onClick={() => removeSelection(index)}
                        className="text-gray-400 hover:text-red-500"
                      >
                        <XMarkIcon className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {selections.length >= 2 && (
              <>
                <div className="space-y-3 mb-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Bet Name (optional)
                    </label>
                    <input
                      type="text"
                      className="input"
                      placeholder={`${selections.length}-fold Accumulator`}
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                    />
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
                </div>

                <div className="bg-primary-50 p-4 rounded-lg mb-4">
                  <div className="flex justify-between mb-2">
                    <span className="text-sm text-gray-600">Combined Odds:</span>
                    <span className="font-bold text-primary-700">
                      {calculateCombinedOdds().toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Potential Win:</span>
                    <span className="font-bold text-green-600 text-lg">
                      ${calculatePotentialWin().toFixed(2)}
                    </span>
                  </div>
                </div>

                <button
                  onClick={handleSubmit}
                  disabled={loading || !stake || parseFloat(stake) <= 0}
                  className="w-full btn btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? 'Placing Bet...' : 'Place Accumulator'}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default BetBuilder;