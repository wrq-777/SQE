// ═══════════════════════════════════════════════════════════════
// Engine 1 — 纯代码解析器 (v3 — 完整88卡列映射)
// ═══════════════════════════════════════════════════════════════

import * as XLSX from 'xlsx';
import type {
  CoverPageData,
  MeasurementRow,
  ResPageData,
  SynthPageData,
  Engine1Result,
} from '@/lib/types';
import { cellToDate, cellToStr, cellToNum, cleanPartName } from '@/lib/excel-utils';

// ═══════════════════════════════════════════════════════════════
// 封面页解析 — 88PRES
// ═══════════════════════════════════════════════════════════════

const COVER_FIELD_MAP: { field: keyof CoverPageData; keys: string[] }[] = [
  { field: 'projectPhase',   keys: ['装车阶段', '项目阶段', '阶段', '车型阶段'] },
  { field: 'inspectionDate', keys: ['检查日期', '检验日期', '日期'] },
  { field: 'partName',       keys: ['零件名称', '部品名称', '部品名'] },
  { field: 'partCode',       keys: ['右件', '左件', '零件号', '部品番号', '零件编码', '料号'] },
  { field: 'supplierName',   keys: ['供应商', '供方名称', '供应商名称'] },
  { field: 'supplierCode',   keys: ['供应商代码', '供应商编码', '供方代码'] },
];

function parse88Pres(rows: unknown[][]): CoverPageData {
  const result: CoverPageData = {
    projectPhase: 'UNKNOWN',
    inspectionDate: new Date(),
    partName: 'UNKNOWN',
    partCode: 'UNKNOWN',
    supplierCode: '',
    supplierName: '',
  };
  for (const { field, keys } of COVER_FIELD_MAP) {
    const found = findCoverValue(rows, keys);
    if (found == null) continue;
    if (field === 'inspectionDate') {
      const d = cellToDate(found) || parseDateString(cellToStr(found));
      if (d) result.inspectionDate = d;
    } else if (field === 'partName') {
      result.partName = cleanPartName(cellToStr(found));
    } else {
      (result as unknown as Record<string, string>)[field] = cellToStr(found);
    }
  }
  return result;
}

function findCoverValue(rows: unknown[][], keywords: string[]): unknown {
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r]; if (!row) continue;
    for (let c = 0; c < row.length; c++) {
      const cellStr = cellToStr(row[c]); if (!cellStr) continue;
      const matched = keywords.find((kw) => cellStr.includes(kw));
      if (!matched) continue;
      for (let scan = c + 1; scan < Math.min(row.length, c + 12); scan++) {
        const s = cellToStr(row[scan]);
        if (s && !isLabelText(s)) return row[scan];
      }
      const nextRow = rows[r + 1];
      if (nextRow?.[c] != null) {
        const s = cellToStr(nextRow[c]);
        if (s && !isLabelText(s)) return nextRow[c];
      }
    }
  }
  return null;
}

