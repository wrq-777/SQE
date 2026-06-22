'use client';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';

interface BarSlice {
  name: string;
  count: number;
}

export default function Top5Bar({ data }: { data: BarSlice[] }) {
  return (
    <div className="bg-white rounded-lg p-4 shadow-sm border border-industrial-200">
      <h3 className="text-sm font-semibold text-industrial-700 mb-3">供应商异常 Top 5</h3>
      {data.length === 0 ? (
        <div className="flex items-center justify-center h-64 text-sm text-industrial-400">
          暂无异常数据
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={data} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e4e8" vertical={false} />
            <XAxis
              dataKey="name"
              tick={{ fontSize: 12, fill: '#6b7280' }}
              axisLine={{ stroke: '#e2e4e8' }}
              tickLine={false}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fontSize: 12, fill: '#6b7280' }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              contentStyle={{
                fontSize: '0.8rem',
                borderRadius: '6px',
                border: '1px solid #e2e4e8',
              }}
              formatter={(value) => [`${value} 条`, '异常数']}
            />
            <Bar
              dataKey="count"
              fill="#2563eb"
              radius={[4, 4, 0, 0]}
              maxBarSize={48}
            />
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
