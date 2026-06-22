// ═══════════════════════════════════════════════════════════════
// ParseOrchestrator — 双引擎混合解析编排器
// ═══════════════════════════════════════════════════════════════

import * as XLSX from 'xlsx';
import { prisma } from '@/lib/prisma';
import { parseWorkbookWithEngine1 } from './engine1-code-parser';
import { parseWorkbookWithEngine2 } from './engine2-llm-parser';
import type { LlmConfig } from './engine2-llm-parser';

// ── 主入口 ────────────────────────────────────────────────

interface ParseResult {
  success: boolean;
  inspectionId?: number;
  measurementsInserted: number;
  anomaliesInserted: number;
  errors: string[];
}

/** 从数据库 Setting 表读取 LLM 配置 */
async function getLlmConfigFromDb(): Promise<Partial<LlmConfig>> {
  const keys = ['llm_api_key', 'llm_model', 'llm_api_url', 'llm_api_type'];
  const rows = await prisma.setting.findMany({ where: { key: { in: keys } } });
  const map = new Map(rows.map((r) => [r.key, r.value]));
  return {
    apiUrl: map.get('llm_api_url') || undefined,
    apiKey: map.get('llm_api_key') || undefined,
    model: map.get('llm_model') || undefined,
    apiType: (map.get('llm_api_type') as 'anthropic' | 'openai') || undefined,
  };
}

/** 过滤 LLM 可能误提取的非零件号值（颜色标签、无意义短词等） */
function validatePartCode(raw: string | null | undefined): string | null {
  if (!raw || !raw.trim()) return null;
  const v = raw.trim();
  // 纯颜色标签
  if (/^(绿|红|橙|黄|蓝|白|黑|green|red|orange|yellow|blue|white|black)$/i.test(v)) return null;
  // 单字符
  if (v.length <= 1) return null;
  // 仅数字+字母且长度 < 3
  if (/^[\dA-Za-z]{1,2}$/.test(v)) return null;
  return v;
}

/**
 * 接收文件 Buffer，执行双引擎解析并入库
 */
