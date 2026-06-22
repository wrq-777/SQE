import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { notFound } from 'next/navigation';
import MeasurementTableWrapper from './client';

export const dynamic = 'force-dynamic';

interface PageProps {
  params: { id: string };
}

export default async function ProcessDataDetailPage({ params }: PageProps) {
  const id = parseInt(params.id, 10);

  const inspection = await prisma.processInspection.findUnique({
    where: { id },
    include: {
      supplier: { select: { id: true, name: true } },
      measurements: {
        orderBy: { id: 'asc' },
      },
    },
  });

  if (!inspection) {
    notFound();
  }

  const measurements = inspection.measurements.map((m) => ({
    id: m.id,
    measurementCode: m.measurementCode,
    targetValue: m.targetValue ? Number(m.targetValue) : null,
    upperTol: m.upperTol ? Number(m.upperTol) : null,
    lowerTol: m.lowerTol ? Number(m.lowerTol) : null,
    value1: m.value1 ? Number(m.value1) : null,
    value2: m.value2 ? Number(m.value2) : null,
    value3: m.value3 ? Number(m.value3) : null,
    value4: m.value4 ? Number(m.value4) : null,
    rangeValue: m.rangeValue ? Number(m.rangeValue) : null,
    avgValue: m.avgValue ? Number(m.avgValue) : null,
    icmD: m.icmD ? Number(m.icmD) : null,
    icmC: m.icmC ? Number(m.icmC) : null,
    icmG: m.icmG ? Number(m.icmG) : null,
    cpStatus: m.cpStatus as 'V' | 'O' | 'R' | null,
    iqvTotalG: m.iqvTotalG ? Number(m.iqvTotalG) : null,
  }));

  const vCount = measurements.filter((m) => m.cpStatus === 'V').length;
  const oCount = measurements.filter((m) => m.cpStatus === 'O').length;
  const rCount = measurements.filter((m) => m.cpStatus === 'R').length;

  return (
    <div className="space-y-4">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-industrial-400">
        <Link href="/process-data" className="hover:text-industrial-600 transition-colors">
          过程检验数据
        </Link>
        <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
        </svg>
        <span className="text-industrial-700 font-medium">#{id}</span>
      </nav>

      {/* Header card */}
      <div className="bg-white rounded-lg border border-industrial-200 p-5">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          <div>
            <label className="text-2xs font-semibold text-industrial-400 uppercase tracking-wide">供应商</label>
            <p className="text-sm font-medium text-industrial-800 mt-0.5">{inspection.supplier.name}</p>
          </div>
          <div>
            <label className="text-2xs font-semibold text-industrial-400 uppercase tracking-wide">零件名称</label>
            <p className="text-sm font-medium text-industrial-800 mt-0.5 truncate" title={inspection.partName}>
              {inspection.partName}
            </p>
          </div>
          <div>
            <label className="text-2xs font-semibold text-industrial-400 uppercase tracking-wide">项目阶段</label>
            <p className="text-sm text-industrial-700 mt-0.5">{inspection.projectPhase}</p>
          </div>
          <div>
            <label className="text-2xs font-semibold text-industrial-400 uppercase tracking-wide">检验日期</label>
            <p className="text-sm text-industrial-700 mt-0.5 font-mono tabular-nums">
              {inspection.inspectionDate.toISOString().slice(0, 10)}
            </p>
          </div>
          <div>
            <label className="text-2xs font-semibold text-industrial-400 uppercase tracking-wide">绿率</label>
            <p className="text-sm font-bold mt-0.5">
              <span className={`${
                (inspection.greenRate ? Number(inspection.greenRate) : 0) >= 90
                  ? 'text-emerald-600'
                  : 'text-amber-600'
              }`}>
                {inspection.greenRate ? `${Number(inspection.greenRate)}%` : '—'}
              </span>
            </p>
          </div>
          <div>
            <label className="text-2xs font-semibold text-industrial-400 uppercase tracking-wide">红率</label>
            <p className="text-sm font-bold mt-0.5">
              <span className={`${
                (inspection.redRate ? Number(inspection.redRate) : 0) > 10
                  ? 'text-red-600'
                  : 'text-emerald-600'
              }`}>
                {inspection.redRate ? `${Number(inspection.redRate)}%` : '—'}
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* Measurement table */}
      <MeasurementTableWrapper
        measurements={measurements}
        vCount={vCount}
        oCount={oCount}
        rCount={rCount}
      />
    </div>
  );
}
