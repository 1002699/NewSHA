import React, { useMemo, useState } from 'react';
import {
  AdderTopology,
  ArchitectureSummary,
  RoundStepData,
  SynthesisMode,
} from '../lib/sha256QuantumModel';

interface RoundTraceChartProps {
  trace: RoundStepData[];
  activeRound: number;
  activeAdder: AdderTopology;
  synthesis: SynthesisMode;
  cuccaroSummary: ArchitectureSummary;
  draperSummary: ArchitectureSummary;
  onSelectRound: (round: number) => void;
}

type TraceMetricMode = 'toffolis' | 'depth' | 'perRound';

export const RoundTraceChart: React.FC<RoundTraceChartProps> = ({
  trace,
  activeRound,
  activeAdder,
  synthesis,
  cuccaroSummary,
  draperSummary,
  onSelectRound,
}) => {
  const [metricMode, setMetricMode] = useState<TraceMetricMode>('toffolis');
  const [hoverRound, setHoverRound] = useState<number | null>(null);

  const inspectedRound = hoverRound !== null ? hoverRound : activeRound;
  const inspectedRow = trace[inspectedRound] || trace[0];

  const width = 860;
  const height = 280;
  const pad = { top: 24, right: 24, bottom: 40, left: 68 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const { maxY, cuccaroPoints, draperPoints, yTicks } = useMemo(() => {
    const getC = (row: RoundStepData) => {
      if (metricMode === 'toffolis') return row.cumulativeToffolisCuccaro;
      if (metricMode === 'depth') return row.cumulativeDepthCuccaro;
      return row.totalToffolis;
    };
    const getD = (row: RoundStepData) => {
      if (metricMode === 'toffolis') return row.cumulativeToffolisDraper;
      if (metricMode === 'depth') return row.cumulativeDepthDraper;
      return row.round === 64
        ? draperSummary.feedForwardToffolis
        : draperSummary.stateUpdateToffolisPerRound +
            (row.round >= 16 ? draperSummary.scheduleToffolisPerRound : 0);
    };

    const maxVal = Math.max(
      ...trace.map((r) => Math.max(getC(r), getD(r))),
      1
    );
    const niceMax = Math.ceil(maxVal / 1000) * 1000 || 1000;

    const toX = (idx: number) => pad.left + (idx / 64) * plotW;
    const toY = (val: number) => pad.top + plotH - (val / niceMax) * plotH;

    const cPts = trace.map((r, i) => ({
      x: toX(i),
      y: toY(getC(r)),
      val: getC(r),
      round: r.round,
    }));
    const dPts = trace.map((r, i) => ({
      x: toX(i),
      y: toY(getD(r)),
      val: getD(r),
      round: r.round,
    }));

    const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => ({
      val: Math.round(niceMax * f),
      y: toY(niceMax * f),
    }));

    return {
      maxY: niceMax,
      cuccaroPoints: cPts,
      draperPoints: dPts,
      yTicks: ticks,
    };
  }, [trace, metricMode, draperSummary, plotW, plotH, pad.left, pad.top]);

  const toPath = (pts: { x: number; y: number }[]) =>
    pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');

  const r16X = pad.left + (16 / 64) * plotW;
  const activePtC = cuccaroPoints[inspectedRound] || cuccaroPoints[0];
  const activePtD = draperPoints[inspectedRound] || draperPoints[0];

  const handleSvgMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * width;
    const clamped = Math.max(pad.left, Math.min(pad.left + plotW, relX));
    const idx = Math.round(((clamped - pad.left) / plotW) * 64);
    setHoverRound(Math.max(0, Math.min(64, idx)));
  };

  const handleSvgClick = () => {
    if (hoverRound !== null) {
      onSelectRound(hoverRound);
    }
  };

  const tMul = synthesis === 'gidney4t' ? 4 : 7;

  return (
    <section id="trace" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <p className="text-xs font-mono tracking-wider uppercase text-slate-500 dark:text-slate-400">
            Section 02 · 64-Round Resource Accumulation
          </p>
          <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100 mt-1">
            Cuccaro vs. Draper 64-Round Trace &amp; Architecture Matrix
          </h2>
        </div>

        {/* Segmented Metric Selector */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-md border border-slate-200 dark:border-slate-700 self-start sm:self-auto">
          {(
            [
              { id: 'toffolis', label: 'Cumulative Toffolis' },
              { id: 'depth', label: 'Circuit Depth' },
              { id: 'perRound', label: 'Per-Round Budget' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMetricMode(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                metricMode === tab.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* SVG Dual-Curve Plot */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-3">
          <div className="flex items-center gap-5 text-xs font-mono">
            <span className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
              <span className="inline-block w-5 h-0.5 bg-blue-600 dark:bg-blue-400" />
              Cuccaro Ripple-Carry (Solid)
            </span>
            <span className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
              <span className="inline-block w-5 h-0.5 border-t-2 border-dashed border-cyan-600 dark:border-cyan-400" />
              Draper Carry-Lookahead (Dashed)
            </span>
          </div>

          {/* Live Crosshair Coordinates HUD */}
          <div className="flex items-center gap-4 text-xs font-mono tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded px-3 py-1.5">
            <span className="text-slate-500 dark:text-slate-400">
              {inspectedRow.label}
            </span>
            <span className="text-blue-700 dark:text-blue-400 font-semibold">
              Cuccaro: {activePtC.val.toLocaleString()}
            </span>
            <span className="text-cyan-700 dark:text-cyan-400 font-semibold">
              Draper: {activePtD.val.toLocaleString()}
            </span>
          </div>
        </div>

        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full min-w-[640px] h-auto cursor-crosshair select-none"
            onMouseMove={handleSvgMouseMove}
            onMouseLeave={() => setHoverRound(null)}
            onClick={handleSvgClick}
            role="img"
            aria-label="64-round SHA-256 cumulative resource chart"
          >
            {/* Horizontal grid lines */}
            {yTicks.map((t) => (
              <g key={t.val}>
                <line
                  x1={pad.left}
                  y1={t.y}
                  x2={pad.left + plotW}
                  y2={t.y}
                  className="stroke-slate-200 dark:stroke-slate-800"
                  strokeWidth="1"
                />
                <text
                  x={pad.left - 10}
                  y={t.y + 4}
                  textAnchor="end"
                  className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono tabular-nums"
                >
                  {t.val >= 1000 ? `${(t.val / 1000).toFixed(0)}k` : t.val}
                </text>
              </g>
            ))}

            {/* Regime threshold r = 16 */}
            <line
              x1={r16X}
              y1={pad.top}
              x2={r16X}
              y2={pad.top + plotH}
              className="stroke-amber-500/60 dark:stroke-amber-400/50"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
            <text
              x={r16X + 6}
              y={pad.top + 14}
              className="fill-amber-700 dark:fill-amber-400 text-[10px] font-mono"
            >
              r = 16 · Rolling Wᵣ Activates (+186 Tof/round)
            </text>

            {/* X axis labels */}
            {[0, 16, 32, 48, 63, 64].map((rIdx) => {
              const x = pad.left + (rIdx / 64) * plotW;
              return (
                <g key={rIdx}>
                  <line
                    x1={x}
                    y1={pad.top + plotH}
                    x2={x}
                    y2={pad.top + plotH + 5}
                    className="stroke-slate-300 dark:stroke-slate-700"
                    strokeWidth="1"
                  />
                  <text
                    x={x}
                    y={pad.top + plotH + 20}
                    textAnchor="middle"
                    className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono tabular-nums"
                  >
                    {rIdx === 64 ? 'DM' : `r=${rIdx}`}
                  </text>
                </g>
              );
            })}

            {/* Axes border */}
            <line
              x1={pad.left}
              y1={pad.top}
              x2={pad.left}
              y2={pad.top + plotH}
              className="stroke-slate-300 dark:stroke-slate-700"
              strokeWidth="1"
            />
            <line
              x1={pad.left}
              y1={pad.top + plotH}
              x2={pad.left + plotW}
              y2={pad.top + plotH}
              className="stroke-slate-300 dark:stroke-slate-700"
              strokeWidth="1"
            />

            {/* Curves */}
            <path
              d={toPath(draperPoints)}
              fill="none"
              className="stroke-cyan-600 dark:stroke-cyan-400"
              strokeWidth="2"
              strokeDasharray="6 4"
            />
            <path
              d={toPath(cuccaroPoints)}
              fill="none"
              className="stroke-blue-600 dark:stroke-blue-400"
              strokeWidth="2.25"
            />

            {/* Active Crosshair */}
            <line
              x1={activePtC.x}
              y1={pad.top}
              x2={activePtC.x}
              y2={pad.top + plotH}
              className="stroke-slate-400 dark:stroke-slate-500"
              strokeWidth="1"
              strokeDasharray="2 2"
            />
            <circle
              cx={activePtC.x}
              cy={activePtC.y}
              r="4.5"
              className="fill-blue-600 dark:fill-blue-400 stroke-white dark:stroke-slate-900"
              strokeWidth="1.5"
            />
            <circle
              cx={activePtD.x}
              cy={activePtD.y}
              r="4.5"
              className="fill-cyan-600 dark:fill-cyan-400 stroke-white dark:stroke-slate-900"
              strokeWidth="1.5"
            />

            {/* Y-axis unit label */}
            <text
              x={16}
              y={pad.top + plotH / 2}
              transform={`rotate(-90 16 ${pad.top + plotH / 2})`}
              textAnchor="middle"
              className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono uppercase tracking-wider"
            >
              {metricMode === 'depth'
                ? 'Toffoli Layers'
                : metricMode === 'toffolis'
                ? 'Cumulative Toffolis'
                : 'Toffolis / Step'}
            </text>
          </svg>
        </div>

        {/* Round Breakdown Strip */}
        <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-mono tabular-nums">
          <div>
            <span className="text-slate-500 dark:text-slate-400 block">State Update (r={inspectedRow.round})</span>
            <span className="text-slate-900 dark:text-slate-100 font-semibold text-sm">
              {inspectedRow.stateToffolis.toLocaleString()} Tof
            </span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 block">Rolling Schedule Wᵣ</span>
            <span className="text-slate-900 dark:text-slate-100 font-semibold text-sm">
              {inspectedRow.scheduleToffolis.toLocaleString()} Tof
            </span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 block">Feed-Forward (8 × ⊞₃₂)</span>
            <span className="text-slate-900 dark:text-slate-100 font-semibold text-sm">
              {inspectedRow.feedForwardToffolis.toLocaleString()} Tof
            </span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 block">
              Step T-Gates ({synthesis === 'gidney4t' ? 'Gidney 4T' : 'Std 7T'})
            </span>
            <span className="text-blue-700 dark:text-blue-400 font-semibold text-sm">
              {(inspectedRow.totalToffolis * tMul).toLocaleString()} T
            </span>
          </div>
        </div>
      </div>

      {/* Exact 64-Round Totals Comparison Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Exact 64-Round Resource Profile for Û<sub>SHA</sub><sup>(64)</sup>
          </h3>
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
            Includes 8 Davies-Meyer Feed-Forward Additions
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="py-2.5 px-4">Resource Metric</th>
                <th
                  className={`py-2.5 px-4 text-right ${
                    activeAdder === 'cuccaro' ? 'text-blue-700 dark:text-blue-400' : ''
                  }`}
                >
                  Space-Optimized (Cuccaro)
                </th>
                <th
                  className={`py-2.5 px-4 text-right ${
                    activeAdder === 'draper' ? 'text-blue-700 dark:text-blue-400' : ''
                  }`}
                >
                  Depth-Optimized (Draper)
                </th>
                <th className="py-2.5 px-4 text-right">Ratio (Draper / Cuccaro)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm font-mono tabular-nums">
              <tr>
                <td className="py-3 px-4 font-sans font-medium text-slate-900 dark:text-slate-100">
                  Logical Qubit Count (n<sub>Q</sub>)
                </td>
                <td className="py-3 px-4 text-right text-slate-900 dark:text-slate-100 font-semibold">
                  {cuccaroSummary.logicalQubits.toLocaleString()} qubits
                </td>
                <td className="py-3 px-4 text-right text-slate-900 dark:text-slate-100 font-semibold">
                  {draperSummary.logicalQubits.toLocaleString()} qubits
                </td>
                <td className="py-3 px-4 text-right text-slate-500 dark:text-slate-400">
                  {(draperSummary.logicalQubits / cuccaroSummary.logicalQubits).toFixed(2)}×
                </td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-sans font-medium text-slate-900 dark:text-slate-100">
                  Total Toffoli Gate Count
                </td>
                <td className="py-3 px-4 text-right text-slate-900 dark:text-slate-100">
                  {cuccaroSummary.totalToffolis.toLocaleString()} Toffolis
                </td>
                <td className="py-3 px-4 text-right text-slate-900 dark:text-slate-100">
                  {draperSummary.totalToffolis.toLocaleString()} Toffolis
                </td>
                <td className="py-3 px-4 text-right text-slate-500 dark:text-slate-400">
                  {(draperSummary.totalToffolis / cuccaroSummary.totalToffolis).toFixed(2)}×
                </td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-sans font-medium text-slate-900 dark:text-slate-100">
                  Toffoli Circuit Depth
                </td>
                <td className="py-3 px-4 text-right text-slate-900 dark:text-slate-100">
                  {cuccaroSummary.toffoliDepth.toLocaleString()} layers
                </td>
                <td className="py-3 px-4 text-right text-slate-900 dark:text-slate-100">
                  {draperSummary.toffoliDepth.toLocaleString()} layers
                </td>
                <td className="py-3 px-4 text-right text-emerald-700 dark:text-emerald-400">
                  {(draperSummary.toffoliDepth / cuccaroSummary.toffoliDepth).toFixed(3)}×
                </td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-sans font-medium text-slate-900 dark:text-slate-100">
                  Total T-Gate Count (Standard 7T)
                </td>
                <td className="py-3 px-4 text-right text-slate-900 dark:text-slate-100">
                  {cuccaroSummary.tGatesStandard7T.toLocaleString()} T-gates
                </td>
                <td className="py-3 px-4 text-right text-slate-900 dark:text-slate-100">
                  {draperSummary.tGatesStandard7T.toLocaleString()} T-gates
                </td>
                <td className="py-3 px-4 text-right text-slate-500 dark:text-slate-400">
                  {(draperSummary.tGatesStandard7T / cuccaroSummary.tGatesStandard7T).toFixed(2)}×
                </td>
              </tr>
              <tr className="bg-blue-50/40 dark:bg-blue-950/20">
                <td className="py-3 px-4 font-sans font-semibold text-slate-900 dark:text-slate-100">
                  Total T-Gate Count (Gidney 4T AND)
                </td>
                <td className="py-3 px-4 text-right font-semibold text-blue-700 dark:text-blue-400">
                  {cuccaroSummary.tGatesGidney4T.toLocaleString()} T-gates
                </td>
                <td className="py-3 px-4 text-right font-semibold text-cyan-700 dark:text-cyan-400">
                  {draperSummary.tGatesGidney4T.toLocaleString()} T-gates
                </td>
                <td className="py-3 px-4 text-right text-slate-500 dark:text-slate-400">
                  {(draperSummary.tGatesGidney4T / cuccaroSummary.tGatesGidney4T).toFixed(2)}×
                </td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-sans font-medium text-slate-900 dark:text-slate-100">
                  Minimum T-Depth (Gidney 1T / AND)
                </td>
                <td className="py-3 px-4 text-right text-slate-900 dark:text-slate-100">
                  {cuccaroSummary.toffoliDepth.toLocaleString()} T-layers
                </td>
                <td className="py-3 px-4 text-right text-slate-900 dark:text-slate-100">
                  {draperSummary.toffoliDepth.toLocaleString()} T-layers
                </td>
                <td className="py-3 px-4 text-right text-emerald-700 dark:text-emerald-400">
                  {(draperSummary.toffoliDepth / cuccaroSummary.toffoliDepth).toFixed(3)}×
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};