export async function parseAndIngest88Card(
  fileBuffer: Buffer,
  fileName: string,
): Promise<ParseResult> {
  const errors: string[] = [];

  // ── Phase 1: 读取 Workbook ──
  let workbook: XLSX.WorkBook;
  try {
    workbook = XLSX.read(fileBuffer, { type: 'buffer', cellDates: false });
  } catch (err) {
    return {
      success: false,
      measurementsInserted: 0,
      anomaliesInserted: 0,
      errors: [`无法解析 Excel 文件: ${String(err)}`],
    };
  }

  // ── Phase 2: 双引擎并行解析 ──
  const llmConfig = await getLlmConfigFromDb();
  const [engine1Result, engine2Result] = await Promise.all([
    parseWorkbookWithEngine1(workbook).catch((err) => {
      errors.push(`Engine 1 解析失败: ${String(err)}`);
      return null;
    }),
    parseWorkbookWithEngine2(workbook, llmConfig).catch((err) => {
      errors.push(`Engine 2 解析失败: ${String(err)}`);
      return null;
    }),
  ]);

  if (!engine1Result) {
    return { success: false, measurementsInserted: 0, anomaliesInserted: 0, errors };
  }

  // ── Phase 3: 解析 Supplier ──
  const supplier = await resolveSupplier(
    engine1Result.cover.supplierCode,
    engine1Result.cover.supplierName,
  );

  // ── Phase 4: 汇聚 RES 页 + 88-SYNTH 中的所有 measurements ──
  const allInspectionData = collectInspectionData(engine1Result, fileName);

  // ── Phase 5: 批量事务写入 ──
  let inspectionId: number | undefined;
  let measurementsInserted = 0;
  let anomaliesInserted = 0;

  try {
    await prisma.$transaction(async (tx) => {
      for (const insp of allInspectionData) {
        const created = await tx.processInspection.create({
          data: {
            supplierId: supplier.id,
            partName: insp.partName,
            inspectionDate: insp.inspectionDate,
            projectPhase: insp.projectPhase,
            greenRate: insp.greenRate,
            redRate: insp.redRate,
            fileName,
          },
        });

        if (!inspectionId) inspectionId = created.id;

        if (insp.measurements.length > 0) {
          await tx.processMeasurement.createMany({
            data: insp.measurements.map((m) => ({
              inspectionId: created.id,
              measurementCode: m.measurementCode,
              targetValue: m.targetValue,
              upperTol: m.upperTol,
              lowerTol: m.lowerTol,
              value1: m.value1,
              value2: m.value2,
              value3: m.value3,
              value4: m.value4,
              rangeValue: m.rangeValue,
              avgValue: m.avgValue,
              icmD: m.icmD,
              icmC: m.icmC,
              icmG: m.icmG,
              cpStatus: m.cpStatus,
              iqvTotalG: m.iqvTotalG,
            })),
          });
          measurementsInserted += insp.measurements.length;
        }
      }

      // 写入异常台账 (Engine 2) — partCode 经 validatePartCode 过滤
      if (engine2Result && engine2Result.anomalies.length > 0) {
        await tx.qualityException.createMany({
          data: engine2Result.anomalies.map((a) => ({
            supplierId: supplier.id,
            partName: a.partName || engine1Result!.cover.partName,
            partCode: validatePartCode(a.partCode) || engine1Result!.cover.partCode,
            status: 'pending' as any,
            responsibleSqe: a.responsibleSqe,
            measureItem: a.measureItem,
            tolerance: a.tolerance,
            fourPiecesRange: a.fourPiecesRange,
            fourPiecesAvg: a.fourPiecesAvg,
            rootCause: a.rootCause,
            solution: a.solution,
            lessonLearned: a.lessonLearned,
          })),
        });
        anomaliesInserted = engine2Result.anomalies.length;
      }
    });

    return {
      success: true,
      inspectionId,
      measurementsInserted,
      anomaliesInserted,
      errors,
    };
  } catch (err) {
    errors.push(`数据库写入失败: ${String(err)}`);
    return {
      success: false,
      measurementsInserted: 0,
      anomaliesInserted: 0,
      errors,
    };
  }
}

// ── 辅助函数 ──────────────────────────────────────────────

async function resolveSupplier(code: string, name: string) {
  if (!code) {
    const existing = await prisma.supplier.findFirst({ where: { name } });
    if (existing) return existing;
    return prisma.supplier.create({
      data: { name: name || 'UNKNOWN', code: `AUTO_${Date.now()}`, status: 'active' },
    });
  }

  const existing = await prisma.supplier.findUnique({ where: { code } });
  if (existing) {
    if (existing.name !== name && name) {
      await prisma.supplier.update({ where: { id: existing.id }, data: { name } });
    }
    return existing;
  }

  return prisma.supplier.create({
    data: { name: name || code, code, status: 'active' },
  });
}

interface InspectionData {
  partName: string;
  inspectionDate: Date;
  projectPhase: string;
  greenRate: number | null;
  redRate: number | null;
  measurements: import('@/lib/types').MeasurementRow[];
}

function collectInspectionData(
  result: NonNullable<Awaited<ReturnType<typeof parseWorkbookWithEngine1>>>,
  _fileName: string,
): InspectionData[] {
  const list: InspectionData[] = [];

  for (const res of result.resPages) {
    list.push({
      partName: res.partName,
      inspectionDate: result.cover.inspectionDate,
      projectPhase: result.cover.projectPhase,
      greenRate: res.greenRate,
      redRate: res.redRate,
      measurements: res.measurements,
    });
  }

  if (result.synthPage && result.synthPage.measurements.length > 0) {
    list.push({
      partName: result.synthPage.partName,
      inspectionDate: result.cover.inspectionDate,
      projectPhase: result.cover.projectPhase,
      greenRate: result.synthPage.greenRate,
      redRate: result.synthPage.redRate,
      measurements: result.synthPage.measurements,
    });
  }

  return list;
}
