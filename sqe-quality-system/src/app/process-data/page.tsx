import Link from 'next/link';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

interface PageProps {
  searchParams: { supplierId?: string };
}

export default async function ProcessDataListPage({ searchParams }: PageProps) {
  const supplierId = searchParams.supplierId
    ? parseInt(searchParams.supplierId, 10)
    : undefined;

  const where: any = {};
  if (supplierId) where.supplierId = supplierId;

  const [inspections, suppliers] = await Promise.all([
    prisma.processInspection.findMany({
      where,
      include: {
        supplier: { select: { id: true, name: true } },
        _count: { select: { measurements: true } },
      },
      orderBy: { inspectionDate: 'desc' },
    }),
    prisma.supplier.findMany({
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    }),
  ]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-industrial-800">过程检验数据</h1>
        <p className="text-sm text-industrial-500 mt-0.5">88卡 测量明细查询与追溯</p>
      </div>

      {/* Supplier filter */}
      <form method="GET" action="/process-data" className="flex items-center gap-3">
        <select
          name="supplierId"
          defaultValue={searchParams.supplierId ?? ''}
          className="px-3 py-2 text-sm border border-industrial-200 rounded-lg bg-white text-industrial-700
                     focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition-colors"
        >
          <option value="">全部供应商</option>
          {suppliers.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <button type="submit" className="px-3 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors">
          筛选
        </button>
        {supplierId && (
          <a href="/process-data" className="text-xs text-blue-600 hover:text-blue-700 font-medium">
            清除筛选
          </a>
        )}
      </form>

      {/* Table */}
      {inspections.length === 0 ? (
        <div className="bg-white rounded-lg border border-industrial-200 p-12 text-center">
          <svg className="w-10 h-10 mx-auto text-industrial-300 mb-3" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          </svg>
          <p className="text-sm text-industrial-500">暂无过程检验数据</p>
        </div>
      ) : (
        <div className="bg-white rounded-lg border border-industrial-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-industrial-50 border-b border-industrial-200">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-industrial-500 uppercase tracking-wide">
                    #
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-industrial-500 uppercase tracking-wide">
                    供应商
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-industrial-500 uppercase tracking-wide">
                    零件名称
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-industrial-500 uppercase tracking-wide">
                    项目阶段
                  </th>
                  <th className="text-center px-4 py-3 text-xs font-semibold text-industrial-500 uppercase tracking-wide">
                    检验日期
                  </th>
                  <th className="text-center px-4 py-3 text-xs font-semibold text-industrial-500 uppercase tracking-wide">
                    绿率
                  </th>
                  <th className="text-center px-4 py-3 text-xs font-semibold text-industrial-500 uppercase tracking-wide">
                    红率
                  </th>
                  <th className="text-center px-4 py-3 text-xs font-semibold text-industrial-500 uppercase tracking-wide">
                    测量数
                  </th>
                  <th className="text-center px-4 py-3 text-xs font-semibold text-industrial-500 uppercase tracking-wide">
                    操作
                  </th>
                </tr>
              </thead>
              <tbody>
                {inspections.map((insp, i) => (
                  <tr
                    key={insp.id}
                    className={`border-b border-industrial-50 transition-colors hover:bg-blue-50/40 ${
                      i % 2 === 0 ? 'bg-white' : 'bg-industrial-50/30'
                    }`}
                  >
                    <td className="px-4 py-2.5 text-xs text-industrial-400 font-mono">{insp.id}</td>
                    <td className="px-4 py-2.5 text-xs text-industrial-700">{insp.supplier.name}</td>
                    <td className="px-4 py-2.5 text-industrial-800 font-medium max-w-[200px] truncate" title={insp.partName}>
                      {insp.partName}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-industrial-600">{insp.projectPhase}</td>
                    <td className="px-4 py-2.5 text-xs text-industrial-600 text-center tabular-nums">
                      {insp.inspectionDate.toISOString().slice(0, 10)}
                    </td>
                    <td className="px-4 py-2.5 text-center">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold ${
                        (insp.greenRate ? Number(insp.greenRate) : 0) >= 90
                          ? 'bg-emerald-100 text-emerald-700'
                          : (insp.greenRate ? Number(insp.greenRate) : 0) >= 70
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-red-100 text-red-700'
                      }`}>
                        {insp.greenRate ? `${Number(insp.greenRate)}%` : '—'}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-center">
                      <span className={`text-xs font-bold ${
                        (insp.redRate ? Number(insp.redRate) : 0) > 10
                          ? 'text-red-600'
                          : (insp.redRate ? Number(insp.redRate) : 0) > 0
                            ? 'text-amber-600'
                            : 'text-emerald-600'
                      }`}>
                        {insp.redRate ? `${Number(insp.redRate)}%` : '—'}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-xs text-industrial-500 text-center font-mono tabular-nums">
                      {insp._count.measurements}
                    </td>
                    <td className="px-4 py-2.5 text-center">
                      <Link
                        href={`/process-data/${insp.id}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 transition-colors"
                      >
                        查看明细
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                        </svg>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-4 py-2 border-t border-industrial-100 bg-industrial-50/50 text-xs text-industrial-400">
            共 {inspections.length} 条检验记录
          </div>
        </div>
      )}
    </div>
  );
}
