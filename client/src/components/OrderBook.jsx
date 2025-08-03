import React, { useState, useEffect } from 'react';
import { ArrowUpIcon, ArrowDownIcon, ChartBarIcon } from '@heroicons/react/24/outline';

const OrderBook = ({ orderBook, outcome, onPriceClick }) => {
  const [maxVolume, setMaxVolume] = useState(0);
  const [spread, setSpread] = useState(0);
  const [midPrice, setMidPrice] = useState(0);

  useEffect(() => {
    // Calculate max volume for visualization
    const allOrders = [...orderBook.back, ...orderBook.lay];
    const max = Math.max(...allOrders.map(order => order.unmatchedAmount || 0), 0);
    setMaxVolume(max);

    // Calculate spread and mid price
    if (orderBook.back.length > 0 && orderBook.lay.length > 0) {
      const bestBack = orderBook.back[0]?.odds || 0;
      const bestLay = orderBook.lay[0]?.odds || 0;
      setSpread(bestLay - bestBack);
      setMidPrice((bestBack + bestLay) / 2);
    }
  }, [orderBook]);

  const getVolumeBarWidth = (volume) => {
    if (maxVolume === 0) return 0;
    return (volume / maxVolume) * 100;
  };

  const aggregateOrders = (orders) => {
    const aggregated = {};
    orders.forEach(order => {
      const price = order.odds.toFixed(2);
      if (!aggregated[price]) {
        aggregated[price] = {
          odds: order.odds,
          unmatchedAmount: 0,
          count: 0
        };
      }
      aggregated[price].unmatchedAmount += order.unmatchedAmount || 0;
      aggregated[price].count += 1;
    });
    return Object.values(aggregated).sort((a, b) => b.odds - a.odds);
  };

  const backOrders = aggregateOrders(orderBook.back);
  const layOrders = aggregateOrders(orderBook.lay).sort((a, b) => a.odds - b.odds);

  // Ensure we show at least 5 rows even if empty
  const padOrders = (orders, count) => {
    const padded = [...orders];
    while (padded.length < count) {
      padded.push(null);
    }
    return padded;
  };

  const paddedBackOrders = padOrders(backOrders, 5);
  const paddedLayOrders = padOrders(layOrders, 5);

  return (
    <div className="space-y-4">
      {/* Market Summary */}
      <div className="grid grid-cols-3 gap-4 text-center">
        <div className="bg-gray-50 rounded-lg p-3">
          <div className="text-xs text-gray-500 mb-1">Best Back</div>
          <div className="text-lg font-bold text-blue-600">
            {backOrders[0]?.odds.toFixed(2) || '-'}
          </div>
        </div>
        <div className="bg-gray-50 rounded-lg p-3">
          <div className="text-xs text-gray-500 mb-1">Spread</div>
          <div className="text-lg font-bold text-gray-900">
            {spread > 0 ? spread.toFixed(2) : '-'}
          </div>
        </div>
        <div className="bg-gray-50 rounded-lg p-3">
          <div className="text-xs text-gray-500 mb-1">Best Lay</div>
          <div className="text-lg font-bold text-pink-600">
            {layOrders[0]?.odds.toFixed(2) || '-'}
          </div>
        </div>
      </div>

      {/* Order Book Grid */}
      <div className="grid grid-cols-2 gap-2">
        {/* Back Side */}
        <div>
          <div className="bg-blue-600 text-white text-center py-2 rounded-t-lg font-medium">
            BACK (Buy)
          </div>
          <div className="bg-blue-50 rounded-b-lg overflow-hidden">
            {/* Header */}
            <div className="grid grid-cols-3 gap-2 px-3 py-2 text-xs font-medium text-gray-600 border-b border-blue-100">
              <div>Odds</div>
              <div className="text-right">Amount</div>
              <div className="text-right">Total</div>
            </div>
            
            {/* Orders */}
            {paddedBackOrders.map((order, index) => (
              <div
                key={index}
                className={`grid grid-cols-3 gap-2 px-3 py-2 relative ${
                  order ? 'hover:bg-blue-100 cursor-pointer' : ''
                } ${index % 2 === 0 ? 'bg-blue-50' : 'bg-white'}`}
                onClick={() => order && onPriceClick && onPriceClick('back', order.odds)}
              >
                {order ? (
                  <>
                    {/* Volume Bar */}
                    <div
                      className="absolute inset-y-0 left-0 bg-blue-200 opacity-30"
                      style={{ width: `${getVolumeBarWidth(order.unmatchedAmount)}%` }}
                    />
                    
                    {/* Content */}
                    <div className="relative flex items-center">
                      <span className="font-semibold text-blue-700">
                        {order.odds.toFixed(2)}
                      </span>
                      {index === 0 && (
                        <ArrowUpIcon className="h-3 w-3 ml-1 text-blue-600" />
                      )}
                    </div>
                    <div className="relative text-right text-gray-700">
                      ${order.unmatchedAmount.toFixed(0)}
                    </div>
                    <div className="relative text-right text-gray-600 text-xs">
                      {order.count} orders
                    </div>
                  </>
                ) : (
                  <>
                    <div className="text-gray-400">-</div>
                    <div className="text-right text-gray-400">-</div>
                    <div className="text-right text-gray-400">-</div>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Lay Side */}
        <div>
          <div className="bg-pink-600 text-white text-center py-2 rounded-t-lg font-medium">
            LAY (Sell)
          </div>
          <div className="bg-pink-50 rounded-b-lg overflow-hidden">
            {/* Header */}
            <div className="grid grid-cols-3 gap-2 px-3 py-2 text-xs font-medium text-gray-600 border-b border-pink-100">
              <div>Odds</div>
              <div className="text-right">Amount</div>
              <div className="text-right">Total</div>
            </div>
            
            {/* Orders */}
            {paddedLayOrders.map((order, index) => (
              <div
                key={index}
                className={`grid grid-cols-3 gap-2 px-3 py-2 relative ${
                  order ? 'hover:bg-pink-100 cursor-pointer' : ''
                } ${index % 2 === 0 ? 'bg-pink-50' : 'bg-white'}`}
                onClick={() => order && onPriceClick && onPriceClick('lay', order.odds)}
              >
                {order ? (
                  <>
                    {/* Volume Bar */}
                    <div
                      className="absolute inset-y-0 left-0 bg-pink-200 opacity-30"
                      style={{ width: `${getVolumeBarWidth(order.unmatchedAmount)}%` }}
                    />
                    
                    {/* Content */}
                    <div className="relative flex items-center">
                      <span className="font-semibold text-pink-700">
                        {order.odds.toFixed(2)}
                      </span>
                      {index === 0 && (
                        <ArrowDownIcon className="h-3 w-3 ml-1 text-pink-600" />
                      )}
                    </div>
                    <div className="relative text-right text-gray-700">
                      ${order.unmatchedAmount.toFixed(0)}
                    </div>
                    <div className="relative text-right text-gray-600 text-xs">
                      {order.count} orders
                    </div>
                  </>
                ) : (
                  <>
                    <div className="text-gray-400">-</div>
                    <div className="text-right text-gray-400">-</div>
                    <div className="text-right text-gray-400">-</div>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Market Depth Chart */}
      <div className="bg-gray-50 rounded-lg p-4">
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-sm font-medium text-gray-700 flex items-center">
            <ChartBarIcon className="h-4 w-4 mr-1" />
            Market Depth
          </h4>
          <div className="text-xs text-gray-500">
            Total: ${(
              orderBook.back.reduce((sum, o) => sum + (o.unmatchedAmount || 0), 0) +
              orderBook.lay.reduce((sum, o) => sum + (o.unmatchedAmount || 0), 0)
            ).toFixed(0)}
          </div>
        </div>
        
        <div className="space-y-1">
          {/* Back depth */}
          <div className="flex items-center space-x-2">
            <span className="text-xs text-gray-600 w-12">Back</span>
            <div className="flex-1 bg-gray-200 rounded-full h-4 relative overflow-hidden">
              <div
                className="absolute left-0 top-0 bottom-0 bg-blue-500 rounded-full"
                style={{
                  width: `${(orderBook.back.reduce((sum, o) => sum + (o.unmatchedAmount || 0), 0) / 
                    (orderBook.back.reduce((sum, o) => sum + (o.unmatchedAmount || 0), 0) + 
                     orderBook.lay.reduce((sum, o) => sum + (o.unmatchedAmount || 0), 0) || 1)) * 100}%`
                }}
              />
            </div>
            <span className="text-xs text-gray-600 w-16 text-right">
              ${orderBook.back.reduce((sum, o) => sum + (o.unmatchedAmount || 0), 0).toFixed(0)}
            </span>
          </div>
          
          {/* Lay depth */}
          <div className="flex items-center space-x-2">
            <span className="text-xs text-gray-600 w-12">Lay</span>
            <div className="flex-1 bg-gray-200 rounded-full h-4 relative overflow-hidden">
              <div
                className="absolute left-0 top-0 bottom-0 bg-pink-500 rounded-full"
                style={{
                  width: `${(orderBook.lay.reduce((sum, o) => sum + (o.unmatchedAmount || 0), 0) / 
                    (orderBook.back.reduce((sum, o) => sum + (o.unmatchedAmount || 0), 0) + 
                     orderBook.lay.reduce((sum, o) => sum + (o.unmatchedAmount || 0), 0) || 1)) * 100}%`
                }}
              />
            </div>
            <span className="text-xs text-gray-600 w-16 text-right">
              ${orderBook.lay.reduce((sum, o) => sum + (o.unmatchedAmount || 0), 0).toFixed(0)}
            </span>
          </div>
        </div>
      </div>

      {/* Trading Tips */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
        <p className="text-xs text-blue-800">
          <strong>Tip:</strong> Click on any price to quickly fill your bet slip. 
          The spread indicates the difference between best back and lay prices.
        </p>
      </div>
    </div>
  );
};

export default OrderBook;