interface ScorecardRow {
  id: number;
  name: string;
  avgGreenRate: number;
  cpVRate: number;
  compositeScore: number;
}

export default function SupplierScorecard({ data }: { data: ScorecardRow[] }) {
  return (
    <div className="bg-white rounded-lg shadow-sm border border-industrial-200">
      <div className="px-4 py-3 border-b border-industrial-100">
        <h3 className="text-sm font-semibold text-industrial-700">供应商过程评分卡</h3>
        <p className="text-2xs text-industrial-400 mt-0.5">
          基于绿率 (50%) + CP 达标率 (50%) 的加权综合评分
        </p>
      </div>

      {data.length === 0 ? (
        <div className="flex items-center justify-center h-32 text-sm text-industrial-400">
          暂无过程检验数据
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-industrial-100 bg-industrial-50/50">
                <th className="text-left px-4 py-2.5 text-xs font-semibold text-industrial-500 uppercase tracking-wide">
                  排名
                </th>
                <th className="text-left px-4 py-2.5 text-xs font-semibold text-industrial-500 uppercase tracking-wide">
                  供应商
                </th>
                <th className="text-center px-4 py-2.5 text-xs font-semibold text-industrial-500 uppercase tracking-wide">
                  平均绿率
                </th>
                <th className="text-center px-4 py-2.5 text-xs font-semibold text-industrial-500 uppercase tracking-wide">
                  CP·V 达标率
                </th>
                <th className="text-center px-4 py-2.5 text-xs font-semibold text-industrial-500 uppercase tracking-wide">
                  综合评分
                </th>
              </tr>
            </thead>
            <tbody>
              {data.map((row, i) => (
                <tr
                  key={row.id}
                  className={`border-b border-industrial-50 transition-colors hover:bg-industrial-50/50 ${
                    i === 0 ? 'bg-blue-50/30' : ''
                  }`}
                >
                  <td className="px-4 py-2.5">
                    <span
                      className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold ${
                        i === 0
                          ? 'bg-blue-600 text-white'
                          : i === 1
                            ? 'bg-industrial-300 text-white'
                            : i === 2
                              ? 'bg-amber-600 text-white'
                              : 'text-industrial-500'
                      }`}
                    >
                      {i + 1}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 font-medium text-industrial-800">
                    {row.name}
                  </td>
                  <td className="px-4 py-2.5 text-center">
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-medium ${
                        row.avgGreenRate >= 90
                          ? 'text-emerald-600'
                          : row.avgGreenRate >= 70
                            ? 'text-amber-600'
                            : 'text-red-600'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          row.avgGreenRate >= 90
                            ? 'bg-emerald-500'
                            : row.avgGreenRate >= 70
                              ? 'bg-amber-500'
                              : 'bg-red-500'
                        }`}
                      />
                      {row.avgGreenRate}%
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-center">
                    <span
                      className={`text-xs font-medium ${
                        row.cpVRate >= 95
                          ? 'text-emerald-600'
                          : row.cpVRate >= 80
                            ? 'text-amber-600'
                            : 'text-red-600'
                      }`}
                    >
                      {row.cpVRate}%
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-center">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold ${
                        row.compositeScore >= 85
                          ? 'bg-emerald-100 text-emerald-700'
                          : row.compositeScore >= 65
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {row.compositeScore}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
