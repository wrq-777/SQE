'use client';

import { useState, useCallback } from 'react';
import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';

/* ═══════════════════════════════════════════════════════════
   A4 尺寸常量 (72 dpi pt)
   ═══════════════════════════════════════════════════════════ */
const PDF_PAGE_W = 595.28; // A4 宽度 pt
const PDF_PAGE_H = 841.89; // A4 高度 pt

/* 每个 page-block 的像素尺寸与 PDF pt 尺寸的映射。
   无需缩放 — html-to-image 产出的 PNG 直接用 addImage
   填入 A4 全幅即可。jsPDF 支持 addImage 时指定目标宽高(pt)。 */

interface UseExportPdfReturn {
  /** 是否正在导出（含 loading 态） */
  exporting: boolean;
  /** 当前进度 (0-100) */
  progress: number;
  /** 当前进度描述文本 */
  progressText: string;
  /** 错误信息 */
  error: string | null;
  /** 调用以触发导出 */
  exportPdf: () => Promise<void>;
}

/**
 * PDF 导出 Hook
 *
 * 流程:
 *   1. 通过 document.querySelectorAll('.page-block') 抓取所有分页块
 *   2. for 循环，使用 html-to-image 将每个块转为高质量 PNG
 *   3. 第一张图直接植入，后续图片通过 pdf.addPage() 追加
 *   4. pdf.save('SQE质量报告.pdf')
 */
export default function useExportPdf(): UseExportPdfReturn {
  const [exporting, setExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressText, setProgressText] = useState('');
  const [error, setError] = useState<string | null>(null);

  const exportPdf = useCallback(async () => {
    setExporting(true);
    setProgress(0);
    setProgressText('准备中…');
    setError(null);

    try {
      // ── Step 1: 抓取所有分页块 ──
      const blocks = document.querySelectorAll<HTMLElement>('.page-block');

      if (blocks.length === 0) {
        throw new Error('未找到导出内容。请确保报表模板已渲染到屏幕外容器中。');
      }

      const total = blocks.length;
      setProgressText(`共 ${total} 页，开始渲染…`);

      // ── Step 2: 创建 PDF ──
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'pt',
        format: 'a4',
      });

      // ── Step 3: 逐页渲染并拼装 ──
      for (let i = 0; i < total; i++) {
        const block = blocks[i];
        const pageNum = i + 1;

        setProgressText(`正在渲染第 ${pageNum} / ${total} 页…`);
        setProgress(Math.round(((i) / total) * 95));

        // 使用 html-to-image 将 DOM 块转为 PNG（高 DPI）
        const dataUrl = await toPng(block, {
          pixelRatio: 2,
          backgroundColor: '#ffffff',
          // 确保字体正确加载
          fontEmbedCSS: '',
        });

        // 计算图片在 A4 页面中的放置尺寸（等比填满宽度）
        const imgW = PDF_PAGE_W;
        const imgH = (block.offsetHeight / block.offsetWidth) * imgW;

        if (i === 0) {
          // 首页：直接添加到当前（空白）页面
          pdf.addImage(dataUrl, 'PNG', 0, 0, imgW, imgH);
        } else {
          // 续页：新建页面再添加
          pdf.addPage();
          pdf.addImage(dataUrl, 'PNG', 0, 0, imgW, imgH);
        }
      }

      // ── Step 4: 保存 ──
      setProgress(98);
      setProgressText('正在生成 PDF 文件…');

      // 短暂延迟让 UI 刷新
      await new Promise((r) => setTimeout(r, 80));

      const now = new Date();
      const dateStr = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
      pdf.save(`SQE质量报告_${dateStr}.pdf`);

      setProgress(100);
      setProgressText('导出完成 ✓');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '导出过程中发生未知错误';
      setError(msg);
      setProgressText('导出失败');
    } finally {
      setExporting(false);
    }
  }, []);

  return { exporting, progress, progressText, error, exportPdf };
}
