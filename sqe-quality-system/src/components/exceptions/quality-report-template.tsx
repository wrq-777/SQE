'use client';

import React from 'react';
import type { ExceptionRow } from './exception-table';
import { getStatusLabel } from './status-badge';
import { desensitizeSqe } from '@/lib/desensitize';

/* ═══════════════════════════════════════════════════════════
   A4 打印尺寸常量
   ═══════════════════════════════════════════════════════════ */
const PAGE_W = 800;
const PAGE_H = 1130;
const PADDING_X = 40;
const PADDING_Y = 36;
const CONTENT_W = PAGE_W - PADDING_X * 2; // 720
const FOOTER_H = 28;

/* ═══════════════════════════════════════════════════════════
   状态颜色配置
   ═══════════════════════════════════════════════════════════ */
const STATUS_COLORS: Record<string, string> = {
  pending: '#f59e0b',
  in_progress: '#3b82f6',
  concession: '#8b5cf6',
  closed: '#10b981',
};

const STATUS_ORDER = ['pending', 'in_progress', 'concession', 'closed'];

/* ═══════════════════════════════════════════════════════════
   分页计算
   ═══════════════════════════════════════════════════════════ */
const PAGE1_ROWS = 10; // 首页表格行数
const CONTINUED_ROWS = 25; // 续页表格行数

function computePages(rows: ExceptionRow[]) {
  if (rows.length === 0) return { totalPages: 0, page1Rows: [], continuedChunks: [] as ExceptionRow[][] };
  const page1 = rows.slice(0, PAGE1_ROWS);
  const rest = rows.slice(PAGE1_ROWS);
  const continuedChunks: ExceptionRow[][] = [];
  for (let i = 0; i < rest.length; i += CONTINUED_ROWS) {
    continuedChunks.push(rest.slice(i, i + CONTINUED_ROWS));
  }
  const totalPages = 1 + continuedChunks.length;
  return { totalPages, page1Rows: page1, continuedChunks };
}

/* ═══════════════════════════════════════════════════════════
   摘要统计
   ═══════════════════════════════════════════════════════════ */
interface Summary {
  total: number;
  pending: number;
  inProgress: number;
  concession: number;
  closed: number;
  closureRate: number;
}

function computeSummary(rows: ExceptionRow[]): Summary {
  const total = rows.length;
  const pending = rows.filter((r) => r.status === 'pending').length;
  const inProgress = rows.filter((r) => r.status === 'in_progress').length;
  const concession = rows.filter((r) => r.status === 'concession').length;
  const closed = rows.filter((r) => r.status === 'closed').length;
  const closureRate = total > 0 ? Math.round((closed / total) * 100) : 0;
  return { total, pending, inProgress, concession, closed, closureRate };
}

/* ═══════════════════════════════════════════════════════════
   SVG 水平柱状图 (纯 SVG，无 Canvas，导出零问题)
   ═══════════════════════════════════════════════════════════ */
