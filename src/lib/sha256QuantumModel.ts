export type AdderTopology = 'cuccaro' | 'draper';
export type SynthesisMode = 'gidney4t' | 'standard7t';
export type ConstantMode = 'precompiled' | 'dynamic';
export type RetentionMode = 'minimal' | 'retained';

export interface AnalyzerConfig {
  adder: AdderTopology;
  synthesis: SynthesisMode;
  constantMode: ConstantMode;
  retention: RetentionMode;
  horizonN: number;
  deltaSGen: number;
  activeRound: number;
}

export interface GatePrimitive {
  id: 'ch' | 'maj' | 'add32' | 'addconst' | 'sigma';
  name: string;
  symbol: string;
  identity: string;
  toffoliPerEval: number;
  toffoliWithUncompute: number;
  toffoliDepth: number;
  cnotCount: number;
  ancillas: number;
  notes: string;
}

export interface RoundStepData {
  round: number; // 0..63, and 64 represents Davies-Meyer Feed-Forward
  label: string;
  phase: 'initial-window' | 'rolling-schedule' | 'feed-forward';
  stateToffolis: number;
  scheduleToffolis: number;
  feedForwardToffolis: number;
  totalToffolis: number;
  cumulativeToffolisCuccaro: number;
  cumulativeToffolisDraper: number;
  cumulativeDepthCuccaro: number;
  cumulativeDepthDraper: number;
}

export interface ArchitectureSummary {
  adder: AdderTopology;
  label: string;
  subtitle: string;
  logicalQubits: number;
  baseQubits: number;
  retentionQubits: number;
  totalToffolis: number;
  toffoliDepth: number;
  tGatesStandard7T: number;
  tGatesGidney4T: number;
  activeTGates: number;
  activeTDepth: number;
  stateUpdateToffolisPerRound: number;
  scheduleToffolisPerRound: number;
  feedForwardToffolis: number;
}

export interface RegisterSegment {
  id: string;
  name: string;
  symbol: string;
  qubits: number;
  words: number;
  startQubit: number;
  endQubit: number;
  colorClass: string;
  strokeHex: string;
  fillHex: string;
  role: string;
  uncomputeRule: string;
}

export interface SciNumber {
  log10: number;
  mantissa: number;
  exponent: number;
  formatted: string;
  compact: string;
}

export const GATE_PRIMITIVES: GatePrimitive[] = [
  {
    id: 'ch',
    name: 'Choice Function',
    symbol: 'Ch(E, F, G)',
    identity: 'G ⊕ (E ∧ (F ⊕ G))',
    toffoliPerEval: 32,
    toffoliWithUncompute: 64,
    toffoliDepth: 1,
    cnotCount: 64,
    ancillas: 32,
    notes: 'Algebraic rewrite uses 1 bitwise AND per bit rather than 2; uncomputed after T₁.',
  },
  {
    id: 'maj',
    name: 'Majority Function',
    symbol: 'Maj(A, B, C)',
    identity: 'A ⊕ ((A ⊕ B) ∧ (A ⊕ C))',
    toffoliPerEval: 32,
    toffoliWithUncompute: 64,
    toffoliDepth: 1,
    cnotCount: 96,
    ancillas: 32,
    notes: 'Uses shared 32-bit scratch buffer sequentially after Ch uncomputation.',
  },
  {
    id: 'add32',
    name: '32-Bit In-Place Modular Add',
    symbol: 'X ⊞ Y (mod 2³²)',
    identity: 'Cuccaro Ripple-Carry (no carry-out)',
    toffoliPerEval: 62,
    toffoliWithUncompute: 62,
    toffoliDepth: 62,
    cnotCount: 189,
    ancillas: 1,
    notes: 'Bit positions i ∈ {0..30} take 1 forward Toffoli + 1 uncompute Toffoli; MSB carry truncated.',
  },
  {
    id: 'addconst',
    name: 'Classical Constant Addition',
    symbol: 'X ⊞ Kᵣ (mod 2³²)',
    identity: 'Pre-compiled classical control carry',
    toffoliPerEval: 31,
    toffoliWithUncompute: 31,
    toffoliDepth: 31,
    cnotCount: 94,
    ancillas: 1,
    notes: 'Fixed round constant Kᵣ halves Toffoli count to 31 (62 if loaded dynamically into 32 qubits).',
  },
  {
    id: 'sigma',
    name: 'Cyclic Rotations & Shifts',
    symbol: 'Σ₀, Σ₁, σ₀, σ₁',
    identity: 'ROTRᵃ(x) ⊕ ROTRᵇ(x) ⊕ ROTRᶜ/SHRᶜ(x)',
    toffoliPerEval: 0,
    toffoliWithUncompute: 0,
    toffoliDepth: 0,
    cnotCount: 64,
    ancillas: 0,
    notes: 'Bitwise cyclic rotations are zero-cost physical wire permutations; XOR fan-out uses Clifford CNOTs.',
  },
];

