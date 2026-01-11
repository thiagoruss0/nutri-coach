import { format } from 'date-fns';

// ============================================
// PDF Line Chart - For weight and calorie trends
// ============================================

interface PDFLineChartProps {
  data: { date: string; value: number }[];
  title?: string;
  color?: string;
  height?: number;
  width?: number;
  unit?: string;
}

export const PDFLineChart = ({ 
  data, 
  title, 
  color = '#3b82f6', 
  height = 120, 
  width = 500,
  unit = ''
}: PDFLineChartProps) => {
  if (!data || data.length < 2) {
    return (
      <div style={{ 
        padding: '20px', 
        textAlign: 'center', 
        color: '#9ca3af',
        backgroundColor: '#f9fafb',
        borderRadius: '8px'
      }}>
        Dados insuficientes para o gráfico
      </div>
    );
  }

  const padding = { top: 10, right: 10, bottom: 25, left: 50 };
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;

  const values = data.map(d => d.value);
  const minValue = Math.min(...values) * 0.98;
  const maxValue = Math.max(...values) * 1.02;
  const range = maxValue - minValue || 1;

  // Create path for the line
  const points = data.map((d, i) => {
    const x = padding.left + (i / (data.length - 1)) * chartWidth;
    const y = padding.top + chartHeight - ((d.value - minValue) / range) * chartHeight;
    return { x, y, value: d.value, date: d.date };
  });

  const pathD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');

  // Create area fill path
  const areaPath = `${pathD} L ${points[points.length - 1].x} ${padding.top + chartHeight} L ${points[0].x} ${padding.top + chartHeight} Z`;

  // Grid lines (4 horizontal lines)
  const gridLines = [0, 0.25, 0.5, 0.75, 1].map(pct => ({
    y: padding.top + chartHeight * (1 - pct),
    value: minValue + range * pct
  }));

  return (
    <div style={{ marginBottom: '16px' }}>
      {title && (
        <div style={{ 
          fontWeight: 'bold', 
          marginBottom: '8px',
          fontSize: '12px',
          color: '#374151'
        }}>
          {title}
        </div>
      )}
      <svg width={width} height={height} style={{ display: 'block' }}>
        {/* Background */}
        <rect x={padding.left} y={padding.top} width={chartWidth} height={chartHeight} fill="#fafafa" />
        
        {/* Grid lines */}
        {gridLines.map((line, i) => (
          <g key={i}>
            <line
              x1={padding.left}
              y1={line.y}
              x2={width - padding.right}
              y2={line.y}
              stroke="#e5e7eb"
              strokeWidth="1"
              strokeDasharray={i === 0 || i === gridLines.length - 1 ? "0" : "3,3"}
            />
            <text
              x={padding.left - 5}
              y={line.y + 3}
              fontSize="9"
              fill="#6b7280"
              textAnchor="end"
            >
              {line.value.toFixed(1)}{unit}
            </text>
          </g>
        ))}

        {/* Area fill */}
        <path
          d={areaPath}
          fill={color}
          fillOpacity="0.1"
        />

        {/* Line */}
        <path
          d={pathD}
          fill="none"
          stroke={color}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Data points */}
        {points.map((p, i) => (
          <circle
            key={i}
            cx={p.x}
            cy={p.y}
            r="4"
            fill="white"
            stroke={color}
            strokeWidth="2"
          />
        ))}

        {/* X-axis labels */}
        <text
          x={padding.left}
          y={height - 5}
          fontSize="9"
          fill="#6b7280"
        >
          {data[0]?.date}
        </text>
        <text
          x={width - padding.right}
          y={height - 5}
          fontSize="9"
          fill="#6b7280"
          textAnchor="end"
        >
          {data[data.length - 1]?.date}
        </text>
        
        {/* Middle date label if enough data */}
        {data.length > 4 && (
          <text
            x={padding.left + chartWidth / 2}
            y={height - 5}
            fontSize="9"
            fill="#6b7280"
            textAnchor="middle"
          >
            {data[Math.floor(data.length / 2)]?.date}
          </text>
        )}
      </svg>
    </div>
  );
};

// ============================================
// PDF Bar Chart - For comparing values
// ============================================

interface PDFBarChartProps {
  data: { label: string; value: number; color?: string }[];
  title?: string;
  height?: number;
  width?: number;
  unit?: string;
}

export const PDFBarChart = ({ 
  data, 
  title, 
  height = 100,
  width = 500,
  unit = '' 
}: PDFBarChartProps) => {
  if (!data || data.length === 0) return null;

  const maxValue = Math.max(...data.map(d => d.value)) * 1.1;
  const barHeight = 24;
  const gap = 8;

  return (
    <div style={{ marginBottom: '16px' }}>
      {title && (
        <div style={{ 
          fontWeight: 'bold', 
          marginBottom: '12px',
          fontSize: '12px',
          color: '#374151'
        }}>
          {title}
        </div>
      )}
      {data.map((item, i) => (
        <div key={i} style={{ marginBottom: gap + 'px' }}>
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between',
            fontSize: '11px', 
            marginBottom: '4px',
            color: '#4b5563'
          }}>
            <span>{item.label}</span>
            <span style={{ fontWeight: 'bold' }}>{item.value.toFixed(0)}{unit}</span>
          </div>
          <div style={{
            width: '100%',
            height: barHeight + 'px',
            backgroundColor: '#e5e7eb',
            borderRadius: '4px',
            overflow: 'hidden'
          }}>
            <div style={{
              width: `${(item.value / maxValue) * 100}%`,
              height: '100%',
              backgroundColor: item.color || '#3b82f6',
              borderRadius: '4px'
            }} />
          </div>
        </div>
      ))}
    </div>
  );
};