function StatusBarChart({ summary }: { summary: Summary }) {
  const chartW = 580;
  const barH = 32;
  const barGap = 14;
  const chartH = STATUS_ORDER.length * (barH + barGap) + 20;
  const maxVal = Math.max(summary.pending, summary.inProgress, summary.concession, summary.closed, 1);

  const items = STATUS_ORDER.map((key) => {
    let val: number;
    let label: string;
    switch (key) {
      case 'pending': val = summary.pending; label = '待处理'; break;
      case 'in_progress': val = summary.inProgress; label = '处理中'; break;
      case 'concession': val = summary.concession; label = '让步接收'; break;
      case 'closed': val = summary.closed; label = '已闭环'; break;
      default: val = 0; label = key;
    }
    const pct = summary.total > 0 ? Math.round((val / summary.total) * 100) : 0;
    const barW = Math.max((val / maxVal) * (chartW - 160), val > 0 ? 4 : 0);
    return { key, val, label, pct, barW, color: STATUS_COLORS[key] };
  });

  return (
    <svg
      width={chartW + 20}
      height={chartH}
      viewBox={`0 0 ${chartW + 20} ${chartH}`}
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* 标题 */}
      <text x={0} y={22} fontSize={14} fontWeight={700} fill="#1e293b">
        异常状态分布
      </text>

      {items.map((item, i) => {
        const y = 50 + i * (barH + barGap);
        const labelX = 0;
        const barX = 110;
        const valX = barX + item.barW + 8;
        const pctX = barX + item.barW + 62;

        return (
          <g key={item.key}>
            {/* 状态标签 */}
            <circle cx={labelX + 6} cy={y + barH / 2} r={5} fill={item.color} />
            <text
              x={labelX + 16}
              y={y + barH / 2 + 1}
              fontSize={13}
              fill="#374151"
              dominantBaseline="middle"
            >
              {item.label}
            </text>

            {/* 柱状条 */}
            <rect
              x={barX}
              y={y}
              width={item.barW}
              height={barH}
              rx={4}
              fill={item.color}
              opacity={0.85}
            />

            {/* 数值 */}
            <text
              x={valX}
              y={y + barH / 2 + 1}
              fontSize={12}
              fontWeight={600}
              fill="#374151"
              dominantBaseline="middle"
            >
              {item.val} 条
            </text>

            {/* 百分比 */}
            <text
              x={pctX}
              y={y + barH / 2 + 1}
              fontSize={12}
              fill="#6b7280"
              dominantBaseline="middle"
            >
              {item.pct}%
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/* ═══════════════════════════════════════════════════════════
   表格行渲染（复用样式）
   ═══════════════════════════════════════════════════════════ */
const TH: React.FC<{ children: React.ReactNode; w?: number; right?: boolean }> = ({
  children,
  w,
  right,
}) => (
  <th
    style={{
      padding: '6px 8px',
      fontSize: 10,
      fontWeight: 700,
      color: '#6b7280',
      textTransform: 'uppercase',
      letterSpacing: '0.05em',
      borderBottom: '2px solid #e2e4e8',
      textAlign: right ? 'right' : 'left',
      width: w,
      whiteSpace: 'nowrap',
    }}
  >
    {children}
  </th>
);

const TD: React.FC<{ children: React.ReactNode; right?: boolean; muted?: boolean }> = ({
  children,
  right,
  muted,
}) => (
  <td
    style={{
      padding: '5px 8px',
      fontSize: 11,
      color: muted ? '#9ca3af' : '#374151',
      borderBottom: '1px solid #f1f2f4',
      textAlign: right ? 'right' : 'left',
      whiteSpace: 'nowrap',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      maxWidth: 140,
    }}
  >
    {children}
  </td>
);

const StatusBadgeInline: React.FC<{ status: string }> = ({ status }) => {
  const color = STATUS_COLORS[status] || '#9ca3af';
  const label = getStatusLabel(status);
  return (
    <span
      style={{
        display: 'inline-block',
        padding: '1px 8px',
        borderRadius: 9999,
        fontSize: 10,
        fontWeight: 700,
        textTransform: 'uppercase',
        letterSpacing: '0.05em',
        color,
        backgroundColor: `${color}18`,
        border: `1px solid ${color}40`,
      }}
    >
      {label}
    </span>
  );
};

/* ═══════════════════════════════════════════════════════════
   页脚
   ═══════════════════════════════════════════════════════════ */
const PageFooter: React.FC<{ page: number; total: number }> = ({ page, total }) => (
  <div
    style={{
      position: 'absolute',
      bottom: 0,
      left: 0,
      width: PAGE_W,
      height: FOOTER_H,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      borderTop: '1px solid #e2e4e8',
    }}
  >
    <span style={{ fontSize: 10, color: '#9ca3af' }}>
      第 {page} 页 / 共 {total} 页
    </span>
  </div>
);

/* ═══════════════════════════════════════════════════════════
   第 1 页 — 首页封面
   ═══════════════════════════════════════════════════════════ */
const CoverPage: React.FC<{
  summary: Summary;
  rows: ExceptionRow[];
  totalPages: number;
  filterDesc: string;
}> = ({ summary, rows, totalPages, filterDesc }) => {
  const now = new Date();
  const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  return (
    <div
      className="page-block"
      style={{
        width: PAGE_W,
        height: PAGE_H,
        position: 'relative',
        backgroundColor: '#ffffff',
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif",
        overflow: 'hidden',
        boxSizing: 'border-box',
      }}
    >
      {/* 内容区 */}
      <div style={{ padding: `${PADDING_Y}px ${PADDING_X}px`, paddingBottom: FOOTER_H + 12 }}>
        {/* 标题 */}
        <h1 style={{ fontSize: 22, fontWeight: 800, color: '#0f172a', margin: 0, marginBottom: 4 }}>
          SQE 质量异常台账汇总
        </h1>
        <p style={{ fontSize: 12, color: '#9ca3af', margin: 0 }}>
          导出日期：{dateStr}{filterDesc ? ` · ${filterDesc}` : ''}
        </p>

        {/* 摘要卡片行 */}
        <div
          style={{
            display: 'flex',
            gap: 12,
            marginTop: 20,
            marginBottom: 20,
          }}
        >
          {[
            { label: '异常总数', value: summary.total, color: '#374151' },
            { label: '待处理', value: summary.pending, color: '#f59e0b' },
            { label: '处理中', value: summary.inProgress, color: '#3b82f6' },
            { label: '让步接收', value: summary.concession, color: '#8b5cf6' },
            { label: '已闭环', value: summary.closed, color: '#10b981' },
            { label: '闭环率', value: `${summary.closureRate}%`, color: '#059669' },
          ].map((card) => (
            <div
              key={card.label}
              style={{
                flex: 1,
                backgroundColor: '#f8f9fb',
                borderRadius: 8,
                padding: '12px 14px',
                border: '1px solid #e2e4e8',
                textAlign: 'center',
              }}
            >
              <div style={{ fontSize: 10, color: '#6b7280', marginBottom: 4, fontWeight: 600 }}>
                {card.label}
              </div>
              <div style={{ fontSize: 22, fontWeight: 800, color: card.color }}>
                {card.value}
              </div>
            </div>
          ))}
        </div>

        {/* SVG 柱状图 */}
        <div style={{ marginBottom: 16 }}>
          <StatusBarChart summary={summary} />
        </div>

        {/* 前 10 条表格 */}
        <div
          style={{
            fontSize: 13,
            fontWeight: 700,
            color: '#374151',
            marginBottom: 8,
            marginTop: 4,
          }}
        >
          前 {rows.length} 条异常记录
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
          <thead>
            <tr>
              <TH w={28}>#</TH>
              <TH w={130}>零件名称</TH>
              <TH w={100}>零件号</TH>
              <TH w={80}>供应商</TH>
              <TH w={90}>测量项目</TH>
              <TH w={80}>公差</TH>
              <TH w={70}>状态</TH>
              <TH w={60}>责任人</TH>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.id}>
                <TD muted>{r.id}</TD>
                <TD>{r.partName}</TD>
                <TD muted>{r.partCode}</TD>
                <TD>{r.supplierName}</TD>
                <TD>{r.measureItem ?? '—'}</TD>
                <TD>{r.tolerance ?? '—'}</TD>
                <TD>
                  <StatusBadgeInline status={r.status} />
                </TD>
                <TD muted>{desensitizeSqe(r.responsibleSqe)}</TD>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <PageFooter page={1} total={totalPages} />
    </div>
  );
};

/* ═══════════════════════════════════════════════════════════
   续页 — 每页 25 条
   ═══════════════════════════════════════════════════════════ */
const ContinuedPage: React.FC<{
  rows: ExceptionRow[];
  pageNumber: number;
  totalPages: number;
  startIndex: number;
}> = ({ rows, pageNumber, totalPages, startIndex }) => (
  <div
    className="page-block"
    style={{
      width: PAGE_W,
      height: PAGE_H,
      position: 'relative',
      backgroundColor: '#ffffff',
      fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif",
      overflow: 'hidden',
      boxSizing: 'border-box',
    }}
  >
    <div style={{ padding: `${PADDING_Y}px ${PADDING_X}px`, paddingBottom: FOOTER_H + 12 }}>
      {/* 页眉 */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'baseline',
          marginBottom: 14,
        }}
      >
        <h2 style={{ fontSize: 16, fontWeight: 700, color: '#0f172a', margin: 0 }}>
          SQE 质量异常台账汇总（续）
        </h2>
        <span style={{ fontSize: 11, color: '#9ca3af' }}>
          第 {pageNumber} 页
        </span>
      </div>

      {/* 表格 */}
      <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
        <thead>
          <tr>
            <TH w={28}>#</TH>
            <TH w={130}>零件名称</TH>
            <TH w={100}>零件号</TH>
            <TH w={80}>供应商</TH>
            <TH w={90}>测量项目</TH>
            <TH w={80}>公差</TH>
            <TH w={70}>状态</TH>
            <TH w={60}>责任人</TH>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.id}>
              <TD muted>{r.id}</TD>
              <TD>{r.partName}</TD>
              <TD muted>{r.partCode}</TD>
              <TD>{r.supplierName}</TD>
              <TD>{r.measureItem ?? '—'}</TD>
              <TD>{r.tolerance ?? '—'}</TD>
              <TD>
                <StatusBadgeInline status={r.status} />
              </TD>
              <TD muted>{desensitizeSqe(r.responsibleSqe)}</TD>
            </tr>
          ))}
        </tbody>
      </table>
    </div>

    <PageFooter page={pageNumber} total={totalPages} />
  </div>
);

