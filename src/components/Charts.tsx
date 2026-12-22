import React, { useState } from 'react';
import {
  DistributionBucket,
  FederatedRoundMetric,
  HospitalAnalyticsItem,
  RiskCategory,
} from '../ml/types';

// 1. Accuracy Comparison Bar Chart (Multi-color local nodes + highlighted Global FedAvg Model)
export interface AccuracyBarItem {
  label: string;
  shortLabel: string;
  accuracy: number;
  isGlobal?: boolean;
}

const NODE_BAR_PALETTE = [
  '#0ea5e9', // Sky
  '#8b5cf6', // Violet
  '#14b8a6', // Teal
  '#f59e0b', // Amber
  '#ec4899', // Rose
  '#6366f1', // Indigo
];

export const AccuracyComparisonChart: React.FC<{
  items: AccuracyBarItem[];
  subtitle?: string;
}> = ({ items, subtitle }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const width = 680;
  const height = 280;
  const padLeft = 48;
  const padRight = 20;
  const padTop = 28;
  const padBottom = 56;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const minTick = 0.5;
  const maxTick = 1.0;
  const ticks = [0.5, 0.6, 0.7, 0.8, 0.9, 1.0];

  const yFor = (val: number) => {
    const clamped = Math.max(minTick, Math.min(maxTick, val));
    return padTop + plotH - ((clamped - minTick) / (maxTick - minTick)) * plotH;
  };

  const slotW = plotW / Math.max(1, items.length);
  const barW = Math.min(54, slotW * 0.56);

  return (
    <div className="w-full">
      {subtitle && <p className="text-xs text-slate-500 mb-3">{subtitle}</p>}
      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full min-w-[520px] h-auto"
          role="img"
          aria-label="Comparison of Local Model Accuracies and Global Federated Model Accuracy"
        >
          <defs>
            <linearGradient id="globalBarGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10b981" />
              <stop offset="100%" stopColor="#059669" />
            </linearGradient>
          </defs>

          {ticks.map((t) => {
            const y = yFor(t);
            return (
              <g key={t}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#e2e8f0"
                  strokeDasharray={t === 0.5 ? undefined : '3 3'}
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-500 text-[11px] font-mono"
                >
                  {Math.round(t * 100)}%
                </text>
              </g>
            );
          })}

          {items.map((item, i) => {
            const cx = padLeft + slotW * i + slotW / 2;
            const barTop = yFor(item.accuracy);
            const barH = padTop + plotH - barTop;
            const isHovered = hoveredIdx === i;
            const nodeColor = NODE_BAR_PALETTE[i % NODE_BAR_PALETTE.length];

            return (
              <g
                key={item.label}
                onMouseEnter={() => setHoveredIdx(i)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              >
                <rect
                  x={cx - barW / 2}
                  y={barTop}
                  width={barW}
                  height={Math.max(2, barH)}
                  rx={6}
                  fill={item.isGlobal ? 'url(#globalBarGrad)' : nodeColor}
                  opacity={isHovered ? 1 : 0.9}
                />
                {item.isGlobal && (
                  <rect
                    x={cx - barW / 2 - 2.5}
                    y={barTop - 2.5}
                    width={barW + 5}
                    height={Math.max(5, barH + 2.5)}
                    rx={7}
                    fill="none"
                    stroke="#059669"
                    strokeWidth={1.75}
                    strokeOpacity={0.45}
                  />
                )}
                <text
                  x={cx}
                  y={barTop - 8}
                  textAnchor="middle"
                  className={`text-[11px] font-mono font-semibold ${
                    item.isGlobal ? 'fill-emerald-700' : 'fill-slate-800'
                  }`}
                >
                  {(item.accuracy * 100).toFixed(1)}%
                </text>
                <text
                  x={cx}
                  y={padTop + plotH + 18}
                  textAnchor="middle"
                  className={`text-[11px] ${
                    item.isGlobal ? 'fill-emerald-800 font-bold' : 'fill-slate-600 font-medium'
                  }`}
                >
                  {item.shortLabel}
                </text>
                {item.isGlobal && (
                  <text
                    x={cx}
                    y={padTop + plotH + 33}
                    textAnchor="middle"
                    className="fill-emerald-600 text-[10px] font-semibold"
                  >
                    Global Model
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};

// 2. Federated Learning Round Convergence Chart (Emerald Global vs Violet Local)
export const FederatedConvergenceChart: React.FC<{
  rounds: FederatedRoundMetric[];
}> = ({ rounds }) => {
  if (rounds.length === 0) return null;

  const width = 680;
  const height = 250;
  const padLeft = 48;
  const padRight = 24;
  const padTop = 24;
  const padBottom = 38;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const minAcc = Math.max(
    0.4,
    Math.floor(Math.min(...rounds.map((r) => Math.min(r.globalAccuracy, r.localAvgAccuracy))) * 10) /
      10 -
      0.05
  );
  const maxAcc = 1.0;

  const xFor = (idx: number) =>
    rounds.length === 1 ? padLeft + plotW / 2 : padLeft + (idx / (rounds.length - 1)) * plotW;
  const yFor = (val: number) =>
    padTop +
    plotH -
    ((Math.max(minAcc, Math.min(maxAcc, val)) - minAcc) / (maxAcc - minAcc)) * plotH;

  const globalPath = rounds
    .map((r, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${yFor(r.globalAccuracy).toFixed(1)}`)
    .join(' ');

  const areaPath =
    globalPath +
    ` L ${xFor(rounds.length - 1).toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${xFor(0).toFixed(
      1
    )} ${(padTop + plotH).toFixed(1)} Z`;

  const localPath = rounds
    .map((r, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${yFor(r.localAvgAccuracy).toFixed(1)}`)
    .join(' ');

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => minAcc + t * (maxAcc - minAcc));

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-center gap-5 text-xs text-slate-600 mb-3">
        <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
          <span className="inline-block w-3 h-1 rounded-full bg-emerald-600" />
          Global Federated Model Accuracy
        </span>
        <span className="inline-flex items-center gap-1.5 font-medium text-violet-700">
          <span className="inline-block w-3 h-0.5 border-b-2 border-dashed border-violet-500" />
          Average Local Model Accuracy
        </span>
      </div>
      <div className="w-full overflow-x-auto">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full min-w-[500px] h-auto">
          <defs>
            <linearGradient id="fedAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {yTicks.map((val, idx) => {
            const y = yFor(val);
            return (
              <g key={idx}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#e2e8f0"
                  strokeDasharray="3 3"
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-500 text-[10px] font-mono"
                >
                  {(val * 100).toFixed(0)}%
                </text>
              </g>
            );
          })}

          <path d={areaPath} fill="url(#fedAreaGrad)" />
          <path d={localPath} fill="none" stroke="#8b5cf6" strokeWidth={2} strokeDasharray="5 4" />
          <path d={globalPath} fill="none" stroke="#059669" strokeWidth={3} />

          {rounds.map((r, i) => {
            const x = xFor(i);
            const y = yFor(r.globalAccuracy);
            return (
              <g key={r.round}>
                <circle cx={x} cy={y} r={4} fill="#059669" stroke="#ffffff" strokeWidth={1.75} />
                <text
                  x={x}
                  y={padTop + plotH + 20}
                  textAnchor="middle"
                  className="fill-slate-500 text-[10px] font-mono"
                >
                  R{r.round}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};

// 3. Gender Doughnut Chart (Royal Blue Male + Vibrant Rose/Coral Female)
export const GenderDoughnutChart: React.FC<{
  maleCount: number;
  femaleCount: number;
  malePercentage: number;
  femalePercentage: number;
}> = ({ maleCount, femaleCount, malePercentage, femalePercentage }) => {
  const size = 180;
  const cx = size / 2;
  const cy = size / 2;
  const radius = 64;
  const strokeWidth = 24;
  const circumference = 2 * Math.PI * radius;
  const total = maleCount + femaleCount || 1;
  const maleArc = (maleCount / total) * circumference;
  const femaleArc = circumference - maleArc;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative shrink-0">
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <circle
            cx={cx}
            cy={cy}
            r={radius}
            fill="none"
            stroke="#ec4899"
            strokeWidth={strokeWidth}
            strokeDasharray={`${femaleArc} ${circumference}`}
            strokeDashoffset={-maleArc}
            transform={`rotate(-90 ${cx} ${cy})`}
          />
          <circle
            cx={cx}
            cy={cy}
            r={radius}
            fill="none"
            stroke="#2563eb"
            strokeWidth={strokeWidth}
            strokeDasharray={`${maleArc} ${circumference}`}
            transform={`rotate(-90 ${cx} ${cy})`}
          />
          <text
            x={cx}
            y={cy - 4}
            textAnchor="middle"
            className="fill-slate-900 font-display text-lg font-bold tabular-nums"
          >
            {total.toLocaleString()}
          </text>
          <text x={cx} y={cy + 14} textAnchor="middle" className="fill-slate-500 text-[11px]">
            Total Patients
          </text>
        </svg>
      </div>

      <div className="flex-1 w-full space-y-3">
        <div className="flex items-center justify-between py-2 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-sm bg-blue-600 shrink-0" />
            <span className="text-sm font-medium text-slate-700">Male Patients</span>
          </div>
          <div className="text-right font-mono tabular-nums">
            <span className="text-sm font-semibold text-slate-900">
              {maleCount.toLocaleString()}
            </span>
            <span className="text-xs text-blue-700 font-semibold ml-2">({malePercentage}%)</span>
          </div>
        </div>

        <div className="flex items-center justify-between py-2">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-sm bg-pink-500 shrink-0" />
            <span className="text-sm font-medium text-slate-700">Female Patients</span>
          </div>
          <div className="text-right font-mono tabular-nums">
            <span className="text-sm font-semibold text-slate-900">
              {femaleCount.toLocaleString()}
            </span>
            <span className="text-xs text-pink-600 font-semibold ml-2">
              ({femalePercentage}%)
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

// 4. Multi-Color Horizontal Distribution Bar Chart
const MULTI_BAR_CLASSES = [
  'bg-emerald-500',
  'bg-blue-600',
  'bg-violet-600',
  'bg-amber-500',
  'bg-rose-500',
  'bg-cyan-500',
  'bg-indigo-600',
];

export const DistributionBarList: React.FC<{
  items: DistributionBucket[];
  accentColor?: string;
  multiColor?: boolean;
}> = ({ items, accentColor = 'bg-blue-600', multiColor = false }) => {
  const maxCount = Math.max(1, ...items.map((i) => i.count));

  return (
    <div className="space-y-2.5">
      {items.map((item, idx) => {
        const barColor = multiColor
          ? MULTI_BAR_CLASSES[idx % MULTI_BAR_CLASSES.length]
          : accentColor;
        return (
          <div key={item.label} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700 truncate pr-2">{item.label}</span>
              <span className="font-mono tabular-nums text-slate-600 shrink-0">
                <strong className="text-slate-900">{item.count.toLocaleString()}</strong> ·{' '}
                {item.percentage}%
              </span>
            </div>
            <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full ${barColor}`}
                style={{ width: `${Math.max(2, (item.count / maxCount) * 100)}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};

// 5. Hospital/Node Disease Comparison Stacked Bar Chart (Vibrant Clinical Palette)
const DISEASE_COLORS = [
  '#10b981', // Emerald (Normal)
  '#f59e0b', // Amber (Diabetes)
  '#ef4444', // Red/Coral (Heart Disease)
  '#8b5cf6', // Violet (Hypertension)
  '#06b6d4', // Cyan (Kidney)
  '#3b82f6', // Blue (Respiratory)
  '#ec4899', // Pink
];

export const HospitalDiseaseComparisonChart: React.FC<{
  hospitals: HospitalAnalyticsItem[];
  diseaseCategories: string[];
}> = ({ hospitals, diseaseCategories }) => {
  if (hospitals.length === 0) return null;
  const maxTotal = Math.max(1, ...hospitals.map((h) => h.totalPatients));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-700 font-medium">
        {diseaseCategories.map((d, idx) => (
          <span key={d} className="inline-flex items-center gap-1.5">
            <span
              className="w-3 h-3 rounded-sm shrink-0"
              style={{ backgroundColor: DISEASE_COLORS[idx % DISEASE_COLORS.length] }}
            />
            {d}
          </span>
        ))}
      </div>

      <div className="space-y-3">
        {hospitals.map((h) => (
          <div key={h.hospitalId} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-800">{h.hospitalName}</span>
              <span className="font-mono tabular-nums text-slate-500">
                {h.totalPatients.toLocaleString()} patients
              </span>
            </div>
            <div className="w-full h-6 bg-slate-100 rounded-md overflow-hidden flex shadow-2xs">
              {diseaseCategories.map((d, idx) => {
                const count = h.diseaseCounts[d] || 0;
                const widthPct = (count / maxTotal) * 100;
                if (widthPct <= 0) return null;
                return (
                  <div
                    key={d}
                    title={`${h.hospitalName} — ${d}: ${count} patients`}
                    style={{
                      width: `${widthPct}%`,
                      backgroundColor: DISEASE_COLORS[idx % DISEASE_COLORS.length],
                    }}
                    className="h-full border-r border-white/50 last:border-r-0"
                  />
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// 6. Circular Risk Percentage Gauge
export const CircularRiskGauge: React.FC<{
  percentage: number;
  riskCategory: RiskCategory;
}> = ({ percentage, riskCategory }) => {
  const size = 156;
  const cx = size / 2;
  const cy = size / 2;
  const radius = 58;
  const strokeWidth = 14;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, percentage));
  const dash = (clamped / 100) * circumference;

  const strokeColor =
    riskCategory === 'High Risk'
      ? '#ef4444'
      : riskCategory === 'Moderate Risk'
        ? '#f59e0b'
        : '#10b981';

  const textColor =
    riskCategory === 'High Risk'
      ? 'text-red-600'
      : riskCategory === 'Moderate Risk'
        ? 'text-amber-600'
        : 'text-emerald-600';

  return (
    <div className="flex flex-col items-center">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle
          cx={cx}
          cy={cy}
          r={radius}
          fill="none"
          stroke="#e2e8f0"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={cx}
          cy={cy}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circumference}`}
          transform={`rotate(-90 ${cx} ${cy})`}
        />
        <text
          x={cx}
          y={cy - 2}
          textAnchor="middle"
          className="fill-slate-900 font-display text-2xl font-bold tabular-nums"
        >
          {clamped.toFixed(1)}%
        </text>
        <text x={cx} y={cy + 16} textAnchor="middle" className="fill-slate-500 text-[11px]">
          Model Probability
        </text>
      </svg>
      <span className={`mt-1 text-sm font-bold ${textColor}`}>{riskCategory}</span>
    </div>
  );
};
