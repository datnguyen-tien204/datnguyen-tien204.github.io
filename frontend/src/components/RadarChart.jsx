export default function RadarChart({
  data,
  secondaryData = [],
  primaryColor = 'var(--cyan)',
  secondaryColor = 'rgba(56,139,253,.28)',
  palette = [],
  size = 340,
  max = 10,
  centerLabel = 'avg',
  centerValue,
  centerValueSuffix = '/ 10',
}) {
  const items = (Array.isArray(data) ? data : [])
    .filter((item) => item && item.label)
    .map((item) => ({
      ...item,
      value: Math.max(0, Math.min(max, Number(item.value || 0))),
    }));

  const secondaryItems = (Array.isArray(secondaryData) ? secondaryData : [])
    .filter((item) => item && item.label)
    .map((item) => ({
      ...item,
      value: Math.max(0, Math.min(max, Number(item.value || 0))),
    }));

  if (!items.length) return null;

  const center = size / 2;
  const outerPadding = Math.max(48, size * 0.18);
  const radius = (size / 2) - outerPadding;
  const labelRadius = radius + 26;
  const angleStep = (Math.PI * 2) / items.length;
  const ringSteps = [0.25, 0.5, 0.75, 1];

  const pointsFor = (collection, factor = 1) => collection.map((item, index) => {
    const angle = -Math.PI / 2 + index * angleStep;
    const pointRadius = radius * factor * (item.value / max);
    const x = center + Math.cos(angle) * pointRadius;
    const y = center + Math.sin(angle) * pointRadius;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');

  const gridPoints = (factor) => items.map((_, index) => {
    const angle = -Math.PI / 2 + index * angleStep;
    const pointRadius = radius * factor;
    const x = center + Math.cos(angle) * pointRadius;
    const y = center + Math.sin(angle) * pointRadius;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');

  const primaryPoints = pointsFor(items);
  const secondaryPoints = secondaryItems.length === items.length ? pointsFor(secondaryItems) : '';
  const average = items.reduce((sum, item) => sum + item.value, 0) / items.length;
  const resolvedCenterValue = Number.isFinite(Number(centerValue)) ? Number(centerValue) : average;
  const accentPalette = palette.length ? palette : items.map(() => primaryColor);
  const labelLinesFor = (label) => {
    const words = String(label).split(' ').filter(Boolean);
    if (words.length <= 1) return [label];
    if (words.length === 2) return words;
    const midpoint = Math.ceil(words.length / 2);
    return [words.slice(0, midpoint).join(' '), words.slice(midpoint).join(' ')];
  };

  return (
    <div style={s.shell}>
      <div style={s.chartCard}>
        <svg viewBox={`${-outerPadding} ${-outerPadding} ${size + outerPadding * 2} ${size + outerPadding * 2}`} style={s.svg} role="img" aria-label="Radar chart">
          <defs>
            <linearGradient id="radarFillPrimary" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={accentPalette[0] || primaryColor} stopOpacity="0.34" />
              <stop offset="55%" stopColor={primaryColor} stopOpacity="0.18" />
              <stop offset="100%" stopColor={accentPalette[accentPalette.length - 1] || primaryColor} stopOpacity="0.08" />
            </linearGradient>
            <linearGradient id="radarFillSecondary" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={secondaryColor} stopOpacity="0.32" />
              <stop offset="100%" stopColor={secondaryColor} stopOpacity="0.06" />
            </linearGradient>
          </defs>

          {ringSteps.map((step) => (
            <polygon
              key={step}
              points={gridPoints(step)}
              fill="none"
              stroke="rgba(88,116,198,.14)"
              strokeWidth="1"
            />
          ))}

          {items.map((_, index) => {
            const angle = -Math.PI / 2 + index * angleStep;
            return (
              <line
                key={`axis-${index}`}
                x1={center}
                y1={center}
                x2={center + Math.cos(angle) * radius}
                y2={center + Math.sin(angle) * radius}
                stroke="rgba(140,154,160,.24)"
                strokeWidth="1"
              />
            );
          })}

          {secondaryPoints && (
            <polygon
              points={secondaryPoints}
              fill="url(#radarFillSecondary)"
              stroke={secondaryColor}
              strokeWidth="2"
              strokeLinejoin="round"
              opacity="0.9"
            />
          )}

          <polygon
            points={primaryPoints}
            fill="url(#radarFillPrimary)"
            stroke={primaryColor}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />

          {items.map((item, index) => {
            const angle = -Math.PI / 2 + index * angleStep;
            const pointRadius = radius * (item.value / max);
            const x = center + Math.cos(angle) * pointRadius;
            const y = center + Math.sin(angle) * pointRadius;
            const pointColor = accentPalette[index % accentPalette.length] || primaryColor;
            return (
              <circle
                key={`${item.label}-${index}`}
                cx={x}
                cy={y}
                r="4.4"
                fill={pointColor}
                stroke="var(--surface-sheet)"
                strokeWidth="2"
              />
            );
          })}

          <circle cx={center} cy={center} r="24" fill="rgba(255,255,255,.96)" stroke="rgba(88,116,198,.2)" />
          <text x={center} y={center - 2} textAnchor="middle" fontFamily="var(--font-mono)" fontSize="15" fontWeight="700" fill="var(--t1)">
            {resolvedCenterValue.toFixed(1)}
          </text>
          <text x={center} y={center + 14} textAnchor="middle" fontFamily="var(--font-mono)" fontSize="9.5" fill="var(--t3)">
            {centerLabel} {centerValueSuffix}
          </text>

          {items.map((item, index) => {
            const angle = -Math.PI / 2 + index * angleStep;
            const labelX = center + Math.cos(angle) * labelRadius;
            const labelY = center + Math.sin(angle) * labelRadius;
            const anchor = Math.cos(angle) > 0.25 ? 'start' : Math.cos(angle) < -0.25 ? 'end' : 'middle';
            const baseline = Math.sin(angle) > 0.45 ? 'hanging' : Math.sin(angle) < -0.45 ? 'auto' : 'middle';
            const labelColor = accentPalette[index % accentPalette.length] || 'var(--t2)';
            return (
              <text
                key={`label-${item.label}-${index}`}
                x={labelX}
                y={labelY}
                textAnchor={anchor}
                dominantBaseline={baseline}
                fontFamily="var(--font-body)"
                fontSize="10.5"
                fontWeight="700"
                fill={labelColor}
              >
                {labelLinesFor(item.label).map((line, lineIndex) => (
                  <tspan
                    key={`${item.label}-${line}-${lineIndex}`}
                    x={labelX}
                    dy={lineIndex === 0 ? 0 : 12}
                  >
                    {line}
                  </tspan>
                ))}
              </text>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

const s = {
  shell: {
    width: '100%',
  },
  chartCard: {
    padding: 14,
    borderRadius: 18,
    border: '1px solid rgba(88,116,198,.14)',
    background: 'linear-gradient(180deg, rgba(214,227,245,.46), rgba(179,162,222,.14) 44%, rgba(255,255,255,.94) 100%)',
    boxShadow: '0 18px 48px rgba(38,51,59,.08)',
  },
  svg: {
    width: '100%',
    height: 'auto',
    display: 'block',
  },
};
