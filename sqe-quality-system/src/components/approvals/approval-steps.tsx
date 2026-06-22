'use client';

import { getRoleLabel } from '@/lib/approval-utils';

export interface ApprovalStepInfo {
  id: number;
  role: string;
  approver: string | null;
  decision: string;
  comment: string | null;
  decidedAt: string | null;
}

interface ApprovalStepsProps {
  steps: ApprovalStepInfo[];
}

const DECISION_CONFIG: Record<string, { label: string; className: string }> = {
  pending: {
    label: '待审',
    className: 'bg-industrial-100 text-industrial-500 border-industrial-200',
  },
  approved: {
    label: '已通过',
    className: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  },
  rejected: {
    label: '已拒绝',
    className: 'bg-red-100 text-red-700 border-red-200',
  },
};

export default function ApprovalSteps({ steps }: ApprovalStepsProps) {
  if (!steps || steps.length === 0) return null;

  return (
    <div className="flex items-center gap-0">
      {steps.map((step, i) => {
        const config = DECISION_CONFIG[step.decision] ?? DECISION_CONFIG.pending;
        const isLast = i === steps.length - 1;

        return (
          <div key={step.id} className="flex items-center flex-1">
            {/* Step circle + label */}
            <div className="flex flex-col items-center flex-1">
              {/* Circle */}
              <div
                className={`w-9 h-9 rounded-full flex items-center justify-center border-2 text-xs font-bold
                  ${step.decision === 'approved'
                    ? 'bg-emerald-500 border-emerald-500 text-white'
                    : step.decision === 'rejected'
                      ? 'bg-red-500 border-red-500 text-white'
                      : 'bg-white border-industrial-300 text-industrial-400'
                  }`}
              >
                {step.decision === 'approved' ? (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={3} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                ) : step.decision === 'rejected' ? (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={3} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                ) : (
                  <span>{i + 1}</span>
                )}
              </div>

              {/* Role label */}
              <span className="text-2xs font-semibold text-industrial-600 mt-1.5">
                {getRoleLabel(step.role)}
              </span>

              {/* Decision badge */}
              <span
                className={`inline-flex items-center px-1.5 py-0.5 rounded-full text-2xs mt-0.5 border ${config.className}`}
              >
                {config.label}
              </span>

              {/* Approver & time */}
              {step.approver && (
                <span className="text-2xs text-industrial-400 mt-0.5">{step.approver}</span>
              )}
              {step.decidedAt && (
                <span className="text-2xs text-industrial-400">
                  {new Date(step.decidedAt).toLocaleString('zh-CN', {
                    month: '2-digit',
                    day: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              )}
            </div>

            {/* Connector line */}
            {!isLast && (
              <div className="flex-shrink-0 w-8 -mt-6">
                <div
                  className={`h-0.5 w-full ${
                    step.decision === 'approved' ? 'bg-emerald-400' : 'bg-industrial-200'
                  }`}
                />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
