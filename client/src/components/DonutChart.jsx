import React, { useEffect, useRef, useState } from 'react';

const DonutChart = ({ 
  data = [], 
  title = '', 
  size = 200,
  innerRadius = 0.6,
  showLegend = true,
  colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4']
}) => {
  const canvasRef = useRef(null);
  const [hoveredSegment, setHoveredSegment] = useState(null);

  useEffect(() => {
    if (!data || data.length === 0) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const centerX = size / 2;
    const centerY = size / 2;
    const outerRadius = size / 2 - 20;
    const innerRadiusPixels = outerRadius * innerRadius;

    // Set canvas size
    canvas.width = size * window.devicePixelRatio;
    canvas.height = size * window.devicePixelRatio;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

    // Clear canvas
    ctx.clearRect(0, 0, size, size);

    // Calculate total and angles
    const total = data.reduce((sum, item) => sum + item.value, 0);
    let currentAngle = -Math.PI / 2; // Start from top

    data.forEach((item, index) => {
      const sliceAngle = (item.value / total) * 2 * Math.PI;
      const color = colors[index % colors.length];
      
      // Draw slice
      ctx.beginPath();
      ctx.arc(centerX, centerY, outerRadius, currentAngle, currentAngle + sliceAngle);
      ctx.arc(centerX, centerY, innerRadiusPixels, currentAngle + sliceAngle, currentAngle, true);
      ctx.closePath();
      
      // Apply hover effect
      if (hoveredSegment === index) {
        ctx.fillStyle = adjustBrightness(color, 20);
      } else {
        ctx.fillStyle = color;
      }
      
      ctx.fill();
      
      // Add subtle shadow
      ctx.shadowColor = 'rgba(0, 0, 0, 0.1)';
      ctx.shadowBlur = 3;
      ctx.shadowOffsetX = 1;
      ctx.shadowOffsetY = 1;
      
      currentAngle += sliceAngle;
    });

    // Reset shadow
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;

    // Add center circle (for better donut effect)
    ctx.beginPath();
    ctx.arc(centerX, centerY, innerRadiusPixels, 0, 2 * Math.PI);
    ctx.fillStyle = '#ffffff';
    ctx.fill();

    // Handle mouse events
    const handleMouseMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left - centerX;
      const y = e.clientY - rect.top - centerY;
      const distance = Math.sqrt(x * x + y * y);
      
      if (distance >= innerRadiusPixels && distance <= outerRadius) {
        let angle = Math.atan2(y, x) + Math.PI / 2;
        if (angle < 0) angle += 2 * Math.PI;
        
        let currentAngle = 0;
        for (let i = 0; i < data.length; i++) {
          const sliceAngle = (data[i].value / total) * 2 * Math.PI;
          if (angle >= currentAngle && angle < currentAngle + sliceAngle) {
            setHoveredSegment(i);
            return;
          }
          currentAngle += sliceAngle;
        }
      }
      
      setHoveredSegment(null);
    };

    const handleMouseLeave = () => {
      setHoveredSegment(null);
    };

    canvas.addEventListener('mousemove', handleMouseMove);
    canvas.addEventListener('mouseleave', handleMouseLeave);

    return () => {
      canvas.removeEventListener('mousemove', handleMouseMove);
      canvas.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, [data, size, innerRadius, colors, hoveredSegment]);

  const adjustBrightness = (color, amount) => {
    const usePound = color[0] === '#';
    const col = usePound ? color.slice(1) : color;
    const num = parseInt(col, 16);
    let r = (num >> 16) + amount;
    let g = (num >> 8 & 0x00FF) + amount;
    let b = (num & 0x0000FF) + amount;
    r = r > 255 ? 255 : r < 0 ? 0 : r;
    g = g > 255 ? 255 : g < 0 ? 0 : g;
    b = b > 255 ? 255 : b < 0 ? 0 : b;
    return (usePound ? '#' : '') + (r << 16 | g << 8 | b).toString(16).padStart(6, '0');
  };

  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center bg-gray-50 dark:bg-gray-800 rounded-lg" style={{ width: size, height: size }}>
        <p className="text-gray-500 dark:text-gray-400">No data available</p>
      </div>
    );
  }

  const total = data.reduce((sum, item) => sum + item.value, 0);

  return (
    <div className="flex flex-col items-center space-y-4">
      {title && (
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{title}</h3>
      )}
      
      <div className="relative">
        <canvas
          ref={canvasRef}
          className="cursor-pointer"
          style={{ width: size, height: size }}
        />
        
        {/* Center content */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div className="text-2xl font-bold text-gray-900 dark:text-white">
            {total.toLocaleString()}
          </div>
          <div className="text-sm text-gray-500 dark:text-gray-400">Total</div>
        </div>
        
        {/* Hover tooltip */}
        {hoveredSegment !== null && (
          <div className="absolute top-0 left-0 bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 text-xs rounded-lg px-3 py-2 pointer-events-none transform -translate-x-1/2 -translate-y-full">
            <div className="font-semibold">{data[hoveredSegment].label}</div>
            <div>{data[hoveredSegment].value.toLocaleString()} ({((data[hoveredSegment].value / total) * 100).toFixed(1)}%)</div>
          </div>
        )}
      </div>
      
      {showLegend && (
        <div className="grid grid-cols-2 gap-2 text-sm">
          {data.map((item, index) => (
            <div
              key={item.label}
              className="flex items-center space-x-2"
              onMouseEnter={() => setHoveredSegment(index)}
              onMouseLeave={() => setHoveredSegment(null)}
            >
              <div
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: colors[index % colors.length] }}
              />
              <span className="text-gray-700 dark:text-gray-300">{item.label}</span>
              <span className="text-gray-500 dark:text-gray-400 ml-auto">
                {((item.value / total) * 100).toFixed(1)}%
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default DonutChart;