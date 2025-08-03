import React, { useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { 
  ShieldCheckIcon, 
  ClockIcon, 
  CurrencyDollarIcon,
  ExclamationTriangleIcon,
  ChartBarIcon
} from '@heroicons/react/24/outline';

const ResponsibleGambling = () => {
  const [settings, setSettings] = useState(null);
  const [activityReport, setActivityReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('limits');
  const [showAssessment, setShowAssessment] = useState(false);

  useEffect(() => {
    fetchSettings();
    fetchActivityReport();
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await axios.get('/api/responsible-gambling/settings');
      setSettings(response.data);
    } catch (error) {
      toast.error('Failed to load settings');
    } finally {
      setLoading(false);
    }
  };

  const fetchActivityReport = async (period = 'month') => {
    try {
      const response = await axios.get('/api/responsible-gambling/activity-report', {
        params: { period }
      });
      setActivityReport(response.data);
    } catch (error) {
      console.error('Failed to load activity report');
    }
  };

  const updateLimit = async (period, type, value) => {
    try {
      await axios.post('/api/responsible-gambling/limits', {
        period,
        type,
        value: value ? parseFloat(value) : null
      });
      toast.success('Limit updated successfully');
      fetchSettings();
    } catch (error) {
      toast.error('Failed to update limit');
    }
  };

  const setTimeRestriction = async (type, value) => {
    try {
      await axios.post('/api/responsible-gambling/time-restrictions', {
        [type]: parseInt(value)
      });
      toast.success('Time restriction updated');
      fetchSettings();
    } catch (error) {
      toast.error('Failed to update time restriction');
    }
  };

  const requestTimeout = async (hours) => {
    if (!window.confirm(`Are you sure you want to take a ${hours} hour break from gambling?`)) {
      return;
    }

    try {
      await axios.post('/api/responsible-gambling/timeout', {
        duration: parseInt(hours)
      });
      toast.success('Timeout activated. You will be logged out.');
      setTimeout(() => {
        window.location.href = '/logout';
      }, 2000);
    } catch (error) {
      toast.error('Failed to activate timeout');
    }
  };

  const selfExclude = async (months) => {
    const confirmed = window.confirm(
      `This will exclude you from the platform for ${months} months. This action cannot be reversed. Are you sure?`
    );
    
    if (!confirmed) return;

    try {
      await axios.post('/api/responsible-gambling/self-exclude', {
        duration: parseInt(months),
        reason: 'User requested self-exclusion'
      });
      toast.success('Self-exclusion activated. You will be logged out.');
      setTimeout(() => {
        window.location.href = '/logout';
      }, 2000);
    } catch (error) {
      toast.error('Failed to activate self-exclusion');
    }
  };

  const LimitInput = ({ label, period, type, value }) => {
    return (
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-1">
          {label}
        </label>
        <div className="flex items-center space-x-2">
          <span className="text-gray-500">$</span>
          <input
            type="number"
            className="input flex-1"
            placeholder="No limit"
            value={value || ''}
            onChange={(e) => updateLimit(period, type, e.target.value)}
            min="0"
            step="10"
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
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="px-4 sm:px-0">
        <h1 className="text-2xl font-bold text-gray-900">Responsible Gambling</h1>
        <p className="mt-2 text-gray-600">
          Manage your gambling activity and set limits to ensure safe play
        </p>
      </div>

      {/* Warning Banner */}
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
        <div className="flex">
          <ExclamationTriangleIcon className="h-5 w-5 text-yellow-400 mt-0.5" />
          <div className="ml-3">
            <h3 className="text-sm font-medium text-yellow-800">Stay in Control</h3>
            <p className="mt-1 text-sm text-yellow-700">
              Gambling should be entertaining. Set limits before you play and stick to them.
            </p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {['limits', 'time', 'activity', 'help'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === tab
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </nav>
      </div>

      {/* Content */}
      {activeTab === 'limits' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Daily Limits */}
          <div className="card">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              Daily Limits
            </h3>
            <LimitInput
              label="Deposit Limit"
              period="daily"
              type="deposit"
              value={settings?.limits.daily.deposit}
            />
            <LimitInput
              label="Loss Limit"
              period="daily"
              type="loss"
              value={settings?.limits.daily.loss}
            />
            <LimitInput
              label="Wagering Limit"
              period="daily"
              type="wagering"
              value={settings?.limits.daily.wagering}
            />
          </div>

          {/* Weekly Limits */}
          <div className="card">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              Weekly Limits
            </h3>
            <LimitInput
              label="Deposit Limit"
              period="weekly"
              type="deposit"
              value={settings?.limits.weekly.deposit}
            />
            <LimitInput
              label="Loss Limit"
              period="weekly"
              type="loss"
              value={settings?.limits.weekly.loss}
            />
            <LimitInput
              label="Wagering Limit"
              period="weekly"
              type="wagering"
              value={settings?.limits.weekly.wagering}
            />
          </div>

          {/* Monthly Limits */}
          <div className="card">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              Monthly Limits
            </h3>
            <LimitInput
              label="Deposit Limit"
              period="monthly"
              type="deposit"
              value={settings?.limits.monthly.deposit}
            />
            <LimitInput
              label="Loss Limit"
              period="monthly"
              type="loss"
              value={settings?.limits.monthly.loss}
            />
            <LimitInput
              label="Wagering Limit"
              period="monthly"
              type="wagering"
              value={settings?.limits.monthly.wagering}
            />
          </div>
        </div>
      )}

      {activeTab === 'time' && (
        <div className="space-y-6">
          {/* Session Limits */}
          <div className="card">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              Time Restrictions
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Session Time Limit (minutes)
                </label>
                <input
                  type="number"
                  className="input"
                  placeholder="No limit"
                  value={settings?.timeRestrictions.sessionLimit || ''}
                  onChange={(e) => setTimeRestriction('sessionLimit', e.target.value)}
                  min="0"
                  step="30"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Cool-off Period Between Sessions (minutes)
                </label>
                <input
                  type="number"
                  className="input"
                  placeholder="No cool-off"
                  value={settings?.timeRestrictions.coolOffPeriod || ''}
                  onChange={(e) => setTimeRestriction('coolOffPeriod', e.target.value)}
                  min="0"
                  step="15"
                />
              </div>
            </div>

            {/* Reality Check */}
            <div className="border-t pt-4">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <h4 className="font-medium text-gray-900">Reality Check</h4>
                  <p className="text-sm text-gray-500">
                    Get periodic reminders about your gambling activity
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    className="sr-only peer"
                    checked={settings?.realityCheck.enabled}
                    onChange={async (e) => {
                      try {
                        await axios.post('/api/responsible-gambling/reality-check', {
                          enabled: e.target.checked,
                          intervalMinutes: settings?.realityCheck.intervalMinutes || 60
                        });
                      } catch (error) {
                        console.error('Failed to update reality check setting:', error);
                        toast.error('Failed to update setting');
                      }
                    }}
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                </label>
              </div>
            </div>
          </div>

          {/* Take a Break */}
          <div className="card">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              Take a Break
            </h3>
            
            <p className="text-gray-600 mb-4">
              Need some time away? You can temporarily disable your account.
            </p>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <button
                onClick={() => requestTimeout(24)}
                className="btn btn-secondary"
              >
                24 Hours
              </button>
              <button
                onClick={() => requestTimeout(72)}
                className="btn btn-secondary"
              >
                3 Days
              </button>
              <button
                onClick={() => requestTimeout(168)}
                className="btn btn-secondary"
              >
                1 Week
              </button>
              <button
                onClick={() => requestTimeout(720)}
                className="btn btn-secondary"
              >
                1 Month
              </button>
            </div>
          </div>

          {/* Self Exclusion */}
          <div className="card border-red-200 bg-red-50">
            <h3 className="text-lg font-medium text-red-900 mb-4">
              Self-Exclusion
            </h3>
            
            <p className="text-red-800 mb-4">
              Self-exclusion is permanent and cannot be reversed. You will be unable to access your account for the selected period.
            </p>
            
            <div className="grid grid-cols-3 gap-3">
              <button
                onClick={() => selfExclude(6)}
                className="btn btn-danger"
              >
                6 Months
              </button>
              <button
                onClick={() => selfExclude(12)}
                className="btn btn-danger"
              >
                1 Year
              </button>
              <button
                onClick={() => selfExclude(60)}
                className="btn btn-danger"
              >
                5 Years
              </button>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'activity' && activityReport && (
        <div className="space-y-6">
          {/* Activity Summary */}
          <div className="card">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-medium text-gray-900">
                Activity Report
              </h3>
              <select
                className="text-sm border-gray-300 rounded-md"
                onChange={(e) => fetchActivityReport(e.target.value)}
              >
                <option value="week">Last Week</option>
                <option value="month" selected>Last Month</option>
                <option value="year">Last Year</option>
              </select>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-gray-900">
                  {activityReport.stats.totalBets}
                </div>
                <div className="text-sm text-gray-500">Total Bets</div>
              </div>
              
              <div className="text-center">
                <div className="text-2xl font-bold text-gray-900">
                  ${activityReport.stats.totalWagered.toFixed(0)}
                </div>
                <div className="text-sm text-gray-500">Wagered</div>
              </div>
              
              <div className="text-center">
                <div className={`text-2xl font-bold ${
                  activityReport.stats.netPosition >= 0 ? 'text-green-600' : 'text-red-600'
                }`}>
                  {activityReport.stats.netPosition >= 0 ? '+' : ''}
                  ${activityReport.stats.netPosition.toFixed(0)}
                </div>
                <div className="text-sm text-gray-500">Net Result</div>
              </div>
              
              <div className="text-center">
                <div className="text-2xl font-bold text-gray-900">
                  {activityReport.stats.bettingDays}
                </div>
                <div className="text-sm text-gray-500">Active Days</div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-500">Biggest Win:</span>
                  <span className="ml-2 font-medium text-green-600">
                    ${activityReport.stats.biggestWin.toFixed(2)}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500">Biggest Loss:</span>
                  <span className="ml-2 font-medium text-red-600">
                    ${activityReport.stats.biggestLoss.toFixed(2)}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500">Win Streak:</span>
                  <span className="ml-2 font-medium">
                    {activityReport.stats.longestWinStreak}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500">Loss Streak:</span>
                  <span className="ml-2 font-medium">
                    {activityReport.stats.longestLossStreak}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Self Assessment */}
          <div className="card">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              Self-Assessment
            </h3>
            
            <p className="text-gray-600 mb-4">
              Take our quick assessment to understand your gambling habits better.
            </p>
            
            <button
              onClick={() => setShowAssessment(true)}
              className="btn btn-primary"
            >
              Take Assessment
            </button>
            
            {settings?.assessmentScore && (
              <div className="mt-4 p-4 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-600">
                  Last assessment: {new Date(settings.assessmentScore.assessedAt).toLocaleDateString()}
                </p>
                <p className="text-sm font-medium mt-1">
                  Risk Level: 
                  <span className={`ml-2 ${
                    settings.assessmentScore.riskLevel === 'low' ? 'text-green-600' :
                    settings.assessmentScore.riskLevel === 'medium' ? 'text-yellow-600' :
                    'text-red-600'
                  }`}>
                    {settings.assessmentScore.riskLevel.toUpperCase()}
                  </span>
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'help' && (
        <div className="space-y-6">
          <div className="card">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              Getting Help
            </h3>
            
            <div className="space-y-4">
              <div className="p-4 bg-blue-50 rounded-lg">
                <h4 className="font-medium text-blue-900 mb-2">
                  National Gambling Helpline
                </h4>
                <p className="text-blue-800 text-2xl font-bold mb-2">
                  1-800-522-4700
                </p>
                <p className="text-sm text-blue-700">
                  Free, confidential help available 24/7
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <a
                  href="https://www.gamblinghelp.org"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block p-4 border rounded-lg hover:bg-gray-50"
                >
                  <h4 className="font-medium text-gray-900">GamblingHelp.org</h4>
                  <p className="text-sm text-gray-600 mt-1">
                    Resources and support for problem gambling
                  </p>
                </a>
                
                <a
                  href="https://www.gamblersanonymous.org"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block p-4 border rounded-lg hover:bg-gray-50"
                >
                  <h4 className="font-medium text-gray-900">Gamblers Anonymous</h4>
                  <p className="text-sm text-gray-600 mt-1">
                    Find local support groups and meetings
                  </p>
                </a>
              </div>
            </div>
          </div>

          <div className="card">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              Warning Signs
            </h3>
            
            <ul className="space-y-2 text-sm text-gray-600">
              <li className="flex items-start">
                <ExclamationTriangleIcon className="h-5 w-5 text-yellow-500 mr-2 mt-0.5" />
                Spending more money or time gambling than you can afford
              </li>
              <li className="flex items-start">
                <ExclamationTriangleIcon className="h-5 w-5 text-yellow-500 mr-2 mt-0.5" />
                Chasing losses by gambling more
              </li>
              <li className="flex items-start">
                <ExclamationTriangleIcon className="h-5 w-5 text-yellow-500 mr-2 mt-0.5" />
                Lying about gambling activities
              </li>
              <li className="flex items-start">
                <ExclamationTriangleIcon className="h-5 w-5 text-yellow-500 mr-2 mt-0.5" />
                Gambling affecting relationships or work
              </li>
              <li className="flex items-start">
                <ExclamationTriangleIcon className="h-5 w-5 text-yellow-500 mr-2 mt-0.5" />
                Feeling anxious or irritable when not gambling
              </li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};

export default ResponsibleGambling;