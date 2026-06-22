'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { getRoleLabel as _getRoleLabel, getRecipientLabel as _getRecipientLabel } from '@/lib/approval-utils';

// ──────────────────────────────────────────────
// 审批角色定义（Server Action 内部使用）
// ──────────────────────────────────────────────

const APPROVAL_ROLES = [
  { role: 'sqe', label: 'SQE' },
  { role: 'rd', label: '研发' },
  { role: 'quality_leader', label: '质量领导' },
  { role: 'project_leader', label: '项目领导' },
];

// ──────────────────────────────────────────────
// 通知接收方定义（Server Action 内部使用）
// ──────────────────────────────────────────────

const NOTIFICATION_RECIPIENTS = [
  { recipient: 'factory', label: '工厂' },
  { recipient: 'process', label: '工艺' },
  { recipient: 'parts_planning', label: '部品计划' },
];

// ──────────────────────────────────────────────
// 类型
// ──────────────────────────────────────────────

interface SubmitApprovalInput {
  exceptionId: number;
  targetStatus: string;
  rootCause?: string | null;
  solution?: string | null;
  lessonLearned?: string | null;
  responsibleSqe?: string | null;
  eightDReportPath?: string | null;
}

interface ActionResult {
  success: boolean;
  error?: string;
  approvalRequestId?: number;
}

interface DecideStepResult {
  success: boolean;
  error?: string;
  allApproved?: boolean;
  exceptionId?: number;
}

// ──────────────────────────────────────────────
// 提交审批
// ──────────────────────────────────────────────

/**
 * 当异常状态需要切换为 concession 或 closed 时，
 * 创建审批请求 + 4 个审批步骤（事务中完成）。
 */
export async function submitApproval(
  input: SubmitApprovalInput,
): Promise<ActionResult> {
  const { exceptionId, targetStatus, rootCause, solution, lessonLearned, responsibleSqe, eightDReportPath } = input;

  // 校验
  if (!['concession', 'closed'].includes(targetStatus)) {
    return { success: false, error: '仅"让步接收"和"已闭环"状态需要提交审批。' };
  }

  // 闭环卡口验证
  if (targetStatus === 'closed') {
    const rc = (rootCause ?? '').trim();
    const sol = (solution ?? '').trim();
    if (!rc) return { success: false, error: '切换为"已闭环"前必须填写【根本原因】。' };
    if (!sol) return { success: false, error: '切换为"已闭环"前必须填写【解决方案】。' };
    if (rc.length < 5) return { success: false, error: '【根本原因】至少需要 5 个字符。' };
    if (sol.length < 5) return { success: false, error: '【解决方案】至少需要 5 个字符。' };
    if (!eightDReportPath) {
      return { success: false, error: '切换为"已闭环"前必须上传【8D报告】文件。' };
    }
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      // 1. 检查是否已有进行中的审批请求
      const existing = await tx.approvalRequest.findFirst({
        where: { exceptionId, status: 'pending' },
      });
      if (existing) {
        throw new Error('该异常已有一个进行中的审批请求，请等待审批完成。');
      }

      // 2. 同时更新异常记录的关联字段
      await tx.qualityException.update({
        where: { id: exceptionId },
        data: {
          rootCause: rootCause ?? undefined,
          solution: solution ?? undefined,
          lessonLearned: lessonLearned ?? undefined,
          responsibleSqe: responsibleSqe ?? undefined,
          ...(eightDReportPath && { eightDReportPath }),
        },
      });

      // 3. 创建审批请求
      const approvalRequest = await tx.approvalRequest.create({
        data: {
          exceptionId,
          targetStatus,
          status: 'pending',
          steps: {
            create: APPROVAL_ROLES.map((r) => ({
              role: r.role,
              decision: 'pending',
            })),
          },
        },
        include: { steps: true },
      });

      return approvalRequest;
    });

    revalidatePath('/exceptions');
    revalidatePath('/approvals');
    return { success: true, approvalRequestId: result.id };
  } catch (err: any) {
    console.error('[submitApproval] 失败:', err);
    return { success: false, error: err.message || '提交审批失败，请重试。' };
  }
}

// ──────────────────────────────────────────────
// 审批步骤决策
// ──────────────────────────────────────────────

/**
 * 审批人对某个步骤做出决定（通过或拒绝）。
 * 检查：如果全部通过 → 自动更新异常状态 + 创建通知
 *       如果任一拒绝 → 标记审批请求为 rejected
 */
export async function decideStep(
  stepId: number,
  decision: 'approved' | 'rejected',
  comment?: string | null,
): Promise<DecideStepResult> {
  try {
    const result = await prisma.$transaction(async (tx) => {
      // 1. 更新步骤决策
      const step = await tx.approvalStep.update({
        where: { id: stepId },
        data: {
          decision,
          comment: comment?.trim() || null,
          decidedAt: new Date(),
        },
        include: {
          request: {
            include: {
              steps: true,
              exception: { select: { id: true, partName: true, partCode: true } },
            },
          },
        },
      });

      const request = step.request;
      const exceptionId = request.exceptionId;

      // 2. 如果拒绝，直接标记审批请求为 rejected
      if (decision === 'rejected') {
        await tx.approvalRequest.update({
          where: { id: request.id },
          data: { status: 'rejected' },
        });

        revalidatePath('/exceptions');
        revalidatePath('/approvals');
        return { allApproved: false, exceptionId };
      }

      // 3. 检查是否全部通过
      const allApproved = request.steps.every((s) => s.decision === 'approved');

      if (allApproved) {
        // 更新审批请求状态
        await tx.approvalRequest.update({
          where: { id: request.id },
          data: { status: 'approved' },
        });

        // 更新异常状态为目标状态
        await tx.qualityException.update({
          where: { id: exceptionId },
          data: { status: request.targetStatus as any },
        });

        // 创建通知
        const targetLabel =
          request.targetStatus === 'closed' ? '已闭环' : '让步接收';
        const partInfo = `${step.request.exception.partName} (${step.request.exception.partCode})`;

        await tx.notification.createMany({
          data: NOTIFICATION_RECIPIENTS.map((r) => ({
            exceptionId,
            recipient: r.recipient,
            message: `【${targetLabel}】零件 ${partInfo} 的审批已全部通过，请知悉。`,
          })),
        });

        revalidatePath('/exceptions');
        revalidatePath('/approvals');
        return { allApproved: true, exceptionId };
      }

      revalidatePath('/approvals');
      return { allApproved: false, exceptionId };
    });

    return { success: true, ...result };
  } catch (err: any) {
    console.error('[decideStep] 失败:', err);
    return { success: false, error: err.message || '审批操作失败，请重试。' };
  }
}

