interface CustomDotProps {
  cx?: number;
  cy?: number;
  payload?: Record<string, unknown>;
  dataKey: string;
  data: Record<string, unknown>[];
  showLabels?: 'all' | 'endpoints' | 'peaks' | 'none';
  unit?: string;
  labelOffset?: number;
  fill?: string;
  stroke?: string;
}

export function CustomDot({
  cx,
  cy,
  payload,
  dataKey,
  data,
  showLabels = 'endpoints',
  unit = '',
  labelOffset = 15,
  fill,
  stroke,
}: CustomDotProps) {
  if (cx === undefined || cy === undefined) return null;

  const value = payload?.[dataKey] as number | undefined;
  if (value === undefined || value === null) return null;

  const index = data.findIndex((d) => d === payload);
  const isFirst = index === 0;
  const isLast = index === data.length - 1;

  // Calculate if this is a peak (min or max)
  const allValues = data
    .map((d) => d[dataKey] as number)
    .filter((v) => v != null);
  const minVal = Math.min(...allValues);
  const maxVal = Math.max(...allValues);
  const isMin = value === minVal && !isFirst && !isLast;
  const isMax = value === maxVal && !isFirst && !isLast;

  // Determine if we should show label
  let showLabel = false;
  if (showLabels === 'all') {
    showLabel = true;
  } else if (showLabels === 'endpoints') {
    showLabel = isFirst || isLast;
  } else if (showLabels === 'peaks') {
    showLabel = isFirst || isLast || isMin || isMax;
  }

  // Size based on importance
  const isImportant = isFirst || isLast || isMin || isMax;
  const radius = isImportant ? 5 : 3;

  // Color for min/max
  const dotFill = isMin
    ? 'hsl(var(--destructive))'
    : isMax
    ? 'hsl(var(--success))'
    : fill || stroke;

  return (
    <g>
      {/* Outer ring for important points */}
      {isImportant && (
        <circle
          cx={cx}
          cy={cy}
          r={radius + 3}
          fill="none"
          stroke={dotFill}
          strokeWidth={1}
          opacity={0.3}
        />
      )}
      {/* Main dot */}
      <circle
        cx={cx}
        cy={cy}
        r={radius}
        fill={dotFill}
        stroke="hsl(var(--background))"
        strokeWidth={2}
      />
      {/* Label */}
      {showLabel && (
        <text
          x={cx}
          y={cy - labelOffset}
          textAnchor="middle"
          fontSize={10}
          fontWeight={600}
          fill="hsl(var(--foreground))"
          className="font-mono"
        >
          {value.toFixed(1)}{unit}
        </text>
      )}
    </g>
  );
}
