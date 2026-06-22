'use client';

import { useState, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';

export default function UploadButton() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const handleFile = useCallback(
    async (file: File) => {
      // 校验类型
      if (!file.name.match(/\.(xls|xlsx)$/i)) {
        setFeedback({ type: 'error', message: '仅支持 .xls 或 .xlsx 格式的 88卡文件' });
        return;
      }

      setLoading(true);
      setFeedback(null);

      try {
        const formData = new FormData();
        formData.append('file', file);

        const res = await fetch('/api/upload', {
          method: 'POST',
          body: formData,
        });

        const json = await res.json();

        if (!json.success) {
          setFeedback({
            type: 'error',
            message: json.error || json.details || '上传失败',
          });
        } else {
          setFeedback({
            type: 'success',
            message: `入库成功：${json.data.measurementsInserted} 条测量记录${
              json.data.anomaliesInserted > 0
                ? `，${json.data.anomaliesInserted} 条异常`
                : ''
            }`,
          });
          router.refresh();
        }
      } catch {
        setFeedback({ type: 'error', message: '网络请求失败，请检查服务状态' });
      } finally {
        setLoading(false);
        // 3 秒后清除反馈
        setTimeout(() => setFeedback(null), 6000);
      }
    },
    [router],
  );

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    // reset input so same file can be re-selected
    e.target.value = '';
  };

  return (
    <div className="relative">
      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".xls,.xlsx"
        onChange={onFileChange}
        className="hidden"
      />

      {/* Upload button */}
      <button
        onClick={() => fileInputRef.current?.click()}
        disabled={loading}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={(e) => { e.preventDefault(); setDragOver(false); }}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          const file = e.dataTransfer.files?.[0];
          if (file) handleFile(file);
        }}
        className={`
          inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold
          transition-all duration-200 shadow-sm
          ${
            loading
              ? 'bg-industrial-200 text-industrial-400 cursor-not-allowed'
              : dragOver
                ? 'bg-blue-700 text-white shadow-md scale-105'
                : 'bg-blue-600 text-white hover:bg-blue-700 active:scale-95'
          }
        `}
      >
        {loading ? (
          <>
            <svg
              className="animate-spin w-4 h-4"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
            <span>双引擎解析中…</span>
          </>
        ) : (
          <>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
            </svg>
            <span>上传 88卡</span>
          </>
        )}
      </button>

      {/* Drag-overlay hint */}
      {dragOver && !loading && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 pointer-events-none">
          <div className="bg-white rounded-xl px-8 py-6 shadow-2xl text-center">
            <svg className="w-10 h-10 mx-auto text-blue-500 mb-2" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
            </svg>
            <p className="text-lg font-semibold text-industrial-800">释放文件以上传</p>
            <p className="text-sm text-industrial-500 mt-1">支持 .xls / .xlsx 格式</p>
          </div>
        </div>
      )}

      {/* Feedback toast */}
      {feedback && (
        <div
          className={`absolute top-full right-0 mt-2 w-72 px-4 py-3 rounded-lg shadow-lg text-sm font-medium z-40 animate-in slide-in-from-top-2 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              : 'bg-red-50 text-red-700 border border-red-200'
          }`}
        >
          <div className="flex items-start gap-2">
            {feedback.type === 'success' ? (
              <svg className="w-4 h-4 mt-0.5 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4" />
              </svg>
            ) : (
              <svg className="w-4 h-4 mt-0.5 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            )}
            <span>{feedback.message}</span>
          </div>
        </div>
      )}
    </div>
  );
}