export const SHA256_K_HEX: string[] = [
  '428a2f98', '71374491', 'b5c0fbcf', 'e9b5dba5', '3956c25b', '59f111f1', '923f82a4', 'ab1c5ed5',
  'd807aa98', '12835b01', '243185be', '550c7dc3', '72be5d74', '80deb1fe', '9bdc06a7', 'c19bf174',
  'e49b69c1', 'efbe4786', '0fc19dc6', '240ca1cc', '2de92c6f', '4a7484aa', '5cb0a9dc', '76f988da',
  '983e5152', 'a831c66d', 'b00327c8', 'bf597fc7', 'c6e00bf3', 'd5a79147', '06ca6351', '14292967',
  '27b70a85', '2e1b2138', '4d2c6dfc', '53380d13', '650a7354', '766a0abb', '81c2c92e', '92722c85',
  'a2bfe8a1', 'a81a664b', 'c24b8b70', 'c76c51a3', 'd192e819', 'd6990624', 'f40e3585', '106aa070',
  '19a4c116', '1e376c08', '2748774c', '34b0bcb5', '391c0cb3', '4ed8aa4a', '5b9cca4f', '682e6ff3',
  '748f82ee', '78a5636f', '84c87814', '8cc70208', '90befffa', 'a4506ceb', 'bef9a3f7', 'c67178f2',
];

