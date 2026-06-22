// ═══════════════════════════════════════════════════════
// Excel 工具函数 — 日期防呆 · 字符串清洗 · 表头定位
// ═══════════════════════════════════════════════════════

/**
 * 将 Excel 序列号转换为 Date。
 * Excel 的日期基准：1900-01-01 = 1
 * 注意 Excel 1900 闰年 Bug：序列号 60 = 1900-02-29（不存在），
 * 因此序列号 ≤ 60 时实际日期需 -1 天补偿。
 */
export function excelSerialToDate(serial: number): Date {
  const floored = Math.floor(serial);
  // 1900-01-01 对应序列号 1
  // JavaScript Date 从 1970-01-01 开始计毫秒
  const DAY_MS = 86400000;
  // 1900-01-01 → 1970-01-01 相差 25569 天
  const EXCEL_EPOCH_OFFSET = 25569;

  let daysOffset = floored - EXCEL_EPOCH_OFFSET;
  // 补偿 1900 闰年 bug（序列号 > 60 时多算了一天）
  if (floored > 60) {
    daysOffset -= 1;
  }

  return new Date(daysOffset * DAY_MS);
}

/**
 * 尝试将单元格值转为 Date。
 * 支持：Date对象、数字(序列号)、字符串(YYYY-MM-DD / MM/DD/YYYY)
 */
export function cellToDate(raw: unknown): Date | null {
  if (raw == null || raw === '') return null;

  // 数字类型 → 序列号
  if (typeof raw === 'number') {
    return excelSerialToDate(raw);
  }

  // 字符串类型 → 尝试解析
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    // 匹配 YYYY-MM-DD 或 YYYY/MM/DD 或 MM/DD/YYYY
    const d = new Date(trimmed);
    if (!isNaN(d.getTime())) return d;
    return null;
  }

  // Date 对象
  if (raw instanceof Date) return raw;

  return null;
}

/**
 * 格式化日期为 YYYY-MM-DD（本地时区）
 */
export function formatDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * 清理零件名称末尾的括号后缀。
 * 示例: "前保险杠 (2024款)" → "前保险杠"
 */
export function cleanPartName(raw: string): string {
  return raw.replace(/\s*[（(].*?[)）]\s*$/g, '').trim();
}

/**
 * 安全取单元格字符串值
 */
export function cellToStr(raw: unknown): string {
  if (raw == null || raw === '') return '';
  return String(raw).trim();
}

/**
 * 安全取单元格数值
 */
export function cellToNum(raw: unknown): number | null {
  if (raw == null || raw === '') return null;
  const n = Number(raw);
  return isNaN(n) ? null : n;
}

/**
 * 在 sheet 中定位包含指定关键字的行号（0-based）。
 * 返回第一个匹配列的列号和行号，未找到返回 null。
 */
export function findHeaderRow(
  sheetData: unknown[][],
  keyword: string,
): { rowIdx: number; colIdx: number } | null {
  for (let r = 0; r < sheetData.length; r++) {
    const row = sheetData[r];
    if (!row) continue;
    for (let c = 0; c < row.length; c++) {
      const val = cellToStr(row[c]);
      if (val && val.includes(keyword)) {
        return { rowIdx: r, colIdx: c };
      }
    }
  }
  return null;
}

/**
 * 获取 sheet 中所有行（自动检测范围）
 */
export function getAllRows(rawSheet: unknown[][]): unknown[][] {
  // xlsx 的 sheet_to_json 配合 header:1 返回二维数组
  return rawSheet;
}
