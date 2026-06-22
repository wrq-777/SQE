'use client';

import { useState, useEffect, useCallback } from 'react';
import { updateException } from '@/app/actions/exception-actions';
import { submitApproval } from '@/app/actions/approval-actions';
import StatusBadge, { getStatusLabel } from './status-badge';
import ApprovalSteps from '@/components/approvals/approval-steps';
import type { ExceptionRow } from './exception-table';
import type { ApprovalStepInfo } from '@/components/approvals/approval-steps';

const STATUS_OPTIONS = [
  { value: 'pending', label: '待处理' },
  { value: 'in_progress', label: '处理中' },
  { value: 'concession', label: '让步接收' },
  { value: 'closed', label: '已闭环' },
];

interface ExceptionDrawerProps {
  row: ExceptionRow | null;
  onClose: () => void;
  activeApproval?: {
    id: number;
    targetStatus: string;
    status: string;
    steps: ApprovalStepInfo[];
  } | null;
}

export default function ExceptionDrawer({ row, onClose, activeApproval }: ExceptionDrawerProps) {
  const [status, setStatus] = useState(row?.status ?? 'pending');
  const [rootCause, setRootCause] = useState(row?.rootCause ?? '');
  const [solution, setSolution] = useState(row?.solution ?? '');
  const [lessonLearned, setLessonLearned] = useState(row?.lessonLearned ?? '');
  const [responsibleSqe, setResponsibleSqe] = useState(row?.responsibleSqe ?? '');
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<{ rootCause?: string; solution?: string; eightD?: string; general?: string }>({});
  const [saved, setSaved] = useState(false);

  // ── 8D 文件上传状态 ──
  const [eightDFile, setEightDFile] = useState<File | null>(null);
  const [eightDPath, setEightDPath] = useState<string | null>(null);
  const [eightDUploading, setEightDUploading] = useState(false);

  // 当切换行时重置表单
  useEffect(() => {
    if (row) {
      setStatus(row.status);
      setRootCause(row.rootCause ?? '');
      setSolution(row.solution ?? '');
      setLessonLearned(row.lessonLearned ?? '');
      setResponsibleSqe(row.responsibleSqe ?? '');
      setErrors({});
      setSaved(false);
      setEightDFile(null);
      setEightDPath(null);
    }
  }, [row]);

  // 切换状态时清除相关错误
  useEffect(() => {
    if (status !== 'closed') {
      setErrors((prev) => ({ ...prev, rootCause: undefined, solution: undefined, eightD: undefined }));
    }
  }, [status]);

  const validate = useCallback((): boolean => {
    const newErrors: { rootCause?: string; solution?: string; eightD?: string } = {};

    if (status === 'closed') {
      if (!rootCause.trim()) {
        newErrors.rootCause = '切换为"已闭环"前必须填写根本原因';
      } else if (rootCause.trim().length < 5) {
        newErrors.rootCause = '根本原因至少需要 5 个字符';
      }

      if (!solution.trim()) {
        newErrors.solution = '切换为"已闭环"前必须填写解决方案';
      } else if (solution.trim().length < 5) {
        newErrors.solution = '解决方案至少需要 5 个字符';
      }

      if (!eightDFile && !eightDPath) {
        newErrors.eightD = '切换为"已闭环"前必须上传 8D 报告文件';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [status, rootCause, solution, eightDFile, eightDPath]);

  const handleSave = async () => {
    if (!row) return;

    // ── 审批路径：目标状态为 concession 或 closed ──
    if (status === 'concession' || status === 'closed') {
      if (!validate()) return;

      setSaving(true);
      setErrors({});

      let uploadedPath: string | null = eightDPath;

      // 如果有新选择的 8D 文件，先上传
      if (status === 'closed' && eightDFile && !uploadedPath) {
        setEightDUploading(true);
        const formData = new FormData();
        formData.append('file', eightDFile);

        try {
          const uploadRes = await fetch('/api/upload-8d', {
            method: 'POST',
            body: formData,
          });
          const uploadJson = await uploadRes.json();
          if (!uploadJson.success) {
            setSaving(false);
            setEightDUploading(false);
            setErrors({ general: uploadJson.error || '8D 文件上传失败' });
            return;
          }
          uploadedPath = uploadJson.data.path;
          setEightDPath(uploadedPath);
        } catch {
          setSaving(false);
          setEightDUploading(false);
          setErrors({ general: '8D 文件上传失败，请检查网络。' });
          return;
        }
        setEightDUploading(false);
      }

      const result = await submitApproval({
        exceptionId: row.id,
        targetStatus: status,
        rootCause: rootCause.trim() || null,
        solution: solution.trim() || null,
        lessonLearned: lessonLearned.trim() || null,
        responsibleSqe: responsibleSqe.trim() || null,
        eightDReportPath: uploadedPath,
      });

      setSaving(false);

      if (result.success) {
        setSaved(true);
        setTimeout(() => {
          onClose();
        }, 1200);
      } else {
        setErrors({ general: result.error });
      }
      return;
    }

    // ── 非审批路径：pending / in_progress → 直接更新 ──
    if (!validate()) return;

    setSaving(true);
    setErrors({});

    const result = await updateException(row.id, {
      status,
      rootCause: rootCause.trim() || null,
      solution: solution.trim() || null,
      lessonLearned: lessonLearned.trim() || null,
      responsibleSqe: responsibleSqe.trim() || null,
    });

    setSaving(false);

    if (result.success) {
      setSaved(true);
      setTimeout(() => {
        onClose();
      }, 800);
    } else {
      setErrors({ general: result.error });
    }
  };

  const isOpen = row !== null;

  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 z-40 bg-black/30 transition-opacity duration-300 ${
          isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onClose}
      />

      {/* Drawer panel */}
      <div
        className={`fixed right-0 top-0 z-50 h-full w-[480px] max-w-[95vw] bg-white shadow-2xl
                    transform transition-transform duration-300 ease-out flex flex-col
                    ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-industrial-200 shrink-0">
          <div>
            <h2 className="text-base font-bold text-industrial-800">异常详情</h2>
            <p className="text-xs text-industrial-400 mt-0.5">#{row?.id} · {row?.partName}</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-industrial-400 hover:text-industrial-700 hover:bg-industrial-100 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 scrollbar-thin">
          {/* Basic info */}
          <section className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-2xs font-semibold text-industrial-400 uppercase tracking-wide">零件号</label>
              <p className="text-sm font-medium text-industrial-800 mt-0.5">{row?.partCode ?? '—'}</p>
            </div>
            <div>
              <label className="text-2xs font-semibold text-industrial-400 uppercase tracking-wide">供应商</label>
              <p className="text-sm font-medium text-industrial-800 mt-0.5">{row?.supplierName ?? '—'}</p>
            </div>
            <div>
              <label className="text-2xs font-semibold text-industrial-400 uppercase tracking-wide">测量项目</label>
              <p className="text-sm text-industrial-700 mt-0.5">{row?.measureItem ?? '—'}</p>
            </div>
            <div>
              <label className="text-2xs font-semibold text-industrial-400 uppercase tracking-wide">公差/规格</label>
              <p className="text-sm text-industrial-700 mt-0.5">{row?.tolerance ?? '—'}</p>
            </div>
            <div>
              <label className="text-2xs font-semibold text-industrial-400 uppercase tracking-wide">四件极差</label>
              <p className="text-sm font-mono text-industrial-700 mt-0.5">
                {row?.fourPiecesRange != null ? row.fourPiecesRange : '—'}
              </p>
            </div>
            <div>
              <label className="text-2xs font-semibold text-industrial-400 uppercase tracking-wide">四件均值</label>
              <p className="text-sm font-mono text-industrial-700 mt-0.5">
                {row?.fourPiecesAvg != null ? row.fourPiecesAvg : '—'}
              </p>
            </div>
            <div className="col-span-2">
              <label className="text-2xs font-semibold text-industrial-400 uppercase tracking-wide">当前状态</label>
              <div className="mt-1">
                <StatusBadge status={row?.status ?? 'pending'} />
              </div>
            </div>
          </section>

          {/* Divider */}
          <div className="border-t border-industrial-100" />

          {/* Status transition */}
          <section>
            <h3 className="text-sm font-semibold text-industrial-700 mb-3">状态流转</h3>

            <div className="space-y-3">
              {/* Status dropdown */}
              <div>
                <label className="block text-xs font-medium text-industrial-600 mb-1">
                  目标状态 <span className="text-red-500">*</span>
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  disabled={activeApproval?.status === 'pending'}
                  className="w-full px-3 py-2 text-sm border border-industrial-200 rounded-lg bg-white text-industrial-700
                             focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition-colors
                             disabled:bg-industrial-50 disabled:text-industrial-400 disabled:cursor-not-allowed"
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                {activeApproval?.status === 'pending' && (
                  <p className="text-xs text-amber-600 mt-1">该异常有进行中的审批，暂时无法修改状态</p>
                )}
              </div>

              {/* ── 审批进度（如有进行中的审批）── */}
              {activeApproval && activeApproval.status === 'pending' && (
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                  <p className="text-xs font-semibold text-amber-800 mb-2">
                    审批中 — 目标状态：{activeApproval.targetStatus === 'concession' ? '让步接收' : '已闭环'}
                  </p>
                  <ApprovalSteps steps={activeApproval.steps} />
                </div>
              )}

              {/* ── 审批结果通知 ── */}
              {activeApproval && activeApproval.status === 'approved' && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 text-xs text-emerald-700">
                  审批已通过 — 异常状态已更新为 {activeApproval.targetStatus === 'concession' ? '让步接收' : '已闭环'}
                </div>
              )}
              {activeApproval && activeApproval.status === 'rejected' && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-xs text-red-700">
                  审批被拒绝 — 异常状态未变更，可重新提交
                </div>
              )}

              {/* Conditional knowledge base fields — shown when status is 'closed' */}
              {status === 'closed' && (
                <>
                  <div className="bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 text-xs text-amber-700 flex items-start gap-2">
                    <svg className="w-4 h-4 mt-0.5 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span>
                      闭环前必须进行知识沉淀：请填写<strong>根本原因</strong>和<strong>解决方案</strong>（均至少 5 个字符），并<strong>上传 8D 报告</strong>
                    </span>
                  </div>

                  {/* Root cause */}
                  <div>
                    <label className="block text-xs font-medium text-industrial-600 mb-1">
                      根本原因 <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      value={rootCause}
                      onChange={(e) => {
                        setRootCause(e.target.value);
                        if (errors.rootCause && e.target.value.trim().length >= 5) {
                          setErrors((prev) => ({ ...prev, rootCause: undefined }));
                        }
                      }}
                      rows={3}
                      placeholder="请详细描述导致此异常的根本原因…"
                      className={`w-full px-3 py-2 text-sm border rounded-lg resize-none transition-colors
                                 focus:outline-none focus:ring-2 focus:ring-blue-500/20
                                 ${errors.rootCause ? 'border-red-400 bg-red-50/30' : 'border-industrial-200'}`}
                    />
                    {errors.rootCause && (
                      <p className="text-xs text-red-600 mt-1 flex items-center gap-1">
                        <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                        </svg>
                        {errors.rootCause}
                      </p>
                    )}
                  </div>

                  {/* Solution */}
                  <div>
                    <label className="block text-xs font-medium text-industrial-600 mb-1">
                      解决方案 <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      value={solution}
                      onChange={(e) => {
                        setSolution(e.target.value);
                        if (errors.solution && e.target.value.trim().length >= 5) {
                          setErrors((prev) => ({ ...prev, solution: undefined }));
                        }
                      }}
                      rows={3}
                      placeholder="请详细描述已实施或计划实施的解决方案…"
                      className={`w-full px-3 py-2 text-sm border rounded-lg resize-none transition-colors
                                 focus:outline-none focus:ring-2 focus:ring-blue-500/20
                                 ${errors.solution ? 'border-red-400 bg-red-50/30' : 'border-industrial-200'}`}
                    />
                    {errors.solution && (
                      <p className="text-xs text-red-600 mt-1 flex items-center gap-1">
                        <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                        </svg>
                        {errors.solution}
                      </p>
                    )}
                  </div>

                  {/* 8D Report upload */}
                  <div>
                    <label className="block text-xs font-medium text-industrial-600 mb-1">
                      8D 报告 <span className="text-red-500">*</span>
                    </label>

                    {/* Already uploaded file */}
                    {eightDPath ? (
                      <div className="flex items-center gap-2 p-2 rounded-lg bg-emerald-50 border border-emerald-200">
                        <svg className="w-4 h-4 text-emerald-500 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4" />
                        </svg>
                        <span className="text-xs text-emerald-700 truncate flex-1">
                          已上传: {eightDPath.split('/').pop()}
                        </span>
                        <button
                          onClick={() => { setEightDFile(null); setEightDPath(null); }}
                          className="text-xs text-red-500 hover:text-red-700 underline shrink-0"
                        >
                          移除
                        </button>
                      </div>
                    ) : eightDFile ? (
                      <div className="flex items-center gap-2 p-2 rounded-lg bg-blue-50 border border-blue-200">
                        <svg className="w-4 h-4 text-blue-500 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        <span className="text-xs text-blue-700 truncate flex-1">
                          {eightDFile.name} ({(eightDFile.size / 1024).toFixed(0)} KB)
                        </span>
                        <button
                          onClick={() => { setEightDFile(null); setEightDPath(null); }}
                          className="text-xs text-red-500 hover:text-red-700 underline shrink-0"
                        >
                          移除
                        </button>
                      </div>
                    ) : (
                      <label
                        className={`flex flex-col items-center justify-center gap-1.5 p-4 rounded-lg border-2 border-dashed
                                   cursor-pointer transition-colors
                                   ${errors.eightD
                                     ? 'border-red-300 bg-red-50/30 hover:border-red-400'
                                     : 'border-industrial-300 bg-industrial-50/30 hover:border-blue-400 hover:bg-blue-50/20'
                                   }`}
                      >
                        <svg className={`w-6 h-6 ${errors.eightD ? 'text-red-400' : 'text-industrial-400'}`} fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                        </svg>
                        <span className="text-xs text-industrial-500">
                          点击上传 8D 报告（PDF/Word/Excel/图片）
                        </span>
                        <input
                          type="file"
                          accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) {
                              setEightDFile(f);
                              setEightDPath(null);
                              if (errors.eightD) setErrors((prev) => ({ ...prev, eightD: undefined }));
                            }
                            e.target.value = '';
                          }}
                          className="hidden"
                        />
                      </label>
                    )}
                    {errors.eightD && (
                      <p className="text-xs text-red-600 mt-1 flex items-center gap-1">
                        <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                        </svg>
                        {errors.eightD}
                      </p>
                    )}
                  </div>
                </>
              )}

              {/* Lesson learned (always shown, optional) */}
              {status === 'closed' && (
                <div>
                  <label className="block text-xs font-medium text-industrial-600 mb-1">
                    经验教训 <span className="text-industrial-400">(选填)</span>
                  </label>
                  <textarea
                    value={lessonLearned}
                    onChange={(e) => setLessonLearned(e.target.value)}
                    rows={2}
                    placeholder="从此次异常中获得的经验教训…"
                    className="w-full px-3 py-2 text-sm border border-industrial-200 rounded-lg resize-none transition-colors
                               focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
              )}

              {/* Responsible SQE */}
              <div>
                <label className="block text-xs font-medium text-industrial-600 mb-1">
                  责任 SQE
                </label>
                <input
                  type="text"
                  value={responsibleSqe}
                  onChange={(e) => setResponsibleSqe(e.target.value)}
                  placeholder="输入责任人姓名…"
                  className="w-full px-3 py-2 text-sm border border-industrial-200 rounded-lg transition-colors
                             focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-industrial-200 shrink-0 space-y-2">
          {errors.general && (
            <div className="px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700 flex items-center gap-2">
              <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {errors.general}
            </div>
          )}

          {saved && (
            <div className="px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-700 flex items-center gap-2">
              <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4" />
              </svg>
              保存成功 — {getStatusLabel(status)}
            </div>
          )}

          {/* ── 审批提示 ── */}
          {(status === 'concession' || status === 'closed') && activeApproval?.status !== 'pending' && (
            <div className="px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-700 flex items-start gap-2">
              <svg className="w-4 h-4 mt-0.5 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>
                需要 <strong>SQE、研发、质量领导、项目领导</strong> 四人审批通过后状态变更才会生效。
              </span>
            </div>
          )}

          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="flex-1 px-4 py-2.5 text-sm font-medium text-industrial-600 bg-industrial-100
                         hover:bg-industrial-200 rounded-lg transition-colors"
            >
              取消
            </button>
            <button
              onClick={handleSave}
              disabled={saving || activeApproval?.status === 'pending'}
              className={`flex-1 px-4 py-2.5 text-sm font-semibold text-white rounded-lg transition-all
                         ${saving || activeApproval?.status === 'pending'
                           ? 'bg-industrial-300 cursor-not-allowed'
                           : status === 'concession' || status === 'closed'
                             ? 'bg-amber-600 hover:bg-amber-700 active:scale-[0.98]'
                             : 'bg-blue-600 hover:bg-blue-700 active:scale-[0.98]'
                         }`}
            >
              {saving ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  提交中…
                </span>
              ) : status === 'concession' || status === 'closed' ? (
                '提交审批'
              ) : (
                '保存变更'
              )}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
