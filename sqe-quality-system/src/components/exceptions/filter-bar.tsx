'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback } from 'react';

const STATUS_OPTIONS = [
  { value: '', label: '全部状态' },
  { value: 'pending', label: '待处理' },
  { value: 'in_progress', label: '处理中' },
  { value: 'concession', label: '让步接收' },
  { value: 'closed', label: '已闭环' },
];

interface FilterBarProps {
  suppliers: { id: number; name: string }[];
  currentStatus: string;
  currentSupplierId: string;
}

export default function FilterBar({
  suppliers,
  currentStatus,
  currentSupplierId,
}: FilterBarProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const updateParam = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value) {
        params.set(key, value);
      } else {
        params.delete(key);
      }
      router.push(`/exceptions?${params.toString()}`);
    },
    [router, searchParams],
  );

  return (
    <div className="flex items-center gap-3">
      {/* Status filter */}
      <select
        value={currentStatus}
        onChange={(e) => updateParam('status', e.target.value)}
        className="px-3 py-2 text-sm border border-industrial-200 rounded-lg bg-white text-industrial-700
                   focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400
                   transition-colors cursor-pointer"
      >
        {STATUS_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>

      {/* Supplier filter */}
      <select
        value={currentSupplierId}
        onChange={(e) => updateParam('supplierId', e.target.value)}
        className="px-3 py-2 text-sm border border-industrial-200 rounded-lg bg-white text-industrial-700
                   focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400
                   transition-colors cursor-pointer min-w-[160px]"
      >
        <option value="">全部供应商</option>
        {suppliers.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
          </option>
        ))}
      </select>

      {/* Active filter count */}
      {(currentStatus || currentSupplierId) && (
        <button
          onClick={() => router.push('/exceptions')}
          className="text-xs text-blue-600 hover:text-blue-700 font-medium transition-colors"
        >
          清除筛选
        </button>
      )}
    </div>
  );
}
