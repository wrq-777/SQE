'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';

interface UpdateExceptionInput {
  status?: string;
  rootCause?: string | null;
  solution?: string | null;
  lessonLearned?: string | null;
  responsibleSqe?: string | null;
}

interface ActionResult {
  success: boolean;
  error?: string;
}

/**
 * 更新质量异常记录（含闭环卡口验证）
 *
 * 业务规则：
 * - 当 status 切换为 'closed' 时，rootCause 和 solution 必须填写（trim 后非空）
 * - 验证失败返回 { success: false, error: '...' }
 * - 成功后调用 revalidatePath 刷新异常列表
 */
export async function updateException(
  id: number,
  data: UpdateExceptionInput,
): Promise<ActionResult> {
  // ── 闭环卡口验证 ──
  if (data.status === 'closed') {
    const rootCause = (data.rootCause ?? '').trim();
    const solution = (data.solution ?? '').trim();

    if (!rootCause) {
      return { success: false, error: '切换为"已闭环"状态前，必须填写【根本原因】。' };
    }
    if (!solution) {
      return { success: false, error: '切换为"已闭环"状态前，必须填写【解决方案】。' };
    }
    if (rootCause.length < 5) {
      return { success: false, error: '【根本原因】至少需要 5 个字符，请详细描述。' };
    }
    if (solution.length < 5) {
      return { success: false, error: '【解决方案】至少需要 5 个字符，请详细描述。' };
    }
  }

  try {
    await prisma.qualityException.update({
      where: { id },
      data: {
        ...(data.status !== undefined && { status: data.status as any }),
        ...(data.rootCause !== undefined && { rootCause: data.rootCause }),
        ...(data.solution !== undefined && { solution: data.solution }),
        ...(data.lessonLearned !== undefined && { lessonLearned: data.lessonLearned }),
        ...(data.responsibleSqe !== undefined && { responsibleSqe: data.responsibleSqe }),
      },
    });

    revalidatePath('/exceptions');
    return { success: true };
  } catch (err) {
    console.error('[updateException] 数据库更新失败:', err);
    return { success: false, error: '数据库更新失败，请重试。' };
  }
}