function isLabelText(s: string): boolean {
  if (/^零件|^部品|^供应商|^供方/i.test(s)) return true;
  if (/^检查|^检验|^项目|^阶段|^装车|^车型/i.test(s)) return true;
  if (/^编号|^名称|^图纸|^右件$|^左件$/i.test(s)) return true;
  if (/^测量|^质量|^制表|^产品/i.test(s)) return true;
  if (/零件标记|零件生产/i.test(s)) return true;
  if (/只填写这行|only fill|\(only/i.test(s)) return true;
  if (/^说明|^注[：:意]/i.test(s)) return true;
  return false;
}

function parseDateString(s: string): Date | null {
  const m = s.match(/(\d{4})[.\-/](\d{1,2})[.\-/](\d{1,2})/);
  return m ? new Date(parseInt(m[1]!), parseInt(m[2]!) - 1, parseInt(m[3]!)) : null;
}

// ═══════════════════════════════════════════════════════════════
// RES 页完整列映射
// ═══════════════════════════════════════════════════════════════

interface ColMapEntry {
  field: keyof MeasurementRow;
  keys: string[];
  strategy?: 'first' | 'second';
}

const MEASURE_COL_DEFS: ColMapEntry[] = [
  { field: 'measurementCode', keys: ['编码', '测量项目', '测量编号', '项目编号', '項目', '管控项目', '点号'] },
  { field: 'targetValue',     keys: ['目标中值', '目标值', '规格值', '基准值', '标准值'] },
  { field: 'upperTol',        keys: ['上', '上公差', '上限', 'USL'] },
  { field: 'lowerTol',        keys: ['下', '下公差', '下限', 'LSL'] },
  { field: 'value1',          keys: ['#1'] },
  { field: 'value2',          keys: ['#2'] },
  { field: 'value3',          keys: ['#3'] },
  { field: 'value4',          keys: ['#4'] },
  { field: 'rangeValue',      keys: ['散差', '极差', 'RANGE', 'DISP'] },
  { field: 'avgValue',        keys: ['均值', '平均', 'AVG', 'CEN', '平均值'] },
  { field: 'icmD',            keys: ['ICM D', 'ICM-D', 'ICM_D', 'ICM·D'], strategy: 'second' },
  { field: 'icmC',            keys: ['ICM C', 'ICM-C', 'ICM_C', 'ICM·C'], strategy: 'second' },
  { field: 'icmG',            keys: ['ICM G', 'ICM-G', 'ICMG', 'ICM_G', 'ICM·G'], strategy: 'second' },
  { field: 'cpStatus',        keys: ['CP判定', 'CP状态', 'CP结果', 'CP', 'ICMP?', 'ICMP', 'ICM-P', 'ICM_P', '初判'] },
  { field: 'iqvTotalG',       keys: ['IQV TOTAL', 'IQV-TOTAL', 'IQV_TOTAL', 'IQV 合计'] },
];

function locateResDataStart(
  sheetData: unknown[][],
): { dataStartRow: number; colMap: Map<string, number> } | null {
  const allHits = new Map<string, { rowIdx: number; colIdx: number }[]>();
  for (const def of MEASURE_COL_DEFS) allHits.set(def.field, []);

  for (let r = 0; r < Math.min(sheetData.length, 30); r++) {
    const row = sheetData[r]; if (!row) continue;
    for (const def of MEASURE_COL_DEFS) {
      for (let c = 0; c < row.length; c++) {
        const val = cellToStr(row[c]).toUpperCase().replace(/\s+/g, ' ');
        for (const key of def.keys) {
          if (val === key.toUpperCase().replace(/\s+/g, ' ')) {
            allHits.get(def.field)!.push({ rowIdx: r, colIdx: c });
            break;
          }
        }
      }
    }
  }

  // Build colMap
  const colMap = new Map<string, number>();
  for (const def of MEASURE_COL_DEFS) {
    const hits = allHits.get(def.field)!;
    if (hits.length === 0) continue;
    if (def.strategy === 'second') {
      colMap.set(def.field, hits.length >= 2 ? hits[1]!.colIdx : hits[hits.length - 1]!.colIdx);
    } else {
      colMap.set(def.field, hits[0]!.colIdx);
    }
  }

  // Fallback: compute range/avg/iqv from value1 if not found directly
  if (!colMap.has('rangeValue') && colMap.has('value1')) colMap.set('rangeValue', colMap.get('value1')! + 4);
  if (!colMap.has('avgValue') && colMap.has('value1')) colMap.set('avgValue', colMap.get('value1')! + 5);
  if (!colMap.has('iqvTotalG') && colMap.has('value1')) colMap.set('iqvTotalG', colMap.get('value1')! + 32);

  // cpStatus ICMP? correction
  const cpHits = allHits.get('cpStatus')!;
  if (colMap.has('cpStatus') && cpHits.length > 0) {
    const hit = cpHits[0]!;
    const hv = cellToStr(sheetData[hit.rowIdx]?.[hit.colIdx] ?? '').toUpperCase().replace(/\s+/g, ' ');
    if (/^(ICMP\??|ICM-P|ICM_P)$/.test(hv)) {
      colMap.set('cpStatus', hit.colIdx - 2);
    }
  }

  if (colMap.size < 3) return null;

  // Find dataStartRow
  const codeHits = allHits.get('measurementCode')!;
  const headerEndRow = codeHits.length > 0 ? Math.max(...codeHits.map((h) => h.rowIdx)) : 8;
  let dataStartRow = headerEndRow + 1;
  const codeCol = colMap.get('measurementCode');
  if (codeCol != null) {
    for (let r = headerEndRow; r < Math.min(sheetData.length, headerEndRow + 6); r++) {
      const row = sheetData[r]; if (!row) continue;
      const cell = row[codeCol];
      if (cell != null && cell !== '') {
        const s = cellToStr(cell);
        if (/^[\d]+[A-Z][\d]+$/i.test(s) || /^[A-Z][\d]+$/i.test(s)) { dataStartRow = r; break; }
      }
    }
  }
  return { dataStartRow, colMap };
}

// ── 数据行提取 ──────────────────────────────────────────────

function extractResMeasurements(
  sheetData: unknown[][],
  dataStartRow: number,
  colMap: Map<string, number>,
): MeasurementRow[] {
  const measurements: MeasurementRow[] = [];
  let emptyStreak = 0;
  let lastCode = '';

  for (let r = dataStartRow; r < sheetData.length; r++) {
    const row = sheetData[r]; if (!row) continue;

    let code = cellToStr(getCol(row, colMap, 'measurementCode'));
    if (!code) {
      const hasData = ['targetValue', 'icmD', 'icmC', 'icmG', 'value1'].some(
        (f) => {
          const v = getCol(row, colMap, f);
          return v != null && v !== '';
        },
      );
      if (hasData && lastCode) code = lastCode;
    } else {
      lastCode = code;
    }
    if (!code) { emptyStreak++; if (emptyStreak >= 10) break; continue; }
    emptyStreak = 0;

    if (/^(合计|汇总|小计|总计|total|sum|ALL|TOTAL)/i.test(code)) continue;
    if (/^\d+$/.test(code) && row.length < 10) continue;

    // Extract all fields
    let cpRaw = cellToStr(getCol(row, colMap, 'cpStatus')).toUpperCase().trim();
    if (!['V','O','R'].includes(cpRaw)) {
      const cc = colMap.get('cpStatus');
      if (cc != null) cpRaw = cellToStr(row[cc - 2]).toUpperCase().trim();
    }
    if (!['V','O','R'].includes(cpRaw)) {
      for (let sc = 25; sc <= 35; sc++) {
        const v = cellToStr(row[sc]).toUpperCase().trim();
        if (['V','O','R'].includes(v)) { cpRaw = v; break; }
      }
    }

    function icmToNum(raw: string): number | null {
      if (raw === 'V') return 1; if (raw === 'O') return 0; if (raw === 'R') return -1;
      const n = Number(raw); return isNaN(n) ? null : n;
    }

    measurements.push({
      measurementCode: code,
      targetValue:     cellToNum(getCol(row, colMap, 'targetValue')),
      upperTol:        cellToNum(getCol(row, colMap, 'upperTol')),
      lowerTol:        cellToNum(getCol(row, colMap, 'lowerTol')),
      value1:          cellToNum(getCol(row, colMap, 'value1')),
      value2:          cellToNum(getCol(row, colMap, 'value2')),
      value3:          cellToNum(getCol(row, colMap, 'value3')),
      value4:          cellToNum(getCol(row, colMap, 'value4')),
      rangeValue:      cellToNum(getCol(row, colMap, 'rangeValue')),
      avgValue:        cellToNum(getCol(row, colMap, 'avgValue')),
      icmD:            icmToNum(cellToStr(getCol(row, colMap, 'icmD')).toUpperCase().trim()),
      icmC:            icmToNum(cellToStr(getCol(row, colMap, 'icmC')).toUpperCase().trim()),
      icmG:            icmToNum(cellToStr(getCol(row, colMap, 'icmG')).toUpperCase().trim()),
      cpStatus:        (['V','O','R'].includes(cpRaw) ? cpRaw : null) as 'V'|'O'|'R'|null,
      iqvTotalG:       cellToNum(getCol(row, colMap, 'iqvTotalG')),
    });
  }
  return measurements;
}

function getCol(row: unknown[], colMap: Map<string, number>, field: string): unknown {
  const col = colMap.get(field);
  if (col === undefined || col >= row.length) return null;
  return row[col];
}

// ── 绿/红区率 ──────────────────────────────────────────────

function extractRates(sheetData: unknown[][]): { greenRate: number | null; redRate: number | null } {
  let greenRate: number | null = null;
  let redRate: number | null = null;
  for (const row of sheetData) {
    if (!row) continue;
    for (let c = 0; c < row.length; c++) {
      const val = cellToStr(row[c]);
      if (/%\s*绿|绿[区色率]/.test(val)) greenRate = extractAdjacentPercent(row, c);
      if (/%\s*红|红[区色率]/.test(val)) redRate = extractAdjacentPercent(row, c);
    }
  }
  return { greenRate, redRate };
}

function extractAdjacentPercent(row: unknown[], keyCol: number): number | null {
  let best: number | null = null;
  for (let offset = 1; offset <= 20; offset++) {
    const cell = row[keyCol + offset]; if (cell === undefined) break;
    const num = cellToNum(cell);
    if (num !== null) {
      if (num >= 100) continue;
      const pct = num > 1 ? num : num * 100;
      if (best === null || pct > best) best = pct;
    }
    const str = cellToStr(cell);
    const m = str.match(/([\d.]+)\s*%/);
    if (m) { const pct = parseFloat(m[1]); if (best === null || pct > best) best = pct; }
  }
  return best;
}

// ── 单 RES 页解析 ─────────────────────────────────────────

function parseResSheet(sheetData: unknown[][], sheetName: string, partName: string): ResPageData | null {
  const located = locateResDataStart(sheetData);
  if (!located) { console.warn(`[Engine1] "${sheetName}" header not found`); return null; }
  const measurements = extractResMeasurements(sheetData, located.dataStartRow, located.colMap);
  const { greenRate, redRate } = extractRates(sheetData);
  console.log(`[Engine1] ${sheetName}: ${measurements.length} measurements, green=${greenRate}, red=${redRate}`);
  return { sheetName, partName: cleanPartName(partName), greenRate, redRate, measurements };
}

// ═══════════════════════════════════════════════════════════════
// 公开入口
// ═══════════════════════════════════════════════════════════════

export async function parseWorkbookWithEngine1(workbook: XLSX.WorkBook): Promise<Engine1Result> {
  const presRows = getSheetRows(workbook, '88PRES');
  if (!presRows) throw new Error('88卡文件缺少 88PRES 封面页');
  const cover = parse88Pres(presRows);

  const resSheetNames = workbook.SheetNames
    .map((n) => n.trim())
    .filter((n) => /^RES-\d+$/i.test(n))
    .sort((a, b) => parseInt(a.replace(/^RES-/i, ''), 10) - parseInt(b.replace(/^RES-/i, ''), 10));

  const resPages: ResPageData[] = [];
  for (const name of resSheetNames) {
    const rows = getSheetRows(workbook, name); if (!rows) continue;
    const r = parseResSheet(rows, name, cover.partName);
    if (r) resPages.push(r);
  }

  const synthRows = getSheetRows(workbook, '88-SYNTH');
  let synthPage: SynthPageData | null = null;
  if (synthRows) {
    const located = locateResDataStart(synthRows);
    const rates = extractRates(synthRows);
    if (located) {
      synthPage = {
        partName: cover.partName,
        greenRate: rates.greenRate,
        redRate: rates.redRate,
        measurements: extractResMeasurements(synthRows, located.dataStartRow, located.colMap),
      };
    } else if (rates.greenRate != null || rates.redRate != null) {
      synthPage = { partName: cover.partName, greenRate: rates.greenRate, redRate: rates.redRate, measurements: [] };
    }
  }

  return { cover, resPages, synthPage };
}

// ═══════════════════════════════════════════════════════════════
// Sheet 读取工具
// ═══════════════════════════════════════════════════════════════

function getSheetRows(workbook: XLSX.WorkBook, sheetName: string): unknown[][] | null {
  const trimmed = sheetName.trim();
  if (workbook.Sheets[trimmed]) {
    return XLSX.utils.sheet_to_json(workbook.Sheets[trimmed], { header: 1, defval: null });
  }
  const upper = trimmed.toUpperCase();
  const resolved = workbook.SheetNames.find((n) => n.trim().toUpperCase() === upper);
  if (!resolved) return null;
  return XLSX.utils.sheet_to_json(workbook.Sheets[resolved], { header: 1, defval: null });
}
