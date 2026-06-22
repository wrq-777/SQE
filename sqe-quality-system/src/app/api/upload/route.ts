// ═══════════════════════════════════════════════════════════════
// POST /api/upload — 88卡 文件上传与双引擎解析入库
// ═══════════════════════════════════════════════════════════════

import { NextRequest, NextResponse } from 'next/server';
import { parseAndIngest88Card } from '@/services/parse-orchestrator';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file');

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { success: false, error: '请上传 88卡 Excel 文件（字段名: file）' },
        { status: 400 },
      );
    }

    // 校验文件类型
    const validTypes = [
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    ];
    if (!validTypes.includes(file.type) && !file.name.match(/\.(xls|xlsx)$/i)) {
      return NextResponse.json(
        { success: false, error: '仅支持 .xls 或 .xlsx 格式的 88卡文件' },
        { status: 400 },
      );
    }

    // 校验文件大小（最大 50MB）
    const MAX_SIZE = 50 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      return NextResponse.json(
        { success: false, error: '文件大小超过 50MB 限制' },
        { status: 400 },
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());

    const result = await parseAndIngest88Card(buffer, file.name);

    if (!result.success) {
      return NextResponse.json(
        {
          success: false,
          error: '解析入库过程中发生错误',
          details: result.errors,
        },
        { status: 422 },
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        inspectionId: result.inspectionId,
        measurementsInserted: result.measurementsInserted,
        anomaliesInserted: result.anomaliesInserted,
      },
      warnings: result.errors.length > 0 ? result.errors : undefined,
    });
  } catch (err) {
    console.error('[Upload API] 未预期的错误:', err);
    return NextResponse.json(
      { success: false, error: `服务器内部错误: ${String(err)}` },
      { status: 500 },
    );
  }
}
