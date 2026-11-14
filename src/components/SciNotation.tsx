import React from 'react';
import { SciNumber } from '../lib/sha256QuantumModel';

interface SciNotationProps {
  value: SciNumber;
  className?: string;
}

export const SciNotation: React.FC<SciNotationProps> = ({ value, className = '' }) => {
  return (
    <span className={`font-mono tabular-nums ${className}`}>
      {value.mantissa.toFixed(2)} &times; 10<sup className="text-[0.68em] font-semibold">{value.exponent}</sup>
    </span>
  );
};
