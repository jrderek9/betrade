import React, { useEffect, useRef } from 'react';

const ProgressChart = ({ 
  data = [], 
  title = '', 
  height = 200,
  color = '#3b82f6',
  showGrid = true,
  animate = true
}) => {
  const canvasRef = useRef(null);
  const animationRef = useRef(null);

  useEffect(() => {
    if (!data || data.length === 0) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    const width = rect.width;
    
    // Set canvas size
    canvas.width = width * window.devicePixelRatio;
    canvas.height = height * window.devicePixelRatio;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

    const padding = { top: 20, right: 20, bottom: 30, left: 40 };
    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;

    const maxValue = Math.max(...data.map(d => d.value));
    const minValue = Math.min(...data.map(d => d.value));
    const valueRange = maxValue - minValue || 1;

    let animationProgress = 0;
    const animationDuration = animate ? 1500 : 0;

    const draw = (progress = 1) => {
      ctx.clearRect(0, 0, width, height);

      // Draw grid
      if (showGrid) {
        ctx.strokeStyle = '#e5e7eb';
        ctx.lineWidth = 1;
        ctx.setLineDash([2, 2]);

        // Horizontal grid lines
        for (let i = 0; i <= 5; i++) {
          const y = padding.top + (chartHeight / 5) * i;
          ctx.beginPath();
          ctx.moveTo(padding.left, y);
          ctx.lineTo(width - padding.right, y);
          ctx.stroke();
        }

        // Vertical grid lines
        for (let i = 0; i <= 5; i++) {
          const x = padding.left + (chartWidth / 5) * i;
          ctx.beginPath();
          ctx.moveTo(x, padding.top);
          ctx.lineTo(x, height - padding.bottom);
          ctx.stroke();
        }
        ctx.setLineDash([]);
      }

      // Draw area chart
      const gradient = ctx.createLinearGradient(0, padding.top, 0, height - padding.bottom);
      gradient.addColorStop(0, `${color}40`);
      gradient.addColorStop(1, `${color}10`);

      ctx.beginPath();
      ctx.moveTo(padding.left, height - padding.bottom);

      data.forEach((point, i) => {
        const x = padding.left + (i / (data.length - 1 || 1)) * chartWidth;
        const y = height - padding.bottom - ((point.value - minValue) / valueRange) * chartHeight;
        
        if (i === 0) {
          ctx.lineTo(x, y);
        } else {
          // Animate the drawing
          const animatedX = padding.left + (i / (data.length - 1 || 1)) * chartWidth * progress;
          if (animatedX <= x) {
            ctx.lineTo(x, y);
          }
        }
      });

      ctx.lineTo(padding.left + chartWidth * progress, height - padding.bottom);
      ctx.closePath();
      ctx.fillStyle = gradient;
      ctx.fill();

      // Draw line
      ctx.beginPath();
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      data.forEach((point, i) => {
        const x = padding.left + (i / (data.length - 1 || 1)) * chartWidth;
        const y = height - padding.bottom - ((point.value - minValue) / valueRange) * chartHeight;
        
        const animatedX = padding.left + (i / (data.length - 1 || 1)) * chartWidth * progress;
        if (animatedX <= x) {
          if (i === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }
      });
      ctx.stroke();

      // Draw points
      data.forEach((point, i) => {
        const x = padding.left + (i / (data.length - 1 || 1)) * chartWidth;
        const y = height - padding.bottom - ((point.value - minValue) / valueRange) * chartHeight;
        
        const animatedX = padding.left + (i / (data.length - 1 || 1)) * chartWidth * progress;
        if (animatedX <= x) {
          ctx.beginPath();
          ctx.arc(x, y, 4, 0, Math.PI * 2);
          ctx.fillStyle = color;
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      });

      // Draw labels
      ctx.fillStyle = '#6b7280';
      ctx.font = '12px system-ui';
      ctx.textAlign = 'center';

      // Y-axis labels
      for (let i = 0; i <= 5; i++) {
        const value = maxValue - (valueRange / 5) * i;
        const y = padding.top + (chartHeight / 5) * i;
        ctx.textAlign = 'right';
        ctx.fillText(value.toFixed(0), padding.left - 10, y + 4);
      }

      // X-axis labels (show every other point for readability)
      ctx.textAlign = 'center';
      const labelStep = Math.max(1, Math.floor(data.length / 6));
      data.forEach((point, i) => {
        if (i % labelStep === 0) {
          const x = padding.left + (i / (data.length - 1 || 1)) * chartWidth;
          ctx.fillText(point.label || i, x, height - 8);
        }
      });
    };

    if (animate) {
      const startTime = Date.now();
      
      const animate = () => {
        const elapsed = Date.now() - startTime;
        animationProgress = Math.min(elapsed / animationDuration, 1);
        
        // Easing function
        const easedProgress = 1 - Math.pow(1 - animationProgress, 3);
        
        draw(easedProgress);
        
        if (animationProgress < 1) {
          animationRef.current = requestAnimationFrame(animate);
        }
      };
      
      animationRef.current = requestAnimationFrame(animate);
    } else {
      draw(1);
    }

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [data, height, color, showGrid, animate]);

  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-48 bg-gray-50 dark:bg-gray-800 rounded-lg">
        <p className="text-gray-500 dark:text-gray-400">No data available</p>
      </div>
    );
  }

  return (
    <div className="w-full">
      {title && (
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">{title}</h3>
      )}
      <div className="relative">
        <canvas
          ref={canvasRef}
          className="w-full border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800"
          style={{ height: `${height}px` }}
        />
      </div>
    </div>
  );
};

export default ProgressChart;