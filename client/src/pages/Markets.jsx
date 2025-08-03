import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { format } from 'date-fns';
import { 
  MagnifyingGlassIcon, 
  ChartBarIcon, 
  ClockIcon,
  CurrencyDollarIcon,
  FireIcon,
  SparklesIcon,
  TrophyIcon,
  GlobeAltIcon,
  BanknotesIcon,
  FilmIcon,
  AdjustmentsHorizontalIcon,
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon,
  Squares2X2Icon,
  ListBulletIcon
} from '@heroicons/react/24/outline';
import { useSocket } from '../contexts/SocketContext';
import DonutChart from '../components/DonutChart';
import StatsCard from '../components/StatsCard';
import AnimatedCounter from '../components/AnimatedCounter';

const Markets = () => {
  const [markets, setMarkets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    status: '',
    category: '',
    search: '',
    sortBy: 'volume'
  });
  const [pagination, setPagination] = useState({
    page: 1,
    totalPages: 1,
    totalCount: 0
  });
  const [view, setView] = useState('grid'); // grid or list
  const { socket } = useSocket();

  // Real-time market stats
  const [marketStats, setMarketStats] = useState({
    totalVolume: 0,
    activeMarkets: 0,
    totalBets: 0,
    topCategory: ''
  });

  // Market distribution data for charts
  const [categoryDistribution, setCategoryDistribution] = useState([]);

  useEffect(() => {
    fetchMarkets();
    fetchMarketStats();
  }, [filters.status, filters.category, filters.sortBy, pagination.page]);

  // Subscribe to real-time updates
  useEffect(() => {
    if (socket) {
      socket.on('market-update', (update) => {
        setMarkets(prevMarkets => 
          prevMarkets.map(market => 
            market._id === update.marketId 
              ? { ...market, ...update.data }
              : market
          )
        );
      });

      socket.on('market-stats-update', (stats) => {
        setMarketStats(stats);
      });

      return () => {
        socket.off('market-update');
        socket.off('market-stats-update');
      };
    }
  }, [socket]);

  const fetchMarkets = async () => {
    try {
      setLoading(true);
      const params = {
        page: pagination.page,
        limit: 20,
        sortBy: filters.sortBy
      };
      
      if (filters.status) params.status = filters.status;
      if (filters.category) params.category = filters.category;
      
      const response = await axios.get('/api/markets', { params });
      
      setMarkets(response.data.markets);
      setPagination({
        page: response.data.currentPage,
        totalPages: response.data.totalPages,
        totalCount: response.data.totalCount
      });
    } catch (error) {
      console.error('Failed to fetch markets:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchMarketStats = async () => {
    try {
      const response = await axios.get('/api/markets/stats');
      setMarketStats(response.data);

      // Generate category distribution from markets
      const categoryCounts = markets.reduce((acc, market) => {
        acc[market.category] = (acc[market.category] || 0) + 1;
        return acc;
      }, {});

      const distribution = Object.entries(categoryCounts).map(([category, count]) => ({
        label: category.charAt(0).toUpperCase() + category.slice(1),
        value: count
      }));

      setCategoryDistribution(distribution);
    } catch (error) {
      console.error('Failed to fetch market stats:', error);
    }
  };

  const filteredMarkets = markets.filter(market =>
    market.title.toLowerCase().includes(filters.search.toLowerCase()) ||
    market.description.toLowerCase().includes(filters.search.toLowerCase())
  );

  const categories = [
    { value: '', label: 'All Categories', icon: null },
    { value: 'sports', label: 'Sports', icon: TrophyIcon },
    { value: 'politics', label: 'Politics', icon: GlobeAltIcon },
    { value: 'entertainment', label: 'Entertainment', icon: FilmIcon },
    { value: 'crypto', label: 'Crypto', icon: BanknotesIcon },
    { value: 'finance', label: 'Finance', icon: ChartBarIcon },
    { value: 'weather', label: 'Weather', icon: ClockIcon },
    { value: 'social', label: 'Social Issues', icon: GlobeAltIcon },
    { value: 'elections', label: 'Elections', icon: GlobeAltIcon },
    { value: 'development', label: 'Development', icon: ChartBarIcon },
    { value: 'health', label: 'Health', icon: SparklesIcon },
    { value: 'other', label: 'Other', icon: SparklesIcon }
  ];

  const statuses = [
    { value: '', label: 'All Status' },
    { value: 'active', label: 'Active' },
    { value: 'pending', label: 'Upcoming' },
    { value: 'closed', label: 'Closed' },
    { value: 'settled', label: 'Settled' }
  ];

  const sortOptions = [
    { value: 'volume', label: 'Volume' },
    { value: 'startTime', label: 'Start Time' },
    { value: 'totalMatched', label: 'Matched' },
    { value: 'createdAt', label: 'Newest' }
  ];

  const getCategoryIcon = (category) => {
    const cat = categories.find(c => c.value === category);
    return cat?.icon || SparklesIcon;
  };

  const formatOdds = (odds) => {
    if (!odds) return '-';
    return odds.toFixed(2);
  };

  const getOddsMovement = (market) => {
    // Simulate odds movement for demo
    const movement = Math.random() > 0.5 ? 'up' : 'down';
    return movement;
  };

  const MarketCard = ({ market }) => {
    const Icon = getCategoryIcon(market.category);
    const oddsMovement = getOddsMovement(market);

    return (
      <Link
        to={`/markets/${market._id}`}
        className="card hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1"
      >
        <div className="flex justify-between items-start mb-3">
          <div className="flex items-center space-x-2">
            <Icon className="h-5 w-5 text-gray-400" />
            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
              market.status === 'active' ? 'bg-green-100 text-green-800' :
              market.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
              market.status === 'closed' ? 'bg-gray-100 text-gray-800' :
              'bg-blue-100 text-blue-800'
            }`}>
              {market.status === 'pending' ? 'Upcoming' : market.status}
            </span>
          </div>
          {market.status === 'active' && (
            <div className="flex items-center text-xs text-red-500">
              <div className="h-2 w-2 bg-red-500 rounded-full animate-pulse mr-1"></div>
              LIVE
            </div>
          )}
        </div>
        
        <h3 className="text-lg font-semibold text-gray-900 mb-2 line-clamp-2">
          {market.title}
        </h3>
        
        <p className="text-sm text-gray-500 mb-4 line-clamp-2">
          {market.description}
        </p>

        {/* Outcomes with odds */}
        <div className="space-y-2 mb-4">
          {market.outcomes.slice(0, 3).map((outcome, idx) => (
            <div key={outcome.id} className="flex justify-between items-center">
              <span className="text-sm text-gray-700">{outcome.name}</span>
              <div className="flex items-center space-x-2">
                <span className="text-sm font-medium text-gray-900">
                  {formatOdds(outcome.odds.back)}
                </span>
                {market.status === 'active' && (
                  oddsMovement === 'up' ? 
                    <ArrowTrendingUpIcon className="h-3 w-3 text-green-500" /> :
                    <ArrowTrendingDownIcon className="h-3 w-3 text-red-500" />
                )}
              </div>
            </div>
          ))}
          {market.outcomes.length > 3 && (
            <span className="text-xs text-gray-500">
              +{market.outcomes.length - 3} more outcomes
            </span>
          )}
        </div>
        
        <div className="grid grid-cols-2 gap-2 text-xs text-gray-500">
          <div className="flex items-center">
            <ClockIcon className="h-4 w-4 mr-1" />
            {format(new Date(market.startTime), 'MMM d, h:mm a')}
          </div>
          <div className="flex items-center">
            <CurrencyDollarIcon className="h-4 w-4 mr-1" />
            ${(market.totalVolume || 0).toLocaleString()}
          </div>
          <div className="flex items-center">
            <ChartBarIcon className="h-4 w-4 mr-1" />
            {market.totalMatched ? `${((market.totalMatched / market.totalVolume) * 100).toFixed(0)}% matched` : '0% matched'}
          </div>
          <div className="flex items-center">
            <FireIcon className="h-4 w-4 mr-1" />
            {market.outcomes.length} outcomes
          </div>
        </div>
      </Link>
    );
  };

  const MarketListItem = ({ market }) => {
    const Icon = getCategoryIcon(market.category);
    
    return (
      <Link
        to={`/markets/${market._id}`}
        className="block hover:bg-gray-50 transition-colors"
      >
        <div className="px-6 py-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <div className="flex items-center space-x-3">
                <Icon className="h-5 w-5 text-gray-400" />
                <h3 className="text-lg font-medium text-gray-900">
                  {market.title}
                </h3>
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                  market.status === 'active' ? 'bg-green-100 text-green-800' :
                  market.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                  market.status === 'closed' ? 'bg-gray-100 text-gray-800' :
                  'bg-blue-100 text-blue-800'
                }`}>
                  {market.status}
                </span>
                {market.status === 'active' && (
                  <div className="flex items-center text-xs text-red-500">
                    <div className="h-2 w-2 bg-red-500 rounded-full animate-pulse mr-1"></div>
                    LIVE
                  </div>
                )}
              </div>
              <p className="text-sm text-gray-500 mt-1">{market.description}</p>
            </div>
            
            <div className="flex items-center space-x-6 ml-6">
              {market.outcomes.slice(0, 3).map((outcome) => (
                <div key={outcome.id} className="text-center">
                  <div className="text-xs text-gray-500">{outcome.name}</div>
                  <div className="text-lg font-semibold text-gray-900">
                    {formatOdds(outcome.odds.back)}
                  </div>
                </div>
              ))}
              
              <div className="text-right space-y-1">
                <div className="text-sm font-medium text-gray-900">
                  ${(market.totalVolume || 0).toLocaleString()}
                </div>
                <div className="text-xs text-gray-500">
                  {format(new Date(market.startTime), 'MMM d, h:mm a')}
                </div>
              </div>
            </div>
          </div>
        </div>
      </Link>
    );
  };

  return (
    <div className="space-y-6">
      {/* Enhanced Header with stats */}
      <div className="bg-gradient-to-r from-blue-600 via-purple-600 to-blue-800 dark:from-blue-800 dark:via-purple-800 dark:to-blue-900 rounded-xl p-6 text-white shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold mb-2">Live Markets</h1>
            <p className="text-blue-100 dark:text-blue-200">
              Discover and trade on thousands of live betting markets
            </p>
          </div>
          <div className="mt-4 lg:mt-0">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => setView('grid')}
                className={`p-2 rounded-lg transition-colors ${view === 'grid' ? 'bg-white/20' : 'hover:bg-white/10'}`}
              >
                <Squares2X2Icon className="h-5 w-5" />
              </button>
              <button
                onClick={() => setView('list')}
                className={`p-2 rounded-lg transition-colors ${view === 'list' ? 'bg-white/20' : 'hover:bg-white/10'}`}
              >
                <ListBulletIcon className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
        
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <div className="text-2xl font-bold">
              <AnimatedCounter end={marketStats.totalVolume || 0} prefix="$" />
            </div>
            <div className="text-sm opacity-90">Total Volume</div>
          </div>
          <div>
            <div className="text-2xl font-bold">
              <AnimatedCounter end={marketStats.activeMarkets || 0} />
            </div>
            <div className="text-sm opacity-90">Active Markets</div>
          </div>
          <div>
            <div className="text-2xl font-bold">
              <AnimatedCounter end={marketStats.totalBets || 0} />
            </div>
            <div className="text-sm opacity-90">Total Bets</div>
          </div>
          <div>
            <div className="text-2xl font-bold capitalize">{marketStats.topCategory || 'N/A'}</div>
            <div className="text-sm opacity-90">Trending Category</div>
          </div>
        </div>
      </div>

      {/* Market Analytics Dashboard */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-3">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <StatsCard
              title="Market Volume"
              value={marketStats.totalVolume || 0}
              prefix="$"
              icon={CurrencyDollarIcon}
              change={12.5}
              changeType="positive"
            />
            <StatsCard
              title="Active Markets"
              value={marketStats.activeMarkets || 0}
              icon={ChartBarIcon}
              trend="up"
            />
            <StatsCard
              title="Total Bets"
              value={marketStats.totalBets || 0}
              icon={TrophyIcon}
              change={8.3}
              changeType="positive"
            />
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <DonutChart
            data={categoryDistribution}
            title="Market Distribution"
            size={180}
            colors={['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4']}
          />
        </div>
      </div>

      {/* Category quick filters */}
      <div className="flex space-x-2 overflow-x-auto pb-2">
        {categories.map(cat => {
          const Icon = cat.icon;
          return (
            <button
              key={cat.value}
              onClick={() => setFilters({ ...filters, category: cat.value })}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg whitespace-nowrap transition-all duration-200 ${
                filters.category === cat.value
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600 hover:scale-105'
              }`}
            >
              {Icon && <Icon className="h-4 w-4" />}
              <span className="text-sm font-medium">{cat.label}</span>
            </button>
          );
        })}
      </div>

      {/* Enhanced Filters */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between space-y-4 lg:space-y-0">
          <div className="flex flex-1 items-center space-x-4">
            <div className="relative flex-1 max-w-md">
              <input
                type="text"
                className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                placeholder="Search markets..."
                value={filters.search}
                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              />
              <MagnifyingGlassIcon className="absolute left-3 top-2.5 h-5 w-5 text-gray-400 dark:text-gray-500" />
            </div>
            
            <select
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white w-40"
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            >
              {statuses.map(status => (
                <option key={status.value} value={status.value}>{status.label}</option>
              ))}
            </select>
            
            <select
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white w-40"
              value={filters.sortBy}
              onChange={(e) => setFilters({ ...filters, sortBy: e.target.value })}
            >
              {sortOptions.map(option => (
                <option key={option.value} value={option.value}>
                  Sort by {option.label}
                </option>
              ))}
            </select>
          </div>
          
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setView(view === 'grid' ? 'list' : 'grid')}
              className="btn btn-secondary"
            >
              <AdjustmentsHorizontalIcon className="h-5 w-5" />
            </button>
            
            <button
              onClick={() => {
                setFilters({ status: '', category: '', search: '', sortBy: 'volume' });
                setPagination({ ...pagination, page: 1 });
              }}
              className="btn btn-secondary"
            >
              Clear
            </button>
          </div>
        </div>
      </div>

      {/* Markets List */}
      {loading ? (
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
        </div>
      ) : filteredMarkets.length === 0 ? (
        <div className="card text-center py-12">
          <p className="text-gray-500">No markets found</p>
        </div>
      ) : view === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredMarkets.map((market) => (
            <MarketCard key={market._id} market={market} />
          ))}
        </div>
      ) : (
        <div className="card p-0 overflow-hidden">
          {filteredMarkets.map((market) => (
            <MarketListItem key={market._id} market={market} />
          ))}
        </div>
      )}

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex justify-center space-x-2">
          <button
            onClick={() => setPagination({ ...pagination, page: pagination.page - 1 })}
            disabled={pagination.page === 1}
            className="btn btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Previous
          </button>
          
          <span className="flex items-center px-4">
            Page {pagination.page} of {pagination.totalPages}
          </span>
          
          <button
            onClick={() => setPagination({ ...pagination, page: pagination.page + 1 })}
            disabled={pagination.page === pagination.totalPages}
            className="btn btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};

export default Markets;