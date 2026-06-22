'use client';

import { useState } from 'react';
import MeasurementTable from '@/components/process/measurement-table';

interface Measurement {
  id: number;
  measurementCode: string;
  targetValue: number | null;
  upperTol: number | null;
  lowerTol: number | null;
  value1: number | null;
  value2: number | null;
  value3: number | null;
  value4: number | null;
  rangeValue: number | null;
  avgValue: number | null;
  icmD: number | null;
  icmC: number | null;
  icmG: number | null;
  cpStatus: 'V' | 'O' | 'R' | null;
  iqvTotalG: number | null;
}

interface MeasurementTableWrapperProps {
  measurements: Measurement[];
  vCount: number;
  oCount: number;
  rCount: number;
}

export default function MeasurementTableWrapper({
  measurements,
  vCount,
  oCount,
  rCount,
}: MeasurementTableWrapperProps) {
  const [showAll, setShowAll] = useState(false);

  const filtered = showAll
    ? measurements
    : measurements.filter((m) => m.cpStatus === 'R' || m.cpStatus === 'O');

  const totalAnomalies = rCount + oCount;

  return (
    <div className="bg-white rounded-lg border border-industrial-200 overflow-hidden">
      {/* Header with toggle */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-industrial-100 bg-industrial-50/50">
        <div className="flex items-center gap-4">
          <h3 className="text-sm font-semibold text-industrial-700">
            测量明细
            {!showAll && (
              <span className="ml-2 text-xs font-normal text-industrial-400">
                （仅显示异常项）
              </span>
            )}
          </h3>
          {/* Stats pills */}
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-2xs font-bold bg-red-100 text-red-700">
              R 拒收 {rCount}
            </span>
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-2xs font-bold bg-amber-100 text-amber-700">
              O 让步 {oCount}
            </span>
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-2xs font-bold bg-emerald-100 text-emerald-700">
              V 合格 {vCount}
            </span>
          </div>
        </div>

        {/* Toggle switch */}
        <label className="flex items-center gap-2 cursor-pointer select-none">
          <span className="text-xs text-industrial-500">
            {showAll
              ? `显示全部（共 ${measurements.length} 条）`
              : `仅显示异常项（${totalAnomalies} 条）`}
          </span>
          <button
            onClick={() => setShowAll(!showAll)}
            className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-200
                       focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${
                         showAll ? 'bg-blue-600' : 'bg-industrial-300'
                       }`}
            role="switch"
            aria-checked={showAll}
          >
            <span
              className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-sm transition-transform duration-200 ${
                showAll ? 'translate-x-4.5' : 'translate-x-0.5'
              }`}
              style={{ transform: showAll ? 'translateX(18px)' : 'translateX(2px)' }}
            />
          </button>
        </label>
      </div>

      {/* Table body */}
      <MeasurementTable measurements={filtered} showAll={showAll} />
    </div>
  );
}
