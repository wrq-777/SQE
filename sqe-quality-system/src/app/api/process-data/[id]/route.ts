import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

/**
 * GET /api/process-data/[id]
 * 获取单次过程检验的完整数据（主表 + 全部测量明细）
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const id = parseInt(params.id, 10);

    const inspection = await prisma.processInspection.findUnique({
      where: { id },
      include: {
        supplier: { select: { id: true, name: true, code: true } },
        measurements: {
          orderBy: { id: 'asc' },
        },
      },
    });

    if (!inspection) {
      return NextResponse.json(
        { success: false, error: '检验记录不存在' },
        { status: 404 },
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        id: inspection.id,
        supplierId: inspection.supplier.id,
        supplierName: inspection.supplier.name,
        supplierCode: inspection.supplier.code,
        partName: inspection.partName,
        inspectionDate: inspection.inspectionDate.toISOString().slice(0, 10),
        projectPhase: inspection.projectPhase,
        greenRate: inspection.greenRate ? Number(inspection.greenRate) : null,
        redRate: inspection.redRate ? Number(inspection.redRate) : null,
        fileName: inspection.fileName,
        measurements: inspection.measurements.map((m) => ({
          id: m.id,
          measurementCode: m.measurementCode,
          targetValue: m.targetValue ? Number(m.targetValue) : null,
          icmD: m.icmD ? Number(m.icmD) : null,
          icmC: m.icmC ? Number(m.icmC) : null,
          icmG: m.icmG ? Number(m.icmG) : null,
          cpStatus: m.cpStatus,
          iqvTotalG: m.iqvTotalG ? Number(m.iqvTotalG) : null,
        })),
      },
    });
  } catch (err) {
    console.error('[API process-data/[id]] 查询失败:', err);
    return NextResponse.json(
      { success: false, error: '数据查询失败' },
      { status: 500 },
    );
  }
}
