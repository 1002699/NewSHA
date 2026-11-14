import React, { useState } from 'react';
import {
  AdderTopology,
  ConstantMode,
  GATE_PRIMITIVES,
  GatePrimitive,
  SHA256_K_HEX,
  SynthesisMode,
} from '../lib/sha256QuantumModel';

interface ComponentSchematicProps {
  activeRound: number;
  adder: AdderTopology;
  synthesis: SynthesisMode;
  constantMode: ConstantMode;
  onSelectRound: (r: number) => void;
}

export const ComponentSchematic: React.FC<ComponentSchematicProps> = ({
  activeRound,
  adder,
  synthesis,
  constantMode,
  onSelectRound,
}) => {
  const [selectedPrimitiveId, setSelectedPrimitiveId] = useState<GatePrimitive['id']>('ch');

  const isFeedForward = activeRound === 64;
  const isRollingScheduleActive = activeRound >= 16 && activeRound <= 63;
  const kHex = !isFeedForward ? SHA256_K_HEX[activeRound] : 'H⁽⁰⁾ ⊞ Aᵢ';

  const tMultiplier = synthesis === 'gidney4t' ? 4 : 7;
  const constToffolis = constantMode === 'precompiled' ? 31 : 62;
  const add32Toffolis = adder === 'cuccaro' ? 62 : 107;
  const stateRoundToffolis =
    adder === 'cuccaro'
      ? 64 + 64 + 5 * 62 + constToffolis
      : 810 + (constantMode === 'dynamic' ? 48 : 0);
  const scheduleRoundToffolis = isRollingScheduleActive
    ? adder === 'cuccaro'
      ? 186
      : 322
    : 0;

  const selectedPrimitive =
    GATE_PRIMITIVES.find((p) => p.id === selectedPrimitiveId) || GATE_PRIMITIVES[0];

  return (
    <section id="decomposition" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <p className="text-xs font-mono tracking-wider uppercase text-slate-500 dark:text-slate-400">
            Section 01 · Component-Level Decomposition
          </p>
          <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100 mt-1">
            Reversible Round Schematic &amp; 32-Bit Gate Primitives
          </h2>
        </div>
        <div className="flex items-center gap-4 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
          <span>
            Active Step:{' '}
            <strong className="text-slate-900 dark:text-white">
              {isFeedForward ? 'Davies-Meyer Feed-Forward' : `Round r = ${activeRound}`}
            </strong>
          </span>
          <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
            /
          </span>
          <span>
            K<sub>r</sub>:{' '}
            <strong className="text-blue-700 dark:text-blue-400">
              {isFeedForward ? '8 × ⊞₃₂' : `0x${kHex}`}
            </strong>
          </span>
        </div>
      </div>

      {/* Interactive SVG Round Dataflow Diagram */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Click any unitary block to inspect its algebraic identity, Toffoli count, and Clifford+T synthesis cost.
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onSelectRound(0)}
              className={`px-2.5 py-1 text-xs font-mono rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeRound < 16
                  ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-300 dark:border-blue-700 text-blue-700 dark:text-blue-300 font-medium'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              r = 0..15 (Window)
            </button>
            <button
              type="button"
              onClick={() => onSelectRound(16)}
              className={`px-2.5 py-1 text-xs font-mono rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeRound >= 16 && activeRound <= 63
                  ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-300 dark:border-blue-700 text-blue-700 dark:text-blue-300 font-medium'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              r = 16..63 (Rolling)
            </button>
            <button
              type="button"
              onClick={() => onSelectRound(64)}
              className={`px-2.5 py-1 text-xs font-mono rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isFeedForward
                  ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-300 dark:border-blue-700 text-blue-700 dark:text-blue-300 font-medium'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              Feed-Forward
            </button>
          </div>
        </div>

        <div className="w-full overflow-x-auto">
          <svg
            viewBox="0 0 920 340"
            className="w-full min-w-[700px] h-auto select-none"
            role="img"
            aria-label="SHA-256 reversible round unitary circuit dataflow"
          >
            <defs>
              <marker
                id="arrow-slate"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" className="fill-slate-400 dark:fill-slate-500" />
              </marker>
              <marker
                id="arrow-blue"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" className="fill-blue-600 dark:fill-blue-400" />
              </marker>
            </defs>

            {/* Sub-circuit Frame A: State Permutation */}
            <rect
              x="12"
              y="12"
              width="556"
              height="316"
              rx="6"
              className="fill-slate-50/70 dark:fill-slate-950/50 stroke-slate-200 dark:stroke-slate-800"
              strokeWidth="1"
            />
            <text
              x="26"
              y="34"
              className="fill-slate-700 dark:fill-slate-300 text-[11px] font-mono font-semibold"
            >
              SUB-CIRCUIT A: 256-BIT STATE PERMUTATION (A … H)
            </text>
            <text
              x="554"
              y="34"
              textAnchor="end"
              className="fill-blue-700 dark:fill-blue-400 text-[11px] font-mono font-semibold"
            >
              {isFeedForward
                ? 'Feed-Forward: 496 Toffolis'
                : `${stateRoundToffolis} Toffolis / round`}
            </text>

            {/* Input wires A..H */}
            {['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].map((reg, idx) => {
              const y = 62 + idx * 32;
              return (
                <g key={reg}>
                  <rect
                    x="26"
                    y={y - 11}
                    width="32"
                    height="22"
                    rx="3"
                    className="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700"
                    strokeWidth="1"
                  />
                  <text
                    x="42"
                    y={y + 4}
                    textAnchor="middle"
                    className="fill-slate-800 dark:fill-slate-200 text-[11px] font-mono font-semibold"
                  >
                    {reg}
                  </text>
                  <line
                    x1="58"
                    y1={y}
                    x2="96"
                    y2={y}
                    className="stroke-slate-300 dark:stroke-slate-700"
                    strokeWidth="1.25"
                  />
                </g>
              );
            })}

            {/* Sigma_0 block */}
            <g
              onClick={() => setSelectedPrimitiveId('sigma')}
              className="cursor-pointer"
            >
              <rect
                x="96"
                y="50"
                width="98"
                height="34"
                rx="4"
                className={
                  selectedPrimitiveId === 'sigma'
                    ? 'fill-blue-50 dark:fill-blue-950/80 stroke-blue-600 dark:stroke-blue-400'
                    : 'fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700 hover:stroke-blue-400'
                }
                strokeWidth={selectedPrimitiveId === 'sigma' ? 1.5 : 1}
              />
              <text
                x="145"
                y="65"
                textAnchor="middle"
                className="fill-slate-900 dark:fill-slate-100 text-[11px] font-mono font-semibold"
              >
                Σ₀(A)
              </text>
              <text
                x="145"
                y="78"
                textAnchor="middle"
                className="fill-slate-500 dark:fill-slate-400 text-[9.5px] font-mono"
              >
                0 Toffoli · CNOTs
              </text>
            </g>

            {/* Maj(A,B,C) block */}
            <g
              onClick={() => setSelectedPrimitiveId('maj')}
              className="cursor-pointer"
            >
              <rect
                x="96"
                y="94"
                width="120"
                height="48"
                rx="4"
                className={
                  selectedPrimitiveId === 'maj'
                    ? 'fill-amber-50 dark:fill-amber-950/70 stroke-amber-600 dark:stroke-amber-400'
                    : 'fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700 hover:stroke-amber-500'
                }
                strokeWidth={selectedPrimitiveId === 'maj' ? 1.5 : 1}
              />
              <text
                x="156"
                y="114"
                textAnchor="middle"
                className="fill-slate-900 dark:fill-slate-100 text-[11px] font-mono font-semibold"
              >
                Maj(A, B, C)
              </text>
              <text
                x="156"
                y="130"
                textAnchor="middle"
                className="fill-amber-700 dark:fill-amber-400 text-[9.5px] font-mono"
              >
                32 + 32† = 64 Tof
              </text>
            </g>

            {/* Sigma_1(E) block */}
            <g
              onClick={() => setSelectedPrimitiveId('sigma')}
              className="cursor-pointer"
            >
              <rect
                x="96"
                y="174"
                width="98"
                height="34"
                rx="4"
                className={
                  selectedPrimitiveId === 'sigma'
                    ? 'fill-blue-50 dark:fill-blue-950/80 stroke-blue-600 dark:stroke-blue-400'
                    : 'fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700 hover:stroke-blue-400'
                }
                strokeWidth={selectedPrimitiveId === 'sigma' ? 1.5 : 1}
              />
              <text
                x="145"
                y="189"
                textAnchor="middle"
                className="fill-slate-900 dark:fill-slate-100 text-[11px] font-mono font-semibold"
              >
                Σ₁(E)
              </text>
              <text
                x="145"
                y="202"
                textAnchor="middle"
                className="fill-slate-500 dark:fill-slate-400 text-[9.5px] font-mono"
              >
                0 Toffoli · CNOTs
              </text>
            </g>

            {/* Ch(E,F,G) block */}
            <g
              onClick={() => setSelectedPrimitiveId('ch')}
              className="cursor-pointer"
            >
              <rect
                x="96"
                y="218"
                width="120"
                height="48"
                rx="4"
                className={
                  selectedPrimitiveId === 'ch'
                    ? 'fill-amber-50 dark:fill-amber-950/70 stroke-amber-600 dark:stroke-amber-400'
                    : 'fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700 hover:stroke-amber-500'
                }
                strokeWidth={selectedPrimitiveId === 'ch' ? 1.5 : 1}
              />
              <text
                x="156"
                y="238"
                textAnchor="middle"
                className="fill-slate-900 dark:fill-slate-100 text-[11px] font-mono font-semibold"
              >
                Ch(E, F, G)
              </text>
              <text
                x="156"
                y="254"
                textAnchor="middle"
                className="fill-amber-700 dark:fill-amber-400 text-[9.5px] font-mono"
              >
                32 + 32† = 64 Tof
              </text>
            </g>

            {/* Constant Addition K_r */}
            <g
              onClick={() => setSelectedPrimitiveId('addconst')}
              className="cursor-pointer"
            >
              <rect
                x="96"
                y="274"
                width="120"
                height="40"
                rx="4"
                className={
                  selectedPrimitiveId === 'addconst'
                    ? 'fill-cyan-50 dark:fill-cyan-950/70 stroke-cyan-600 dark:stroke-cyan-400'
                    : 'fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700 hover:stroke-cyan-500'
                }
                strokeWidth={selectedPrimitiveId === 'addconst' ? 1.5 : 1}
              />
              <text
                x="156"
                y="291"
                textAnchor="middle"
                className="fill-slate-900 dark:fill-slate-100 text-[11px] font-mono font-semibold"
              >
                H ⊞ Kᵣ
              </text>
              <text
                x="156"
                y="305"
                textAnchor="middle"
                className="fill-cyan-700 dark:fill-cyan-400 text-[9.5px] font-mono"
              >
                {constToffolis} Tof ({constantMode === 'precompiled' ? 'Fixed' : 'Dyn'})
              </text>
            </g>

            {/* Connecting arrows into T1 and T2 */}
            <line
              x1="194"
              y1="67"
              x2="262"
              y2="82"
              className="stroke-slate-400 dark:stroke-slate-600"
              strokeWidth="1.25"
              markerEnd="url(#arrow-slate)"
            />
            <line
              x1="216"
              y1="118"
              x2="262"
              y2="98"
              className="stroke-slate-400 dark:stroke-slate-600"
              strokeWidth="1.25"
              markerEnd="url(#arrow-slate)"
            />

            <line
              x1="194"
              y1="191"
              x2="262"
              y2="218"
              className="stroke-slate-400 dark:stroke-slate-600"
              strokeWidth="1.25"
              markerEnd="url(#arrow-slate)"
            />
            <line
              x1="216"
              y1="242"
              x2="262"
              y2="236"
              className="stroke-slate-400 dark:stroke-slate-600"
              strokeWidth="1.25"
              markerEnd="url(#arrow-slate)"
            />
            <line
              x1="216"
              y1="294"
              x2="262"
              y2="254"
              className="stroke-slate-400 dark:stroke-slate-600"
              strokeWidth="1.25"
              markerEnd="url(#arrow-slate)"
            />

            {/* T2 Modular Adder */}
            <g
              onClick={() => setSelectedPrimitiveId('add32')}
              className="cursor-pointer"
            >
              <rect
                x="266"
                y="62"
                width="136"
                height="58"
                rx="4"
                className={
                  selectedPrimitiveId === 'add32'
                    ? 'fill-blue-50 dark:fill-blue-950/80 stroke-blue-600 dark:stroke-blue-400'
                    : 'fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700 hover:stroke-blue-500'
                }
                strokeWidth={selectedPrimitiveId === 'add32' ? 1.5 : 1}
              />
              <text
                x="334"
                y="84"
                textAnchor="middle"
                className="fill-slate-900 dark:fill-slate-100 text-[11px] font-mono font-semibold"
              >
                T₂ = Σ₀ ⊞ Maj
              </text>
              <text
                x="334"
                y="102"
                textAnchor="middle"
                className="fill-blue-700 dark:fill-blue-400 text-[9.5px] font-mono"
              >
                1 × ⊞₃₂ ({add32Toffolis} Tof)
              </text>
            </g>

            {/* T1 Modular Adder Chain */}
            <g
              onClick={() => setSelectedPrimitiveId('add32')}
              className="cursor-pointer"
            >
              <rect
                x="266"
                y="198"
                width="136"
                height="78"
                rx="4"
                className={
                  selectedPrimitiveId === 'add32'
                    ? 'fill-blue-50 dark:fill-blue-950/80 stroke-blue-600 dark:stroke-blue-400'
                    : 'fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700 hover:stroke-blue-500'
                }
                strokeWidth={selectedPrimitiveId === 'add32' ? 1.5 : 1}
              />
              <text
                x="334"
                y="220"
                textAnchor="middle"
                className="fill-slate-900 dark:fill-slate-100 text-[11px] font-mono font-semibold"
              >
                T₁ = H⊞Σ₁⊞Ch⊞Kᵣ⊞Wᵣ
              </text>
              <text
                x="334"
                y="238"
                textAnchor="middle"
                className="fill-blue-700 dark:fill-blue-400 text-[9.5px] font-mono"
              >
                2 × ⊞₃₂ ({2 * add32Toffolis} Tof)
              </text>
              <text
                x="334"
                y="256"
                textAnchor="middle"
                className="fill-slate-500 dark:fill-slate-400 text-[9px] font-mono"
              >
                + Wᵣ injection (62 Tof)
              </text>
            </g>

            {/* State Outputs A', D' */}
            <line
              x1="402"
              y1="91"
              x2="438"
              y2="91"
              className="stroke-blue-600 dark:stroke-blue-400"
              strokeWidth="1.5"
              markerEnd="url(#arrow-blue)"
            />
            <line
              x1="402"
              y1="230"
              x2="438"
              y2="230"
              className="stroke-blue-600 dark:stroke-blue-400"
              strokeWidth="1.5"
              markerEnd="url(#arrow-blue)"
            />
            <line
              x1="420"
              y1="230"
              x2="420"
              y2="112"
              className="stroke-blue-600 dark:stroke-blue-400"
              strokeWidth="1.25"
              strokeDasharray="3 2"
            />
            <line
              x1="420"
              y1="112"
              x2="438"
              y2="112"
              className="stroke-blue-600 dark:stroke-blue-400"
              strokeWidth="1.25"
              markerEnd="url(#arrow-blue)"
            />

            <g
              onClick={() => setSelectedPrimitiveId('add32')}
              className="cursor-pointer"
            >
              <rect
                x="442"
                y="68"
                width="110"
                height="58"
                rx="4"
                className="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700 hover:stroke-blue-500"
                strokeWidth="1"
              />
              <text
                x="497"
                y="90"
                textAnchor="middle"
                className="fill-slate-900 dark:fill-slate-100 text-[11px] font-mono font-semibold"
              >
                A′ = T₁ ⊞ T₂
              </text>
              <text
                x="497"
                y="108"
                textAnchor="middle"
                className="fill-blue-700 dark:fill-blue-400 text-[9.5px] font-mono"
              >
                1 × ⊞₃₂ ({add32Toffolis} Tof)
              </text>
            </g>

            <g
              onClick={() => setSelectedPrimitiveId('add32')}
              className="cursor-pointer"
            >
              <rect
                x="442"
                y="204"
                width="110"
                height="58"
                rx="4"
                className="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700 hover:stroke-blue-500"
                strokeWidth="1"
              />
              <text
                x="497"
                y="226"
                textAnchor="middle"
                className="fill-slate-900 dark:fill-slate-100 text-[11px] font-mono font-semibold"
              >
                D′ = D ⊞ T₁
              </text>
              <text
                x="497"
                y="244"
                textAnchor="middle"
                className="fill-blue-700 dark:fill-blue-400 text-[9.5px] font-mono"
              >
                1 × ⊞₃₂ ({add32Toffolis} Tof)
              </text>
            </g>

            {/* Sub-circuit Frame B: Rolling Message Schedule */}
            <rect
              x="584"
              y="12"
              width="324"
              height="316"
              rx="6"
              className={
                isRollingScheduleActive
                  ? 'fill-cyan-50/40 dark:fill-cyan-950/20 stroke-cyan-300 dark:stroke-cyan-800'
                  : 'fill-slate-50/40 dark:fill-slate-950/30 stroke-slate-200 dark:stroke-slate-800'
              }
              strokeWidth="1"
              strokeDasharray={isRollingScheduleActive ? undefined : '4 3'}
            />
            <text
              x="600"
              y="34"
              className="fill-slate-700 dark:fill-slate-300 text-[11px] font-mono font-semibold"
            >
              SUB-CIRCUIT B: MESSAGE SCHEDULE (Wᵣ)
            </text>
            <text
              x="894"
              y="34"
              textAnchor="end"
              className={`text-[11px] font-mono font-semibold ${
                isRollingScheduleActive
                  ? 'fill-cyan-700 dark:fill-cyan-400'
                  : 'fill-slate-400 dark:fill-slate-500'
              }`}
            >
              {isRollingScheduleActive
                ? `${scheduleRoundToffolis} Tof (Active)`
                : '0 Tof (Inactive r < 16)'}
            </text>

            {/* 16-word sliding window representation */}
            <rect
              x="602"
              y="56"
              width="288"
              height="74"
              rx="4"
              className="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700"
              strokeWidth="1"
            />
            <text
              x="614"
              y="76"
              className="fill-slate-800 dark:fill-slate-200 text-[11px] font-mono font-semibold"
            >
              512-Qubit Sliding Window (W₀ … W₁₅)
            </text>
            <text
              x="614"
              y="94"
              className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono"
            >
              Reads: Wᵣ₋₁₆, Wᵣ₋₁₅, Wᵣ₋₇, Wᵣ₋₂
            </text>
            <text
              x="614"
              y="112"
              className="fill-cyan-700 dark:fill-cyan-400 text-[10px] font-mono"
            >
              {isRollingScheduleActive
                ? `In-place overwrite on slot W[${activeRound % 16}]`
                : isFeedForward
                ? 'Schedule complete · Feed-forward active'
                : `Direct read from message block W[${activeRound}]`}
            </text>

            {/* Linear XOR networks sigma_0, sigma_1 */}
            <g
              onClick={() => setSelectedPrimitiveId('sigma')}
              className="cursor-pointer"
            >
              <rect
                x="602"
                y="148"
                width="136"
                height="52"
                rx="4"
                className="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700 hover:stroke-blue-400"
                strokeWidth="1"
              />
              <text
                x="670"
                y="170"
                textAnchor="middle"
                className="fill-slate-900 dark:fill-slate-100 text-[11px] font-mono font-semibold"
              >
                σ₀(Wᵣ₋₁₅)
              </text>
              <text
                x="670"
                y="186"
                textAnchor="middle"
                className="fill-slate-500 dark:fill-slate-400 text-[9.5px] font-mono"
              >
                Pure CNOT · 0 Tof
              </text>
            </g>

            <g
              onClick={() => setSelectedPrimitiveId('sigma')}
              className="cursor-pointer"
            >
              <rect
                x="754"
                y="148"
                width="136"
                height="52"
                rx="4"
                className="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700 hover:stroke-blue-400"
                strokeWidth="1"
              />
              <text
                x="822"
                y="170"
                textAnchor="middle"
                className="fill-slate-900 dark:fill-slate-100 text-[11px] font-mono font-semibold"
              >
                σ₁(Wᵣ₋₂)
              </text>
              <text
                x="822"
                y="186"
                textAnchor="middle"
                className="fill-slate-500 dark:fill-slate-400 text-[9.5px] font-mono"
              >
                Pure CNOT · 0 Tof
              </text>
            </g>

            {/* 3 modular additions in schedule */}
            <g
              onClick={() => setSelectedPrimitiveId('add32')}
              className="cursor-pointer"
              opacity={isRollingScheduleActive ? 1 : 0.45}
            >
              <rect
                x="602"
                y="218"
                width="288"
                height="56"
                rx="4"
                className="fill-white dark:fill-slate-900 stroke-cyan-500 dark:stroke-cyan-700"
                strokeWidth="1.25"
              />
              <text
                x="746"
                y="241"
                textAnchor="middle"
                className="fill-slate-900 dark:fill-slate-100 text-[11px] font-mono font-semibold"
              >
                Wᵣ ← Wᵣ₋₁₆ ⊞ σ₀ ⊞ Wᵣ₋₇ ⊞ σ₁
              </text>
              <text
                x="746"
                y="258"
                textAnchor="middle"
                className="fill-cyan-700 dark:fill-cyan-400 text-[10px] font-mono"
              >
                3 × ⊞₃₂ = {adder === 'cuccaro' ? '186' : '322'} Toffolis (48 rounds)
              </text>
            </g>

            {/* Wire from W_r into T1 */}
            <path
              d="M 602 292 L 334 292 L 334 278"
              fill="none"
              className="stroke-cyan-600 dark:stroke-cyan-400"
              strokeWidth="1.5"
              markerEnd="url(#arrow-blue)"
            />
            <text
              x="470"
              y="308"
              textAnchor="middle"
              className="fill-cyan-700 dark:fill-cyan-400 text-[10px] font-mono font-medium"
            >
              Inject Wᵣ into T₁ modular addition
            </text>
          </svg>
        </div>

        {/* Selected Primitive Detail Strip */}
        <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
          <div className="md:col-span-2">
            <div className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Selected Primitive · {selectedPrimitive.name}
            </div>
            <div className="text-sm font-mono font-semibold text-slate-900 dark:text-slate-100 mt-1">
              {selectedPrimitive.symbol} = {selectedPrimitive.identity}
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
              {selectedPrimitive.notes}
            </p>
          </div>
          <div className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded px-3.5 py-2.5">
            <div className="text-[11px] font-mono uppercase text-slate-500 dark:text-slate-400">
              Toffolis (Eval / Uncompute)
            </div>
            <div className="text-lg font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
              {selectedPrimitive.toffoliPerEval} / {selectedPrimitive.toffoliWithUncompute}
            </div>
          </div>
          <div className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded px-3.5 py-2.5">
            <div className="text-[11px] font-mono uppercase text-slate-500 dark:text-slate-400">
              {synthesis === 'gidney4t' ? 'Gidney 4T Cost' : 'Standard 7T Cost'}
            </div>
            <div className="text-lg font-mono font-semibold tabular-nums text-blue-700 dark:text-blue-400 mt-0.5">
              {(selectedPrimitive.toffoliWithUncompute * tMultiplier).toLocaleString()} T
            </div>
          </div>
        </div>
      </div>

      {/* Component Gate Decomposition Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            32-Bit Word Operation Gate Ledger
          </h3>
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
            Clifford+Toffoli Lower Bounds (Amy et al. 2016 · Gidney 2018)
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="py-2.5 px-4">Primitive</th>
                <th className="py-2.5 px-4">Algebraic Identity</th>
                <th className="py-2.5 px-4 text-right">Toffoli / Eval</th>
                <th className="py-2.5 px-4 text-right">Toffoli Depth</th>
                <th className="py-2.5 px-4 text-right">CNOT Gates</th>
                <th className="py-2.5 px-4 text-right">Ancillas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
              {GATE_PRIMITIVES.map((prim) => {
                const isSelected = prim.id === selectedPrimitiveId;
                return (
                  <tr
                    key={prim.id}
                    onClick={() => setSelectedPrimitiveId(prim.id)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-blue-50/70 dark:bg-blue-950/30'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <td className="py-3 px-4 font-mono font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {prim.symbol}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-600 dark:text-slate-300">
                      {prim.identity}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-right text-slate-900 dark:text-slate-100">
                      {prim.toffoliPerEval}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-right text-slate-700 dark:text-slate-300">
                      {prim.toffoliDepth}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-right text-slate-700 dark:text-slate-300">
                      {prim.cnotCount}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-right text-slate-700 dark:text-slate-300">
                      {prim.ancillas}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};
