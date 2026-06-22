import { prisma } from '@/lib/prisma';
import ApprovalsClient from './client';

export const dynamic = 'force-dynamic';

export default async function ApprovalsPage() {
  // 获取所有审批请求（含步骤和关联异常）
  const requests = await prisma.approvalRequest.findMany({
    include: {
      exception: {
        select: {
          id: true,
          partName: true,
          partCode: true,
          supplier: { select: { id: true, name: true } },
          measureItem: true,
          tolerance: true,
          fourPiecesRange: true,
          fourPiecesAvg: true,
          rootCause: true,
          solution: true,
          status: true,
        },
      },
      steps: {
        orderBy: { id: 'asc' },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  // 获取最近通知
  const notifications = await prisma.notification.findMany({
    include: {
      exception: {
        select: { id: true, partName: true, partCode: true },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: 20,
  });

  // 序列化 Decimal/Date 字段
  const serialized = requests.map((r) => ({
    id: r.id,
    exceptionId: r.exceptionId,
    targetStatus: r.targetStatus,
    status: r.status,
    exception: {
      ...r.exception,
      fourPiecesRange: r.exception.fourPiecesRange ? Number(r.exception.fourPiecesRange) : null,
      fourPiecesAvg: r.exception.fourPiecesAvg ? Number(r.exception.fourPiecesAvg) : null,
    },
    steps: r.steps.map((s) => ({
      id: s.id,
      role: s.role,
      approver: s.approver,
      decision: s.decision,
      comment: s.comment,
      decidedAt: s.decidedAt ? s.decidedAt.toISOString() : null,
    })),
    createdAt: r.createdAt.toISOString(),
  }));

  const serializedNotifications = notifications.map((n) => ({
    id: n.id,
    exceptionId: n.exceptionId,
    recipient: n.recipient,
    message: n.message,
    read: n.read,
    createdAt: n.createdAt.toISOString(),
    exception: {
      id: n.exception.id,
      partName: n.exception.partName,
      partCode: n.exception.partCode,
    },
  }));

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-industrial-800">审批管理</h1>
        <p className="text-sm text-industrial-500 mt-0.5">
          质量异常状态变更审批 · 通知管理
        </p>
      </div>

      <ApprovalsClient
        requests={serialized}
        notifications={serializedNotifications}
      />
    </div>
  );
}
