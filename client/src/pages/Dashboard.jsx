import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { useSocket } from '../contexts/SocketContext';
import { format, differenceInMinutes } from 'date-fns';
import StatsCard from '../components/StatsCard';
import AnimatedCounter from '../components/AnimatedCounter';
import ProgressChart from '../components/ProgressChart';
import {
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon,
  CurrencyDollarIcon,
  ChartBarIcon,
  FireIcon,
  ClockIcon,
  TrophyIcon,
  BanknotesIcon,
  SparklesIcon,
  BoltIcon,
  ChartPieIcon,
  CubeIcon,
  UsersIcon,
  GlobeAltIcon,
  EyeIcon
} from '@heroicons/react/24/outline';

const Dashboard = () => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [stats, setStats] = useState(null);
  const [recentBets, setRecentBets] = useState([]);
  const [activeMarkets, setActiveMarkets] = useState([]);
  const [trendingMarkets, setTrendingMarkets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [betPerformance, setBetPerformance] = useState({ wins: 0, losses: 0, pending: 0 });
  const [globalStats, setGlobalStats] = useState({});
  const [performanceChart, setPerformanceChart] = useState([]);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  // Real-time updates
  useEffect(() => {
    if (socket) {
      socket.on('balance-update', (data) => {
        setStats(prev => ({
          ...prev,
          availableBalance: data.balance
        }));
      });

      socket.on('bet-update', (data) => {
        fetchDashboardData();
      });

      return () => {
        socket.off('balance-update');
        socket.off('bet-update');
      };
    }
  }, [socket]);

  const fetchDashboardData = async () => {
    try {
      const [walletRes, betsRes, marketsRes, trendingRes, globalStatsRes] = await Promise.all([
        axios.get('/api/wallet/summary'),
        axios.get('/api/bets/my-bets?limit=10'),
        axios.get('/api/markets?status=active&limit=5&sortBy=volume'),
        axios.get('/api/markets?status=active&limit=3&sortBy=totalMatched'),
        axios.get('/api/markets/stats')
      ]);

      setStats(walletRes.data);
      setRecentBets(betsRes.data.bets);
      setActiveMarkets(marketsRes.data.markets);
      setTrendingMarkets(trendingRes.data.markets);
      setGlobalStats(globalStatsRes.data);

      // Calculate bet performance
      const performance = betsRes.data.bets.reduce((acc, bet) => {
        if (bet.status === 'won') acc.wins++;
        else if (bet.status === 'lost') acc.losses++;
        else if (['pending', 'matched'].includes(bet.status)) acc.pending++;
        return acc;
      }, { wins: 0, losses: 0, pending: 0 });
      
      setBetPerformance(performance);

      // Generate mock performance chart data
      const chartData = Array.from({ length: 7 }, (_, i) => ({
        label: new Date(Date.now() - (6 - i) * 24 * 60 * 60 * 1000).toLocaleDateString('en-US', { weekday: 'short' }),
        value: Math.max(0, (stats?.availableBalance || 1000) + (Math.random() - 0.5) * 200 * (i + 1))
      }));
      setPerformanceChart(chartData);
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getOddsColor = (odds) => {
    if (odds < 2) return 'text-green-600';
    if (odds < 5) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getTimeUntilStart = (startTime) => {
    const minutes = differenceInMinutes(new Date(startTime), new Date());
    if (minutes < 0) return 'Started';
    if (minutes < 60) return `${minutes}m`;
    if (minutes < 1440) return `${Math.floor(minutes / 60)}h`;
    return `${Math.floor(minutes / 1440)}d`;
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  const winRate = betPerformance.wins + betPerformance.losses > 0 
    ? ((betPerformance.wins / (betPerformance.wins + betPerformance.losses)) * 100).toFixed(1)
    : 0;

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="bg-gradient-to-r from-blue-600 via-purple-600 to-blue-800 dark:from-blue-800 dark:via-purple-800 dark:to-blue-900 rounded-xl p-6 text-white shadow-lg">
        <h1 className="text-3xl font-bold mb-2">
          Welcome back, {user.username}!
        </h1>
        <p className="text-blue-100 dark:text-blue-200">
          Your betting exchange dashboard - track your performance and discover new opportunities
        </p>
        <div className="mt-4 grid grid-cols-3 gap-4 text-center">
          <div>
            <div className="text-2xl font-bold">
              <AnimatedCounter end={globalStats.totalUsers || 0} />
            </div>
            <div className="text-sm text-blue-200">Active Users</div>
          </div>
          <div>
            <div className="text-2xl font-bold">
              <AnimatedCounter end={globalStats.activeMarkets || 0} />
            </div>
            <div className="text-sm text-blue-200">Live Markets</div>
          </div>
          <div>
            <div className="text-2xl font-bold">
              <AnimatedCounter end={globalStats.totalVolume || 0} prefix="$" />
            </div>
            <div className="text-sm text-blue-200">Total Volume</div>
          </div>
        </div>
      </div>

      {/* Personal Stats Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatsCard
          title="Available Balance"
          value={stats?.availableBalance || 0}
          prefix="$"
          icon={CurrencyDollarIcon}
          change={((stats?.stats?.totalWinnings || 0) / 100).toFixed(2)}
          changeType="positive"
        />
        
        <StatsCard
          title="Win Rate"
          value={parseFloat(winRate)}
          suffix="%"
          icon={TrophyIcon}
          trend={winRate > 50 ? 'up' : winRate < 50 ? 'down' : 'neutral'}
        />
        
        <StatsCard
          title="Active Bets"
          value={recentBets.filter(bet => ['pending', 'matched'].includes(bet.status)).length}
          icon={BoltIcon}
        />
        
        <StatsCard
          title="Portfolio Value"
          value={(stats?.availableBalance || 0) + (stats?.stats?.exposure || 0)}
          prefix="$"
          icon={ChartPieIcon}
          change={5.2}
          changeType="positive"
        />
      </div>

      {/* Performance Chart */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <ProgressChart
          data={performanceChart}
          title="Portfolio Performance (7 days)"
          height={250}
          color="#3b82f6"
        />
      </div>

      {/* Trending Markets */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center">
            <FireIcon className="h-5 w-5 text-red-500 mr-2" />
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Trending Markets</h2>
          </div>
          <Link to="/markets" className="text-sm text-blue-600 dark:text-blue-400 hover:text-blue-500 dark:hover:text-blue-300">
            View all markets →
          </Link>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {trendingMarkets.map((market) => (
            <Link
              key={market._id}
              to={`/markets/${market._id}`}
              className="group border border-gray-200 dark:border-gray-600 rounded-lg p-4 hover:border-blue-300 dark:hover:border-blue-500 hover:shadow-md dark:hover:shadow-lg transition-all bg-gray-50 dark:bg-gray-700"
            >
              <div className="flex justify-between items-start mb-2">
                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200">
                  HOT
                </span>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {getTimeUntilStart(market.startTime)}
                </span>
              </div>
              
              <h3 className="font-medium text-gray-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 mb-2 line-clamp-2">
                {market.title}
              </h3>
              
              <div className="space-y-1">
                {market.outcomes.slice(0, 2).map((outcome) => (
                  <div key={outcome.id} className="flex justify-between items-center text-sm">
                    <span className="text-gray-600 dark:text-gray-300">{outcome.name}</span>
                    <span className={`font-medium ${getOddsColor(outcome.odds.back)}`}>
                      {outcome.odds.back.toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
              
              <div className="mt-3 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                <span>Volume: ${(market.totalVolume || 0).toLocaleString()}</span>
                <span>{market.category}</span>
              </div>
            </Link>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Bets */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Recent Bets</h2>
            <Link to="/my-bets" className="text-sm text-blue-600 dark:text-blue-400 hover:text-blue-500 dark:hover:text-blue-300">
              View all →
            </Link>
          </div>
          
          {recentBets.length === 0 ? (
            <div className="text-center py-8">
              <CubeIcon className="h-12 w-12 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
              <p className="text-gray-500 dark:text-gray-400">No bets placed yet</p>
              <Link to="/markets" className="text-blue-600 dark:text-blue-400 text-sm mt-2 inline-block hover:text-blue-500 dark:hover:text-blue-300">
                Browse markets →
              </Link>
            </div>
          ) : (
            <div className="space-y-2">
              {recentBets.slice(0, 5).map((bet) => (
                <div key={bet._id} className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900 dark:text-white line-clamp-1">
                        {bet.market?.title || 'Unknown Market'}
                      </p>
                      <div className="flex items-center space-x-3 mt-1">
                        <span className={`inline-flex px-2 py-0.5 text-xs font-medium rounded-full ${
                          bet.type === 'back' 
                            ? 'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300' 
                            : 'bg-pink-100 dark:bg-pink-900 text-pink-700 dark:text-pink-300'
                        }`}>
                          {bet.type.toUpperCase()}
                        </span>
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          {bet.outcomeId} @ {bet.odds}
                        </span>
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          ${bet.stake.toFixed(2)}
                        </span>
                      </div>
                    </div>
                    <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                      bet.status === 'won' ? 'bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300' :
                      bet.status === 'lost' ? 'bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-300' :
                      bet.status === 'matched' ? 'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300' :
                      'bg-gray-100 dark:bg-gray-600 text-gray-700 dark:text-gray-300'
                    }`}>
                      {bet.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Active Markets */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Live Markets</h2>
            <Link to="/live" className="text-sm text-blue-600 dark:text-blue-400 hover:text-blue-500 dark:hover:text-blue-300">
              View all →
            </Link>
          </div>
          
          {activeMarkets.length === 0 ? (
            <div className="text-center py-8">
              <ClockIcon className="h-12 w-12 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
              <p className="text-gray-500 dark:text-gray-400">No live markets at the moment</p>
            </div>
          ) : (
            <div className="space-y-3">
              {activeMarkets.map((market) => (
                <Link
                  key={market._id}
                  to={`/markets/${market._id}`}
                  className="block p-3 bg-gray-50 dark:bg-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <h3 className="text-sm font-medium text-gray-900 dark:text-white">{market.title}</h3>
                      <div className="flex items-center space-x-3 mt-1">
                        <span className="flex items-center text-xs text-red-500">
                          <div className="h-2 w-2 bg-red-500 rounded-full animate-pulse mr-1"></div>
                          LIVE
                        </span>
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          {market.category}
                        </span>
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          {market.outcomes.length} markets
                        </span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-medium text-gray-900 dark:text-white">
                        ${(market.totalVolume || 0).toLocaleString()}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">volume</div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-700 rounded-xl shadow-sm border border-gray-200 dark:border-gray-600 p-6">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Quick Actions</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Link
            to="/markets"
            className="flex flex-col items-center p-4 bg-white dark:bg-gray-800 rounded-lg hover:shadow-md dark:hover:shadow-lg transition-all hover:scale-105"
          >
            <ChartBarIcon className="h-8 w-8 text-blue-600 dark:text-blue-400 mb-2" />
            <span className="text-sm font-medium text-gray-900 dark:text-white">Browse Markets</span>
          </Link>
          
          <Link
            to="/wallet"
            className="flex flex-col items-center p-4 bg-white dark:bg-gray-800 rounded-lg hover:shadow-md dark:hover:shadow-lg transition-all hover:scale-105"
          >
            <BanknotesIcon className="h-8 w-8 text-green-600 dark:text-green-400 mb-2" />
            <span className="text-sm font-medium text-gray-900 dark:text-white">Deposit Funds</span>
          </Link>
          
          <Link
            to="/my-bets"
            className="flex flex-col items-center p-4 bg-white dark:bg-gray-800 rounded-lg hover:shadow-md dark:hover:shadow-lg transition-all hover:scale-105"
          >
            <CubeIcon className="h-8 w-8 text-blue-600 dark:text-blue-400 mb-2" />
            <span className="text-sm font-medium text-gray-900 dark:text-white">My Bets</span>
          </Link>
          
          <Link
            to="/tipsters"
            className="flex flex-col items-center p-4 bg-white dark:bg-gray-800 rounded-lg hover:shadow-md dark:hover:shadow-lg transition-all hover:scale-105"
          >
            <SparklesIcon className="h-8 w-8 text-purple-600 dark:text-purple-400 mb-2" />
            <span className="text-sm font-medium text-gray-900 dark:text-white">Top Tipsters</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;