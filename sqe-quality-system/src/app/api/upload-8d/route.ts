// ═══════════════════════════════════════════════════════════════
// POST /api/upload-8d — 8D 报告文件上传
// ═══════════════════════════════════════════════════════════════

import { NextRequest, NextResponse } from 'next/server';
import { writeFile } from 'fs/promises';
import path from 'path';
import { randomUUID } from 'crypto';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file');

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { success: false, error: '请上传 8D 报告文件（字段名: file）' },
        { status: 400 },
      );
    }

    // 校验文件类型：PDF / Word / Excel / 图片
    const validMimes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'image/png',
      'image/jpeg',
      'image/jpg',
    ];
    const ext = file.name.split('.').pop()?.toLowerCase();
    const validExts = ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'png', 'jpg', 'jpeg'];

    if (!validMimes.includes(file.type) && !(ext && validExts.includes(ext))) {
      return NextResponse.json(
        { success: false, error: '仅支持 PDF、Word、Excel、PNG/JPG 格式的 8D 报告' },
        { status: 400 },
      );
    }

    // 校验文件大小（最大 20MB）
    const MAX_SIZE = 20 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      return NextResponse.json(
        { success: false, error: '文件大小超过 20MB 限制' },
        { status: 400 },
      );
    }

    // 生成唯一文件名：时间戳_UUID_原始文件名
    const safeName = file.name.replace(/[^a-zA-Z0-9._\-一-鿿]/g, '_');
    const uniqueName = `${Date.now()}_${randomUUID().slice(0, 8)}_${safeName}`;

    const uploadDir = path.join(process.cwd(), 'public', 'uploads', '8d');
    const filePath = path.join(uploadDir, uniqueName);

    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(filePath, buffer);

    // 返回相对于 public 的路径
    const publicPath = `/uploads/8d/${uniqueName}`;

    return NextResponse.json({
      success: true,
      data: {
        path: publicPath,
        name: file.name,
        size: file.size,
      },
    });
  } catch (err) {
    console.error('[Upload-8D] 未预期的错误:', err);
    return NextResponse.json(
      { success: false, error: `服务器内部错误: ${String(err)}` },
      { status: 500 },
    );
  }
}
