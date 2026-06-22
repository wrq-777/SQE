import { prisma } from '@/lib/prisma';
import StatsCards from '@/components/dashboard/stats-cards';
import ExceptionPie from '@/components/dashboard/exception-pie';
import Top5Bar from '@/components/dashboard/top5-bar';
import SupplierScorecard from '@/components/dashboard/supplier-scorecard';
import UploadButton from '@/components/upload/upload-button';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  // ── KPI 聚合 ──
  const [totalAnomalies, pendingCount, todayNew, closedCount] = await Promise.all([
    prisma.qualityException.count(),
    prisma.qualityException.count({ where: { status: 'pending' } }),
    prisma.qualityException.count({
      where: {
        createdAt: { gte: new Date(new Date().setHours(0, 0, 0, 0)) },
      },
    }),
    prisma.qualityException.count({ where: { status: 'closed' } }),
  ]);

  const closureRate =
    totalAnomalies > 0
      ? Math.round((closedCount / totalAnomalies) * 100)
      : 0;

  // ── 异常状态分布（饼图数据） ──
  const statusDistribution = await prisma.qualityException.groupBy({
    by: ['status'],
    _count: { status: true },
  });

  const pieData = statusDistribution.map((g) => ({
    name: g.status,
    value: g._count.status,
  }));

  // ── 供应商异常 Top 5（柱状图数据） ──
  const supplierExceptionCounts = await prisma.qualityException.groupBy({
    by: ['supplierId'],
    _count: { supplierId: true },
    orderBy: { _count: { supplierId: 'desc' } },
    take: 5,
  });

  const supplierIds = supplierExceptionCounts.map((s) => s.supplierId);
  const suppliers = await prisma.supplier.findMany({
    where: { id: { in: supplierIds } },
    select: { id: true, name: true },
  });
  const supplierMap = new Map(suppliers.map((s) => [s.id, s.name]));

  const barData = supplierExceptionCounts.map((s) => ({
    name: supplierMap.get(s.supplierId) ?? `ID:${s.supplierId}`,
    count: s._count.supplierId,
  }));

  // ── 供应商过程评分（基于 process_inspection 汇总） ──
  const inspections = await prisma.processInspection.findMany({
    include: {
      supplier: { select: { id: true, name: true } },
      measurements: {
        select: { cpStatus: true },
      },
    },
  });

  // 按供应商聚合
  const supplierAgg = new Map<
    number,
    { name: string; totalGreenRate: number; totalInspections: number; totalMeas: number; vCount: number }
  >();

  for (const insp of inspections) {
    const agg = supplierAgg.get(insp.supplier.id) ?? {
      name: insp.supplier.name,
      totalGreenRate: 0,
      totalInspections: 0,
      totalMeas: 0,
      vCount: 0,
    };
    agg.totalGreenRate += insp.greenRate ? Number(insp.greenRate) : 0;
    agg.totalInspections += 1;
    agg.totalMeas += insp.measurements.length;
    agg.vCount += insp.measurements.filter((m) => m.cpStatus === 'V').length;
    supplierAgg.set(insp.supplier.id, agg);
  }

  const scorecardData = Array.from(supplierAgg.entries())
    .map(([id, agg]) => ({
      id,
      name: agg.name,
      avgGreenRate: agg.totalInspections > 0 ? Math.round(agg.totalGreenRate / agg.totalInspections) : 0,
      cpVRate: agg.totalMeas > 0 ? Math.round((agg.vCount / agg.totalMeas) * 100) : 0,
      compositeScore:
        agg.totalInspections > 0 && agg.totalMeas > 0
          ? Math.round(
              (agg.totalGreenRate / agg.totalInspections) * 0.5 +
                (agg.vCount / agg.totalMeas) * 100 * 0.5,
            )
          : 0,
    }))
    .sort((a, b) => b.compositeScore - a.compositeScore);

  return (
    <div className="space-y-5">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-industrial-800">仪表盘</h1>
          <p className="text-sm text-industrial-500 mt-0.5">供应商质量全景概览</p>
        </div>
        <UploadButton />
      </div>

      {/* KPI Cards */}
      <StatsCards
        totalAnomalies={totalAnomalies}
        pendingCount={pendingCount}
        todayNew={todayNew}
        closureRate={closureRate}
      />

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <ExceptionPie data={pieData} />
        <Top5Bar data={barData} />
      </div>

      {/* Supplier Scorecard */}
      <SupplierScorecard data={scorecardData} />
    </div>
  );
}
