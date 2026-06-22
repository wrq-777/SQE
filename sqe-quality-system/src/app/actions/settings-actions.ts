'use server';

import { prisma } from '@/lib/prisma';

export interface LlmSettings {
  apiKey: string;
  model: string;
  apiUrl: string;
  apiType: 'anthropic' | 'openai';
}

/**
 * 获取 LLM 配置。如果数据库中没有，返回默认值。
 */
export async function getLlmSettings(): Promise<LlmSettings> {
  const keys = ['llm_api_key', 'llm_model', 'llm_api_url', 'llm_api_type'];
  const rows = await prisma.setting.findMany({
    where: { key: { in: keys } },
  });
  const map = new Map(rows.map((r) => [r.key, r.value]));
  return {
    apiKey: map.get('llm_api_key') ?? '',
    model: map.get('llm_model') ?? '',
    apiUrl: map.get('llm_api_url') ?? '',
    apiType: (map.get('llm_api_type') as 'anthropic' | 'openai') || 'anthropic',
  };
}

/**
 * 保存 LLM 配置。用于设置页表单提交。
 */
export async function saveLlmSettings(data: LlmSettings): Promise<{ success: boolean; error?: string }> {
  try {
    const entries = [
      { key: 'llm_api_key', value: data.apiKey?.trim() ?? '' },
      { key: 'llm_model', value: data.model?.trim() ?? '' },
      { key: 'llm_api_url', value: data.apiUrl?.trim() ?? '' },
      { key: 'llm_api_type', value: data.apiType },
    ];

    for (const { key, value } of entries) {
      if (!value && key === 'llm_api_key') continue;
      await prisma.setting.upsert({
        where: { key },
        update: { value },
        create: { key, value },
      });
    }

    return { success: true };
  } catch (err) {
    console.error('[saveLlmSettings] 保存失败:', err);
    return { success: false, error: '保存失败，请重试。' };
  }
}
