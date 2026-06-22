'use client';

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';

const STATUS_LABELS: Record<string, string> = {
  pending: '待处理',
  in_progress: '处理中',
  concession: '让步接收',
  closed: '已闭环',
};

const STATUS_COLORS: Record<string, string> = {
  pending: '#f59e0b',
  in_progress: '#3b82f6',
  concession: '#8b5cf6',
  closed: '#10b981',
};

interface PieSlice {
  name: string;
  value: number;
}

export default function ExceptionPie({ data }: { data: PieSlice[] }) {
  const enriched = data.map((d) => ({
    ...d,
    label: STATUS_LABELS[d.name] || d.name,
    color: STATUS_COLORS[d.name] || '#9ca3af',
  }));

  return (
    <div className="bg-white rounded-lg p-4 shadow-sm border border-industrial-200">
      <h3 className="text-sm font-semibold text-industrial-700 mb-3">异常状态分布</h3>
      {enriched.length === 0 ? (
        <div className="flex items-center justify-center h-64 text-sm text-industrial-400">
          暂无异常数据
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={260}>
          <PieChart>
            <Pie
              data={enriched}
              cx="50%"
              cy="50%"
              innerRadius={55}
              outerRadius={90}
              paddingAngle={3}
              dataKey="value"
              nameKey="label"
            >
              {enriched.map((entry, i) => (
                <Cell key={i} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                fontSize: '0.8rem',
                borderRadius: '6px',
                border: '1px solid #e2e4e8',
              }}
              formatter={(value) => [`${value} 条`, '数量']}
            />
            <Legend
              iconType="circle"
              iconSize={8}
              formatter={(value: string) => (
                <span className="text-xs text-industrial-600">{value}</span>
              )}
            />
          </PieChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
