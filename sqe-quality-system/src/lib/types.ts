// ═══════════════════════════════════════════════════════
// 88卡 解析器 — 类型定义
// ═══════════════════════════════════════════════════════

/** 封面页提取结果 */
export interface CoverPageData {
  projectPhase: string;
  inspectionDate: Date;
  partName: string;
  partCode: string;
  supplierCode: string;
  supplierName: string;
}

/** 单条测量明细 — 完整映射 88卡 数据行全部字段 */
export interface MeasurementRow {
  measurementCode: string;
  targetValue: number | null;
  upperTol: number | null;
  lowerTol: number | null;
  value1: number | null;
  value2: number | null;
  value3: number | null;
  value4: number | null;
  rangeValue: number | null;
  avgValue: number | null;
  icmD: number | null;
  icmC: number | null;
  icmG: number | null;
  cpStatus: 'V' | 'O' | 'R' | null;
  iqvTotalG: number | null;
}

/** RES 页提取结果（含测量明细集合） */
export interface ResPageData {
  sheetName: string;
  partName: string;
  greenRate: number | null;
  redRate: number | null;
  measurements: MeasurementRow[];
}

/** 88-SYNTH 综合页 */
export interface SynthPageData {
  partName: string;
  greenRate: number | null;
  redRate: number | null;
  measurements: MeasurementRow[];
}

/** 引擎1 完整输出 */
export interface Engine1Result {
  cover: CoverPageData;
  resPages: ResPageData[];
  synthPage: SynthPageData | null;
}

/** 引擎2 单条异常记录 */
export interface AnomalyRecord {
  partName: string;
  partCode: string;
  measureItem: string;
  tolerance: string;
  fourPiecesRange: number | null;
  fourPiecesAvg: number | null;
  rootCause: string | null;
  solution: string | null;
  lessonLearned: string | null;
  responsibleSqe: string | null;
}

/** 引擎2 完整输出 */
export interface Engine2Result {
  anomalies: AnomalyRecord[];
  rawResponse: string;
}

/** 双引擎合并后的最终入库数据 */
export interface Parsed88Card {
  supplierId: number | null;
  inspection: {
    partName: string;
    inspectionDate: Date;
    projectPhase: string;
    greenRate: number | null;
    redRate: number | null;
    fileName: string;
  };
  measurements: MeasurementRow[];
  anomalies: AnomalyRecord[];
}
