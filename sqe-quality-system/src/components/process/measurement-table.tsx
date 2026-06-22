'use client';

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

interface MeasurementTableProps {
  measurements: Measurement[];
  showAll: boolean;
}

function fmt(v: number | null): string {
  if (v === null || v === undefined) return '—';
  return Number.isInteger(v) ? String(v) : v.toFixed(4);
}

function CpBadge({ status }: { status: 'V' | 'O' | 'R' | null }) {
  if (!status) return <span className="text-industrial-300 text-xs">—</span>;
  const cfg = {
    V: { label: 'V 合格', cls: 'badge-v' },
    O: { label: 'O 让步', cls: 'badge-o' },
    R: { label: 'R 拒收', cls: 'badge-r' },
  }[status];
  return <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-2xs font-bold uppercase tracking-wider ${cfg.cls}`}>{cfg.label}</span>;
}

export default function MeasurementTable({ measurements, showAll }: MeasurementTableProps) {
  if (measurements.length === 0) {
    return (
      <div className="p-12 text-center text-xs text-industrial-400">
        {showAll ? '无测量数据' : '无异常项 — 所有测量点均为 V（合格）'}
      </div>
    );
  }

  return (
    <div className="overflow-auto max-h-[70vh] scrollbar-thin">
      <table className="w-full text-xs">
        <thead className="sticky top-0 z-10 bg-industrial-50">
          <tr className="border-b border-industrial-200">
            <th className="text-left px-2 py-1.5 text-2xs font-semibold text-industrial-500 uppercase">#</th>
            <th className="text-left px-2 py-1.5 text-2xs font-semibold text-industrial-500 uppercase">编码</th>
            <th className="text-right px-2 py-1.5 text-2xs font-semibold text-industrial-500 uppercase">目标值</th>
            <th className="text-right px-2 py-1.5 text-2xs font-semibold text-industrial-500 uppercase">上公差</th>
            <th className="text-right px-2 py-1.5 text-2xs font-semibold text-industrial-500 uppercase">下公差</th>
            <th className="text-right px-2 py-1.5 text-2xs font-semibold text-industrial-500 uppercase">#1</th>
            <th className="text-right px-2 py-1.5 text-2xs font-semibold text-industrial-500 uppercase">#2</th>
            <th className="text-right px-2 py-1.5 text-2xs font-semibold text-industrial-500 uppercase">#3</th>
            <th className="text-right px-2 py-1.5 text-2xs font-semibold text-industrial-500 uppercase">#4</th>
            <th className="text-right px-2 py-1.5 text-2xs font-semibold text-industrial-500 uppercase">散差</th>
            <th className="text-right px-2 py-1.5 text-2xs font-semibold text-industrial-500 uppercase">均值</th>
            <th className="text-right px-2 py-1.5 text-2xs font-semibold text-industrial-500 uppercase">ICM D</th>
            <th className="text-right px-2 py-1.5 text-2xs font-semibold text-industrial-500 uppercase">ICM C</th>
            <th className="text-right px-2 py-1.5 text-2xs font-semibold text-industrial-500 uppercase">ICM G</th>
            <th className="text-center px-2 py-1.5 text-2xs font-semibold text-industrial-500 uppercase w-16">CP</th>
            <th className="text-right px-2 py-1.5 text-2xs font-semibold text-industrial-500 uppercase">IQV G</th>
          </tr>
        </thead>
        <tbody>
          {measurements.map((m, i) => {
            const isR = m.cpStatus === 'R';
            const isO = m.cpStatus === 'O';
            return (
              <tr key={m.id} className={`border-b border-industrial-50 hover:bg-blue-50/30 ${isR ? 'bg-red-50/30' : isO ? 'bg-amber-50/20' : ''}`}>
                <td className="px-2 py-1.5 text-industrial-400 font-mono">{i + 1}</td>
                <td className="px-2 py-1.5 text-industrial-700 font-mono whitespace-nowrap">{m.measurementCode}</td>
                <td className="px-2 py-1.5 text-industrial-600 text-right font-mono tabular-nums">{fmt(m.targetValue)}</td>
                <td className="px-2 py-1.5 text-industrial-500 text-right font-mono tabular-nums">{fmt(m.upperTol)}</td>
                <td className="px-2 py-1.5 text-industrial-500 text-right font-mono tabular-nums">{fmt(m.lowerTol)}</td>
                <td className="px-2 py-1.5 text-right font-mono tabular-nums">{fmt(m.value1)}</td>
                <td className="px-2 py-1.5 text-right font-mono tabular-nums">{fmt(m.value2)}</td>
                <td className="px-2 py-1.5 text-right font-mono tabular-nums">{fmt(m.value3)}</td>
                <td className="px-2 py-1.5 text-right font-mono tabular-nums">{fmt(m.value4)}</td>
                <td className="px-2 py-1.5 text-right font-mono tabular-nums font-semibold text-industrial-700">{fmt(m.rangeValue)}</td>
                <td className="px-2 py-1.5 text-right font-mono tabular-nums font-semibold text-industrial-700">{fmt(m.avgValue)}</td>
                <td className={`px-2 py-1.5 text-right font-mono tabular-nums ${m.icmD !== null && m.icmD < 0 ? 'text-red-600 font-semibold' : 'text-industrial-600'}`}>{fmt(m.icmD)}</td>
                <td className={`px-2 py-1.5 text-right font-mono tabular-nums ${m.icmC !== null && m.icmC < 0 ? 'text-red-600 font-semibold' : 'text-industrial-600'}`}>{fmt(m.icmC)}</td>
                <td className={`px-2 py-1.5 text-right font-mono tabular-nums ${m.icmG !== null && m.icmG < 0 ? 'text-red-600 font-semibold' : 'text-industrial-600'}`}>{fmt(m.icmG)}</td>
                <td className="px-2 py-1.5 text-center"><CpBadge status={m.cpStatus} /></td>
                <td className="px-2 py-1.5 text-right font-mono tabular-nums text-industrial-600">{fmt(m.iqvTotalG)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
