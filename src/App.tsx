import React, { useEffect, useMemo, useState } from 'react';
import { Download, RotateCcw, ChevronLeft, ChevronRight, Sun, Moon } from 'lucide-react';
import {
  AnalyzerConfig,
  buildRoundTrace,
  computeArchitectureSummary,
  computeFirewallBound,
} from './lib/sha256QuantumModel';
import { SciNotation } from './components/SciNotation';
import { ComponentSchematic } from './components/ComponentSchematic';
import { RoundTraceChart } from './components/RoundTraceChart';
import { HorizonRegisterMap } from './components/HorizonRegisterMap';
import { FirewallComplexityChart } from './components/FirewallComplexityChart';
import { GoogleDriveWorkspace } from './components/GoogleDriveWorkspace';

const DEFAULT_CONFIG: AnalyzerConfig = {
  adder: 'cuccaro',
  synthesis: 'gidney4t',
  constantMode: 'precompiled',
  retention: 'minimal',
  horizonN: 256,
  deltaSGen: 128,
  activeRound: 16,
};

export default function App() {
  const [config, setConfig] = useState<AnalyzerConfig>(DEFAULT_CONFIG);
  const [darkMode, setDarkMode] = useState<boolean>(false);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [darkMode]);

  const cuccaroSummary = useMemo(
    () =>
      computeArchitectureSummary('cuccaro', {
        synthesis: config.synthesis,
        constantMode: config.constantMode,
        retention: config.retention,
      }),
    [config.synthesis, config.constantMode, config.retention]
  );

  const draperSummary = useMemo(
    () =>
      computeArchitectureSummary('draper', {
        synthesis: config.synthesis,
        constantMode: config.constantMode,
        retention: config.retention,
      }),
    [config.synthesis, config.constantMode, config.retention]
  );

  const activeSummary = config.adder === 'cuccaro' ? cuccaroSummary : draperSummary;

  const roundTrace = useMemo(
    () => buildRoundTrace({ constantMode: config.constantMode }),
    [config.constantMode]
  );

  const firewallBound = useMemo(
    () => computeFirewallBound(config.horizonN, config.deltaSGen, activeSummary),
    [config.horizonN, config.deltaSGen, activeSummary]
  );

  const handleHorizonNChange = (nextN: number) => {
    setConfig((prev) => {
      const ratio = prev.horizonN > 0 ? prev.deltaSGen / prev.horizonN : 0.5;
      const clampedS = Math.max(8, Math.min(nextN, Math.round(nextN * ratio)));
      return {
        ...prev,
        horizonN: nextN,
        deltaSGen: clampedS,
      };
    });
  };

  const specPayload = useMemo(
    () => ({
      specification: 'Reversible 64-Round SHA-256 Horizon Unitary',
      timestamp: new Date().toISOString(),
      configuration: config,
      activeArchitecture: activeSummary,
      comparison: {
        cuccaro: cuccaroSummary,
        draper: draperSummary,
      },
      theorem21FirewallBound: {
        horizonN: firewallBound.horizonN,
        deltaSGen: firewallBound.deltaSGen,
        singleReflectionTGates: firewallBound.singleReflectionTGates,
        singleReflectionTDepth: firewallBound.singleReflectionTDepth,
        totalTGatesFirewall: firewallBound.totalTGatesFirewall.formatted,
        totalTDepthFirewall: firewallBound.totalTDepthFirewall.formatted,
        evaporationTimeSteps: firewallBound.evapTimeSteps,
        censorshipRatio: firewallBound.censorshipRatio.formatted,
      },
    }),
    [config, activeSummary, cuccaroSummary, draperSummary, firewallBound]
  );

  const handleExportSpec = () => {
    const blob = new Blob([JSON.stringify(specPayload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sha256-horizon-unitary-N${config.horizonN}-${config.adder}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Top Bar Contract: Exactly 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="text-base font-semibold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0"
          >
            SHA-256 Horizon Unitary
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-400">
            <a
              href="#decomposition"
              className="hover:text-slate-900 dark:hover:text-slate-100 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Decomposition
            </a>
            <a
              href="#trace"
              className="hover:text-slate-900 dark:hover:text-slate-100 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              64-Round Trace
            </a>
            <a
              href="#register"
              className="hover:text-slate-900 dark:hover:text-slate-100 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Qubit Register
            </a>
            <a
              href="#firewall"
              className="hover:text-slate-900 dark:hover:text-slate-100 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Firewall Bound
            </a>
            <a
              href="#drive"
              className="hover:text-slate-900 dark:hover:text-slate-100 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Google Drive
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleExportSpec}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Export Spec
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8 space-y-8">
        {/* Hero Title & Quantitative KPI Strip */}
        <section className="space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="space-y-2 max-w-3xl">
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-500 dark:text-slate-400">
                <span>Davies-Meyer Permutation</span>
                <span aria-hidden="true">·</span>
                <span>Cuccaro (2004) &amp; Gidney (2018)</span>
                <span aria-hidden="true">·</span>
                <span>Theorem 2.1 Grover-Petz Bound</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
                Reversible 64-Round SHA-256 Horizon Unitary Û<sub>SHA</sub><sup>(64)</sup> &amp; AMPS Firewall Complexity
              </h1>
            </div>
            <div className="text-xs font-mono text-slate-600 dark:text-slate-400 shrink-0">
              Active Architecture:{' '}
              <strong className="text-slate-900 dark:text-slate-100">{activeSummary.label}</strong>
            </div>
          </div>

          {/* 4-Column KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800">
            <div className="p-5">
              <div className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Logical Qubit Width (n<sub>Q</sub>)
              </div>
              <div className="mt-2 flex items-baseline">
                <span className="text-2xl sm:text-3xl font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {activeSummary.logicalQubits.toLocaleString()}
                </span>
                <span className="text-xs font-mono uppercase text-slate-400 dark:text-slate-500 ml-2">
                  qubits
                </span>
              </div>
              <div className="mt-1.5 text-xs font-mono text-slate-500 dark:text-slate-400">
                {config.retention === 'retained'
                  ? `Includes +256q H⁽⁰⁾ retention`
                  : 'Zero-garbage reversible window'}
              </div>
            </div>

            <div className="p-5">
              <div className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Total Toffoli Count
              </div>
              <div className="mt-2 flex items-baseline">
                <span className="text-2xl sm:text-3xl font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {activeSummary.totalToffolis.toLocaleString()}
                </span>
                <span className="text-xs font-mono uppercase text-slate-400 dark:text-slate-500 ml-2">
                  Toffolis
                </span>
              </div>
              <div className="mt-1.5 text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                Depth: {activeSummary.toffoliDepth.toLocaleString()} layers
              </div>
            </div>

            <div className="p-5">
              <div className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Forward C<sub>T</sub>(Û<sub>SHA</sub><sup>(64)</sup>)
              </div>
              <div className="mt-2 flex items-baseline">
                <span className="text-2xl sm:text-3xl font-mono font-semibold tabular-nums text-blue-700 dark:text-blue-400">
                  {activeSummary.activeTGates.toLocaleString()}
                </span>
                <span className="text-xs font-mono uppercase text-slate-400 dark:text-slate-500 ml-2">
                  T-gates
                </span>
              </div>
              <div className="mt-1.5 text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                {config.synthesis === 'gidney4t'
                  ? 'Gidney 4T logical-AND synthesis'
                  : 'Standard 7T Toffoli synthesis'}
              </div>
            </div>

            <div className="p-5">
              <div className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Censorship Ratio (D<sub>T</sub><sup>FW</sup> / τ<sub>evap</sub>)
              </div>
              <div className="mt-2 flex items-baseline">
                <SciNotation
                  value={firewallBound.censorshipRatio}
                  className="text-2xl sm:text-3xl font-semibold text-emerald-700 dark:text-emerald-400"
                />
                <span className="text-xs font-mono uppercase text-slate-400 dark:text-slate-500 ml-2">
                  × τ<sub>evap</sub>
                </span>
              </div>
              <div className="mt-1.5 text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                N = {config.horizonN}, ΔS<sub>gen</sub> = {config.deltaSGen} bits
              </div>
            </div>
          </div>
        </section>

        {/* Asymmetric Split Workspace Console */}
        <div className="flex flex-col lg:flex-row gap-8 items-start">
          {/* Left Control & Calibration Column */}
          <aside className="w-full lg:w-[340px] shrink-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-6 lg:sticky lg:top-20">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Circuit &amp; Horizon Parameters
              </h2>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setDarkMode((d) => !d)}
                  aria-label="Toggle laboratory theme"
                  title="Toggle Light / Dark Instrument Theme"
                  className="p-1.5 rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => setConfig(DEFAULT_CONFIG)}
                  title="Reset to canonical N=256 parameters"
                  className="inline-flex items-center gap-1 px-2 py-1 text-xs font-mono rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  Reset
                </button>
              </div>
            </div>

            {/* Adder Topology */}
            <div className="space-y-2">
              <label className="block text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Modular Adder Topology
              </label>
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-md border border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setConfig((c) => ({ ...c, adder: 'cuccaro' }))}
                  className={`py-2 px-2.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                    config.adder === 'cuccaro'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  Cuccaro (Space)
                </button>
                <button
                  type="button"
                  onClick={() => setConfig((c) => ({ ...c, adder: 'draper' }))}
                  className={`py-2 px-2.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                    config.adder === 'draper'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  Draper (Depth)
                </button>
              </div>
            </div>

            {/* Non-Clifford Synthesis */}
            <div className="space-y-2">
              <label className="block text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Non-Clifford T-Gate Synthesis
              </label>
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-md border border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setConfig((c) => ({ ...c, synthesis: 'gidney4t' }))}
                  className={`py-2 px-2.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                    config.synthesis === 'gidney4t'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  Gidney 4T AND
                </button>
                <button
                  type="button"
                  onClick={() => setConfig((c) => ({ ...c, synthesis: 'standard7t' }))}
                  className={`py-2 px-2.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                    config.synthesis === 'standard7t'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  Standard 7T
                </button>
              </div>
            </div>

            {/* Round Constant K_r Mode */}
            <div className="space-y-2">
              <label className="block text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Round Constant K<sub>r</sub> Compilation
              </label>
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-md border border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setConfig((c) => ({ ...c, constantMode: 'precompiled' }))}
                  className={`py-2 px-2.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                    config.constantMode === 'precompiled'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  Fixed (31 Tof)
                </button>
                <button
                  type="button"
                  onClick={() => setConfig((c) => ({ ...c, constantMode: 'dynamic' }))}
                  className={`py-2 px-2.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                    config.constantMode === 'dynamic'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  Dynamic (62 Tof)
                </button>
              </div>
            </div>

            {/* Horizon Width N */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="horizon-n-slider"
                  className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400"
                >
                  Horizon Width N
                </label>
                <span className="text-xs font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {config.horizonN} qubits
                </span>
              </div>
              <input
                id="horizon-n-slider"
                type="range"
                min={32}
                max={512}
                step={8}
                value={config.horizonN}
                onChange={(e) => handleHorizonNChange(Number(e.target.value))}
                className="w-full sci-slider bg-slate-200 dark:bg-slate-700"
              />
              <div className="grid grid-cols-4 gap-1.5">
                {[64, 128, 256, 512].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handleHorizonNChange(preset)}
                    className={`py-1 text-xs font-mono rounded border transition-colors cursor-pointer ${
                      config.horizonN === preset
                        ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-400 dark:border-blue-600 text-blue-700 dark:text-blue-300 font-semibold'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            {/* Python's Lunch Constriction Delta S_gen */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="delta-s-slider"
                  className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400"
                >
                  Constriction ΔS<sub>gen</sub>
                </label>
                <span className="text-xs font-mono font-semibold tabular-nums text-blue-700 dark:text-blue-400">
                  {config.deltaSGen} bits
                </span>
              </div>
              <input
                id="delta-s-slider"
                type="range"
                min={8}
                max={config.horizonN}
                step={4}
                value={config.deltaSGen}
                onChange={(e) =>
                  setConfig((c) => ({ ...c, deltaSGen: Number(e.target.value) }))
                }
                className="w-full sci-slider bg-slate-200 dark:bg-slate-700"
              />
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setConfig((c) => ({ ...c, deltaSGen: Math.round(c.horizonN / 2) }))
                  }
                  className={`py-1.5 px-2 text-xs font-mono rounded border transition-colors cursor-pointer whitespace-nowrap ${
                    config.deltaSGen === Math.round(config.horizonN / 2)
                      ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-400 dark:border-blue-600 text-blue-700 dark:text-blue-300 font-semibold'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  Lunch (N/2 = {Math.round(config.horizonN / 2)})
                </button>
                <button
                  type="button"
                  onClick={() => setConfig((c) => ({ ...c, deltaSGen: c.horizonN }))}
                  className={`py-1.5 px-2 text-xs font-mono rounded border transition-colors cursor-pointer whitespace-nowrap ${
                    config.deltaSGen === config.horizonN
                      ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-400 dark:border-blue-600 text-blue-700 dark:text-blue-300 font-semibold'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  Full (N = {config.horizonN})
                </button>
              </div>
              <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums pt-1">
                τ<sub>evap</sub> ~ N³ = {firewallBound.evapTimeSteps.toLocaleString()} Planck steps
              </div>
            </div>

            {/* Active Round Scrubber */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="round-scrubber"
                  className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400"
                >
                  Round Step Inspector
                </label>
                <span className="text-xs font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {config.activeRound === 64 ? 'DM Feed-Fwd' : `r = ${config.activeRound} / 63`}
                </span>
              </div>
              <input
                id="round-scrubber"
                type="range"
                min={0}
                max={64}
                step={1}
                value={config.activeRound}
                onChange={(e) =>
                  setConfig((c) => ({ ...c, activeRound: Number(e.target.value) }))
                }
                className="w-full sci-slider bg-slate-200 dark:bg-slate-700"
              />
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setConfig((c) => ({
                      ...c,
                      activeRound: Math.max(0, c.activeRound - 1),
                    }))
                  }
                  disabled={config.activeRound === 0}
                  className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 text-xs font-mono rounded border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  Prev
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setConfig((c) => ({
                      ...c,
                      activeRound: Math.min(64, c.activeRound + 1),
                    }))
                  }
                  disabled={config.activeRound === 64}
                  className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 text-xs font-mono rounded border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                >
                  Next
                  <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </aside>

          {/* Main Interactive Viewport Stage */}
          <div className="flex-1 min-w-0 space-y-12">
            <ComponentSchematic
              activeRound={config.activeRound}
              adder={config.adder}
              synthesis={config.synthesis}
              constantMode={config.constantMode}
              onSelectRound={(r) => setConfig((c) => ({ ...c, activeRound: r }))}
            />

            <RoundTraceChart
              trace={roundTrace}
              activeRound={config.activeRound}
              activeAdder={config.adder}
              synthesis={config.synthesis}
              cuccaroSummary={cuccaroSummary}
              draperSummary={draperSummary}
              onSelectRound={(r) => setConfig((c) => ({ ...c, activeRound: r }))}
            />

            <HorizonRegisterMap
              adder={config.adder}
              retention={config.retention}
              constantMode={config.constantMode}
              onToggleRetention={(mode) => setConfig((c) => ({ ...c, retention: mode }))}
            />

            <FirewallComplexityChart
              horizonN={config.horizonN}
              deltaSGen={config.deltaSGen}
              activeSummary={activeSummary}
              cuccaroSummary={cuccaroSummary}
              draperSummary={draperSummary}
              bound={firewallBound}
              onChangeHorizonN={handleHorizonNChange}
            />

            <GoogleDriveWorkspace
              currentSpecPayload={specPayload}
              onApplyConfiguration={(nextConfig) => setConfig(nextConfig)}
            />
          </div>
        </div>
      </main>

      <footer className="mt-16 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div className="font-mono">
            Cuccaro et al. (2004) · Amy, Matteo, Gheorghiu, Mosca (2016) · Gidney (2018) · Theorem 2.1 Grover-Petz Firewall Bound
          </div>
          <button
            type="button"
            onClick={() => setConfig(DEFAULT_CONFIG)}
            className="font-mono text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 underline underline-offset-4 cursor-pointer"
          >
            Restore N=256 Reference Configuration
          </button>
        </div>
      </footer>
    </div>
  );
}