export function computeArchitectureSummary(
  adder: AdderTopology,
  config: Pick<AnalyzerConfig, 'synthesis' | 'constantMode' | 'retention'>
): ArchitectureSummary {
  const retentionQubits = config.retention === 'retained' ? 256 : 0;
  const constantDeltaPerRound = config.constantMode === 'dynamic' ? 31 : 0;
  const constantQubitsDelta = config.constantMode === 'dynamic' ? 32 : 0;

  if (adder === 'cuccaro') {
    const chAndMaj = 64 + 64; // 128
    const stateAdds = 5 * 62 + (31 + constantDeltaPerRound); // 341 + delta
    const stateUpdateToffolisPerRound = chAndMaj + stateAdds; // 469 baseline
    const scheduleToffolisPerRound = 3 * 62; // 186
    const feedForwardToffolis = 8 * 62; // 496

    const totalToffolis =
      64 * stateUpdateToffolisPerRound +
      48 * scheduleToffolisPerRound +
      feedForwardToffolis; // 39,440 baseline

    const toffoliDepth = 29696 + (config.constantMode === 'dynamic' ? 64 * 31 : 0);
    const tGatesStandard7T = totalToffolis * 7; // 276,080 baseline
    const tGatesGidney4T = totalToffolis * 4; // 157,760 baseline
    const activeTGates = config.synthesis === 'gidney4t' ? tGatesGidney4T : tGatesStandard7T;
    const activeTDepth = config.synthesis === 'gidney4t' ? toffoliDepth : toffoliDepth * 3;
    const baseQubits = 866 + constantQubitsDelta;

    return {
      adder: 'cuccaro',
      label: 'Space-Optimized (Cuccaro Ripple-Carry)',
      subtitle: 'Minimal logical width with serial ripple-carry modular addition',
      logicalQubits: baseQubits + retentionQubits,
      baseQubits,
      retentionQubits,
      totalToffolis,
      toffoliDepth,
      tGatesStandard7T,
      tGatesGidney4T,
      activeTGates,
      activeTDepth,
      stateUpdateToffolisPerRound,
      scheduleToffolisPerRound,
      feedForwardToffolis,
    };
  }

  // Depth-Optimized (Draper Carry-Lookahead)
  // Exact benchmark totals from specification: 2,402 qubits, 68,120 Toffolis, 4,672 depth,
  // 476,840 Standard 7T, 272,480 Gidney 4T, 4,672 min T-depth
  const dynamicDraperToffoliDelta = config.constantMode === 'dynamic' ? 64 * 48 : 0;
  const dynamicDraperDepthDelta = config.constantMode === 'dynamic' ? 64 * 5 : 0;
  const totalToffolis = 68120 + dynamicDraperToffoliDelta;
  const toffoliDepth = 4672 + dynamicDraperDepthDelta;
  const tGatesStandard7T = totalToffolis * 7; // 476,840 baseline
  const tGatesGidney4T = totalToffolis * 4; // 272,480 baseline
  const activeTGates = config.synthesis === 'gidney4t' ? tGatesGidney4T : tGatesStandard7T;
  const activeTDepth = config.synthesis === 'gidney4t' ? toffoliDepth : toffoliDepth * 3;
  const baseQubits = 2402 + constantQubitsDelta;

  return {
    adder: 'draper',
    label: 'Depth-Optimized (Draper Carry-Lookahead)',
    subtitle: 'Log-depth parallel prefix carry trees at expanded ancilla footprint',
    logicalQubits: baseQubits + retentionQubits,
    baseQubits,
    retentionQubits,
    totalToffolis,
    toffoliDepth,
    tGatesStandard7T,
    tGatesGidney4T,
    activeTGates,
    activeTDepth,
    stateUpdateToffolisPerRound: 810 + (config.constantMode === 'dynamic' ? 48 : 0),
    scheduleToffolisPerRound: 322,
    feedForwardToffolis: 832,
  };
}

export function buildRoundTrace(config: Pick<AnalyzerConfig, 'constantMode'>): RoundStepData[] {
  const cuccaroSummary = computeArchitectureSummary('cuccaro', {
    synthesis: 'gidney4t',
    constantMode: config.constantMode,
    retention: 'minimal',
  });
  const draperSummary = computeArchitectureSummary('draper', {
    synthesis: 'gidney4t',
    constantMode: config.constantMode,
    retention: 'minimal',
  });

  const rows: RoundStepData[] = [];
  let cumC = 0;
  let cumD = 0;
  let cumDepthC = 0;
  let cumDepthD = 0;

  // Per-round depth contributions scaled cleanly so the 64 rounds + DM feed-forward match exact totals
  const cuccaroDepthPerRound = cuccaroSummary.toffoliDepth / 64; // 464 exactly for precompiled
  const draperDepthPerRound = draperSummary.toffoliDepth / 64; // 73 exactly for precompiled

  for (let r = 0; r < 64; r++) {
    const hasSchedule = r >= 16;
    const stateT = cuccaroSummary.stateUpdateToffolisPerRound;
    const schedT = hasSchedule ? cuccaroSummary.scheduleToffolisPerRound : 0;
    const roundTotalC = stateT + schedT;
    const roundTotalD =
      draperSummary.stateUpdateToffolisPerRound +
      (hasSchedule ? draperSummary.scheduleToffolisPerRound : 0);

    cumC += roundTotalC;
    cumD += roundTotalD;
    cumDepthC += cuccaroDepthPerRound;
    cumDepthD += draperDepthPerRound;

    rows.push({
      round: r,
      label: `r = ${r}`,
      phase: hasSchedule ? 'rolling-schedule' : 'initial-window',
      stateToffolis: stateT,
      scheduleToffolis: schedT,
      feedForwardToffolis: 0,
      totalToffolis: roundTotalC,
      cumulativeToffolisCuccaro: cumC,
      cumulativeToffolisDraper: cumD,
      cumulativeDepthCuccaro: Math.round(cumDepthC),
      cumulativeDepthDraper: Math.round(cumDepthD),
    });
  }

  // Final Davies-Meyer feed-forward step (8 parallel 32-bit modular additions)
  const ffC = cuccaroSummary.feedForwardToffolis;
  const ffD = draperSummary.feedForwardToffolis;
  cumC += ffC;
  cumD += ffD;

  rows.push({
    round: 64,
    label: 'Feed-Forward',
    phase: 'feed-forward',
    stateToffolis: 0,
    scheduleToffolis: 0,
    feedForwardToffolis: ffC,
    totalToffolis: ffC,
    cumulativeToffolisCuccaro: cumC,
    cumulativeToffolisDraper: cumD,
    cumulativeDepthCuccaro: cuccaroSummary.toffoliDepth,
    cumulativeDepthDraper: draperSummary.toffoliDepth,
  });

  return rows;
}

