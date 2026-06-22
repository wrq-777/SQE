// ═══════════════════════════════════════════════════════════════
// Engine 2 — 大模型解析器
// 职责: 提取 ens（不符合汇总表）Sheet 的纯文本，传给 LLM 做
//        语义理解，输出超差异常记录。
//
// 支持两种 API 格式：
//   - anthropic: /v1/messages (x-api-key 认证)
//   - openai:    /v1/chat/completions (Bearer 认证)
//     (兼容 DeepSeek、OpenAI、Moonshot、百川 等全部 OpenAI 兼容厂商)
// ═══════════════════════════════════════════════════════════════

import * as XLSX from 'xlsx';
import type { AnomalyRecord, Engine2Result } from '@/lib/types';
import { cellToStr } from '@/lib/excel-utils';

// ── LLM 调用配置 ─────────────────────────────────────────

export interface LlmConfig {
  apiUrl: string;
  apiKey: string;
  model: string;
  apiType: 'anthropic' | 'openai';
}

const DEFAULT_LLM_CONFIG: LlmConfig = {
  apiUrl: process.env.LLM_API_URL || 'https://api.anthropic.com/v1/messages',
  apiKey: process.env.LLM_API_KEY || '',
  model: process.env.LLM_MODEL || 'claude-sonnet-4-6',
  apiType: (process.env.LLM_API_TYPE as 'anthropic' | 'openai') || 'anthropic',
};

// ── System Prompt（中文，强约束，通用 — 不依赖特定模型） ──

const SYSTEM_PROMPT = `你是 SQE 质量工程师的数据助手。你的任务是分析"不符合汇总表"(ens)的纯文本内容，提取超差异常记录。

请严格返回 JSON 数组格式，每个元素包含以下字段：
{
  "partName": "零件名称",
  "partCode": "零件号",
  "measureItem": "超差测量项目",
  "tolerance": "公差/规格要求",
  "fourPiecesRange": 四件极差数值(数字或null),
  "fourPiecesAvg": 四件平均值(数字或null),
  "rootCause": "根因分析(可空字符串)",
  "solution": "解决方案(可空字符串)",
  "lessonLearned": "经验教训(可空字符串)",
  "responsibleSqe": "责任SQE(可空字符串)"
}

规则：
1. 仅提取明确标注为"超差"、"不符合"、"NG"、"不合格"的记录。
2. fourPiecesRange / fourPiecesAvg 必须是数值，无法提取时用 null。
3. 知识库字段(rootCause/solution/lessonLearned)仅当原文明确提及时才填入，否则为空字符串。
4. 不要编造任何数据。
5. 返回纯 JSON 数组，不要包含 markdown 代码块标记。`;

// ── ens Sheet 提取 ────────────────────────────────────────

/**
 * 从 workbook 中提取 ens sheet 的纯文本表示。
 * 保留行列结构，便于 LLM 理解表格语义。
 */
function extractEnsText(workbook: XLSX.WorkBook): string {
  const ensNames = workbook.SheetNames.filter(
    (n) => n.toUpperCase().includes('ENS') || n.toUpperCase().includes('不符'),
  );

  if (ensNames.length === 0) {
    console.warn('[Engine2] 未找到 ens（不符合汇总表）Sheet');
    return '';
  }

  const parts: string[] = [];

  for (const name of ensNames) {
    const rows = XLSX.utils.sheet_to_json(workbook.Sheets[name], {
      header: 1,
      defval: '',
    }) as unknown[][];

    parts.push(`=== Sheet: ${name} ===`);

    for (const row of rows) {
      const line = row.map((cell) => cellToStr(cell)).join('\t');
      if (line.trim()) {
        parts.push(line);
      }
    }
  }

  return parts.join('\n');
}

// ── 请求体构建（按 API 类型区分） ───────────────────────────

/**
 * 构建不同 API 格式的请求体 + 请求头 + 响应解析器
 */
