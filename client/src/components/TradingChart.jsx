import React, { useEffect, useRef, useState } from 'react';
import { format } from 'date-fns';
import {
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon,
  ChartBarIcon,
  ClockIcon
} from '@heroicons/react/24/outline';

const TradingChart = ({ data = [], height = 300, showVolume = true }) => {
  const canvasRef = useRef(null);
  const [hoveredPoint, setHoveredPoint] = useState(null);
  const [chartStats, setChartStats] = useState({
    min: 0,
    max: 0,
    avg: 0,
    trend: 'stable'
  });

  useEffect(() => {
    if (!data || data.length === 0) return;

    // Calculate statistics
    const prices = data.map(d => d.price);
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    const avg = prices.reduce((a, b) => a + b, 0) / prices.length;
    const trend = prices[prices.length - 1] > prices[0] ? 'up' : prices[prices.length - 1] < prices[0] ? 'down' : 'stable';

    setChartStats({ min, max, avg, trend });

    // Draw chart
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    const width = rect.width;
    const chartHeight = height;

    // Set canvas size
    canvas.width = width * window.devicePixelRatio;
    canvas.height = chartHeight * window.devicePixelRatio;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

    // Clear canvas
    ctx.clearRect(0, 0, width, chartHeight);

    // Calculate scales
    const padding = { top: 20, right: 60, bottom: 40, left: 10 };
    const chartWidth = width - padding.left - padding.right;
    const chartAreaHeight = chartHeight - padding.top - padding.bottom;

    const priceRange = max - min || 1;
    const priceScale = (price) => 
      chartAreaHeight - ((price - min) / priceRange) * chartAreaHeight + padding.top;

    const timeScale = (index) => 
      padding.left + (index / (data.length - 1 || 1)) * chartWidth;

    // Draw grid lines
    ctx.strokeStyle = '#e5e7eb';
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 2]);

    // Horizontal grid lines
    for (let i = 0; i <= 5; i++) {
      const y = padding.top + (chartAreaHeight / 5) * i;
      ctx.beginPath();
      ctx.moveTo(padding.left, y);
      ctx.lineTo(width - padding.right, y);
      ctx.stroke();

      // Price labels
      const price = max - (priceRange / 5) * i;
      ctx.fillStyle = '#6b7280';
      ctx.font = '12px system-ui';
      ctx.textAlign = 'left';
      ctx.fillText(price.toFixed(2), width - padding.right + 5, y + 4);
    }

    ctx.setLineDash([]);

    // Draw area fill
    const gradient = ctx.createLinearGradient(0, padding.top, 0, chartHeight - padding.bottom);
    gradient.addColorStop(0, 'rgba(59, 130, 246, 0.1)');
    gradient.addColorStop(1, 'rgba(59, 130, 246, 0)');

    ctx.beginPath();
    ctx.moveTo(timeScale(0), chartHeight - padding.bottom);
    data.forEach((point, i) => {
      ctx.lineTo(timeScale(i), priceScale(point.price));
    });
    ctx.lineTo(timeScale(data.length - 1), chartHeight - padding.bottom);
    ctx.closePath();
    ctx.fillStyle = gradient;
    ctx.fill();

    // Draw main line
    ctx.beginPath();
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 2;
    data.forEach((point, i) => {
      if (i === 0) {
        ctx.moveTo(timeScale(i), priceScale(point.price));
      } else {
        ctx.lineTo(timeScale(i), priceScale(point.price));
      }
    });
    ctx.stroke();

    // Draw points
    data.forEach((point, i) => {
      const x = timeScale(i);
      const y = priceScale(point.price);

      // Point
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fillStyle = '#3b82f6';
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1;
      ctx.stroke();
    });

    // Draw time labels
    ctx.fillStyle = '#6b7280';
    ctx.font = '11px system-ui';
    ctx.textAlign = 'center';
    
    const labelCount = Math.min(data.length, 5);
    const labelInterval = Math.floor(data.length / labelCount);
    
    for (let i = 0; i < data.length; i += labelInterval) {
      const x = timeScale(i);
      const time = format(new Date(data[i].time), 'HH:mm');
      ctx.fillText(time, x, chartHeight - padding.bottom + 20);
    }

    // Handle mouse events
    const handleMouseMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const index = Math.round(((x - padding.left) / chartWidth) * (data.length - 1));
      
      if (index >= 0 && index < data.length) {
        setHoveredPoint({
          index,
          data: data[index],
          x: timeScale(index),
          y: priceScale(data[index].price)
        });
      } else {
        setHoveredPoint(null);
      }
    };

    const handleMouseLeave = () => {
      setHoveredPoint(null);
    };

    canvas.addEventListener('mousemove', handleMouseMove);
    canvas.addEventListener('mouseleave', handleMouseLeave);

    return () => {
      canvas.removeEventListener('mousemove', handleMouseMove);
      canvas.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, [data, height]);

  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 bg-gray-50 rounded-lg">
        <div className="text-center">
          <ChartBarIcon className="h-12 w-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">No price data available</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Chart Stats */}
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-gray-50 rounded-lg p-3">
          <div className="text-xs text-gray-500 mb-1">Current</div>
          <div className="text-lg font-bold text-gray-900">
            {data[data.length - 1]?.price.toFixed(2)}
          </div>
        </div>
        <div className="bg-gray-50 rounded-lg p-3">
          <div className="text-xs text-gray-500 mb-1">High</div>
          <div className="text-lg font-bold text-green-600">
            {chartStats.max.toFixed(2)}
          </div>
        </div>
        <div className="bg-gray-50 rounded-lg p-3">
          <div className="text-xs text-gray-500 mb-1">Low</div>
          <div className="text-lg font-bold text-red-600">
            {chartStats.min.toFixed(2)}
          </div>
        </div>
        <div className="bg-gray-50 rounded-lg p-3">
          <div className="text-xs text-gray-500 mb-1">Trend</div>
          <div className="flex items-center">
            {chartStats.trend === 'up' ? (
              <ArrowTrendingUpIcon className="h-6 w-6 text-green-600" />
            ) : chartStats.trend === 'down' ? (
              <ArrowTrendingDownIcon className="h-6 w-6 text-red-600" />
            ) : (
              <span className="text-lg font-bold text-gray-600">—</span>
            )}
          </div>
        </div>
      </div>

      {/* Chart Canvas */}
      <div className="relative bg-white rounded-lg border border-gray-200 p-4">
        <canvas
          ref={canvasRef}
          className="w-full"
          style={{ height: `${height}px` }}
        />
        
        {/* Hover Tooltip */}
        {hoveredPoint && (
          <div
            className="absolute bg-gray-900 text-white text-xs rounded-lg px-3 py-2 pointer-events-none transform -translate-x-1/2"
            style={{
              left: `${hoveredPoint.x}px`,
              top: `${hoveredPoint.y - 40}px`
            }}
          >
            <div className="font-semibold">{hoveredPoint.data.price.toFixed(2)}</div>
            <div className="text-gray-300">
              {format(new Date(hoveredPoint.data.time), 'HH:mm:ss')}
            </div>
            <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 translate-y-full">
              <div className="border-4 border-transparent border-t-gray-900"></div>
            </div>
          </div>
        )}
      </div>

      {/* Time Range Selector */}
      <div className="flex justify-center space-x-2">
        {['5m', '15m', '1h', '4h', '1d'].map((range) => (
          <button
            key={range}
            className="px-3 py-1 text-sm rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors"
          >
            {range}
          </button>
        ))}
      </div>
    </div>
  );
};

export default TradingChart;