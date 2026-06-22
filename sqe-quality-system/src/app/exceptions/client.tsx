'use client';

import { useState, useMemo } from 'react';
import FilterBar from '@/components/exceptions/filter-bar';
import ExceptionTable from '@/components/exceptions/exception-table';
import ExceptionDrawer from '@/components/exceptions/exception-drawer';
import QualityReportTemplate from '@/components/exceptions/quality-report-template';
import useExportPdf from '@/hooks/useExportPdf';
import type { ExceptionRow } from '@/components/exceptions/exception-table';

interface ExceptionListClientProps {
  rows: ExceptionRow[];
  suppliers: { id: number; name: string }[];
  currentStatus: string;
  currentSupplierId: string;
}

export default function ExceptionListClient({
  rows,
  suppliers,
  currentStatus,
  currentSupplierId,
}: ExceptionListClientProps) {
  const [selected, setSelected] = useState<ExceptionRow | null>(null);
  const { exporting, progress, progressText, error, exportPdf } = useExportPdf();

  // 构建筛选条件描述（供报表标题使用）
  const filterDesc = useMemo(() => {
    const parts: string[] = [];
    if (currentStatus) {
      const label =
        { pending: '待处理', in_progress: '处理中', concession: '让步接收', closed: '已闭环' }[
          currentStatus
        ] ?? currentStatus;
      parts.push(`状态：${label}`);
    }
    if (currentSupplierId) {
      const s = suppliers.find((x) => x.id === parseInt(currentSupplierId, 10));
      if (s) parts.push(`供应商：${s.name}`);
    }
    return parts.join(' · ');
  }, [currentStatus, currentSupplierId, suppliers]);

  return (
    <>
      {/* 工具栏：筛选 + 导出 */}
      <div className="flex items-center justify-between">
        <FilterBar
          suppliers={suppliers}
          currentStatus={currentStatus}
          currentSupplierId={currentSupplierId}
        />

        {/* 导出 PDF 按钮 */}
        <button
          onClick={exportPdf}
          disabled={exporting || rows.length === 0}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold
                     transition-all duration-200 shadow-sm
                     ${
                       exporting
                         ? 'bg-industrial-200 text-industrial-400 cursor-not-allowed'
                         : rows.length === 0
                           ? 'bg-industrial-100 text-industrial-400 cursor-not-allowed'
                           : 'bg-red-600 text-white hover:bg-red-700 active:scale-95'
                     }`}
        >
          {exporting ? (
            <>
              <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              <span>{progressText}</span>
            </>
          ) : (
            <>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <span>导出 PDF</span>
            </>
          )}
        </button>
      </div>

      {/* 导出错误提示 */}
      {error && (
        <div className="px-4 py-2.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700 flex items-center gap-2">
          <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          {error}
        </div>
      )}

      {/* 导出进度条（导出中显示） */}
      {exporting && (
        <div className="px-4 py-2.5 rounded-lg bg-blue-50 border border-blue-200">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-medium text-blue-700">{progressText}</span>
            <span className="text-xs font-mono text-blue-600">{progress}%</span>
          </div>
          <div className="w-full h-1.5 bg-blue-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-600 rounded-full transition-all duration-300 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {/* 异常列表 */}
      <ExceptionTable rows={rows} onSelect={setSelected} />

      {/* 详情抽屉 */}
      <ExceptionDrawer
        row={selected}
        onClose={() => setSelected(null)}
        activeApproval={selected?.activeApproval ?? null}
      />

      {/* ═══════════════════════════════════════════════════════════
          屏幕外隐藏容器 — PDF 导出模板
          仅在数据存在时渲染（rows.length > 0），
          否则导出按钮已置灰，无需浪费 DOM 资源。
          ═══════════════════════════════════════════════════════ */}
      {rows.length > 0 && (
        <QualityReportTemplate
          rows={rows}
          filterDesc={filterDesc}
        />
      )}
    </>
  );
}