function buildApiRequest(config: LlmConfig, promptText: string) {
  const isAnthropic = config.apiType === 'anthropic';

  if (isAnthropic) {
    // ── Anthropic Messages API ──
    const body = {
      model: config.model,
      max_tokens: 4096,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: promptText }],
    };
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'x-api-key': config.apiKey,
      'anthropic-version': '2023-06-01',
    };
    const extractText = (data: any) =>
      data?.content?.[0]?.text || '';

    return { body, headers, extractText };
  } else {
    // ── OpenAI Chat Completions API ──
    //    兼容 DeepSeek / Moonshot / 百川 / 通义千问 等全部 OpenAI 兼容厂商
    const body = {
      model: config.model,
      max_tokens: 4096,
      temperature: 0,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: promptText },
      ],
    };
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.apiKey}`,
    };
    const extractText = (data: any) =>
      data?.choices?.[0]?.message?.content || '';

    return { body, headers, extractText };
  }
}

// ── 响应解析 ──────────────────────────────────────────────

function parseAnomaliesFromText(content: string): AnomalyRecord[] {
  // 解析 JSON — 兼容可能包裹在 markdown 代码块中的情况
  const jsonMatch = content.match(/\[[\s\S]*\]/);
  if (!jsonMatch) {
    console.warn('[Engine2] LLM 返回内容未包含 JSON 数组');
    return [];
  }

  const parsed = JSON.parse(jsonMatch[0]);
  if (!Array.isArray(parsed)) {
    console.warn('[Engine2] LLM 返回的 JSON 不是数组');
    return [];
  }

  return parsed.map((item: Record<string, unknown>) => ({
    partName: String(item.partName || ''),
    partCode: String(item.partCode || ''),
    measureItem: String(item.measureItem || ''),
    tolerance: String(item.tolerance || ''),
    fourPiecesRange: typeof item.fourPiecesRange === 'number' ? item.fourPiecesRange : null,
    fourPiecesAvg: typeof item.fourPiecesAvg === 'number' ? item.fourPiecesAvg : null,
    rootCause: typeof item.rootCause === 'string' ? item.rootCause : null,
    solution: typeof item.solution === 'string' ? item.solution : null,
    lessonLearned: typeof item.lessonLearned === 'string' ? item.lessonLearned : null,
    responsibleSqe: typeof item.responsibleSqe === 'string' ? item.responsibleSqe : null,
  }));
}

// ── LLM 调用 ──────────────────────────────────────────────

/**
 * 调用 LLM 解析 ens 文本并返回异常记录。
 * 当 API Key 未配置时使用 Mock 模式（打印文本预览，返回空数组）。
 */
async function callLlm(ensText: string, config: LlmConfig): Promise<AnomalyRecord[]> {
  // ── Mock 路径：无 API Key 时回退 ──
  if (!config.apiKey || config.apiKey.trim() === '') {
    console.log('[Engine2] ⚠ API Key 未配置 — 使用 Mock 模式');
    console.log('[Engine2] ─── ens 纯文本预览 (前 2000 字符) ───');
    console.log(ensText.slice(0, 2000));
    console.log('[Engine2] ─── Mock 完成：返回空异常列表 ───');
    return [];
  }

  // ── 真实 LLM 调用 ──
  try {
    const promptText = `请分析以下不符合汇总表(ens)内容，提取所有超差异常记录：\n\n${ensText}`;

    const { body, headers, extractText } = buildApiRequest(config, promptText);

    console.log(`[Engine2] → 调用 ${config.apiType} API: ${config.apiUrl} (model: ${config.model})`);

    const response = await fetch(config.apiUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errBody = await response.text().catch(() => '');
      console.error(`[Engine2] LLM 调用失败: HTTP ${response.status} — ${errBody.slice(0, 300)}`);
      return [];
    }

    const data = await response.json();
    const content = extractText(data);

    if (!content) {
      console.warn('[Engine2] LLM 返回内容为空');
      return [];
    }

    return parseAnomaliesFromText(content);
  } catch (err) {
    console.error('[Engine2] LLM 调用异常:', err);
    return [];
  }
}

// ── 公开入口 ──────────────────────────────────────────────

/**
 * Engine 2 主入口：从 88卡 Workbook 的 ens sheet 提取文本，调用 LLM 分析异常。
 *
 * @param workbook 88卡 Workbook 对象
 * @param config   可选 LLM 配置（从数据库读取）。未提供时回退到环境变量。
 */
export async function parseWorkbookWithEngine2(
  workbook: XLSX.WorkBook,
  config?: Partial<LlmConfig>,
): Promise<Engine2Result> {
  const mergedConfig: LlmConfig = {
    apiUrl: config?.apiUrl || DEFAULT_LLM_CONFIG.apiUrl,
    apiKey: config?.apiKey || DEFAULT_LLM_CONFIG.apiKey,
    model: config?.model || DEFAULT_LLM_CONFIG.model,
    apiType: config?.apiType || DEFAULT_LLM_CONFIG.apiType,
  };

  const ensText = extractEnsText(workbook);

  if (!ensText) {
    return { anomalies: [], rawResponse: '' };
  }

  const anomalies = await callLlm(ensText, mergedConfig);

  return {
    anomalies,
    rawResponse: ensText.slice(0, 2000),
  };
}