/* ═══════════════════════════════════════════════════════════
   公开组件 — 统合所有分页块
   ═══════════════════════════════════════════════════════════ */
interface QualityReportTemplateProps {
  rows: ExceptionRow[];
  filterDesc: string;
}

export default function QualityReportTemplate({
  rows,
  filterDesc,
}: QualityReportTemplateProps) {
  const { totalPages, page1Rows, continuedChunks } = computePages(rows);
  const summary = computeSummary(rows);

  if (totalPages === 0) return null;

  return (
    <div
      id="pdf-export-root"
      style={{
        position: 'fixed',
        left: -9999,
        top: 0,
        zIndex: -9999,
        pointerEvents: 'none',
        display: 'flex',
        flexDirection: 'column',
        gap: 0,
      }}
    >
      {/* 首页 */}
      <CoverPage
        summary={summary}
        rows={page1Rows}
        totalPages={totalPages}
        filterDesc={filterDesc}
      />

      {/* 续页 */}
      {continuedChunks.map((chunk, i) => (
        <ContinuedPage
          key={i}
          rows={chunk}
          pageNumber={i + 2}
          totalPages={totalPages}
          startIndex={PAGE1_ROWS + i * CONTINUED_ROWS + 1}
        />
      ))}
    </div>
  );
}
