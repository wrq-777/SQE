import { prisma } from '@/lib/prisma';
import ExceptionListClient from './client';

export const dynamic = 'force-dynamic';

interface PageProps {
  searchParams: { status?: string; supplierId?: string };
}

export default async function ExceptionsPage({ searchParams }: PageProps) {
  const statusFilter = searchParams.status;
  const supplierIdFilter = searchParams.supplierId
    ? parseInt(searchParams.supplierId, 10)
    : undefined;

  // 构建查询条件
  const where: any = {};
  if (statusFilter) where.status = statusFilter;
  if (supplierIdFilter) where.supplierId = supplierIdFilter;

  const [exceptions, suppliers] = await Promise.all([
    prisma.qualityException.findMany({
      where,
      include: {
        supplier: { select: { id: true, name: true } },
        approvalRequests: {
          where: { status: 'pending' },
          include: { steps: { orderBy: { id: 'asc' } } },
          take: 1,
        },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.supplier.findMany({
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    }),
  ]);

  const rows = exceptions.map((e) => ({
    id: e.id,
    partName: e.partName,
    partCode: e.partCode,
    supplierName: e.supplier.name,
    status: e.status,
    responsibleSqe: e.responsibleSqe,
    measureItem: e.measureItem,
    tolerance: e.tolerance,
    fourPiecesRange: e.fourPiecesRange ? Number(e.fourPiecesRange) : null,
    fourPiecesAvg: e.fourPiecesAvg ? Number(e.fourPiecesAvg) : null,
    rootCause: e.rootCause,
    solution: e.solution,
    lessonLearned: e.lessonLearned,
    createdAt: e.createdAt.toISOString().slice(0, 10),
    activeApproval:
      e.approvalRequests.length > 0
        ? {
            id: e.approvalRequests[0].id,
            targetStatus: e.approvalRequests[0].targetStatus,
            status: e.approvalRequests[0].status,
            steps: e.approvalRequests[0].steps.map((s) => ({
              id: s.id,
              role: s.role,
              approver: s.approver,
              decision: s.decision,
              comment: s.comment,
              decidedAt: s.decidedAt ? s.decidedAt.toISOString() : null,
            })),
          }
        : null,
  }));

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-industrial-800">质量异常台账</h1>
        <p className="text-sm text-industrial-500 mt-0.5">异常记录管理与闭环跟踪</p>
      </div>

      <ExceptionListClient
        rows={rows}
        suppliers={suppliers}
        currentStatus={statusFilter ?? ''}
        currentSupplierId={searchParams.supplierId ?? ''}
      />
    </div>
  );
}
