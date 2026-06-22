import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

/**
 * GET /api/process-data
 * 列出所有过程检验主记录（ProcessInspection）
 * 支持 ?supplierId= 过滤
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const supplierId = searchParams.get('supplierId');

    const where: any = {};
    if (supplierId) {
      where.supplierId = parseInt(supplierId, 10);
    }

    const inspections = await prisma.processInspection.findMany({
      where,
      include: {
        supplier: { select: { id: true, name: true, code: true } },
        _count: { select: { measurements: true } },
      },
      orderBy: { inspectionDate: 'desc' },
    });

    return NextResponse.json({
      success: true,
      data: inspections.map((insp) => ({
        id: insp.id,
        supplierId: insp.supplier.id,
        supplierName: insp.supplier.name,
        supplierCode: insp.supplier.code,
        partName: insp.partName,
        inspectionDate: insp.inspectionDate.toISOString().slice(0, 10),
        projectPhase: insp.projectPhase,
        greenRate: insp.greenRate ? Number(insp.greenRate) : null,
        redRate: insp.redRate ? Number(insp.redRate) : null,
        fileName: insp.fileName,
        measurementCount: insp._count.measurements,
      })),
    });
  } catch (err) {
    console.error('[API process-data] 查询失败:', err);
    return NextResponse.json(
      { success: false, error: '数据查询失败' },
      { status: 500 },
    );
  }
}
