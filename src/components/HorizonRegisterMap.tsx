import React, { useState } from 'react';
import {
  AdderTopology,
  ConstantMode,
  getRegisterSegments,
  RegisterSegment,
  RetentionMode,
} from '../lib/sha256QuantumModel';

interface HorizonRegisterMapProps {
  adder: AdderTopology;
  retention: RetentionMode;
  constantMode: ConstantMode;
  onToggleRetention: (mode: RetentionMode) => void;
}

export const HorizonRegisterMap: React.FC<HorizonRegisterMapProps> = ({
  adder,
  retention,
  constantMode,
  onToggleRetention,
}) => {
  const segments = getRegisterSegments({ adder, retention, constantMode });
  const totalQubits = segments.reduce((acc, s) => acc + s.qubits, 0);
  const [selectedId, setSelectedId] = useState<string>('state');

  const selectedSegment: RegisterSegment =
    segments.find((s) => s.id === selectedId) || segments[0];

  const barWidth = 840;

  return (
    <section id="register" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <p className="text-xs font-mono tracking-wider uppercase text-slate-500 dark:text-slate-400">
            Section 03 · Horizon Register Architecture
          </p>
          <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100 mt-1">
            Logical Qubit Partition ({totalQubits.toLocaleString()} Qubits, Zero Garbage)
          </h2>
        </div>

        {/* Toggle for retaining H^(0) */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-md border border-slate-200 dark:border-slate-700 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => onToggleRetention('minimal')}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              retention === 'minimal'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Minimal Core ({adder === 'cuccaro' ? 866 : 2402}q)
          </button>
          <button
            type="button"
            onClick={() => onToggleRetention('retained')}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              retention === 'retained'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Retain H⁽⁰⁾ (+256q)
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-5">
        {/* Proportional Register Map SVG */}
        <div>
          <div className="flex items-center justify-between text-xs font-mono text-slate-500 dark:text-slate-400 mb-2">
            <span>
              n<sub>Q</sub> = 256 (State) + 512 (W₀…W₁₅) + 64 (T₁,T₂) + 32 (Scratch) + 2 (Carry)
              {constantMode === 'dynamic' ? ' + 32 (Kᵣ)' : ''}
              {adder === 'draper' ? ' + 1,536 (CLA Tree)' : ''}
              {retention === 'retained' ? ' + 256 (H⁽⁰⁾)' : ''}
              {' = '}
              <strong className="text-slate-900 dark:text-slate-100">
                {totalQubits.toLocaleString()} logical qubits
              </strong>
            </span>
            <span>q[0 … {totalQubits - 1}]</span>
          </div>

          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${barWidth} 88`}
              className="w-full min-w-[640px] h-auto select-none"
              role="img"
              aria-label="Logical qubit register allocation bar"
            >
              {segments.map((seg) => {
                const rawX = (seg.startQubit / totalQubits) * barWidth;
                const rawW = (seg.qubits / totalQubits) * barWidth;
                const drawW = Math.max(rawW, 6);
                const isSelected = seg.id === selectedSegment.id;

                return (
                  <g
                    key={seg.id}
                    onClick={() => setSelectedId(seg.id)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={rawX + 0.5}
                      y={10}
                      width={Math.max(drawW - 1, 4)}
                      height={44}
                      rx="2"
                      fill={seg.fillHex}
                      fillOpacity={isSelected ? 0.92 : 0.72}
                      stroke={isSelected ? '#0f172a' : seg.strokeHex}
                      strokeWidth={isSelected ? 2 : 1}
                    />
                    {rawW >= 44 && (
                      <text
                        x={rawX + rawW / 2}
                        y={36}
                        textAnchor="middle"
                        className="fill-white text-[11px] font-mono font-semibold"
                      >
                        {seg.qubits}q
                      </text>
                    )}
                    {rawW >= 72 && (
                      <text
                        x={rawX + rawW / 2}
                        y={72}
                        textAnchor="middle"
                        className="fill-slate-600 dark:fill-slate-400 text-[10px] font-mono"
                      >
                        {seg.symbol}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Selected Segment Inspector + Register Partition Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-4 border-t border-slate-200 dark:border-slate-800">
          <div className="lg:col-span-5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded p-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Register Slice q[{selectedSegment.startQubit}…{selectedSegment.endQubit}]
                </span>
                <span className="text-xs font-mono font-semibold tabular-nums text-blue-700 dark:text-blue-400">
                  {selectedSegment.qubits.toLocaleString()} qubits
                </span>
              </div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mt-1.5">
                {selectedSegment.name} ({selectedSegment.symbol})
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mt-2">
                {selectedSegment.role}
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800">
              <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Reversibility &amp; Uncomputation Protocol
              </div>
              <p className="text-xs font-mono text-slate-700 dark:text-slate-300 mt-1">
                {selectedSegment.uncomputeRule}
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th className="py-2 pr-3">Register Block</th>
                  <th className="py-2 px-3">Symbol</th>
                  <th className="py-2 px-3 text-right">32b Words</th>
                  <th className="py-2 px-3 text-right">Qubits</th>
                  <th className="py-2 pl-3 text-right">Share</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs font-mono tabular-nums">
                {segments.map((seg) => {
                  const active = seg.id === selectedSegment.id;
                  return (
                    <tr
                      key={seg.id}
                      onClick={() => setSelectedId(seg.id)}
                      className={`cursor-pointer transition-colors ${
                        active
                          ? 'bg-blue-50/70 dark:bg-blue-950/30'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <td className="py-2.5 pr-3 font-sans font-medium text-slate-900 dark:text-slate-100">
                        <span className="inline-flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-xs shrink-0"
                            style={{ backgroundColor: seg.fillHex }}
                          />
                          {seg.name}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300">
                        {seg.symbol}
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-700 dark:text-slate-300">
                        {seg.words > 0 ? seg.words : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-semibold text-slate-900 dark:text-slate-100">
                        {seg.qubits.toLocaleString()}
                      </td>
                      <td className="py-2.5 pl-3 text-right text-slate-500 dark:text-slate-400">
                        {((seg.qubits / totalQubits) * 100).toFixed(1)}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
};
