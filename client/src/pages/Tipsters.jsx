import React, { useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { 
  StarIcon, 
  UserGroupIcon, 
  TrophyIcon,
  ChartBarIcon,
  CheckBadgeIcon
} from '@heroicons/react/24/outline';
import { StarIcon as StarIconSolid } from '@heroicons/react/24/solid';

const Tipsters = () => {
  const [tipsters, setTipsters] = useState([]);
  const [selectedTipster, setSelectedTipster] = useState(null);
  const [tips, setTips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({
    specialty: '',
    minWinRate: 0,
    sortBy: 'followers'
  });

  useEffect(() => {
    fetchTipsters();
  }, [filter]);

  const fetchTipsters = async () => {
    try {
      const response = await axios.get('/api/tipsters', { params: filter });
      setTipsters(response.data.tipsters);
    } catch (error) {
      toast.error('Failed to load tipsters');
    } finally {
      setLoading(false);
    }
  };

  const fetchTipsterDetails = async (tipsterId) => {
    try {
      const [tipsterRes, tipsRes] = await Promise.all([
        axios.get(`/api/tipsters/${tipsterId}`),
        axios.get('/api/tipsters/tips/all', { 
          params: { tipsterId, visibility: 'public' }
        })
      ]);
      
      setSelectedTipster(tipsterRes.data.tipster);
      setTips(tipsRes.data.tips);
    } catch (error) {
      toast.error('Failed to load tipster details');
    }
  };

  const handleFollow = async (tipsterId) => {
    try {
      const response = await axios.post(`/api/tipsters/${tipsterId}/follow`);
      toast.success(response.data.following ? 'Following tipster!' : 'Unfollowed tipster');
      fetchTipsters();
    } catch (error) {
      toast.error('Failed to update follow status');
    }
  };

  const handleCopyTip = async (tipId) => {
    try {
      const response = await axios.post(`/api/tipsters/tips/${tipId}/copy`);
      toast.success('Tip copied and bet placed!');
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to copy tip');
    }
  };

  const TipsterCard = ({ tipster }) => {
    const winRate = tipster.stats.winRate || 0;
    const roi = tipster.stats.roi || 0;
    
    return (
      <div 
        className="card hover:shadow-lg transition-shadow cursor-pointer"
        onClick={() => fetchTipsterDetails(tipster._id)}
      >
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center space-x-3">
            <div className="h-12 w-12 rounded-full bg-primary-100 flex items-center justify-center">
              <span className="text-lg font-bold text-primary-700">
                {tipster.displayName.charAt(0).toUpperCase()}
              </span>
            </div>
            <div>
              <h3 className="font-medium text-gray-900 flex items-center">
                {tipster.displayName}
                {tipster.isVerified && (
                  <CheckBadgeIcon className="h-5 w-5 text-blue-500 ml-1" />
                )}
              </h3>
              <p className="text-sm text-gray-500">
                {tipster.specialties.join(', ')}
              </p>
            </div>
          </div>
          
          <span className={`px-2 py-1 text-xs font-medium rounded-full ${
            tipster.level === 'diamond' ? 'bg-purple-100 text-purple-700' :
            tipster.level === 'platinum' ? 'bg-gray-100 text-gray-700' :
            tipster.level === 'gold' ? 'bg-yellow-100 text-yellow-700' :
            tipster.level === 'silver' ? 'bg-gray-100 text-gray-600' :
            'bg-orange-100 text-orange-700'
          }`}>
            {tipster.level.toUpperCase()}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-4 mb-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-gray-900">
              {winRate.toFixed(1)}%
            </div>
            <div className="text-xs text-gray-500">Win Rate</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-green-600">
              {roi > 0 ? '+' : ''}{roi.toFixed(1)}%
            </div>
            <div className="text-xs text-gray-500">ROI</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-gray-900">
              {tipster.stats.followers}
            </div>
            <div className="text-xs text-gray-500">Followers</div>
          </div>
        </div>

        <div className="flex items-center justify-between pt-4 border-t">
          <div className="flex items-center space-x-2 text-sm text-gray-500">
            <TrophyIcon className="h-4 w-4" />
            <span>{tipster.stats.totalTips} tips</span>
          </div>
          
          {tipster.pricing.subscriptionFee > 0 ? (
            <span className="text-sm font-medium text-gray-900">
              ${tipster.pricing.subscriptionFee}/mo
            </span>
          ) : (
            <span className="text-sm font-medium text-green-600">FREE</span>
          )}
        </div>
      </div>
    );
  };

  const TipCard = ({ tip }) => {
    return (
      <div className="card">
        <div className="flex justify-between items-start mb-3">
          <div>
            <h4 className="font-medium text-gray-900">{tip.market.title}</h4>
            <p className="text-sm text-gray-600">{tip.outcomeName}</p>
          </div>
          <div className="flex items-center space-x-1">
            {[...Array(5)].map((_, i) => (
              i < tip.confidence ? (
                <StarIconSolid key={i} className="h-4 w-4 text-yellow-400" />
              ) : (
                <StarIcon key={i} className="h-4 w-4 text-gray-300" />
              )
            ))}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 mb-3 text-sm">
          <div>
            <span className="text-gray-500">Type:</span>
            <span className="ml-1 font-medium">{tip.type.toUpperCase()}</span>
          </div>
          <div>
            <span className="text-gray-500">Odds:</span>
            <span className="ml-1 font-medium">{tip.odds.toFixed(2)}</span>
          </div>
          <div>
            <span className="text-gray-500">Stake:</span>
            <span className="ml-1 font-medium">{tip.stake} units</span>
          </div>
        </div>

        <p className="text-sm text-gray-700 mb-3 line-clamp-2">{tip.analysis}</p>

        <div className="flex items-center justify-between pt-3 border-t">
          <div className="flex items-center space-x-4 text-sm text-gray-500">
            <span>{tip.engagement.views} views</span>
            <span>{tip.engagement.copies} copies</span>
          </div>
          
          {tip.status === 'pending' && (
            <button
              onClick={() => handleCopyTip(tip._id)}
              className="btn btn-primary btn-sm"
            >
              Copy Tip
            </button>
          )}
          
          {tip.status === 'won' && (
            <span className="text-sm font-medium text-green-600">WON</span>
          )}
          
          {tip.status === 'lost' && (
            <span className="text-sm font-medium text-red-600">LOST</span>
          )}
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
        <h1 className="text-2xl font-bold text-gray-900">Expert Tipsters</h1>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Specialty
            </label>
            <select
              className="input"
              value={filter.specialty}
              onChange={(e) => setFilter({ ...filter, specialty: e.target.value })}
            >
              <option value="">All Sports</option>
              <option value="football">Football</option>
              <option value="basketball">Basketball</option>
              <option value="tennis">Tennis</option>
              <option value="cricket">Cricket</option>
              <option value="esports">Esports</option>
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Min Win Rate
            </label>
            <select
              className="input"
              value={filter.minWinRate}
              onChange={(e) => setFilter({ ...filter, minWinRate: e.target.value })}
            >
              <option value="0">Any</option>
              <option value="50">50%+</option>
              <option value="60">60%+</option>
              <option value="70">70%+</option>
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Sort By
            </label>
            <select
              className="input"
              value={filter.sortBy}
              onChange={(e) => setFilter({ ...filter, sortBy: e.target.value })}
            >
              <option value="followers">Most Followers</option>
              <option value="winRate">Win Rate</option>
              <option value="roi">ROI</option>
              <option value="profit">Profit</option>
            </select>
          </div>
          
          <div className="flex items-end">
            <button
              onClick={() => setFilter({ specialty: '', minWinRate: 0, sortBy: 'followers' })}
              className="btn btn-secondary w-full"
            >
              Clear Filters
            </button>
          </div>
        </div>
      </div>

      {selectedTipster ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Tipster Profile */}
          <div className="lg:col-span-1">
            <div className="card sticky top-4">
              <button
                onClick={() => {
                  setSelectedTipster(null);
                  setTips([]);
                }}
                className="text-sm text-primary-600 hover:text-primary-700 mb-4"
              >
                ← Back to all tipsters
              </button>
              
              <div className="text-center mb-6">
                <div className="h-20 w-20 rounded-full bg-primary-100 flex items-center justify-center mx-auto mb-3">
                  <span className="text-3xl font-bold text-primary-700">
                    {selectedTipster.displayName.charAt(0).toUpperCase()}
                  </span>
                </div>
                
                <h2 className="text-xl font-bold text-gray-900 flex items-center justify-center">
                  {selectedTipster.displayName}
                  {selectedTipster.isVerified && (
                    <CheckBadgeIcon className="h-6 w-6 text-blue-500 ml-1" />
                  )}
                </h2>
                
                <p className="text-gray-600 mt-2">{selectedTipster.bio}</p>
              </div>

              <div className="space-y-4">
                <div className="flex justify-between">
                  <span className="text-gray-500">Win Rate</span>
                  <span className="font-medium">{selectedTipster.stats.winRate.toFixed(1)}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">ROI</span>
                  <span className="font-medium text-green-600">
                    {selectedTipster.stats.roi > 0 ? '+' : ''}{selectedTipster.stats.roi.toFixed(1)}%
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Total Tips</span>
                  <span className="font-medium">{selectedTipster.stats.totalTips}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Followers</span>
                  <span className="font-medium">{selectedTipster.stats.followers}</span>
                </div>
              </div>

              <button
                onClick={() => handleFollow(selectedTipster._id)}
                className="w-full btn btn-primary mt-6"
              >
                Follow Tipster
              </button>
              
              {selectedTipster.pricing.subscriptionFee > 0 && (
                <button className="w-full btn btn-secondary mt-2">
                  Subscribe - ${selectedTipster.pricing.subscriptionFee}/mo
                </button>
              )}
            </div>
          </div>

          {/* Tips */}
          <div className="lg:col-span-2">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Recent Tips</h3>
            
            <div className="space-y-4">
              {tips.length === 0 ? (
                <p className="text-gray-500 text-center py-8">No tips available</p>
              ) : (
                tips.map(tip => <TipCard key={tip._id} tip={tip} />)
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {tipsters.map(tipster => (
            <TipsterCard key={tipster._id} tipster={tipster} />
          ))}
        </div>
      )}
    </div>
  );
};

export default Tipsters;