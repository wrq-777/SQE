'use client';

import StatusBadge from './status-badge';
import type { ApprovalStepInfo } from '@/components/approvals/approval-steps';

export interface ExceptionRow {
  id: number;
  partName: string;
  partCode: string;
  supplierName: string;
  status: string;
  responsibleSqe: string | null;
  measureItem: string | null;
  tolerance: string | null;
  fourPiecesRange: number | null;
  fourPiecesAvg: number | null;
  rootCause: string | null;
  solution: string | null;
  lessonLearned: string | null;
  createdAt: string;
  activeApproval?: {
    id: number;
    targetStatus: string;
    status: string;
    steps: ApprovalStepInfo[];
  } | null;
}

interface ExceptionTableProps {
  rows: ExceptionRow[];
  onSelect: (row: ExceptionRow) => void;
}

export default function ExceptionTable({ rows, onSelect }: ExceptionTableProps) {
  if (rows.length === 0) {
    return (
      <div className="bg-white rounded-lg border border-industrial-200 p-12 text-center">
        <svg className="w-10 h-10 mx-auto text-industrial-300 mb-3" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
        <p className="text-sm text-industrial-500">暂无匹配的异常记录</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg border border-industrial-200 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-industrial-50 border-b border-industrial-200">
              <th className="text-left px-4 py-3 text-xs font-semibold text-industrial-500 uppercase tracking-wide w-12">
                #
              </th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-industrial-500 uppercase tracking-wide">
                零件名称
              </th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-industrial-500 uppercase tracking-wide">
                零件号
              </th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-industrial-500 uppercase tracking-wide">
                供应商
              </th>
              <th className="text-center px-4 py-3 text-xs font-semibold text-industrial-500 uppercase tracking-wide">
                状态
              </th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-industrial-500 uppercase tracking-wide">
                责任 SQE
              </th>
              <th className="text-right px-4 py-3 text-xs font-semibold text-industrial-500 uppercase tracking-wide">
                创建日期
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr
                key={row.id}
                onClick={() => onSelect(row)}
                className={`border-b border-industrial-50 transition-colors hover:bg-blue-50/40 cursor-pointer ${
                  i % 2 === 0 ? 'bg-white' : 'bg-industrial-50/30'
                }`}
              >
                <td className="px-4 py-2.5 text-xs text-industrial-400 font-mono">
                  {row.id}
                </td>
                <td className="px-4 py-2.5 text-industrial-800 font-medium max-w-[200px] truncate" title={row.partName}>
                  {row.partName}
                </td>
                <td className="px-4 py-2.5 text-xs text-industrial-500 font-mono max-w-[140px] truncate" title={row.partCode}>
                  {row.partCode}
                </td>
                <td className="px-4 py-2.5 text-industrial-700 text-xs">
                  {row.supplierName}
                </td>
                <td className="px-4 py-2.5 text-center">
                  <div className="flex items-center justify-center gap-1.5">
                    <StatusBadge status={row.status} />
                    {row.activeApproval && (
                      <span
                        className="inline-flex items-center px-1.5 py-0.5 rounded-full text-2xs font-semibold bg-amber-100 text-amber-700 border border-amber-200"
                        title="审批进行中"
                      >
                        审批中
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-4 py-2.5 text-xs text-industrial-500">
                  {row.responsibleSqe ?? '—'}
                </td>
                <td className="px-4 py-2.5 text-xs text-industrial-400 text-right tabular-nums">
                  {row.createdAt}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="px-4 py-2 border-t border-industrial-100 bg-industrial-50/50 text-xs text-industrial-400">
        共 {rows.length} 条记录 · 点击行查看详情
      </div>
    </div>
  );
}
