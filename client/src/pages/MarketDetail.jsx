import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { format, differenceInSeconds } from 'date-fns';
import toast from 'react-hot-toast';
import { useSocket } from '../contexts/SocketContext';
import { useAuth } from '../contexts/AuthContext';
import BetSlip from '../components/BetSlip';
import OrderBook from '../components/OrderBook';
import TradingChart from '../components/TradingChart';
import {
  ChartBarIcon,
  ClockIcon,
  CurrencyDollarIcon,
  FireIcon,
  InformationCircleIcon,
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon,
  BoltIcon,
  BookOpenIcon,
  BanknotesIcon,
  UsersIcon,
  SparklesIcon
} from '@heroicons/react/24/outline';

const MarketDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { socket, joinMarket, leaveMarket } = useSocket();
  const { user, updateUser } = useAuth();
  const [market, setMarket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedOutcome, setSelectedOutcome] = useState(null);
  const [betType, setBetType] = useState('back');
  const [orderBook, setOrderBook] = useState({ back: [], lay: [] });
  const [activeView, setActiveView] = useState('betting'); // betting, chart, info
  const [priceHistory, setPriceHistory] = useState({});
  const [liveStats, setLiveStats] = useState({
    activeBets: 0,
    recentVolume: 0,
    priceMovement: 'stable'
  });
  const [userPositions, setUserPositions] = useState([]);

  useEffect(() => {
    fetchMarket();
    fetchUserPositions();
    joinMarket(id);

    // Set up real-time updates interval
    const interval = setInterval(() => {
      if (market?.status === 'active') {
        fetchLiveStats();
      }
    }, 5000);

    return () => {
      leaveMarket(id);
      clearInterval(interval);
    };
  }, [id]);

  useEffect(() => {
    if (socket && selectedOutcome) {
      socket.on('market-update', handleMarketUpdate);
      socket.on('new-bet', handleNewBet);
      socket.on('odds-update', handleOddsUpdate);
      socket.on('volume-update', handleVolumeUpdate);

      return () => {
        socket.off('market-update');
        socket.off('new-bet');
        socket.off('odds-update');
        socket.off('volume-update');
      };
    }
  }, [socket, selectedOutcome]);

  const fetchMarket = async () => {
    try {
      const response = await axios.get(`/api/markets/${id}`);
      setMarket(response.data);
      
      // Initialize price history for chart
      const history = {};
      response.data.outcomes.forEach(outcome => {
        history[outcome.id] = [
          { time: new Date().toISOString(), price: outcome.odds.back }
        ];
      });
      setPriceHistory(history);
    } catch (error) {
      console.error('Failed to fetch market:', error);
      toast.error('Failed to load market');
      navigate('/markets');
    } finally {
      setLoading(false);
    }
  };

  const fetchOrderBook = async (outcomeId) => {
    try {
      const response = await axios.get(`/api/markets/${id}/orderbook`, {
        params: { outcomeId }
      });
      setOrderBook(response.data);
    } catch (error) {
      console.error('Failed to fetch order book:', error);
    }
  };

  const fetchUserPositions = async () => {
    try {
      const response = await axios.get('/api/bets/my-bets', {
        params: { marketId: id, status: 'matched' }
      });
      setUserPositions(response.data.bets);
    } catch (error) {
      console.error('Failed to fetch user positions:', error);
    }
  };

  const fetchLiveStats = async () => {
    try {
      const response = await axios.get(`/api/markets/${id}/stats`);
      setLiveStats(response.data);
    } catch (error) {
      console.error('Failed to fetch live stats:', error);
    }
  };

  const handleMarketUpdate = (data) => {
    if (data.marketId === id) {
      setMarket(prev => ({ ...prev, ...data.updates }));
    }
  };

  const handleNewBet = (data) => {
    if (data.marketId === id && data.outcomeId === selectedOutcome?.id) {
      fetchOrderBook(selectedOutcome.id);
    }
  };

  const handleOddsUpdate = (data) => {
    if (data.marketId === id) {
      setMarket(prev => ({
        ...prev,
        outcomes: prev.outcomes.map(outcome =>
          outcome.id === data.outcomeId
            ? { ...outcome, odds: data.odds }
            : outcome
        )
      }));
      
      // Update price history for chart
      setPriceHistory(prev => ({
        ...prev,
        [data.outcomeId]: [
          ...(prev[data.outcomeId] || []),
          { time: new Date().toISOString(), price: data.odds.back }
        ].slice(-50) // Keep last 50 data points
      }));
    }
  };

  const handleVolumeUpdate = (data) => {
    if (data.marketId === id) {
      setMarket(prev => ({
        ...prev,
        totalVolume: data.totalVolume,
        totalMatched: data.totalMatched
      }));
    }
  };

  const handleOutcomeSelect = (outcome) => {
    setSelectedOutcome(outcome);
    fetchOrderBook(outcome.id);
  };

  const handleBetPlaced = (bet) => {
    toast.success('Bet placed successfully!');
    fetchOrderBook(selectedOutcome.id);
    fetchUserPositions();
    
    // Update user balance
    const requiredBalance = bet.type === 'back' 
      ? bet.stake 
      : (bet.stake * bet.odds) - bet.stake;
    
    updateUser({ balance: user.balance - requiredBalance });
  };

  const getOddsMovement = (outcome) => {
    const history = priceHistory[outcome.id];
    if (!history || history.length < 2) return 'stable';
    
    const latest = history[history.length - 1].price;
    const previous = history[history.length - 2].price;
    
    if (latest > previous) return 'up';
    if (latest < previous) return 'down';
    return 'stable';
  };

  const getPositionPnL = () => {
    let totalPnL = 0;
    userPositions.forEach(bet => {
      if (bet.status === 'matched') {
        // Calculate current P&L based on current odds
        const outcome = market.outcomes.find(o => o.id === bet.outcomeId);
        if (outcome) {
          const currentOdds = bet.type === 'back' ? outcome.odds.lay : outcome.odds.back;
          const entryOdds = bet.odds;
          const pnl = bet.type === 'back' 
            ? (currentOdds - entryOdds) * bet.stake 
            : (entryOdds - currentOdds) * bet.stake;
          totalPnL += pnl;
        }
      }
    });
    return totalPnL;
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!market) {
    return (
      <div className="card text-center py-12">
        <p className="text-gray-500">Market not found</p>
      </div>
    );
  }

  const timeToStart = differenceInSeconds(new Date(market.startTime), new Date());
  const isLive = market.status === 'active' && timeToStart <= 0;

  return (
    <div className="space-y-6">
      {/* Market Header */}
      <div className="bg-gradient-to-r from-primary-600 to-primary-800 rounded-lg p-6 text-white">
        <div className="flex justify-between items-start">
          <div className="flex-1">
            <div className="flex items-center space-x-3 mb-2">
              <h1 className="text-2xl font-bold">{market.title}</h1>
              {isLive && (
                <span className="flex items-center text-sm bg-red-500 px-3 py-1 rounded-full">
                  <div className="h-2 w-2 bg-white rounded-full animate-pulse mr-2"></div>
                  LIVE
                </span>
              )}
            </div>
            <p className="text-primary-100 mb-4">{market.description}</p>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <div className="text-3xl font-bold">
                  ${(market.totalVolume || 0).toLocaleString()}
                </div>
                <div className="text-sm text-primary-200">Total Volume</div>
              </div>
              <div>
                <div className="text-3xl font-bold">
                  {market.totalMatched ? `${((market.totalMatched / market.totalVolume) * 100).toFixed(0)}%` : '0%'}
                </div>
                <div className="text-sm text-primary-200">Matched</div>
              </div>
              <div>
                <div className="text-3xl font-bold">
                  {liveStats.activeBets || 0}
                </div>
                <div className="text-sm text-primary-200">Active Bets</div>
              </div>
              <div>
                <div className="text-3xl font-bold">
                  {format(new Date(market.startTime), 'HH:mm')}
                </div>
                <div className="text-sm text-primary-200">
                  {format(new Date(market.startTime), 'MMM d')}
                </div>
              </div>
            </div>
          </div>
          
          <div className="ml-6">
            <span className={`inline-flex items-center px-4 py-2 rounded-full text-sm font-medium ${
              market.status === 'active' ? 'bg-green-500 text-white' :
              market.status === 'pending' ? 'bg-yellow-500 text-white' :
              market.status === 'closed' ? 'bg-gray-500 text-white' :
              'bg-blue-500 text-white'
            }`}>
              {market.status.toUpperCase()}
            </span>
          </div>
        </div>
      </div>

      {/* View Tabs */}
      <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg">
        <button
          onClick={() => setActiveView('betting')}
          className={`flex-1 flex items-center justify-center space-x-2 px-4 py-2 rounded-md transition-colors ${
            activeView === 'betting' 
              ? 'bg-white text-primary-600 shadow-sm' 
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          <BoltIcon className="h-5 w-5" />
          <span className="font-medium">Betting</span>
        </button>
        <button
          onClick={() => setActiveView('chart')}
          className={`flex-1 flex items-center justify-center space-x-2 px-4 py-2 rounded-md transition-colors ${
            activeView === 'chart' 
              ? 'bg-white text-primary-600 shadow-sm' 
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          <ChartBarIcon className="h-5 w-5" />
          <span className="font-medium">Charts</span>
        </button>
        <button
          onClick={() => setActiveView('info')}
          className={`flex-1 flex items-center justify-center space-x-2 px-4 py-2 rounded-md transition-colors ${
            activeView === 'info' 
              ? 'bg-white text-primary-600 shadow-sm' 
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          <InformationCircleIcon className="h-5 w-5" />
          <span className="font-medium">Info</span>
        </button>
      </div>

      {/* User Position Summary */}
      {userPositions.length > 0 && (
        <div className="card bg-gradient-to-r from-blue-50 to-blue-100 border-blue-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <BanknotesIcon className="h-8 w-8 text-blue-600" />
              <div>
                <p className="text-sm font-medium text-blue-700">Your Position</p>
                <p className="text-2xl font-bold text-blue-900">
                  {userPositions.length} bet{userPositions.length > 1 ? 's' : ''} placed
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm text-blue-700">Potential P&L</p>
              <p className={`text-2xl font-bold ${
                getPositionPnL() >= 0 ? 'text-green-600' : 'text-red-600'
              }`}>
                ${Math.abs(getPositionPnL()).toFixed(2)}
              </p>
            </div>
          </div>
        </div>
      )}

      {activeView === 'betting' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Outcomes */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">Market Outcomes</h2>
              <div className="flex items-center text-sm text-gray-500">
                <UsersIcon className="h-4 w-4 mr-1" />
                <span>{liveStats.activeBets || 0} active traders</span>
              </div>
            </div>
            
            {market.outcomes.map((outcome) => {
              const movement = getOddsMovement(outcome);
              const isSelected = selectedOutcome?.id === outcome.id;
              
              return (
                <div
                  key={outcome.id}
                  className={`card cursor-pointer transition-all transform ${
                    isSelected 
                      ? 'ring-2 ring-primary-500 shadow-lg scale-[1.02]' 
                      : 'hover:shadow-md hover:scale-[1.01]'
                  }`}
                  onClick={() => handleOutcomeSelect(outcome)}
                >
                  <div className="flex justify-between items-center">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3">
                        <h3 className="font-semibold text-gray-900 text-lg">{outcome.name}</h3>
                        {outcome.winner && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
                            Winner
                          </span>
                        )}
                      </div>
                      <div className="flex items-center space-x-4 mt-2 text-sm text-gray-500">
                        <span className="flex items-center">
                          <CurrencyDollarIcon className="h-4 w-4 mr-1" />
                          Volume: ${(outcome.volume || 0).toLocaleString()}
                        </span>
                        <span className="flex items-center">
                          <ChartBarIcon className="h-4 w-4 mr-1" />
                          {((outcome.volume / market.totalVolume) * 100).toFixed(1)}% of market
                        </span>
                        {movement !== 'stable' && (
                          <span className={`flex items-center ${
                            movement === 'up' ? 'text-green-600' : 'text-red-600'
                          }`}>
                            {movement === 'up' ? (
                              <ArrowTrendingUpIcon className="h-4 w-4" />
                            ) : (
                              <ArrowTrendingDownIcon className="h-4 w-4" />
                            )}
                          </span>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex space-x-3 ml-6">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedOutcome(outcome);
                          setBetType('back');
                          fetchOrderBook(outcome.id);
                        }}
                        className="group relative"
                      >
                        <div className="text-xs text-gray-500 mb-1">Back</div>
                        <div className="px-6 py-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-lg font-bold text-lg group-hover:from-blue-600 group-hover:to-blue-700 transition-all">
                          {outcome.odds.back.toFixed(2)}
                        </div>
                        {isLive && (
                          <div className="absolute -top-1 -right-1 h-3 w-3 bg-green-400 rounded-full animate-pulse"></div>
                        )}
                      </button>
                      
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedOutcome(outcome);
                          setBetType('lay');
                          fetchOrderBook(outcome.id);
                        }}
                        className="group"
                      >
                        <div className="text-xs text-gray-500 mb-1">Lay</div>
                        <div className="px-6 py-3 bg-gradient-to-r from-pink-500 to-pink-600 text-white rounded-lg font-bold text-lg group-hover:from-pink-600 group-hover:to-pink-700 transition-all">
                          {outcome.odds.lay.toFixed(2)}
                        </div>
                      </button>
                    </div>
                  </div>
                  
                  {isSelected && (
                    <div className="mt-4 pt-4 border-t border-gray-200">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-500">Available to back</span>
                        <span className="font-medium text-gray-900">
                          ${orderBook.back.reduce((sum, order) => sum + order.unmatchedAmount, 0).toFixed(2)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-sm mt-1">
                        <span className="text-gray-500">Available to lay</span>
                        <span className="font-medium text-gray-900">
                          ${orderBook.lay.reduce((sum, order) => sum + order.unmatchedAmount, 0).toFixed(2)}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Bet Slip */}
          <div className="space-y-4">
            {selectedOutcome && market.status === 'active' ? (
              <>
                <BetSlip
                  market={market}
                  outcome={selectedOutcome}
                  betType={betType}
                  onBetPlaced={handleBetPlaced}
                />
                
                {/* Quick Stats */}
                <div className="card bg-gray-50">
                  <h3 className="font-medium text-gray-900 mb-3">Market Insights</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-500">Implied Probability</span>
                      <span className="font-medium">
                        {((1 / selectedOutcome.odds.back) * 100).toFixed(1)}%
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Market Depth</span>
                      <span className="font-medium">
                        ${(orderBook.back.length + orderBook.lay.length) * 100}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Spread</span>
                      <span className="font-medium">
                        {(selectedOutcome.odds.lay - selectedOutcome.odds.back).toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="card text-center py-12">
                <SparklesIcon className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500">
                  {market.status !== 'active' 
                    ? 'This market is not accepting bets'
                    : 'Select an outcome to place a bet'
                  }
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {activeView === 'chart' && selectedOutcome && (
        <div className="card">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Price Chart - {selectedOutcome.name}
          </h2>
          <TradingChart
            data={priceHistory[selectedOutcome.id] || []}
            height={400}
          />
        </div>
      )}

      {activeView === 'info' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="card">
            <h3 className="font-semibold text-gray-900 mb-3">Market Information</h3>
            <dl className="space-y-2">
              <div className="flex justify-between">
                <dt className="text-gray-500">Market ID</dt>
                <dd className="font-mono text-sm">{market._id}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-gray-500">Created By</dt>
                <dd>{market.createdBy?.username || 'System'}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-gray-500">Commission</dt>
                <dd>{(market.commission * 100).toFixed(1)}%</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-gray-500">Created At</dt>
                <dd>{format(new Date(market.createdAt), 'PPp')}</dd>
              </div>
            </dl>
          </div>
          
          <div className="card">
            <h3 className="font-semibold text-gray-900 mb-3">Rules</h3>
            <p className="text-gray-600 text-sm">
              {market.rules || 'Standard betting rules apply. Market will be settled based on official results.'}
            </p>
          </div>
        </div>
      )}

      {/* Order Book */}
      {selectedOutcome && activeView === 'betting' && (
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">
              Order Book - {selectedOutcome.name}
            </h2>
            <button
              onClick={() => fetchOrderBook(selectedOutcome.id)}
              className="text-sm text-primary-600 hover:text-primary-500"
            >
              Refresh
            </button>
          </div>
          <OrderBook
            orderBook={orderBook}
            outcome={selectedOutcome}
          />
        </div>
      )}
    </div>
  );
};

export default MarketDetail;