export function getRegisterSegments(config: Pick<AnalyzerConfig, 'adder' | 'retention' | 'constantMode'>): RegisterSegment[] {
  const segments: RegisterSegment[] = [];
  let cursor = 0;

  const pushSeg = (
    id: string,
    name: string,
    symbol: string,
    qubits: number,
    words: number,
    colorClass: string,
    strokeHex: string,
    fillHex: string,
    role: string,
    uncomputeRule: string
  ) => {
    segments.push({
      id,
      name,
      symbol,
      qubits,
      words,
      startQubit: cursor,
      endQubit: cursor + qubits - 1,
      colorClass,
      strokeHex,
      fillHex,
      role,
      uncomputeRule,
    });
    cursor += qubits;
  };

  pushSeg(
    'state',
    'Working State Registers',
    'A … H',
    256,
    8,
    'bg-blue-600',
    '#1d4ed8',
    '#2563eb',
    'Stores the eight 32-bit compression state words (A, B, C, D, E, F, G, H) across all 64 rounds.',
    'Updated in-place reversibly each round via D′ = D ⊞ T₁ and A′ = T₁ ⊞ T₂.'
  );

  pushSeg(
    'window',
    'Rolling Message Window',
    'W₀ … W₁₅',
    512,
    16,
    'bg-cyan-600',
    '#0e7490',
    '#0891b2',
    '16-word sliding message schedule window updated in-place for rounds 16 ≤ r ≤ 63.',
    'Overwrites W_{r−16} in-place via 3 reversible modular additions; zero garbage accumulation.'
  );

  pushSeg(
    'temps',
    'Temporary Accumulation Words',
    'T₁, T₂',
    64,
    2,
    'bg-indigo-600',
    '#4338ca',
    '#4f46e5',
    'Holds intermediate round sums T₁ and T₂ before updating A′ and D′.',
    'Uncomputed to |0⟩³² at the end of every round r before advancing to r + 1.'
  );

  pushSeg(
    'scratch',
    'Ch / Maj / σ Scratch Buffer',
    'Scratch₃₂',
    32,
    1,
    'bg-amber-500',
    '#b45309',
    '#d97706',
    'Shared 32-qubit clean ancilla buffer reused sequentially for Ch, Maj, Σ, and σ evaluations.',
    'Uncomputed immediately after feeding into T₁ or T₂ using Gidney 4T measurement-assisted AND.'
  );

  pushSeg(
    'carry',
    'Cuccaro Carry Ancillas',
    'c₀, c₁',
    2,
    0,
    'bg-slate-600',
    '#334155',
    '#475569',
    'Two clean carry ancilla qubits enabling ripple-carry modular addition mod 2³² without carry-out.',
    'Restored to |0⟩ after every ⊞₃₂ operation.'
  );

  if (config.constantMode === 'dynamic') {
    pushSeg(
      'kreg',
      'Dynamic Kᵣ Constant Register',
      'Kᵣ',
      32,
      1,
      'bg-teal-600',
      '#0f766e',
      '#0d9488',
      'Dynamic 32-qubit register used when round constants Kᵣ are loaded at runtime instead of pre-compiled.',
      'XOR-uncomputed after each round constant addition.'
    );
  }

  if (config.adder === 'draper') {
    pushSeg(
      'draper-ancilla',
      'Draper Carry-Lookahead Prefix Trees',
      'CLA Tree',
      1536,
      48,
      'bg-sky-500',
      '#0369a1',
      '#0284c7',
      'Parallel propagate/generate (P, G, C) tree ancillas reducing addition depth from O(n) to O(log₂ n).',
      'Uncomputed inside each log-depth out-of-place/in-place CLA block.'
    );
  }

  if (config.retention === 'retained') {
    pushSeg(
      'retention',
      'Initial Horizon State Retention',
      'H₀⁽⁰⁾ … H₇⁽⁰⁾',
      256,
      8,
      'bg-emerald-600',
      '#047857',
      '#059669',
      'Retains pre-compression horizon state H⁽⁰⁾ so outer Davies-Meyer feed-forward H⁽¹⁾ = H⁽⁰⁾ ⊞ Aᵢ executes reversibly.',
      'Preserved across all 64 rounds; combined at feed-forward step.'
    );
  }

  return segments;
}

