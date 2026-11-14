import React, { useMemo, useState } from 'react';
import {
  ArchitectureSummary,
  computeFirewallBound,
  FirewallBoundMetrics,
  fromLog10,
} from '../lib/sha256QuantumModel';
import { SciNotation } from './SciNotation';

interface FirewallComplexityChartProps {
  horizonN: number;
  deltaSGen: number;
  activeSummary: ArchitectureSummary;
  cuccaroSummary: ArchitectureSummary;
  draperSummary: ArchitectureSummary;
  bound: FirewallBoundMetrics;
  onChangeHorizonN: (n: number) => void;
}

export const FirewallComplexityChart: React.FC<FirewallComplexityChartProps> = ({
  horizonN,
  deltaSGen,
  activeSummary,
  cuccaroSummary,
  draperSummary,
  bound,
  onChangeHorizonN,
}) => {
  const [hoverN, setHoverN] = useState<number | null>(null);

  const width = 860;
  const height = 300;
  const pad = { top: 24, right: 28, bottom: 42, left: 68 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const minN = 16;
  const maxN = 512;
  const maxLogY = 85;

  const {
    evapPath,
    lunchPath,
    fullDepthPath,
    customPointY,
    customPointX,
    evapPointY,
    yTicks,
    xTicks,
  } = useMemo(() => {
    const samples: number[] = [];
    for (let n = minN; n <= maxN; n += 8) {
      samples.push(n);
    }

    const toX = (n: number) => pad.left + ((n - minN) / (maxN - minN)) * plotW;
    const toY = (logVal: number) =>
      pad.top + plotH - (Math.min(maxLogY, Math.max(0, logVal)) / maxLogY) * plotH;

    const buildPath = (fn: (n: number) => number) =>
      samples
        .map((n, i) => `${i === 0 ? 'M' : 'L'} ${toX(n).toFixed(1)} ${toY(fn(n)).toFixed(1)}`)
        .join(' ');

    const evapLog = (n: number) => 3 * Math.log10(n);
    const lunchGatesLog = (n: number) =>
      Math.log10(Math.PI / 4) + (n / 4) * Math.log10(2) + Math.log10(2 * activeSummary.activeTGates);
    const fullDepthLog = (n: number) =>
      Math.log10(Math.PI / 4) + (n / 2) * Math.log10(2) + Math.log10(2 * activeSummary.activeTDepth);

    const activeCustomLog = bound.totalTDepthFirewall.log10;
    const activeEvapLog = bound.evapTimeSci.log10;

    const yT = [0, 20, 40, 60, 80].map((v) => ({
      val: v,
      y: toY(v),
    }));
    const xT = [16, 64, 128, 256, 384, 512].map((n) => ({
      n,
      x: toX(n),
    }));

    return {
      evapPath: buildPath(evapLog),
      lunchPath: buildPath(lunchGatesLog),
      fullDepthPath: buildPath(fullDepthLog),
      customPointX: toX(horizonN),
      customPointY: toY(activeCustomLog),
      evapPointY: toY(activeEvapLog),
      yTicks: yT,
      xTicks: xT,
    };
  }, [activeSummary, bound, horizonN, plotW, plotH, pad.left, pad.top]);

  const inspectedN = hoverN !== null ? hoverN : horizonN;
  const inspectedRatio =
    hoverN !== null
      ? computeFirewallBound(
          hoverN,
          Math.round((deltaSGen / horizonN) * hoverN),
          activeSummary
        )
      : bound;

  // Baseline N=256 reference benchmarks from Theorem 2.1
  const n256PythonLunchCuccaro = computeFirewallBound(256, 128, cuccaroSummary);
  const n256FullCuccaro = computeFirewallBound(256, 256, cuccaroSummary);
  const n256FullDraper = computeFirewallBound(256, 256, draperSummary);

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * width;
    const clamped = Math.max(pad.left, Math.min(pad.left + plotW, relX));
    const nVal = Math.round(minN + ((clamped - pad.left) / plotW) * (maxN - minN));
    const snapped = Math.max(minN, Math.min(maxN, Math.round(nVal / 8) * 8));
    setHoverN(snapped);
  };

  const handleClick = () => {
    if (hoverN !== null) {
      onChangeHorizonN(hoverN);
    }
  };

  const hoverX = pad.left + ((inspectedN - minN) / (maxN - minN)) * plotW;

  return (
    <section id="firewall" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <p className="text-xs font-mono tracking-wider uppercase text-slate-500 dark:text-slate-400">
            Section 04 · Theorem 2.1 Grover-Petz Complexity Bound
          </p>
          <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100 mt-1">
            AMPS Firewall Complexity vs. Page Evaporation Time (τ<sub>evap</sub> ~ N³)
          </h2>
        </div>

        <div className="text-xs font-mono text-slate-600 dark:text-slate-300">
          Censorship Regime:{' '}
          <strong
            className={
              bound.isCensored
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-amber-700 dark:text-amber-400'
            }
          >
            {bound.isCensored
              ? '● Firewall Censored (D_T ≫ τ_evap)'
              : '▲ Sub-Evaporation Window'}
          </strong>
        </div>
      </div>

      {/* Log10 Scaling Chart */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-3">
          <div className="flex flex-wrap items-center gap-5 text-xs font-mono">
            <span className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
              <span className="inline-block w-5 h-0.5 bg-blue-600 dark:bg-blue-400" />
              Full Preimage Serial T-Depth (ΔS = N)
            </span>
            <span className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
              <span className="inline-block w-5 h-0.5 bg-cyan-600 dark:bg-cyan-400" />
              Python&apos;s Lunch T-Gates (ΔS = N/2)
            </span>
            <span className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
              <span className="inline-block w-5 h-0.5 border-t-2 border-dashed border-amber-600 dark:border-amber-400" />
              Evaporation Time τ<sub>evap</sub> = N³
            </span>
          </div>

          <div className="flex items-center gap-3 text-xs font-mono tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded px-3 py-1.5">
            <span className="text-slate-500 dark:text-slate-400">N = {inspectedN} qubits</span>
            <span className="text-slate-300 dark:text-slate-700">·</span>
            <span className="text-blue-700 dark:text-blue-400 font-semibold">
              D<sub>T</sub>/τ<sub>evap</sub> = <SciNotation value={inspectedRatio.censorshipRatio} />
            </span>
          </div>
        </div>

        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full min-w-[640px] h-auto cursor-crosshair select-none"
            onMouseMove={handleMouseMove}
            onMouseLeave={() => setHoverN(null)}
            onClick={handleClick}
            role="img"
            aria-label="Logarithmic complexity bound vs Page evaporation time"
          >
            {/* Horizontal grid */}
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
                  10^{t.val}
                </text>
              </g>
            ))}

            {/* X ticks */}
            {xTicks.map((t) => (
              <g key={t.n}>
                <line
                  x1={t.x}
                  y1={pad.top}
                  x2={t.x}
                  y2={pad.top + plotH}
                  className="stroke-slate-100 dark:stroke-slate-800/70"
                  strokeWidth="1"
                />
                <text
                  x={t.x}
                  y={pad.top + plotH + 20}
                  textAnchor="middle"
                  className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono tabular-nums"
                >
                  N={t.n}
                </text>
              </g>
            ))}

            {/* Axes */}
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
              d={evapPath}
              fill="none"
              className="stroke-amber-600 dark:stroke-amber-400"
              strokeWidth="2"
              strokeDasharray="6 4"
            />
            <path
              d={lunchPath}
              fill="none"
              className="stroke-cyan-600 dark:stroke-cyan-400"
              strokeWidth="2"
            />
            <path
              d={fullDepthPath}
              fill="none"
              className="stroke-blue-600 dark:stroke-blue-400"
              strokeWidth="2.25"
            />

            {/* Hover vertical guide */}
            <line
              x1={hoverX}
              y1={pad.top}
              x2={hoverX}
              y2={pad.top + plotH}
              className="stroke-slate-300 dark:stroke-slate-600"
              strokeWidth="1"
              strokeDasharray="2 2"
            />

            {/* Active operating point (N, deltaSGen) */}
            <line
              x1={customPointX}
              y1={customPointY}
              x2={customPointX}
              y2={evapPointY}
              className="stroke-blue-500/50 dark:stroke-blue-400/50"
              strokeWidth="1.5"
            />
            <circle
              cx={customPointX}
              cy={customPointY}
              r="5"
              className="fill-blue-600 dark:fill-blue-400 stroke-white dark:stroke-slate-900"
              strokeWidth="1.5"
            />
            <circle
              cx={customPointX}
              cy={evapPointY}
              r="4.5"
              className="fill-amber-600 dark:fill-amber-400 stroke-white dark:stroke-slate-900"
              strokeWidth="1.5"
            />

            {/* Operating point gap annotation */}
            <text
              x={Math.min(customPointX + 10, width - 190)}
              y={(customPointY + evapPointY) / 2}
              className="fill-slate-700 dark:fill-slate-200 text-[10px] font-mono font-semibold"
            >
              Gap: 10^{bound.censorshipRatio.exponent}× τ_evap
            </text>

            <text
              x={16}
              y={pad.top + plotH / 2}
              transform={`rotate(-90 16 ${pad.top + plotH / 2})`}
              textAnchor="middle"
              className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono uppercase tracking-wider"
            >
              Complexity / Steps (Log₁₀ Scale)
            </text>
          </svg>
        </div>
      </div>

      {/* Theorem 2.1 Quantitative Equation Readout Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-3">
          <div className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Active Operating Point · N = {horizonN}, ΔS<sub>gen</sub> = {deltaSGen} bits
          </div>
          <div className="text-xs font-mono text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded px-3 py-2">
            C<sub>T</sub><sup>Firewall</sup> = (π/4) · 2<sup>ΔS_gen / 2</sup> · 2 C<sub>T</sub>(Û<sub>SHA</sub><sup>(64)</sup>)
          </div>
          <div className="grid grid-cols-2 gap-4 pt-1">
            <div>
              <div className="text-[11px] font-mono uppercase text-slate-500 dark:text-slate-400">
                Single Reflection Step
              </div>
              <div className="text-lg font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
                {bound.singleReflectionTGates.toLocaleString()} T
              </div>
              <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                {bound.singleReflectionTDepth.toLocaleString()} serial T-layers
              </div>
            </div>
            <div>
              <div className="text-[11px] font-mono uppercase text-slate-500 dark:text-slate-400">
                Total Firewall T-Gates
              </div>
              <div className="text-lg font-mono font-semibold text-blue-700 dark:text-blue-400 mt-0.5">
                <SciNotation value={bound.totalTGatesFirewall} />
              </div>
              <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                <SciNotation value={bound.groverIterations} /> Grover steps
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-3">
          <div className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Canonical N = 256 Cryptographic Censorship Benchmarks
          </div>
          <div className="space-y-2.5 text-xs font-mono tabular-nums">
            <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-600 dark:text-slate-300">
                Cut C₁ Python&apos;s Lunch (ΔS = 128, Cuccaro 4T)
              </span>
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                <SciNotation value={n256PythonLunchCuccaro.totalTGatesFirewall} /> T-gates
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-600 dark:text-slate-300">
                Full 256-bit Preimage (ΔS = 256, Cuccaro 4T)
              </span>
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                <SciNotation value={n256FullCuccaro.totalTGatesFirewall} /> T-gates
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-600 dark:text-slate-300">
                Draper Serial T-Depth (D<sub>T</sub> = 4,672 × 2)
              </span>
              <span className="font-semibold text-blue-700 dark:text-blue-400">
                <SciNotation value={n256FullDraper.totalTDepthFirewall} /> layers
              </span>
            </div>
            <div className="flex items-center justify-between py-1">
              <span className="text-slate-600 dark:text-slate-300">
                Ratio D<sub>T</sub><sup>Firewall</sup> / τ<sub>evap</sub> (τ<sub>evap</sub> = <SciNotation value={fromLog10(Math.log10(Math.pow(256, 3)))} />)
              </span>
              <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                <SciNotation value={n256FullDraper.censorshipRatio} /> ≫ 1
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
