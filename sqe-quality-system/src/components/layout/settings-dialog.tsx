'use client';

import { useState, useEffect, useCallback } from 'react';
import { getLlmSettings, saveLlmSettings } from '@/app/actions/settings-actions';
import { API_PRESETS } from '@/lib/llm-presets';

interface Props {
  open: boolean;
  onClose: () => void;
}

export default function SettingsDialog({ open, onClose }: Props) {
  const [apiKey, setApiKey] = useState('');
  const [model, setModel] = useState('');
  const [apiUrl, setApiUrl] = useState('');
  const [apiType, setApiType] = useState<'anthropic' | 'openai'>('anthropic');
  const [preset, setPreset] = useState('anthropic');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [showKey, setShowKey] = useState(false);

  // 弹开时从数据库加载
  useEffect(() => {
    if (!open) return;
    (async () => {
      try {
        const s = await getLlmSettings();
        setApiKey(s.apiKey);
        setModel(s.model || '');
        setApiUrl(s.apiUrl || '');
        setApiType(s.apiType || 'anthropic');
        // 推断当前预设
        const matched = Object.entries(API_PRESETS).find(
          ([, p]) => p.url === s.apiUrl && p.type === s.apiType,
        );
        setPreset(matched?.[0] || (s.apiUrl ? 'custom' : 'anthropic'));
        setMessage(null);
      } catch { /* ignore */ }
    })();
  }, [open]);

  // 切换预设时自动填充 URL / type / modelHint
  const handlePresetChange = useCallback((key: string) => {
    const p = API_PRESETS[key];
    if (!p) return;
    setPreset(key);
    setApiUrl(p.url);
    setApiType(p.type);
    if (p.modelHint) setModel(p.modelHint);
  }, []);

  const handleSave = useCallback(async () => {
    setSaving(true);
    setMessage(null);
    try {
      const result = await saveLlmSettings({ apiKey, model, apiUrl, apiType });
      if (result.success) {
        setMessage({ type: 'success', text: '保存成功。下次上传 88卡 时将使用新配置提取异常。' });
      } else {
        setMessage({ type: 'error', text: result.error ?? '保存失败' });
      }
    } catch {
      setMessage({ type: 'error', text: '网络异常，保存失败' });
    } finally {
      setSaving(false);
    }
  }, [apiKey, model, apiUrl, apiType]);

  if (!open) return null;

  const isCustom = preset === 'custom';

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 z-50 bg-black/30" onClick={onClose} />

      {/* Dialog */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div
          className="bg-white rounded-xl shadow-2xl border border-industrial-200 w-full max-w-lg"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-industrial-100">
            <div className="flex items-center gap-2.5">
              <svg className="w-5 h-5 text-industrial-500" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              <h2 className="text-base font-bold text-industrial-800">LLM 配置</h2>
            </div>
            <button onClick={onClose} className="p-1 rounded-lg text-industrial-400 hover:text-industrial-700 hover:bg-industrial-100">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Body */}
          <div className="p-5 space-y-4 max-h-[60vh] overflow-y-auto scrollbar-thin">
            <p className="text-sm text-industrial-500">
              配置大模型 API 以启用 Engine 2（从 ens 页面提取超差异常）。支持 Anthropic Claude、OpenAI、DeepSeek 及所有 OpenAI 兼容接口。
            </p>

            {/* ── 厂商预设 ── */}
            <div>
              <label className="block text-xs font-semibold text-industrial-600 mb-1.5">
                厂商
              </label>
              <select
                value={preset}
                onChange={(e) => handlePresetChange(e.target.value)}
                className="w-full px-3 py-2.5 text-sm border border-industrial-200 rounded-lg
                           focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
              >
                {Object.entries(API_PRESETS).map(([k, p]) => (
                  <option key={k} value={k}>{p.label}</option>
                ))}
              </select>
            </div>

            {/* ── API Key ── */}
            <div>
              <label className="block text-xs font-semibold text-industrial-600 mb-1.5">
                API Key <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type={showKey ? 'text' : 'password'}
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder={apiType === 'anthropic' ? 'sk-ant-api03-xxxxx...' : 'sk-xxxxx...'}
                  className="w-full px-3 py-2.5 pr-10 text-sm border border-industrial-200 rounded-lg
                             focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400
                             font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowKey(!showKey)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-industrial-400 hover:text-industrial-600"
                >
                  {showKey ? (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                    </svg>
                  ) : (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {/* ── 模型 ── */}
            <div>
              <label className="block text-xs font-semibold text-industrial-600 mb-1.5">
                模型
              </label>
              <input
                type="text"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder={API_PRESETS[preset]?.modelHint || '输入模型名称…'}
                className="w-full px-3 py-2.5 text-sm border border-industrial-200 rounded-lg
                           focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400
                           font-mono"
              />
            </div>

            {/* ── API 地址 ── */}
            <div>
              <label className="block text-xs font-semibold text-industrial-600 mb-1.5">
                API 地址 {isCustom && <span className="text-red-500">*</span>}
              </label>
              <input
                type="text"
                value={apiUrl}
                onChange={(e) => setApiUrl(e.target.value)}
                placeholder="https://api.example.com/v1/chat/completions"
                className="w-full px-3 py-2.5 text-sm border border-industrial-200 rounded-lg
                           focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400
                           font-mono"
                disabled={!isCustom}
              />
              {isCustom && (
                <p className="text-2xs text-industrial-400 mt-1">
                  自定义地址请确保兼容 OpenAI Chat Completions 或 Anthropic Messages 格式
                </p>
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="px-5 py-4 border-t border-industrial-100 bg-industrial-50/50 rounded-b-xl space-y-2">
            {message && (
              <div
                className={`px-3 py-2 rounded-lg text-sm flex items-center gap-2 ${
                  message.type === 'success'
                    ? 'bg-emerald-50 border border-emerald-200 text-emerald-700'
                    : 'bg-red-50 border border-red-200 text-red-700'
                }`}
              >
                {message.type === 'success' ? (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4" />
                  </svg>
                ) : (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                )}
                {message.text}
              </div>
            )}
            <div className="flex items-center gap-3">
              <button onClick={onClose} className="flex-1 px-4 py-2.5 text-sm font-medium text-industrial-600 bg-white border border-industrial-200 hover:bg-industrial-100 rounded-lg transition-colors">
                关闭
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className={`flex-1 px-4 py-2.5 text-sm font-semibold text-white rounded-lg transition-all ${
                  saving ? 'bg-industrial-300 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700 active:scale-[0.98]'
                }`}
              >
                {saving ? '保存中…' : '保存配置'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