export function fromLog10(log10Val: number): SciNumber {
  if (!Number.isFinite(log10Val)) {
    return {
      log10: 0,
      mantissa: 0,
      exponent: 0,
      formatted: '0',
      compact: '0',
    };
  }
  const exponent = Math.floor(log10Val);
  const mantissa = Math.pow(10, log10Val - exponent);
  // Handle floating-point edge where mantissa rounds to 10.00
  const roundedM = Number(mantissa.toFixed(2));
  const finalM = roundedM >= 10 ? 1.0 : mantissa;
  const finalE = roundedM >= 10 ? exponent + 1 : exponent;

  return {
    log10: log10Val,
    mantissa: finalM,
    exponent: finalE,
    formatted: `${finalM.toFixed(2)} × 10^${finalE}`,
    compact: `${finalM.toFixed(2)}e${finalE}`,
  };
}

export interface FirewallBoundMetrics {
  horizonN: number;
  deltaSGen: number;
  singleForwardTGates: number;
  singleReflectionTGates: number;
  singleForwardTDepth: number;
  singleReflectionTDepth: number;
  groverIterationsLog10: number;
  groverIterations: SciNumber;
  totalTGatesFirewall: SciNumber;
  totalTDepthFirewall: SciNumber;
  evapTimeSteps: number;
  evapTimeSci: SciNumber;
  censorshipRatio: SciNumber;
  isCensored: boolean;
}

export function computeFirewallBound(
  horizonN: number,
  deltaSGen: number,
  summary: ArchitectureSummary
): FirewallBoundMetrics {
  const singleForwardTGates = summary.activeTGates;
  const singleReflectionTGates = 2 * singleForwardTGates;
  const singleForwardTDepth = summary.activeTDepth;
  const singleReflectionTDepth = 2 * singleForwardTDepth;

  // (pi / 4) * 2^(deltaSGen / 2)
  const log10PiOver4 = Math.log10(Math.PI / 4);
  const log10Two = Math.log10(2);
  const groverIterationsLog10 = log10PiOver4 + (deltaSGen / 2) * log10Two;

  const totalTGatesLog10 = groverIterationsLog10 + Math.log10(singleReflectionTGates);
  const totalTDepthLog10 = groverIterationsLog10 + Math.log10(singleReflectionTDepth);

  const evapTimeSteps = Math.pow(horizonN, 3);
  const evapTimeLog10 = 3 * Math.log10(horizonN);
  const ratioLog10 = totalTDepthLog10 - evapTimeLog10;

  return {
    horizonN,
    deltaSGen,
    singleForwardTGates,
    singleReflectionTGates,
    singleForwardTDepth,
    singleReflectionTDepth,
    groverIterationsLog10,
    groverIterations: fromLog10(groverIterationsLog10),
    totalTGatesFirewall: fromLog10(totalTGatesLog10),
    totalTDepthFirewall: fromLog10(totalTDepthLog10),
    evapTimeSteps,
    evapTimeSci: fromLog10(evapTimeLog10),
    censorshipRatio: fromLog10(ratioLog10),
    isCensored: ratioLog10 > 0,
  };
}
