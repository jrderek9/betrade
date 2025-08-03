import React from 'react';
import { 
  ArrowTrendingUpIcon, 
  ArrowTrendingDownIcon,
  MinusIcon
} from '@heroicons/react/24/outline';
import AnimatedCounter from './AnimatedCounter';

const StatsCard = ({ 
  title, 
  value, 
  change, 
  changeType = 'neutral',
  icon: Icon,
  prefix = '',
  suffix = '',
  trend = null,
  className = ''
}) => {
  const getTrendIcon = () => {
    if (changeType === 'positive' || trend === 'up') {
      return <ArrowTrendingUpIcon className="h-4 w-4 text-green-500" />;
    } else if (changeType === 'negative' || trend === 'down') {
      return <ArrowTrendingDownIcon className="h-4 w-4 text-red-500" />;
    }
    return <MinusIcon className="h-4 w-4 text-gray-400" />;
  };

  const getChangeColor = () => {
    if (changeType === 'positive') return 'text-green-600 dark:text-green-400';
    if (changeType === 'negative') return 'text-red-600 dark:text-red-400';
    return 'text-gray-600 dark:text-gray-400';
  };

  return (
    <div className={`
      relative overflow-hidden rounded-xl border border-gray-200 dark:border-gray-700 
      bg-white dark:bg-gray-800 p-6 shadow-sm hover:shadow-md transition-all duration-200
      ${className}
    `}>
      {/* Background decoration */}
      <div className="absolute top-0 right-0 -mt-4 -mr-4 h-16 w-16 rounded-full bg-gradient-to-br from-blue-500/10 to-purple-500/10 dark:from-blue-400/10 dark:to-purple-400/10" />
      
      <div className="relative">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {Icon && (
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 dark:bg-blue-900/20">
                <Icon className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              </div>
            )}
            <h3 className="text-sm font-medium text-gray-600 dark:text-gray-300">{title}</h3>
          </div>
          {(change !== undefined || trend) && (
            <div className="flex items-center gap-1">
              {getTrendIcon()}
              {change !== undefined && (
                <span className={`text-sm font-medium ${getChangeColor()}`}>
                  {change > 0 ? '+' : ''}{change}%
                </span>
              )}
            </div>
          )}
        </div>
        
        <div className="mt-4">
          <div className="text-2xl font-bold text-gray-900 dark:text-white">
            <AnimatedCounter
              end={value}
              prefix={prefix}
              suffix={suffix}
              decimals={prefix === '$' ? 0 : 0}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default StatsCard;