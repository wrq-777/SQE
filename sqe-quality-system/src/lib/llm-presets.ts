/** LLM 厂商预设 — 供设置界面使用，不包含服务端逻辑 */

export interface LlmPreset {
  label: string;
  url: string;
  type: 'anthropic' | 'openai';
  modelHint: string;
}

export const API_PRESETS: Record<string, LlmPreset> = {
  anthropic: {
    label: 'Anthropic（Claude）',
    url: 'https://api.anthropic.com/v1/messages',
    type: 'anthropic',
    modelHint: 'claude-sonnet-4-6',
  },
  deepseek: {
    label: 'DeepSeek',
    url: 'https://api.deepseek.com/v1/chat/completions',
    type: 'openai',
    modelHint: 'deepseek-chat',
  },
  openai: {
    label: 'OpenAI',
    url: 'https://api.openai.com/v1/chat/completions',
    type: 'openai',
    modelHint: 'gpt-4o',
  },
  moonshot: {
    label: 'Moonshot（月之暗面）',
    url: 'https://api.moonshot.cn/v1/chat/completions',
    type: 'openai',
    modelHint: 'moonshot-v1-8k',
  },
  zhipu: {
    label: '智谱（GLM）',
    url: 'https://open.bigmodel.cn/api/paas/v4/chat/completions',
    type: 'openai',
    modelHint: 'glm-4',
  },
  qwen: {
    label: '通义千问',
    url: 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions',
    type: 'openai',
    modelHint: 'qwen-plus',
  },
  custom: {
    label: '自定义',
    url: '',
    type: 'openai',
    modelHint: '',
  },
};