// ============================================
// PDF Macro Distribution - Visual macro breakdown
// ============================================

interface PDFMacroDistributionProps {
  protein: number;
  carbs: number;
  fat: number;
}

export const PDFMacroDistribution = ({ protein, carbs, fat }: PDFMacroDistributionProps) => {
  const total = protein + carbs + fat;
  if (total === 0) return null;

  const proteinPct = (protein / total) * 100;
  const carbsPct = (carbs / total) * 100;
  const fatPct = (fat / total) * 100;

  const macros = [
    { label: 'Proteína', value: protein, pct: proteinPct, color: '#22c55e', bgColor: '#dcfce7' },
    { label: 'Carboidratos', value: carbs, pct: carbsPct, color: '#3b82f6', bgColor: '#dbeafe' },
    { label: 'Gordura', value: fat, pct: fatPct, color: '#f59e0b', bgColor: '#fef3c7' },
  ];

  return (
    <div style={{ marginTop: '12px' }}>
      {/* Stacked Bar */}
      <div style={{ 
        width: '100%', 
        height: '32px', 
        borderRadius: '8px', 
        overflow: 'hidden',
        display: 'flex',
        marginBottom: '12px'
      }}>
        <div style={{ 
          width: `${proteinPct}%`, 
          backgroundColor: '#22c55e',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'white',
          fontSize: '11px',
          fontWeight: 'bold'
        }}>
          {proteinPct >= 15 && `${proteinPct.toFixed(0)}%`}
        </div>
        <div style={{ 
          width: `${carbsPct}%`, 
          backgroundColor: '#3b82f6',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'white',
          fontSize: '11px',
          fontWeight: 'bold'
        }}>
          {carbsPct >= 15 && `${carbsPct.toFixed(0)}%`}
        </div>
        <div style={{ 
          width: `${fatPct}%`, 
          backgroundColor: '#f59e0b',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'white',
          fontSize: '11px',
          fontWeight: 'bold'
        }}>
          {fatPct >= 15 && `${fatPct.toFixed(0)}%`}
        </div>
      </div>

      {/* Legend */}
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(3, 1fr)', 
        gap: '8px' 
      }}>
        {macros.map((macro) => (
          <div 
            key={macro.label}
            style={{ 
              padding: '8px 12px',
              backgroundColor: macro.bgColor,
              borderRadius: '6px',
              textAlign: 'center'
            }}
          >
            <div style={{ fontSize: '10px', color: '#6b7280', marginBottom: '2px' }}>
              {macro.label}
            </div>
            <div style={{ 
              fontSize: '14px', 
              fontWeight: 'bold', 
              color: macro.color 
            }}>
              {macro.value.toFixed(0)}g
            </div>
            <div style={{ fontSize: '10px', color: '#9ca3af' }}>
              {macro.pct.toFixed(0)}%
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// ============================================
// PDF Calorie Trend Mini Chart - Sparkline style
// ============================================

interface PDFCalorieTrendProps {
  data: { date: string; calories: number }[];
  target?: number;
  width?: number;
  height?: number;
}

export const PDFCalorieTrend = ({ 
  data, 
  target,
  width = 500, 
  height = 80 
}: PDFCalorieTrendProps) => {
  if (!data || data.length < 2) return null;

  const padding = { top: 10, right: 10, bottom: 20, left: 45 };
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;

  const values = data.map(d => d.calories);
  const minValue = Math.min(...values, target || Infinity) * 0.9;
  const maxValue = Math.max(...values, target || 0) * 1.1;
  const range = maxValue - minValue || 1;

  const barWidth = Math.max(4, (chartWidth / data.length) - 2);

  // Target line position
  const targetY = target 
    ? padding.top + chartHeight - ((target - minValue) / range) * chartHeight
    : null;

  return (
    <div style={{ marginBottom: '16px' }}>
      <svg width={width} height={height} style={{ display: 'block' }}>
        {/* Target line */}
        {targetY && (
          <>
            <line
              x1={padding.left}
              y1={targetY}
              x2={width - padding.right}
              y2={targetY}
              stroke="#ef4444"
              strokeWidth="1.5"
              strokeDasharray="4,4"
            />
            <text
              x={width - padding.right + 2}
              y={targetY + 3}
              fontSize="9"
              fill="#ef4444"
              textAnchor="start"
            >
              Meta
            </text>
          </>
        )}

        {/* Bars */}
        {data.map((d, i) => {
          const x = padding.left + (i / data.length) * chartWidth + 1;
          const barHeight = ((d.calories - minValue) / range) * chartHeight;
          const y = padding.top + chartHeight - barHeight;
          const isAboveTarget = target && d.calories > target;

          return (
            <rect
              key={i}
              x={x}
              y={y}
              width={barWidth}
              height={barHeight}
              fill={isAboveTarget ? '#fbbf24' : '#3b82f6'}
              rx="2"
            />
          );
        })}

        {/* Y-axis labels */}
        <text x={padding.left - 5} y={padding.top + 5} fontSize="9" fill="#6b7280" textAnchor="end">
          {maxValue.toFixed(0)}
        </text>
        <text x={padding.left - 5} y={padding.top + chartHeight} fontSize="9" fill="#6b7280" textAnchor="end">
          {minValue.toFixed(0)}
        </text>
      </svg>
    </div>
  );
};
