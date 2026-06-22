'use client';

import { useState } from 'react';
import { decideStep } from '@/app/actions/approval-actions';
import { getRoleLabel, getRecipientLabel } from '@/lib/approval-utils';
import ApprovalSteps from '@/components/approvals/approval-steps';
import type { ApprovalStepInfo } from '@/components/approvals/approval-steps';

// ── 类型 ──

interface ApprovalRequestData {
  id: number;
  exceptionId: number;
  targetStatus: string;
  status: string;
  exception: {
    id: number;
    partName: string;
    partCode: string;
    supplier: { id: number; name: string };
    measureItem: string | null;
    tolerance: string | null;
    fourPiecesRange: number | null;
    fourPiecesAvg: number | null;
    rootCause: string | null;
    solution: string | null;
    status: string;
  };
  steps: ApprovalStepInfo[];
  createdAt: string;
}

interface NotificationData {
  id: number;
  exceptionId: number;
  recipient: string;
  message: string;
  read: boolean;
  createdAt: string;
  exception: {
    id: number;
    partName: string;
    partCode: string;
  };
}

interface ApprovalsClientProps {
  requests: ApprovalRequestData[];
  notifications: NotificationData[];
}

// ── 标签 ──

const TARGET_STATUS_LABEL: Record<string, string> = {
  concession: '让步接收',
  closed: '已闭环',
};

