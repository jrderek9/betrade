import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useSocket } from '../contexts/SocketContext';
import { PlayIcon, ChartBarIcon } from '@heroicons/react/24/outline';
import { format } from 'date-fns';

const LiveBetting = () => {
  const [liveMarkets, setLiveMarkets] = useState([]);
  const [selectedMarket, setSelectedMarket] = useState(null);
  const [liveData, setLiveData] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const { socket } = useSocket();

  useEffect(() => {
    fetchLiveMarkets();
  }, []);

  useEffect(() => {
    if (socket && selectedMarket) {
      socket.emit('subscribe-live', selectedMarket._id);
      
      socket.on('live-update', handleLiveUpdate);
      
      return () => {
        socket.off('live-update');
        socket.emit('unsubscribe-live', selectedMarket._id);
      };
    }
  }, [socket, selectedMarket]);

  const fetchLiveMarkets = async () => {
    try {
      const response = await axios.get('/api/live/markets');
      setLiveMarkets(response.data);
    } catch (error) {
      console.error('Failed to fetch live markets:', error);
    } finally {
      setLoading(false);
    }
  };

  const selectMarket = async (market) => {
    setSelectedMarket(market);
    
    try {
      const [liveResponse, statsResponse] = await Promise.all([
        axios.get(`/api/live/market/${market.market?._id || market._id}`),
        axios.get(`/api/live/stats/${market.market?._id || market._id}`)
      ]);
      
      setLiveData(liveResponse.data);
      setStats(statsResponse.data);
    } catch (error) {
      console.error('Failed to fetch market data:', error);
      // Set the selected market data as fallback
      setLiveData(market);
    }
  };

  const handleLiveUpdate = (data) => {
    setLiveData(prev => ({
      ...prev,
      matchData: { ...prev.matchData, ...data.matchData },
      statistics: { ...prev.statistics, ...data.statistics }
    }));
    
    if (data.latestEvent) {
      setLiveData(prev => ({
        ...prev,
        events: [...prev.events, data.latestEvent]
      }));
    }
  };

  const MatchEvent = ({ event }) => {
    const getEventIcon = (type) => {
      switch (type) {
        case 'goal': return '⚽';
        case 'yellow-card': return '🟨';
        case 'red-card': return '🟥';
        case 'substitution': return '🔄';
        default: return '📌';
      }
    };

    return (
      <div className="flex items-center space-x-3 py-2 border-b last:border-0">
        <div className="text-2xl">{getEventIcon(event.type)}</div>
        <div className="flex-1">
          <div className="flex items-center space-x-2">
            <span className="font-medium">{event.minute}'</span>
            <span className="text-sm text-gray-600">{event.team}</span>
          </div>
          <p className="text-sm">{event.player}</p>
        </div>
      </div>
    );
  };

  const StatBar = ({ label, home, away }) => {
    const total = home + away || 1;
    const homePercentage = (home / total) * 100;
    
    return (
      <div className="mb-3">
        <div className="flex justify-between text-sm text-gray-600 mb-1">
          <span>{home}</span>
          <span className="font-medium">{label}</span>
          <span>{away}</span>
        </div>
        <div className="flex h-2 bg-gray-200 rounded">
          <div 
            className="bg-blue-500 rounded-l"
            style={{ width: `${homePercentage}%` }}
          />
          <div 
            className="bg-red-500 rounded-r"
            style={{ width: `${100 - homePercentage}%` }}
          />
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="px-4 sm:px-0">
        <h1 className="text-2xl font-bold text-gray-900">Live Betting</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Live Markets List */}
        <div className="lg:col-span-1">
          <div className="card">
            <h2 className="text-lg font-medium text-gray-900 mb-4">Live Now</h2>
            
            <div className="space-y-2">
              {liveMarkets.map((market) => (
                <button
                  key={market._id}
                  onClick={() => selectMarket(market)}
                  className={`w-full text-left p-3 rounded-lg transition-colors ${
                    selectedMarket?._id === market._id
                      ? 'bg-primary-50 border-primary-500 border'
                      : 'hover:bg-gray-50 border border-gray-200'
                  }`}
                >
                  <div className="flex justify-between items-start mb-1">
                    <span className="text-sm font-medium">{market.market?.title || 'Live Match'}</span>
                    <span className="text-xs text-green-600 font-medium">LIVE</span>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <span className="text-2xl font-bold">
                        {market.matchData?.homeScore || 0}
                      </span>
                      <span className="text-xs text-gray-500">vs</span>
                      <span className="text-2xl font-bold">
                        {market.matchData?.awayScore || 0}
                      </span>
                    </div>
                    <span className="text-sm text-gray-600">
                      {market.matchData?.currentMinute || 0}'
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Live Match Details */}
        <div className="lg:col-span-2">
          {selectedMarket && liveData ? (
            <div className="space-y-6">
              {/* Match Header */}
              <div className="card">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-xl font-bold">{selectedMarket.market?.title || liveData.market?.title}</h2>
                  <button className="flex items-center space-x-2 btn btn-primary">
                    <PlayIcon className="h-5 w-5" />
                    <span>Watch Live</span>
                  </button>
                </div>

                <div className="text-center py-6">
                  <div className="flex items-center justify-center space-x-8">
                    <div>
                      <h3 className="text-lg font-medium mb-2">
                        {liveData.matchData?.homeTeam || 'Home Team'}
                      </h3>
                      <div className="text-4xl font-bold">
                        {liveData.matchData?.homeScore || 0}
                      </div>
                    </div>
                    
                    <div>
                      <div className="text-sm text-gray-500 mb-2">
                        {liveData.matchData?.period || 'Live'}
                      </div>
                      <div className="text-2xl font-bold text-primary-600">
                        {liveData.matchData?.currentMinute || 0}'
                      </div>
                    </div>
                    
                    <div>
                      <h3 className="text-lg font-medium mb-2">
                        {liveData.matchData?.awayTeam || 'Away Team'}
                      </h3>
                      <div className="text-4xl font-bold">
                        {liveData.matchData?.awayScore || 0}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Quick Bet Options */}
                <div className="grid grid-cols-3 gap-3 mt-6">
                  {(selectedMarket.market?.outcomes || liveData.market?.outcomes || []).slice(0, 3).map(outcome => (
                    <button
                      key={outcome.id}
                      className="p-3 border rounded-lg hover:bg-gray-50"
                    >
                      <div className="text-sm text-gray-600">{outcome.name}</div>
                      <div className="text-lg font-bold text-primary-600">
                        {outcome.odds?.back?.toFixed(2) || '1.00'}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Statistics */}
              <div className="card">
                <h3 className="text-lg font-medium text-gray-900 mb-4">
                  Match Statistics
                </h3>
                
                <StatBar 
                  label="Possession" 
                  home={liveData.statistics?.possession?.home || 0}
                  away={liveData.statistics?.possession?.away || 0}
                />
                <StatBar 
                  label="Shots" 
                  home={liveData.statistics?.shots?.home || 0}
                  away={liveData.statistics?.shots?.away || 0}
                />
                <StatBar 
                  label="Shots on Target" 
                  home={liveData.statistics?.shotsOnTarget?.home || 0}
                  away={liveData.statistics?.shotsOnTarget?.away || 0}
                />
                <StatBar 
                  label="Corners" 
                  home={liveData.statistics?.corners?.home || 0}
                  away={liveData.statistics?.corners?.away || 0}
                />
                
                <div className="grid grid-cols-3 gap-4 mt-4 pt-4 border-t">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-yellow-500">
                      {liveData.statistics?.yellowCards?.home || 0}
                    </div>
                    <div className="text-xs text-gray-500">Yellow Cards</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-gray-700">
                      {(liveData.statistics?.fouls?.home || 0) + (liveData.statistics?.fouls?.away || 0)}
                    </div>
                    <div className="text-xs text-gray-500">Total Fouls</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-yellow-500">
                      {liveData.statistics?.yellowCards?.away || 0}
                    </div>
                    <div className="text-xs text-gray-500">Yellow Cards</div>
                  </div>
                </div>
              </div>

              {/* Events Timeline */}
              <div className="card">
                <h3 className="text-lg font-medium text-gray-900 mb-4">
                  Match Events
                </h3>
                
                <div className="space-y-1">
                  {!liveData.events || liveData.events.length === 0 ? (
                    <p className="text-gray-500 text-center py-4">
                      No events yet
                    </p>
                  ) : (
                    liveData.events.map((event, index) => (
                      <MatchEvent key={index} event={event} />
                    ))
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="card text-center py-12">
              <ChartBarIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500">Select a live match to view details</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default LiveBetting;