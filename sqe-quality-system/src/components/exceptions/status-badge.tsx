const STATUS_CONFIG: Record<string, { label: string; className: string }> = {
  pending: {
    label: '待处理',
    className: 'bg-amber-100 text-amber-700 border border-amber-200',
  },
  in_progress: {
    label: '处理中',
    className: 'bg-blue-100 text-blue-700 border border-blue-200',
  },
  concession: {
    label: '让步接收',
    className: 'bg-purple-100 text-purple-700 border border-purple-200',
  },
  closed: {
    label: '已闭环',
    className: 'bg-emerald-100 text-emerald-700 border border-emerald-200',
  },
};

export function getStatusLabel(status: string): string {
  return STATUS_CONFIG[status]?.label ?? status;
}

export default function StatusBadge({ status }: { status: string }) {
  const config = STATUS_CONFIG[status] ?? {
    label: status,
    className: 'bg-industrial-100 text-industrial-600 border border-industrial-200',
  };

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-2xs font-semibold uppercase tracking-wider ${config.className}`}
    >
      {config.label}
    </span>
  );
}
