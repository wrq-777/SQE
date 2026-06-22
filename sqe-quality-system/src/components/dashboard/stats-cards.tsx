interface StatsCardsProps {
  totalAnomalies: number;
  pendingCount: number;
  todayNew: number;
  closureRate: number;
}

const CARD_DEFS = [
  {
    key: 'total',
    label: '异常总数',
    valueKey: 'totalAnomalies' as const,
    color: 'text-industrial-800',
    bg: 'bg-white',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
      </svg>
    ),
  },
  {
    key: 'pending',
    label: '待处理',
    valueKey: 'pendingCount' as const,
    color: 'text-amber-600',
    bg: 'bg-amber-50 border border-amber-100',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
  {
    key: 'today',
    label: '今日新增',
    valueKey: 'todayNew' as const,
    color: 'text-blue-600',
    bg: 'bg-blue-50 border border-blue-100',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6l4 2m6-2a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
  {
    key: 'rate',
    label: '闭环率',
    valueKey: 'closureRate' as const,
    color: 'text-emerald-600',
    bg: 'bg-emerald-50 border border-emerald-100',
    suffix: '%',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
];

export default function StatsCards(props: StatsCardsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {CARD_DEFS.map((card) => (
        <div
          key={card.key}
          className={`${card.bg} rounded-lg p-4 shadow-sm transition-shadow hover:shadow-md`}
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-industrial-500">{card.label}</span>
            <span className={card.color}>{card.icon}</span>
          </div>
          <p className={`mt-2 text-3xl font-bold tracking-tight ${card.color}`}>
            {props[card.valueKey]}
            {card.suffix ?? ''}
          </p>
        </div>
      ))}
    </div>
  );
}