const REQUEST_STATUS_CONFIG: Record<string, { label: string; className: string }> = {
  pending: { label: '审批中', className: 'bg-amber-100 text-amber-700 border-amber-200' },
  approved: { label: '已通过', className: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
  rejected: { label: '已拒绝', className: 'bg-red-100 text-red-700 border-red-200' },
};

// ── 组件 ──

export default function ApprovalsClient({ requests, notifications }: ApprovalsClientProps) {
  const [deciding, setDeciding] = useState<Record<number, boolean>>({});
  const [comments, setComments] = useState<Record<number, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [localDecisions, setLocalDecisions] = useState<Record<number, string>>({});
  // Track rejected status locally so the UI can hide action buttons
  const [rejectedIds, setRejectedIds] = useState<Set<number>>(new Set());

  const handleDecide = async (stepId: number, requestId: number, decision: 'approved' | 'rejected') => {
    setDeciding((prev) => ({ ...prev, [stepId]: true }));
    setErrors({});

    const comment = comments[stepId]?.trim() || null;
    const result = await decideStep(stepId, decision, comment);

    setDeciding((prev) => ({ ...prev, [stepId]: false }));

    if (result.success) {
      setLocalDecisions((prev) => ({ ...prev, [stepId]: decision }));
      if (decision === 'rejected') {
        setRejectedIds((prev) => new Set(prev).add(requestId));
      }
    } else {
      setErrors((prev) => ({ ...prev, [String(stepId)]: result.error || '操作失败' }));
    }
  };

  // ── 分 tab：审批请求 | 通知 ──
  return (
    <div className="space-y-6">
      {/* ═══════════════════════════════════
          审批请求列表
          ═══════════════════════════════════ */}
      <section>
        <h2 className="text-sm font-semibold text-industrial-700 mb-3 flex items-center gap-2">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
          </svg>
          审批请求
          <span className="text-xs text-industrial-400 font-normal">
            ({requests.length})
          </span>
        </h2>

        {requests.length === 0 ? (
          <div className="bg-white rounded-lg border border-industrial-200 p-10 text-center">
            <svg className="w-10 h-10 mx-auto text-industrial-300 mb-3" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
            </svg>
            <p className="text-sm text-industrial-500">暂无审批请求</p>
          </div>
        ) : (
          <div className="space-y-4">
            {requests.map((req) => {
              const reqConfig = REQUEST_STATUS_CONFIG[req.status] ?? REQUEST_STATUS_CONFIG.pending;
              const isFinished = req.status !== 'pending' || rejectedIds.has(req.id);

              return (
                <div
                  key={req.id}
                  className="bg-white rounded-lg border border-industrial-200 overflow-hidden"
                >
                  {/* Header */}
                  <div className="px-5 py-3 border-b border-industrial-100 bg-industrial-50/50 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-mono text-industrial-400">#{req.id}</span>
                      <span className="text-sm font-semibold text-industrial-800">
                        {req.exception.partName}
                      </span>
                      <span className="text-xs font-mono text-industrial-500">
                        {req.exception.partCode}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-industrial-500">
                        供应商: {req.exception.supplier.name}
                      </span>
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-2xs font-semibold border ${reqConfig.className}`}>
                        {reqConfig.label}
                      </span>
                      <span className="text-xs text-industrial-400">
                        目标: {TARGET_STATUS_LABEL[req.targetStatus] ?? req.targetStatus}
                      </span>
                    </div>
                  </div>

                  {/* Body — Approval steps */}
                  <div className="px-5 py-4">
                    <ApprovalSteps steps={req.steps} />
                  </div>

                  {/* Action area — show for pending requests only */}
                  {!isFinished && (
                    <div className="px-5 py-3 border-t border-industrial-100 bg-industrial-50/30">
                      <div className="grid grid-cols-4 gap-3">
                        {req.steps
                          .filter((s) => s.decision === 'pending')
                          .map((step) => {
                            const isDeciding = deciding[step.id] || false;
                            const localDecision = localDecisions[step.id];
                            const errorMsg = errors[String(step.id)];

                            // If this step already got a local decision, hide actions
                            if (localDecision) {
                              return (
                                <div
                                  key={step.id}
                                  className={`p-2 rounded-lg border text-center text-xs ${
                                    localDecision === 'approved'
                                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                      : 'bg-red-50 border-red-200 text-red-700'
                                  }`}
                                >
                                  <span className="font-semibold">{getRoleLabel(step.role)}</span>
                                  <span className="ml-1">
                                    {localDecision === 'approved' ? '✓ 已通过' : '✗ 已拒绝'}
                                  </span>
                                </div>
                              );
                            }

                            return (
                              <div key={step.id} className="space-y-1.5">
                                <div className="flex items-center justify-between">
                                  <span className="text-xs font-medium text-industrial-700">
                                    {getRoleLabel(step.role)}
                                  </span>
                                </div>

                                <input
                                  type="text"
                                  placeholder="审批意见（选填）"
                                  value={comments[step.id] ?? ''}
                                  onChange={(e) =>
                                    setComments((prev) => ({
                                      ...prev,
                                      [step.id]: e.target.value,
                                    }))
                                  }
                                  className="w-full px-2 py-1 text-xs border border-industrial-200 rounded
                                             focus:outline-none focus:ring-1 focus:ring-blue-400"
                                />

                                <div className="flex gap-1.5">
                                  <button
                                    onClick={() => handleDecide(step.id, req.id, 'approved')}
                                    disabled={isDeciding}
                                    className="flex-1 px-2 py-1 text-2xs font-semibold text-white bg-emerald-600
                                               hover:bg-emerald-700 rounded transition-colors
                                               disabled:opacity-50 disabled:cursor-not-allowed"
                                  >
                                    {isDeciding ? '…' : '通过'}
                                  </button>
                                  <button
                                    onClick={() => handleDecide(step.id, req.id, 'rejected')}
                                    disabled={isDeciding}
                                    className="flex-1 px-2 py-1 text-2xs font-semibold text-white bg-red-600
                                               hover:bg-red-700 rounded transition-colors
                                               disabled:opacity-50 disabled:cursor-not-allowed"
                                  >
                                    {isDeciding ? '…' : '拒绝'}
                                  </button>
                                </div>

                                {errorMsg && (
                                  <p className="text-2xs text-red-600">{errorMsg}</p>
                                )}
                              </div>
                            );
                          })}
                      </div>
                    </div>
                  )}

                  {/* Show exception details if rootCause/solution filled */}
                  {(req.exception.rootCause || req.exception.solution) && (
                    <div className="px-5 py-3 border-t border-industrial-100 grid grid-cols-2 gap-3 text-xs">
                      {req.exception.rootCause && (
                        <div>
                          <span className="font-semibold text-industrial-500">根本原因：</span>
                          <span className="text-industrial-700">{req.exception.rootCause}</span>
                        </div>
                      )}
                      {req.exception.solution && (
                        <div>
                          <span className="font-semibold text-industrial-500">解决方案：</span>
                          <span className="text-industrial-700">{req.exception.solution}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* ═══════════════════════════════════
          通知列表
          ═══════════════════════════════════ */}
      <section>
        <h2 className="text-sm font-semibold text-industrial-700 mb-3 flex items-center gap-2">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
          </svg>
          通知记录
          <span className="text-xs text-industrial-400 font-normal">
            ({notifications.length})
          </span>
        </h2>

        {notifications.length === 0 ? (
          <div className="bg-white rounded-lg border border-industrial-200 p-8 text-center">
            <p className="text-sm text-industrial-500">暂无通知</p>
          </div>
        ) : (
          <div className="bg-white rounded-lg border border-industrial-200 divide-y divide-industrial-100">
            {notifications.map((n) => (
              <div key={n.id} className="px-4 py-3 flex items-start gap-3 hover:bg-industrial-50/50 transition-colors">
                {/* Recipient badge */}
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-2xs font-semibold bg-blue-100 text-blue-700 border border-blue-200 shrink-0 mt-0.5">
                  {getRecipientLabel(n.recipient)}
                </span>

                <div className="flex-1 min-w-0">
                  <p className="text-sm text-industrial-700">{n.message}</p>
                  <p className="text-xs text-industrial-400 mt-0.5">
                    {n.exception.partName} · {new Date(n.createdAt).toLocaleString('zh-CN')}
                  </p>
                </div>

                {!n.read && (
                  <span className="w-2 h-2 rounded-full bg-blue-500 shrink-0 mt-1.5" title="未读" />
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
