export type SparkPoint = { x: number; y: number };

/**
 * Map percentages (0-100) to svg coordinates. The floor sits one point under the lowest value so a
 * flat run near 100% still shows its shape; the ceiling is 100.
 */
export function sparkPoints(values: number[], width = 300, height = 60): SparkPoint[] {
  if (values.length < 2) return [];
  const low = Math.min(...values) - 1;
  const high = Math.max(100, ...values);
  const span = high - low || 1;
  return values.map((value, index) => ({
    x: Number(((index * width) / (values.length - 1)).toFixed(2)),
    y: Number((height - ((value - low) / span) * height).toFixed(2)),
  }));
}

export function Sparkline({
  values,
  label,
  emptyHint = "Import more files to see the trend.",
}: {
  values: number[];
  label: string;
  emptyHint?: string;
}) {
  const points = sparkPoints(values);
  if (points.length < 2) return <p className="cap">{emptyHint}</p>;
  const last = points[points.length - 1];
  return (
    <svg className="spark" viewBox="0 -6 300 72" preserveAspectRatio="none" role="img" aria-label={label}>
      <polyline
        points={points.map((point) => `${point.x},${point.y}`).join(" ")}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
      <line
        x1={last.x}
        y1={last.y}
        x2={last.x}
        y2={last.y}
        stroke="currentColor"
        strokeWidth="9"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
